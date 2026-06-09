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

export interface MemberColumnRange {
  /** First member column in A1 notation, inclusive. */
  start: string;
  /** Last member column in A1 notation, inclusive. */
  end: string;
}

export interface SheetSeasonOption {
  year: string;
  label: string;
}

export interface SheetSeasonConfig extends SheetSeasonOption {
  /** Full Google Sheets edit URL for the tab to read. */
  url: string;
  /** First data row date as YYYY-MM-DD. */
  startDate: string;
  /** Header/data columns that contain members for this specific sheet. */
  memberColumns: MemberColumnRange;
}

/** Parsed sheet: names in row 0, data rows from startDate. */
export interface SheetData {
  /** Selected season/year key. */
  year: string;
  /** Human-readable selected season label. */
  label: string;
  /** Member columns used for this sheet. */
  memberColumns: MemberColumnRange;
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
