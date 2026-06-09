import type { SheetSeasonConfig, SheetSeasonOption } from "./types";

type SheetSeasonEntry = Omit<SheetSeasonConfig, "year">;

/**
 * Add previous Google Sheets here.
 *
 * The object key is the year shown in the webapp dropdown. Each entry points to
 * that year's sheet tab and declares which columns contain member names/counts.
 */
export const SHEET_SEASONS = {
  "2026": {
    label: "2026",
    url: process.env.GOOGLE_SHEET_URL ?? "",
    startDate: "2026-01-01",
    memberColumns: { start: "B", end: "N" },
  },
  // Example:
  "2025": {
    label: "2025",
    url: "https://docs.google.com/spreadsheets/d/1BiboERhy1K0ZgF-wVlELXb9dbORZimyeKSzAKeXfB68/edit?gid=386702974#gid=386702974",
    startDate: "2025-01-01",
    memberColumns: { start: "B", end: "L" },
  },
  "2024": {
    label: "2024",
    url: "https://docs.google.com/spreadsheets/d/1iV2xbAQ8i-_75zg9SZXw5Rtl_WmUVxIh1xwInn8TGnQ/edit?gid=386702974#gid=386702974",
    startDate: "2024-01-01",
    memberColumns: { start: "B", end: "M" },
  },
} satisfies Record<string, SheetSeasonEntry>;

function withYear([year, config]: [string, SheetSeasonEntry]): SheetSeasonConfig {
  return { year, ...config };
}

function hasUrl(config: SheetSeasonConfig): boolean {
  return config.url.trim().length > 0;
}

function sortLatestFirst(a: SheetSeasonOption, b: SheetSeasonOption): number {
  const byNumber = Number(b.year) - Number(a.year);
  return Number.isFinite(byNumber) && byNumber !== 0
    ? byNumber
    : b.year.localeCompare(a.year);
}

export function getConfiguredSheetSeasons(): SheetSeasonConfig[] {
  return Object.entries(SHEET_SEASONS)
    .map(withYear)
    .filter(hasUrl)
    .sort(sortLatestFirst);
}

export function getSheetSeasonOptions(): SheetSeasonOption[] {
  return getConfiguredSheetSeasons().map(({ year, label }) => ({ year, label }));
}

export function getDefaultSheetSeason(): SheetSeasonConfig | null {
  return getConfiguredSheetSeasons()[0] ?? null;
}

export function getSheetSeason(year?: string | null): SheetSeasonConfig | null {
  const seasons = getConfiguredSheetSeasons();
  if (year) {
    const selected = seasons.find((season) => season.year === year);
    if (selected) return selected;
  }
  return seasons[0] ?? null;
}
