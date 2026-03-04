import type { SheetData, UserStats } from "./types";

const JAN_1_2026 = new Date("2026-01-01");

function parseCSVWithSeparator(text: string, separator: string): string[][] {
  const rows: string[][] = [];
  let current: string[] = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += c;
      }
      continue;
    }
    if (c === '"') {
      inQuotes = true;
      continue;
    }
    if (c === separator) {
      current.push(cell);
      cell = "";
      continue;
    }
    if (c === "\r" && text[i + 1] === "\n") {
      current.push(cell);
      rows.push(current);
      current = [];
      cell = "";
      i++;
      continue;
    }
    if (c === "\n" || c === "\r") {
      current.push(cell);
      rows.push(current);
      current = [];
      cell = "";
      continue;
    }
    cell += c;
  }
  current.push(cell);
  rows.push(current);
  return rows;
}

function parseCSV(text: string): string[][] {
  let rows = parseCSVWithSeparator(text, ",");
  // Some locales (e.g. Italian, German) export CSV with semicolon; if first row is one cell containing ";", retry
  if (rows.length > 0 && rows[0].length === 1 && rows[0][0].includes(";")) {
    rows = parseCSVWithSeparator(text, ";");
  }
  return rows;
}

/** Convert Google Sheet edit URL to CSV export URL. */
export function getSheetExportUrl(editUrl: string): string {
  const docMatch = editUrl.match(/\/d\/([a-zA-Z0-9-_]+)/);
  if (!docMatch) return editUrl;
  const docId = docMatch[1];
  // gid can be in hash (#gid=123) or query (?gid=123)
  const hashGid = editUrl.match(/#gid=(\d+)/);
  const queryGid = editUrl.match(/[?&]gid=(\d+)/);
  const gid = (hashGid?.[1] ?? queryGid?.[1] ?? "0");
  return `https://docs.google.com/spreadsheets/d/${docId}/export?format=csv&gid=${gid}`;
}

function dateForRowIndex(rowIndex: number): string {
  const d = new Date(JAN_1_2026);
  d.setDate(d.getDate() + rowIndex);
  return d.toISOString().slice(0, 10);
}

// Only use columns B through N (indices 1–13). Column A and anything after N are ignored.
const COL_B_INDEX = 1;
const COL_N_INDEX = 13;
const RANGE_LENGTH = COL_N_INDEX - COL_B_INDEX + 1; // 13 columns

/** Parse raw CSV rows into SheetData and compute UserStats. */
export function parseSheetToData(csvText: string): SheetData {
  // Strip BOM and detect HTML (e.g. Google login page when sheet is private)
  const trimmed = csvText.replace(/^\uFEFF/, "").trim();
  const lower = trimmed.toLowerCase();
  if (lower.startsWith("<!") || lower.startsWith("<html") || lower.includes("<!doctype")) {
    throw new Error(
      "The sheet could not be loaded (received HTML instead of data). " +
        "Share the sheet: Share → General access → “Anyone with the link” → Viewer."
    );
  }
  const rows = parseCSV(trimmed);
  if (rows.length === 0)
    return {
      names: [],
      startDate: "2026-01-01",
      rows: [],
      users: [],
      groupTotal: 0,
      dates: [],
    };

  // Row 1: only columns B–N (indices 1–13) are names; column A and beyond N are ignored
  const header = rows[0];
  const headerCells = Array.from({ length: RANGE_LENGTH }, (_, i) =>
    (header[COL_B_INDEX + i] ?? "").trim()
  );

  const dataRows = rows.slice(1);
  const rowsAsNumbers: number[][] = [];
  const dates: string[] = [];

  for (let r = 0; r < dataRows.length; r++) {
    const row = dataRows[r];
    const values = Array.from({ length: RANGE_LENGTH }, (_, i) => {
      const s = row[COL_B_INDEX + i] ?? "";
      const n = parseFloat(String(s).replace(/,/g, "").trim());
      return Number.isFinite(n) ? n : 0;
    });
    rowsAsNumbers.push(values);
    dates.push(dateForRowIndex(r));
  }

  // Build one user per non-empty name, keeping column index so values match the right person
  const users: UserStats[] = [];
  const names: string[] = [];
  for (let colIndex = 0; colIndex < RANGE_LENGTH; colIndex++) {
    const name = headerCells[colIndex];
    if (!name) continue;
    names.push(name);
    const cumulativeByDay = rowsAsNumbers.map((row) => row[colIndex] ?? 0);
    const dailyCounts: number[] = [];
    let prev = 0;
    for (const c of cumulativeByDay) {
      dailyCounts.push(Math.max(0, c - prev));
      prev = c;
    }
    const total = cumulativeByDay[cumulativeByDay.length - 1] ?? 0;
    const daysWithData = dailyCounts.filter((d) => d > 0).length;
    const avgPerDay = daysWithData > 0 ? total / daysWithData : 0;
    const maxInDay = dailyCounts.length ? Math.max(...dailyCounts) : 0;
    users.push({
      name,
      cumulativeByDay,
      dailyCounts,
      dates,
      total,
      avgPerDay,
      maxInDay,
    });
  }

  const groupTotal = users.reduce((s, u) => s + u.total, 0);

  return {
    names,
    startDate: "2026-01-01",
    rows: rowsAsNumbers,
    users,
    groupTotal,
    dates,
  };
}

/** Fetch sheet from URL and return parsed data (for server or API). */
export async function getSheetData(url: string): Promise<SheetData> {
  const exportUrl = getSheetExportUrl(url);
  const r = await fetch(exportUrl, { cache: "no-store" });
  if (!r.ok) throw new Error(`Sheet fetch failed: ${r.status}`);
  const text = await r.text();
  return parseSheetToData(text);
}
