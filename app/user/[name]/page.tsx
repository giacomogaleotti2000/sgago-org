import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSheetData } from "@/lib/sheet-utils";
import { getSheetSeason, getSheetSeasonOptions } from "@/lib/sheet-config";
import { slugToName } from "@/lib/slug";
import { longestStreak, currentStreak } from "@/lib/streaks";
import { UserCharts } from "@/app/components/UserCharts";
import { YearSelector } from "@/app/components/YearSelector";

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

/** First date (ISO slice MM-DD) with count > 0. */
function firstLogDate(dates: string[], dailyCounts: number[]): string | null {
  for (let i = 0; i < dates.length; i++) {
    if ((dailyCounts[i] ?? 0) > 0) return dates[i]!.slice(5);
  }
  return null;
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ name: string }>;
  searchParams: Promise<{ year?: string }>;
}): Promise<Metadata> {
  const { name: slug } = await params;
  const { year } = await searchParams;
  const season = getSheetSeason(year);
  if (!season) return { title: "User" };
  const data = await getSheetData(season);
  const userName = slugToName(slug, data.names);
  return { title: userName ?? "User" };
}

export default async function UserPage({
  params,
  searchParams,
}: {
  params: Promise<{ name: string }>;
  searchParams: Promise<{ year?: string }>;
}) {
  const { name: slug } = await params;
  const { year } = await searchParams;
  const season = getSheetSeason(year);
  if (!season) notFound();
  const data = await getSheetData(season);
  const userName = slugToName(slug, data.names);
  if (!userName) notFound();
  const user = data.users.find((u) => u.name === userName)!;

  const dailyChartData = user.dates.map((d, i) => ({
    date: d.slice(5),
    fullDate: d,
    daily: user.dailyCounts[i] ?? 0,
    cumulative: user.cumulativeByDay[i] ?? 0,
  }));

  const longest = longestStreak(user.dailyCounts);
  const current = currentStreak(user.dailyCounts);
  const isOnPersonalBest = current > 0 && current === longest;

  const daysWithActivity = user.dailyCounts.filter((c) => c > 0).length;
  const totalDays = user.dailyCounts.length;
  const consistencyPct = totalDays > 0 ? (daysWithActivity / totalDays) * 100 : 0;

  const shareOfGroup = data.groupTotal > 0 ? (user.total / data.groupTotal) * 100 : 0;
  const rank = 1 + data.users.filter((u) => u.total > user.total).length;
  const { sum: best7Sum, endIdx: best7End } = best7Day(user.dailyCounts);
  const best7Label =
    user.dates.length >= 7 && best7Sum > 0
      ? `${user.dates[best7End - 6]!.slice(5)} → ${user.dates[best7End]!.slice(5)}`
      : "—";
  const firstLog = firstLogDate(user.dates, user.dailyCounts);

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
      <header className="sticky top-0 z-10 border-b border-accent/20 bg-background/95 px-4 py-4 backdrop-blur sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href={`/?year=${encodeURIComponent(data.year)}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-accent"
          >
            ← Back to group
          </Link>
          <YearSelector seasons={getSheetSeasonOptions()} selectedYear={data.year} />
        </div>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="text-2xl font-black tracking-tight text-accent sm:text-3xl">
            {user.name}
          </h1>
          <span className="text-sm text-muted">personal stats</span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-6 sm:px-6">

        {/* Key numbers */}
        <section>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted">
            📊 Key numbers
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-accent/15 bg-card p-4 shadow-sm">
              <p className="text-xs font-medium text-muted">Total</p>
              <p className="mt-1 text-3xl font-black tabular-nums text-accent">{user.total}</p>
              <p className="mt-0.5 text-xs text-muted">deliverables</p>
            </div>
            <div className="rounded-xl border border-accent/15 bg-card p-4 shadow-sm">
              <p className="text-xs font-medium text-muted">Personal Sgago Day</p>
              <p className="mt-1 text-3xl font-black tabular-nums text-accent">{user.maxInDay}</p>
              {bestDayDate != null && (
                <p className="mt-0.5 text-xs text-muted">{bestDayDate}</p>
              )}
              <p className="mt-0.5 text-xs text-muted">peak output</p>
            </div>
            <div className="rounded-xl border border-accent/15 bg-card p-4 shadow-sm">
              <p className="text-xs font-medium text-muted">Daily throughput</p>
              <p className="mt-1 text-3xl font-black tabular-nums text-accent">{user.avgPerDay.toFixed(2)}</p>
              <p className="mt-0.5 text-xs text-muted">avg / day</p>
            </div>
            <div className="rounded-xl border border-accent/15 bg-card p-4 shadow-sm">
              <p className="text-xs font-medium text-muted">Consistency</p>
              <p className="mt-1 text-3xl font-black tabular-nums text-accent">{consistencyPct.toFixed(0)}%</p>
              <p className="mt-0.5 text-xs text-muted">days on delivery</p>
            </div>
          </div>
        </section>

        {/* Sgago Streak — hero section */}
        <section>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted">
            🔥 Sgago Streak
          </h2>
          {isOnPersonalBest && (
            <div className="mb-3 rounded-lg border border-amber-400/40 bg-amber-50/80 px-4 py-2.5 text-sm font-semibold text-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
              🚀 Personal best in progress — don&apos;t break it now!
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Current streak */}
            <div className="streak-card-current relative overflow-hidden rounded-2xl border border-accent/20 bg-card p-6 shadow-sm">
              <div className="absolute right-4 top-3 text-4xl opacity-20 select-none">🔥</div>
              <p className="text-xs font-semibold uppercase tracking-widest text-muted">Current run</p>
              <p className="mt-2 text-7xl font-black tabular-nums leading-none text-accent sm:text-8xl">
                {current}
              </p>
              <p className="mt-2 text-sm font-medium text-muted">
                {current === 0
                  ? "no active run — time to flush that shame"
                  : current === 1
                  ? "day running — keep going"
                  : "consecutive days"}
              </p>
            </div>
            {/* Personal best */}
            <div className="streak-card-best relative overflow-hidden rounded-2xl border border-accent/20 bg-card p-6 shadow-sm">
              <div className="absolute right-4 top-3 text-4xl opacity-20 select-none">🏆</div>
              <p className="text-xs font-semibold uppercase tracking-widest text-muted">Personal best</p>
              <p className="mt-2 text-7xl font-black tabular-nums leading-none text-accent sm:text-8xl">
                {longest}
              </p>
              <p className="mt-2 text-sm font-medium text-muted">
                {longest === 0 ? "no streak yet" : "days all-time record"}
              </p>
            </div>
          </div>
        </section>

        {/* Season highlights */}
        <section>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted">
            ✨ Season highlights
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-accent/15 bg-card p-4">
              <p className="text-xs font-medium text-muted">Best 7-day sprint</p>
              <p className="mt-1 text-2xl font-bold text-foreground">{best7Sum}</p>
              <p className="mt-0.5 text-xs text-muted">{best7Label}</p>
            </div>
            <div className="rounded-xl border border-accent/15 bg-card p-4">
              <p className="text-xs font-medium text-muted">First log</p>
              <p className="mt-1 text-2xl font-bold text-foreground">{firstLog ?? "—"}</p>
              <p className="mt-0.5 text-xs text-muted">first delivery recorded</p>
            </div>
            <div className="rounded-xl border border-accent/15 bg-card p-4">
              <p className="text-xs font-medium text-muted">Days logged</p>
              <p className="mt-1 text-2xl font-bold text-foreground">{totalDays}</p>
              <p className="mt-0.5 text-xs text-muted">{daysWithActivity} with output</p>
            </div>
          </div>
        </section>

        {/* In the group */}
        <section>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted">
            👥 In the group
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-accent/15 bg-card p-4">
              <p className="text-xs font-medium text-muted">Group share</p>
              <p className="mt-1 text-2xl font-bold text-accent">{shareOfGroup.toFixed(1)}%</p>
              <p className="mt-0.5 text-xs text-muted">of {data.groupTotal.toLocaleString()} total</p>
            </div>
            <div className="rounded-xl border border-accent/15 bg-card p-4">
              <p className="text-xs font-medium text-muted">Rank</p>
              <p className="mt-1 text-2xl font-bold text-accent">
                #{rank} of {data.users.length}
              </p>
              <p className="mt-0.5 text-xs text-muted">
                {rank === 1 ? "👑 top of the porcelain throne" : rank === data.users.length ? "keep flushing" : "keep pushing"}
              </p>
            </div>
          </div>
        </section>

        {/* Charts */}
        <section>
          <h2 className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted">
            📈 Charts
          </h2>
          <UserCharts data={dailyChartData} />
        </section>
      </main>
    </div>
  );
}
