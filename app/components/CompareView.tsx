"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";
import type { SheetData, SheetSeasonOption, UserStats } from "@/lib/types";
import { nameToSlug } from "@/lib/slug";
import { longestStreak, currentStreak } from "@/lib/streaks";
import { YearSelector } from "./YearSelector";

const COLORS = [
  "#c9a227",
  "#3b82f6",
  "#22c55e",
  "#ec4899",
  "#a78bfa",
  "#f59e0b",
  "#0ea5e9",
  "#b87333",
  "#8b5a2b",
  "#a67c52",
];

const tooltipStyle = {
  backgroundColor: "var(--card)",
  border: "1px solid var(--accent-light)",
  borderRadius: 8,
  fontSize: 12,
};

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-xl border border-accent/15 bg-background/60 p-3">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mt-1 text-xl font-black tabular-nums text-accent">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
    </div>
  );
}

export function CompareView({
  data,
  initialSlugs,
  seasons,
}: {
  data: SheetData;
  initialSlugs: string[];
  seasons: SheetSeasonOption[];
}) {
  const router = useRouter();
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(
    initialSlugs.length >= 2 ? initialSlugs : initialSlugs,
  );

  function toggleMember(slug: string) {
    setSelectedSlugs((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug];
      const params = new URLSearchParams({ year: data.year });
      if (next.length) params.set("members", next.join(","));
      router.replace(`/compare?${params.toString()}`, { scroll: false });
      return next;
    });
  }

  const selectedUsers: UserStats[] = selectedSlugs
    .map((slug) => data.users.find((u) => nameToSlug(u.name) === slug))
    .filter((u): u is UserStats => u !== undefined);

  // Build chart data aligned to all dates in the dataset
  const cumulChartData = data.dates.map((date, i) => {
    const point: Record<string, string | number> = { date: date.slice(5) };
    for (const u of selectedUsers) point[u.name] = u.cumulativeByDay[i] ?? 0;
    return point;
  });

  const dailyChartData = data.dates.map((date, i) => {
    const point: Record<string, string | number> = { date: date.slice(5) };
    for (const u of selectedUsers) point[u.name] = u.dailyCounts[i] ?? 0;
    return point;
  });

  return (
    <div className="min-h-screen pb-32">
      <header className="sticky top-0 z-10 border-b border-accent/20 bg-background/95 px-4 py-4 backdrop-blur sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <Link href={`/?year=${encodeURIComponent(data.year)}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-accent">
            ← Back to group
          </Link>
          <YearSelector seasons={seasons} selectedYear={data.year} />
        </div>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="text-2xl font-black tracking-tight text-accent">Compare</h1>
          {selectedUsers.length > 0 && (
            <span className="text-sm text-muted">{selectedUsers.map((u) => u.name).join(" vs ")}</span>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-6 sm:px-6">

        {/* Member selector */}
        <section>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted">
            👥 Select members to compare
          </h2>
          <div className="flex flex-wrap gap-2">
            {data.users.map((u) => {
              const slug = nameToSlug(u.name);
              const isSelected = selectedSlugs.includes(slug);
              const colorIdx = selectedSlugs.indexOf(slug);
              return (
                <button
                  key={u.name}
                  onClick={() => toggleMember(slug)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                    isSelected
                      ? "border-transparent text-white shadow-sm"
                      : "border-accent/20 bg-card text-muted hover:border-accent/50 hover:text-foreground"
                  }`}
                  style={isSelected ? { backgroundColor: COLORS[colorIdx % COLORS.length] } : {}}
                >
                  {isSelected && <span className="text-xs opacity-75">✓</span>}
                  {u.name}
                </button>
              );
            })}
          </div>
          {selectedSlugs.length === 1 && (
            <p className="mt-3 text-xs text-muted">Select at least one more member to compare.</p>
          )}
          {selectedSlugs.length === 0 && (
            <p className="mt-3 text-xs text-muted">Select two or more members above.</p>
          )}
        </section>

        {selectedUsers.length >= 2 && (
          <>
            {/* Stats comparison grid */}
            <section>
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted">
                📊 Head-to-head stats
              </h2>
              <div className="overflow-x-auto -mx-4 px-4">
                <div
                  className="grid gap-3 min-w-max"
                  style={{ gridTemplateColumns: `repeat(${selectedUsers.length}, minmax(180px, 1fr))` }}
                >
                  {selectedUsers.map((u, idx) => {
                    const daysWithActivity = u.dailyCounts.filter((c) => c > 0).length;
                    const consistency = u.dailyCounts.length > 0
                      ? Math.round((daysWithActivity / u.dailyCounts.length) * 100)
                      : 0;
                    const rank = 1 + data.users.filter((uu) => uu.total > u.total).length;
                    const longest = longestStreak(u.dailyCounts);
                    const current = currentStreak(u.dailyCounts);
                    return (
                      <div
                        key={u.name}
                        className="rounded-2xl border-2 bg-card p-4 space-y-2.5"
                        style={{ borderColor: COLORS[idx % COLORS.length] + "50" }}
                      >
                        <div className="flex items-center gap-2 pb-1 border-b border-accent/10">
                          <div
                            className="h-3 w-3 rounded-full shrink-0"
                            style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                          />
                          <Link
                            href={`/user/${nameToSlug(u.name)}?year=${encodeURIComponent(data.year)}`}
                            className="font-black text-foreground hover:text-accent transition truncate"
                          >
                            {u.name}
                          </Link>
                          <span className="ml-auto text-xs text-muted shrink-0">#{rank}</span>
                        </div>
                        <StatCard label="Total" value={u.total} sub="all-time deliverables" />
                        <StatCard label="Daily throughput" value={u.avgPerDay.toFixed(2)} sub="avg per day" />
                        <StatCard label="Personal Sgago Day" value={u.maxInDay} sub="peak output" />
                        <StatCard label="Consistency" value={`${consistency}%`} sub="days with output" />
                        <StatCard label="Current streak 🔥" value={`${current}d`} sub={current === longest ? "= personal best!" : `best: ${longest}d`} />
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Cumulative race */}
            <section>
              <h2 className="mb-1 text-base font-bold text-foreground">🏁 Cumulative race</h2>
              <p className="mb-3 text-xs text-muted">who&apos;s pulling ahead over time</p>
              <div className="h-64 rounded-2xl border border-accent/15 bg-card p-4 sm:h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={cumulChartData} margin={{ top: 5, right: 8, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="var(--muted)" tickLine={false} axisLine={false} interval="preserveStartEnd" />
                    <YAxis tick={{ fontSize: 10 }} stroke="var(--muted)" allowDecimals={false} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      labelFormatter={(l) => `Date: ${l}`}
                      formatter={(v: number | undefined, name?: string) => [v ?? 0, name ?? ""]}
                    />
                    <Legend
                      wrapperStyle={{ paddingTop: 8 }}
                      formatter={(value, entry) => (
                        <span style={{ color: entry.color, fontWeight: 600, fontSize: 12 }}>{value}</span>
                      )}
                    />
                    {selectedUsers.map((u, idx) => (
                      <Line
                        key={u.name}
                        type="monotone"
                        dataKey={u.name}
                        stroke={COLORS[idx % COLORS.length]}
                        strokeWidth={2.5}
                        dot={false}
                        activeDot={{ r: 4 }}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Daily comparison */}
            <section>
              <h2 className="mb-1 text-base font-bold text-foreground">📅 Daily output comparison</h2>
              <p className="mb-3 text-xs text-muted">side-by-side daily counts</p>
              <div className="h-64 rounded-2xl border border-accent/15 bg-card p-4 sm:h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyChartData} margin={{ top: 5, right: 8, left: -20, bottom: 5 }} barCategoryGap="20%" barGap={2}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="var(--muted)" tickLine={false} axisLine={false} interval="preserveStartEnd" />
                    <YAxis tick={{ fontSize: 10 }} stroke="var(--muted)" allowDecimals={false} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      labelFormatter={(l) => `Date: ${l}`}
                    />
                    <Legend
                      wrapperStyle={{ paddingTop: 8 }}
                      formatter={(value, entry) => (
                        <span style={{ color: entry.color, fontWeight: 600, fontSize: 12 }}>{value}</span>
                      )}
                    />
                    {selectedUsers.map((u, idx) => (
                      <Bar
                        key={u.name}
                        dataKey={u.name}
                        fill={COLORS[idx % COLORS.length]}
                        radius={[3, 3, 0, 0]}
                        maxBarSize={20}
                        opacity={0.85}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
