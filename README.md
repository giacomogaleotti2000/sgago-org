# 🚽 Sgago Sito

A **Progressive Web App** for tracking and comparing your group's daily biological KPIs. Built with Next.js, deployed anywhere, installable on every phone. Science. Data. Dignity.

---

## What it does

Reads a shared **Google Sheet** (updated daily) and renders:

- **Scoreboard** — ranked leaderboard with medals, streak pills, and progressively despairing icons for lower ranks
- **Hall of Fame** — all-time Sgago Day (best single day), Sgago Week (best 7-day sprint), Sgago Month (best calendar month), each with an MVP
- **Trend charts** — daily group activity, Sgago Stock (day-over-day derivative), share of total, day-of-week breakdown — all filterable by last 7 days / 30 days / all time
- **Personal pages** — per-member stats: Sgago Streak (current run + personal best), key numbers, season highlights, four charts
- **Compare page** — select any combination of members to see head-to-head stats and overlaid charts
- **Race chart** — cumulative leaderboard over time with click-and-drag zoom
- **Auto-refresh** — live indicator, data refreshes every 60 seconds
- **Installable as a PWA** — works from the home screen on iPhone and Android

---

## Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| UI | React 19 |
| Styling | Tailwind CSS v4 |
| Charts | Recharts v3 |
| Data source | Google Sheets (public CSV export) |
| Fonts | Geist Sans / Geist Mono |
| PWA | Native service worker + `app/manifest.ts` |

---

## Setup

### 1. Clone and install

```bash
git clone <repo>
cd sgago
npm install
```

### 2. Configure Google Sheets

The app reads data from one or more Google Sheets via public CSV export URLs. The latest configured year is shown by default, and users can switch year from the webapp dropdown.

Add sheets in [`lib/sheet-config.ts`](lib/sheet-config.ts):

```ts
export const SHEET_SEASONS = {
  "2026": {
    label: "2026",
    url: process.env.GOOGLE_SHEET_URL ?? "",
    startDate: "2026-01-01",
    memberColumns: { start: "B", end: "N" },
  },
  "2025": {
    label: "2025",
    url: "https://docs.google.com/spreadsheets/d/YOUR_DOC_ID/edit?gid=YOUR_TAB_ID#gid=YOUR_TAB_ID",
    startDate: "2025-01-01",
    memberColumns: { start: "B", end: "M" },
  },
};
```

- The object key (`"2026"`, `"2025"`) is the value used by `?year=` and the year dropdown.
- `url` is the full edit URL of the specific tab containing that year's data.
- `startDate` is the date represented by the first data row (row 2).
- `memberColumns` is the inclusive range where that sheet stores member names in row 1 and cumulative counts from row 2 onward. This can change by year as members change.

The default `2026` entry keeps supporting `GOOGLE_SHEET_URL`, so existing deployments do not need to change immediately.

**Sheet structure (member columns are configured per year):**

| | A | B | C | D | … |
|---|---|---|---|---|---|
| Row 1 | _(ignored)_ | Name 1 | Name 2 | Name 3 | … |
| Row 2 | _(ignored)_ | 3 | 1 | 0 | … |
| Row 3 | _(ignored)_ | 5 | 1 | 2 | … |

- **Row 1, configured member columns:** member names
- **Row 2+:** cumulative counts per day per member (not daily diffs — running totals)
- Row 2 = that year's `startDate`, row 3 = next day, and so on

**Make the sheet public:**
> Google Sheets → Share → General access → **Anyone with the link** → Viewer

**Create `.env`:**

```bash
cp .env.example .env   # or create manually
```

```env
GOOGLE_SHEET_URL=https://docs.google.com/spreadsheets/d/YOUR_DOC_ID/edit?gid=YOUR_TAB_ID#gid=YOUR_TAB_ID
```

Use this for the current/default sheet, or paste URLs directly into `lib/sheet-config.ts` for older years.

### 3. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Routes

| Route | Description |
|---|---|
| `/` | Main dashboard — scoreboard, hall of fame, trend charts, member cards |
| `/user/[name]` | Individual member page — streaks, key numbers, 4 charts |
| `/leaderboard` | The Great Shit Race — cumulative area chart with zoom |
| `/compare?members=slug1,slug2` | Head-to-head comparison for any combination of members |
| `/offline` | Shown by the service worker when the user is offline |
| `/api/sheet` | Returns full `SheetData` as JSON |

Most routes also accept `?year=YYYY`, for example `/leaderboard?year=2025` or `/api/sheet?year=2025`. If omitted, the latest configured year is used.

Member names are URL-encoded as slugs: lowercase, spaces → `-`, special chars stripped.

---

## PWA

The app is fully installable:

- **Android (Chrome):** tap the "Add to Home Screen" prompt in the address bar
- **iOS (Safari):** Share → Add to Home Screen
- **Desktop (Chrome/Edge):** install icon in the address bar

The service worker (`public/sw.js`) caches static assets and the app shell, with network-first fetching for page navigations. API calls are never cached (always fresh).

---

## Project structure

```
app/
  components/
    AutoRefresh.tsx         — live refresh every 60s
    CompareView.tsx         — multi-member comparison UI
    Dashboard.tsx           — main dashboard (client component)
    OngoingLeaderboardChart.tsx — race chart with zoom
    PwaRegistration.tsx     — service worker registration
    UserCharts.tsx          — per-user chart suite
  compare/page.tsx          — /compare server page
  leaderboard/page.tsx      — /leaderboard server page
  offline/page.tsx          — offline fallback
  user/[name]/page.tsx      — individual member server page
  api/sheet/route.ts        — JSON API route
  globals.css               — theme variables + scoreboard styles
  layout.tsx                — root layout with PWA metadata
  manifest.ts               — PWA web app manifest
  page.tsx                  — home page (server)

lib/
  sheet-config.ts           — list of years, sheet URLs, start dates, member columns
  sheet-utils.ts            — Google Sheet fetching & CSV parsing
  slug.ts                   — URL slug helpers
  streaks.ts                — streak computation
  types.ts                  — TypeScript interfaces

public/
  sw.js                     — service worker
  icon-192.png              — PWA icon 192×192
  icon-512.png              — PWA icon 512×512
```

---

## Deployment

The easiest way is [Vercel](https://vercel.com):

1. Push to GitHub
2. Import the repo in Vercel
3. Add `GOOGLE_SHEET_URL` as an environment variable
4. Deploy

The app works on any Node.js host that supports Next.js (Railway, Fly.io, etc.).

---

## Development notes

- **Adding new members:** add their name to row 1 inside that year's configured `memberColumns` range — the app picks it up on the next request
- **Adding previous years:** add an entry in `lib/sheet-config.ts`; set its sheet `url`, `startDate`, and `memberColumns`
- **Date range:** the first data row is controlled by each year's `startDate` in `lib/sheet-config.ts`
- **Charts:** all built with Recharts; tooltip style is controlled via `tooltipStyle` in each component
- **Styling:** CSS variables in `globals.css`, consumed via `@theme inline` for Tailwind
- **TypeScript:** strict mode; run `npx tsc --noEmit` to check
