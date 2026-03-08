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

### 2. Configure the Google Sheet

The app reads data from a Google Sheet via its public CSV export URL.

**Sheet structure (only columns B–N are used):**

| | A | B | C | D | … |
|---|---|---|---|---|---|
| Row 1 | _(ignored)_ | Name 1 | Name 2 | Name 3 | … |
| Row 2 | _(ignored)_ | 3 | 1 | 0 | … |
| Row 3 | _(ignored)_ | 5 | 1 | 2 | … |

- **Row 1, columns B–N:** member names (up to 13)
- **Row 2+:** cumulative counts per day per member (not daily diffs — running totals)
- Row 2 = 2026-01-01, row 3 = 2026-01-02, and so on

**Make the sheet public:**
> Google Sheets → Share → General access → **Anyone with the link** → Viewer

**Create `.env`:**

```bash
cp .env.example .env   # or create manually
```

```env
GOOGLE_SHEET_URL=https://docs.google.com/spreadsheets/d/YOUR_DOC_ID/edit?gid=YOUR_TAB_ID#gid=YOUR_TAB_ID
```

Use the full edit URL of the specific tab containing the data.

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

- **Adding new members:** add their name to row 1 (columns B–N) of the sheet — the app picks it up on the next request
- **Date range:** the first data row is treated as 2026-01-01. This is hardcoded in `lib/sheet-utils.ts`
- **Charts:** all built with Recharts; tooltip style is controlled via `tooltipStyle` in each component
- **Styling:** CSS variables in `globals.css`, consumed via `@theme inline` for Tailwind
- **TypeScript:** strict mode; run `npx tsc --noEmit` to check
