/** One person's stats: cumulative and daily counts per day (same length as dates). */
export interface UserStats {
  name: string;
  /** Cumulative count at end of each day (row from sheet). */
  cumulativeByDay: number[];
  /** Count for that day only (derived: diff from previous cumulative). */
  dailyCounts: number[];
  /** Same length as above; ISO date strings. */
  dates: string[];
  /** Total over all time. */
  total: number;
  /** Average per day over all days in the sheet (total / number of rows); includes zeros. */
  avgPerDay: number;
  /** Best (max) single day. */
  maxInDay: number;
}

/** Parsed sheet: names in row 0 (B–N), data rows from Jan 1 2026. */
export interface SheetData {
  /** Names from first row, columns B to N. */
  names: string[];
  /** Start date (first data row) as YYYY-MM-DD. */
  startDate: string;
  /** For each row (day): array of cumulative values, one per user (same order as names). */
  rows: number[][];
  /** Computed per-user stats. */
  users: UserStats[];
  /** Total count across all users, all days. */
  groupTotal: number;
  /** Dates for each row (ISO). */
  dates: string[];
}
