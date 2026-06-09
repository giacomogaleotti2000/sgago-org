# Sgago Sito — Agent reference

This file describes the project for AI agents and future developers. For end-user setup, see `README.md`.

---

## What it is

**Sgago** is a Next.js 16 (App Router) PWA that visualises stats tracked in a **Google Sheet**. The group records cumulative daily counts (e.g. how many times someone pooped that day, running total per person). The app derives daily diffs, computes streaks, ranks, records, charts, and more.

The tone is deliberately light-hearted and playful — scoreboard style, "Sgago Stock", toilet humour — while the engineering is meant to be clean and production-grade.

---

## Stack

- **Next.js 16** (App Router), **React 19**, **TypeScript** (strict)
- **Tailwind CSS v4** — CSS variables for theming, `@theme inline` mapping to Tailwind tokens
- **Recharts v3** — all charts (bar, area, line, composed)
- **No database** — Google Sheet is the single source of truth, read via public CSV export
- **PWA** — native service worker (`public/sw.js`) + `app/manifest.ts`

---

## Data flow

```
Google Sheet (public CSV)
  └── lib/sheet-config.ts →  selected year config
  └── lib/sheet-utils.ts  →  getSheetData(season): SheetData
        ├── app/page.tsx                 (home)
        ├── app/user/[name]/page.tsx     (user detail)
        ├── app/leaderboard/page.tsx     (race chart)
        ├── app/compare/page.tsx         (comparison)
        └── app/api/sheet/route.ts       (JSON API)
```

All data fetching is server-side with `cache: "no-store"`. Client-side freshness is handled by `AutoRefresh` (60s `router.refresh()`).

---

## Key types (`lib/types.ts`)

```ts
interface UserStats {
  name: string;
  cumulativeByDay: number[];  // raw cumulative from sheet
  dailyCounts: number[];      // derived: diff of cumulativeByDay
  dates: string[];            // ISO YYYY-MM-DD, same length
  total: number;
  avgPerDay: number;          // total / total days (includes zeros)
  maxInDay: number;
}

interface SheetData {
  year: string;
  label: string;
  memberColumns: MemberColumnRange;
  names: string[];
  startDate: string;          // configured per year
  rows: number[][];
  users: UserStats[];
  groupTotal: number;
  dates: string[];
}
```

---

## Routes

| Route | Type | Description |
|---|---|---|
| `/` | Server page | Loads sheet, renders `<Dashboard data={data} />` |
| `/user/[name]` | Server page | Resolves slug, renders stats + `<UserCharts />` |
| `/leaderboard` | Server page | Renders `<OngoingLeaderboardChart data={data} />` |
| `/compare` | Server page | Accepts `?members=slug1,slug2`; renders `<CompareView />` |
| `/offline` | Static page | Shown by service worker when offline |
| `/api/sheet` | API route | `GET` → `SheetData` JSON |
| `/manifest.webmanifest` | Generated | PWA manifest (from `app/manifest.ts`) |

Most routes accept `?year=YYYY`; omitted or unknown years resolve to the latest configured sheet.

---

## Component map

### Client components

| File | Role |
|---|---|
| `app/components/Dashboard.tsx` | Main dashboard — scoreboard, hall of fame, charts, date filter, compare selection, floating compare bar |
| `app/components/UserCharts.tsx` | Per-user chart suite (4 charts) |
| `app/components/OngoingLeaderboardChart.tsx` | Race area chart with click-drag zoom |
| `app/components/CompareView.tsx` | Multi-member comparison — selector, stats grid, cumulative race, daily bar |
| `app/components/YearSelector.tsx` | Year dropdown that preserves existing query params |
| `app/components/AutoRefresh.tsx` | 60s silent `router.refresh()` + live indicator |
| `app/components/PwaRegistration.tsx` | Registers `/sw.js` service worker on mount |

### Library

| File | Exports |
|---|---|
| `lib/sheet-config.ts` | `SHEET_SEASONS`, `getSheetSeason()`, `getSheetSeasonOptions()` |
| `lib/sheet-utils.ts` | `getSheetData(season)`, `getSheetExportUrl(editUrl)`, `parseSheetToData(csv, options)` |
| `lib/types.ts` | `SheetData`, `UserStats` |
| `lib/slug.ts` | `nameToSlug(name)`, `slugToName(slug, names)` |
| `lib/streaks.ts` | `longestStreak(dailyCounts)`, `currentStreak(dailyCounts)` |

---

## Dashboard.tsx internals

The Dashboard is a "use client" component that receives the full `SheetData` from its server parent.

**State:**
- `preset: "7d" | "30d" | "all"` — date range filter
- `compareSet: Set<string>` — member names selected for comparison

**Data split:**
- Hall of fame + leaderboard always use raw `data` (all-time)
- Charts + member cards use `fd = filterSheetData(data, preset)` (filtered)

**`filterSheetData(data, preset)`:** slices `dates`, `dailyCounts`, `cumulativeByDay` from the end by N days; recomputes `total`, `avgPerDay`, `maxInDay`, `groupTotal`.

**Compare flow:** clicking `+` on a member card adds to `compareSet`. When `compareSet.size >= 2`, a floating bottom bar appears with "Compare →" that navigates to `/compare?members=slug1,slug2`.

---

## Styling conventions

- CSS variables defined in `app/globals.css` under `:root` (light) and `@media (prefers-color-scheme: dark)`
- `@theme inline` maps them to Tailwind tokens (`--color-accent`, etc.)
- Scoreboard classes: `scoreboard-header`, `scoreboard-row`, `scoreboard-separator`
- Streak cards: `streak-card-current`, `streak-card-best` (gradient backgrounds)
- Card hover: `card-hover` (translateY + shadow on hover)
- All charts use `tooltipStyle` CSS var object per component

---

## PWA

- `app/manifest.ts` — web app manifest (Next.js native route)
- `public/sw.js` — service worker: precaches `/`, `/leaderboard`, `/offline`; network-first for navigations; cache-first for `/_next/static/`, fonts, images; skips API routes
- `app/components/PwaRegistration.tsx` — registers SW in `useEffect`
- `app/layout.tsx` — sets `appleWebApp` metadata, `themeColor`, icons
- `public/icon-192.png`, `public/icon-512.png` — app icons
- `app/offline/page.tsx` — offline fallback page

---

## Google Sheet structure

```
      A     B        C        D      …
R1  [skip] Name1    Name2    Name3
R2  [skip] 3        1        0        ← configured startDate, cumulative
R3  [skip] 5        1        2        ← next day, cumulative
…
```

- Member columns are configured per year in `lib/sheet-config.ts` (`memberColumns: { start, end }`)
- Row 1 = headers; row 2+ = data
- Values are **cumulative** (running totals); daily counts are computed as `row[i] - row[i-1]`
- Parsing handles BOM, HTML error pages (private sheet), comma and semicolon CSV separators

---

## Things to know when modifying

- **New metric on dashboard:** add derived value in `Dashboard.tsx`, use `fd` (filtered data) not raw `data` unless it should be all-time
- **New chart:** import from `recharts`, follow existing `tooltipStyle` + axis pattern (no tickLine, no axisLine)
- **New page:** server component in `app/[route]/page.tsx`, call `getSheetData`, pass to client component
- **New user stat:** compute in `app/user/[name]/page.tsx`, pass as prop or compute in `UserCharts`
- **Year config:** add old/new seasons in `lib/sheet-config.ts`; include the URL, `startDate`, and the member column range for that sheet
- **TypeScript:** always run `npx tsc --noEmit` before committing; the project is strict
