import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSheetData } from "@/lib/sheet-utils";
import { slugToName } from "@/lib/slug";
import { longestStreak, currentStreak } from "@/lib/streaks";
import { UserCharts } from "@/app/components/UserCharts";

/** Median of values > 0. */
function medianActive(dailyCounts: number[]): number | null {
  const active = dailyCounts.filter((c) => c > 0).sort((a, b) => a - b);
  if (active.length === 0) return null;
  const mid = Math.floor(active.length / 2);
  return active.length % 2 === 1 ? active[mid]! : (active[mid - 1]! + active[mid]!) / 2;
}

/** Best 7-day sliding window sum and end index. */
function best7Day(dailyCounts: number[]): { sum: number; endIdx: number } {
  let bestSum = 0;
  let bestEnd = 0;
  for (let i = 6; i < dailyCounts.length; i++) {
    let sum = 0;
    for (let j = i - 6; j <= i; j++) sum += dailyCounts[j] ?? 0;
    if (sum > bestSum) {
      bestSum = sum;
      bestEnd = i;
    }
  }
  return { sum: bestSum, endIdx: bestEnd };
}

/** First and last date (ISO slice MM-DD) with count > 0. */
function firstLastActive(dates: string[], dailyCounts: number[]): { first: string | null; last: string | null } {
  let first: string | null = null;
  let last: string | null = null;
  for (let i = 0; i < dates.length; i++) {
    if ((dailyCounts[i] ?? 0) > 0) {
      if (first == null) first = dates[i]!.slice(5);
      last = dates[i]!.slice(5);
    }
  }
  return { first, last };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ name: string }>;
}): Promise<Metadata> {
  const { name: slug } = await params;
  const url = process.env.GOOGLE_SHEET_URL;
  if (!url) return { title: "User" };
  const data = await getSheetData(url);
  const userName = slugToName(slug, data.names);
  return { title: userName ? `${userName} · Group stats` : "User" };
}

export default async function UserPage({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const { name: slug } = await params;
  const url = process.env.GOOGLE_SHEET_URL;
  if (!url) notFound();
  const data = await getSheetData(url);
  const userName = slugToName(slug, data.names);
  if (!userName) notFound();
  const user = data.users.find((u) => u.name === userName)!;

  const dailyChartData = user.dates.map((d, i) => ({
    date: d.slice(5),
    daily: user.dailyCounts[i] ?? 0,
    cumulative: user.cumulativeByDay[i] ?? 0,
  }));

  const longest = longestStreak(user.dailyCounts);
  const current = currentStreak(user.dailyCounts);
  const activeDays = user.dailyCounts.filter((c) => c > 0).length;
  const restDays = user.dailyCounts.length - activeDays;
  const shareOfGroup = data.groupTotal > 0 ? (user.total / data.groupTotal) * 100 : 0;
  const rank = 1 + data.users.filter((u) => u.total > user.total).length;
  const median = medianActive(user.dailyCounts);
  const { sum: best7Sum, endIdx: best7End } = best7Day(user.dailyCounts);
  const best7Label =
    user.dates.length >= 7 && best7Sum > 0
      ? `${user.dates[best7End - 6]!.slice(5)} → ${user.dates[best7End]!.slice(5)}`
      : "—";
  const { first: firstActive, last: lastActive } = firstLastActive(user.dates, user.dailyCounts);

  // Latest day that achieved max (in case of ties)
  let bestDayDate: string | null = null;
  if (user.maxInDay > 0) {
    for (let i = user.dailyCounts.length - 1; i >= 0; i--) {
      if ((user.dailyCounts[i] ?? 0) === user.maxInDay) {
        bestDayDate = user.dates[i]!.slice(5);
        break;
      }
    }
  }

  return (
    <div className="min-h-screen pb-24">
      <header className="sticky top-0 z-10 border-b border-accent/20 bg-background/95 px-4 py-5 backdrop-blur sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-accent"
        >
          ← Back to group
        </Link>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-accent sm:text-3xl">
            {user.name}
          </h1>
          <span className="text-sm text-muted">Personal stats</span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-10 px-4 py-8 sm:px-6">
        {/* Primary metrics */}
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted">
            Key numbers
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-accent/15 bg-card p-4 shadow-sm">
              <p className="text-xs font-medium text-muted">Total</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-accent sm:text-3xl">{user.total}</p>
            </div>
            <div className="rounded-xl border border-accent/15 bg-card p-4 shadow-sm">
              <p className="text-xs font-medium text-muted">Best day</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-accent sm:text-3xl">{user.maxInDay}</p>
              {bestDayDate != null && (
                <p className="mt-0.5 text-xs text-muted">{bestDayDate}</p>
              )}
            </div>
            <div className="rounded-xl border border-accent/15 bg-card p-4 shadow-sm">
              <p className="text-xs font-medium text-muted">Avg per day (all days)</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-accent sm:text-3xl">{user.avgPerDay.toFixed(2)}</p>
            </div>
            <div className="rounded-xl border border-accent/15 bg-card p-4 shadow-sm">
              <p className="text-xs font-medium text-muted">Median (active days)</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-accent sm:text-3xl">
                {median != null ? median.toFixed(2) : "—"}
              </p>
            </div>
          </div>
        </section>

        {/* Streaks & activity */}
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted">
            Streaks & activity
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div className="rounded-xl border border-accent/15 bg-card p-4">
              <p className="text-xs font-medium text-muted">Longest streak</p>
              <p className="mt-1 text-xl font-bold text-foreground">{longest} days</p>
            </div>
            <div className="rounded-xl border border-accent/15 bg-card p-4">
              <p className="text-xs font-medium text-muted">Current streak</p>
              <p className="mt-1 text-xl font-bold text-foreground">{current} days</p>
            </div>
            <div className="rounded-xl border border-accent/15 bg-card p-4">
              <p className="text-xs font-medium text-muted">Days active</p>
              <p className="mt-1 text-xl font-bold text-foreground">{activeDays}</p>
            </div>
            <div className="rounded-xl border border-accent/15 bg-card p-4">
              <p className="text-xs font-medium text-muted">Avg when active</p>
              <p className="mt-1 text-xl font-bold text-foreground">
                {activeDays > 0 ? (user.total / activeDays).toFixed(2) : "—"}
              </p>
            </div>
            <div className="rounded-xl border border-accent/15 bg-card p-4">
              <p className="text-xs font-medium text-muted">Best 7-day window</p>
              <p className="mt-1 text-xl font-bold text-foreground">{best7Sum}</p>
              <p className="mt-0.5 text-xs text-muted">{best7Label}</p>
            </div>
            <div className="rounded-xl border border-accent/15 bg-card p-4">
              <p className="text-xs font-medium text-muted">First → last activity</p>
              <p className="mt-1 text-sm font-bold text-foreground">
                {firstActive && lastActive ? `${firstActive} → ${lastActive}` : "—"}
              </p>
            </div>
          </div>
        </section>

        {/* In the group */}
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted">
            In the group
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-accent/15 bg-card p-4">
              <p className="text-xs font-medium text-muted">Share of group total</p>
              <p className="mt-1 text-2xl font-bold text-accent">{shareOfGroup.toFixed(1)}%</p>
              <p className="mt-0.5 text-xs text-muted">of {data.groupTotal.toLocaleString()} total</p>
            </div>
            <div className="rounded-xl border border-accent/15 bg-card p-4">
              <p className="text-xs font-medium text-muted">Rank</p>
              <p className="mt-1 text-2xl font-bold text-accent">
                #{rank} of {data.users.length}
              </p>
            </div>
          </div>
        </section>

        {/* Charts */}
        <section>
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted">
            Charts
          </h2>
          <UserCharts data={dailyChartData} />
        </section>
      </main>
    </div>
  );
}
