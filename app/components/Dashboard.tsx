"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
  LabelList,
  AreaChart,
  Area,
  ReferenceLine,
  LineChart,
  Line,
} from "recharts";
import type { SheetData, SheetSeasonOption } from "@/lib/types";
import { nameToSlug } from "@/lib/slug";
import { currentStreak } from "@/lib/streaks";
import { AutoRefresh } from "./AutoRefresh";
import { YearSelector } from "./YearSelector";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Custom bar shape: thickness scales with value (higher % = thicker bar). */
function ShareBarShape(props: {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  payload?: { pct?: number };
  fill?: string;
}) {
  const { x = 0, y = 0, width = 0, height = 0, payload, fill } = props;
  const pct = payload?.pct ?? 0;
  const scale = 0.5 + 0.5 * Math.min(100, Math.max(0, pct)) / 100;
  const barHeight = height * scale;
  const barY = y + (height - barHeight) / 2;
  return (
    <rect x={x} y={barY} width={width} height={barHeight} fill={fill} rx={4} ry={4} />
  );
}

const PIE_COLORS = [
  "#8b5a2b",
  "#a67c52",
  "#6b4423",
  "#c9a227",
  "#b87333",
  "#22c55e",
  "#4ade80",
  "#3b82f6",
  "#a78bfa",
  "#ec4899",
];

function RankBadge({ rank }: { rank: number }) {
  const style =
    rank === 1
      ? "bg-rank-gold text-black"
      : rank === 2
        ? "bg-rank-silver text-black"
        : rank === 3
          ? "bg-rank-bronze text-white"
          : "bg-muted/30 text-foreground";
  return (
    <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${style}`}>
      {rank}
    </span>
  );
}

function StreakPill({ streak }: { streak: number }) {
  if (streak === 0) return null;
  return (
    <span className="inline-flex items-center gap-0.5 rounded-full bg-accent/10 px-2 py-0.5 text-xs font-semibold text-accent">
      🔥 {streak}d
    </span>
  );
}

const tooltipStyle = {
  backgroundColor: "var(--card)",
  border: "1px solid var(--accent-light)",
  borderRadius: 8,
  fontSize: 12,
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Format a MM-DD string into a readable label like "Jan 15". */
function fmtDate(mmdd: string): string {
  const [m, d] = mmdd.split("-");
  return `${MONTHS[Number(m) - 1] ?? "?"} ${Number(d)}`;
}

/** Format a YYYY-MM string into a readable label like "Jan 2026". */
function fmtMonth(yyyymm: string): string {
  const [y, m] = yyyymm.split("-");
  return `${MONTHS[Number(m) - 1] ?? "?"} ${y}`;
}

type Preset = "7d" | "30d" | "all";

function hrefForYear(path: string, year: string): string {
  return `${path}?year=${encodeURIComponent(year)}`;
}

function filterSheetData(data: SheetData, preset: Preset): SheetData {
  if (preset === "all") return data;
  const daysBack = preset === "7d" ? 7 : 30;
  const sliceFrom = Math.max(0, data.dates.length - daysBack);
  const filteredDates = data.dates.slice(sliceFrom);
  const filteredUsers = data.users.map((u) => {
    const dailyCounts = u.dailyCounts.slice(sliceFrom);
    const cumulativeByDay = u.cumulativeByDay.slice(sliceFrom);
    const total = dailyCounts.reduce((s, c) => s + c, 0);
    const avgPerDay = filteredDates.length > 0 ? total / filteredDates.length : 0;
    const maxInDay = dailyCounts.length > 0 ? Math.max(0, ...dailyCounts) : 0;
    return { ...u, dailyCounts, cumulativeByDay, dates: filteredDates, total, avgPerDay, maxInDay };
  });
  const groupTotal = filteredUsers.reduce((s, u) => s + u.total, 0);
  return { ...data, dates: filteredDates, users: filteredUsers, groupTotal };
}

export function Dashboard({
  data,
  seasons,
}: {
  data: SheetData;
  seasons: SheetSeasonOption[];
}) {
  const router = useRouter();
  const [preset, setPreset] = useState<Preset>("all");
  const [compareSet, setCompareSet] = useState<Set<string>>(new Set());

  function toggleCompare(name: string) {
    setCompareSet((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name); else next.add(name);
      return next;
    });
  }

  // All-time data for hall of fame + leaderboard (never filtered)
  const sorted = [...data.users].sort((a, b) => b.total - a.total);

  // Filtered data drives all trend charts
  const fd = filterSheetData(data, preset);

  const groupDaily = fd.dates.map((date, i) => {
    const total = fd.users.reduce((s, u) => s + (u.dailyCounts[i] ?? 0), 0);
    return { date: date.slice(5), total, fullDate: date };
  });

  // Sgago stock: day-over-day change in daily group count
  const sgagoStock = groupDaily
    .map((d, i) => {
      const prev = i > 0 ? groupDaily[i - 1]!.total : 0;
      const delta = d.total - prev;
      return { date: d.date, delta, total: d.total };
    })
    .filter((_, i) => i > 0);

  // Sgago Day: highest single-day group total — latest if ties
  let sgagoDayTotal = 0;
  let sgagoDayDate = "";
  for (const d of groupDaily) {
    if (d.total >= sgagoDayTotal) {
      sgagoDayTotal = d.total;
      sgagoDayDate = d.date;
    }
  }
  // Day MVP
  let mvpDayName = "";
  if (sgagoDayTotal > 0) {
    const dayIdx = groupDaily.findIndex((d) => d.date === sgagoDayDate);
    if (dayIdx >= 0) {
      let maxOnDay = 0;
      for (const u of data.users) {
        const cnt = u.dailyCounts[dayIdx] ?? 0;
        if (cnt > maxOnDay) { maxOnDay = cnt; mvpDayName = u.name; }
      }
    }
  }

  // Sgago Month: best calendar month — latest if ties
  const monthTotals = new Map<string, number>();
  for (let i = 0; i < data.dates.length; i++) {
    const month = data.dates[i]!.slice(0, 7); // YYYY-MM
    const dayTotal = data.users.reduce((s, u) => s + (u.dailyCounts[i] ?? 0), 0);
    monthTotals.set(month, (monthTotals.get(month) ?? 0) + dayTotal);
  }
  let sgagoMonthTotal = 0;
  let sgagoMonthKey = "";
  for (const [month, total] of monthTotals) {
    if (total >= sgagoMonthTotal) { sgagoMonthTotal = total; sgagoMonthKey = month; }
  }
  // Month MVP
  let mvpMonthName = "";
  if (sgagoMonthTotal > 0) {
    let maxMonthContrib = 0;
    for (const u of data.users) {
      let sum = 0;
      for (let i = 0; i < data.dates.length; i++) {
        if (data.dates[i]!.slice(0, 7) === sgagoMonthKey) sum += u.dailyCounts[i] ?? 0;
      }
      if (sum > maxMonthContrib) { maxMonthContrib = sum; mvpMonthName = u.name; }
    }
  }

  const fdSorted = [...fd.users].sort((a, b) => b.total - a.total);

  const shareData = fdSorted.map((u) => ({
    name: u.name,
    value: u.total,
    pct: fd.groupTotal > 0 ? (u.total / fd.groupTotal) * 100 : 0,
  }));
  const shareBarHeight = Math.max(220, shareData.length * 36);

  const dowCounts = [0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < fd.dates.length; i++) {
    const d = new Date(fd.dates[i]!);
    const dow = (d.getDay() + 6) % 7;
    const dayTotal = fd.users.reduce((s, u) => s + (u.dailyCounts[i] ?? 0), 0);
    dowCounts[dow] += dayTotal;
  }
  const dowData = WEEKDAYS.map((label, i) => ({ day: label, count: dowCounts[i] }));
  const dowBestIdx = dowData.reduce((best, d, i) => (d.count > dowData[best]!.count ? i : best), 0);
  const dowWorstIdx = dowData.reduce(
    (worst, d, i) => (d.count < dowData[worst]!.count ? i : worst),
    0,
  );

  const groupOutputHistogramMap = new Map<number, number>();
  for (const d of groupDaily) {
    groupOutputHistogramMap.set(d.total, (groupOutputHistogramMap.get(d.total) ?? 0) + 1);
  }
  const groupOutputHistogram = Array.from(groupOutputHistogramMap.entries())
    .map(([value, days]) => ({ value, days }))
    .sort((a, b) => a.value - b.value);

  // Sgago Week: best 7-day sliding window — latest if ties (use >= to prefer the most recent)
  let best7DaySum = 0;
  let best7DayEndIdx = 0;
  for (let i = 6; i < groupDaily.length; i++) {
    let sum = 0;
    for (let j = i - 6; j <= i; j++) sum += groupDaily[j]!.total;
    if (sum >= best7DaySum) {
      best7DaySum = sum;
      best7DayEndIdx = i;
    }
  }
  const sgagoWeekStart = groupDaily.length >= 7 ? groupDaily[best7DayEndIdx - 6]!.date : null;
  const sgagoWeekEnd = groupDaily.length >= 7 ? groupDaily[best7DayEndIdx]!.date : null;
  let mvpBestWeek = "";
  if (groupDaily.length >= 7 && best7DaySum > 0) {
    let maxContrib = 0;
    for (const u of data.users) {
      let sum = 0;
      for (let j = best7DayEndIdx - 6; j <= best7DayEndIdx; j++)
        sum += u.dailyCounts[j] ?? 0;
      if (sum > maxContrib) {
        maxContrib = sum;
        mvpBestWeek = u.name;
      }
    }
  }

  return (
    <div className="min-h-screen pb-24">
      <header className="sticky top-0 z-10 border-b border-accent/20 bg-background/95 px-4 py-3 backdrop-blur sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-black tracking-tight text-accent sm:text-2xl">
              Sgago Sito
            </h1>
            <div className="mt-0.5 flex items-center gap-3">
              <p className="text-sm text-muted">
                <span className="font-semibold text-foreground">{data.groupTotal.toLocaleString()}</span>
                {" "}total · {data.users.length} members
              </p>
              <AutoRefresh />
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <YearSelector seasons={seasons} selectedYear={data.year} />
            <Link
              href={hrefForYear("/leaderboard", data.year)}
              className="rounded-xl border border-accent/20 bg-card px-3 py-2 text-sm font-semibold text-accent transition hover:bg-accent/10"
            >
              🏆 Race
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-8 px-4 py-6 sm:px-6">

        {/* Hall of fame — Sgago Day / Week / Month */}
        {(sgagoDayTotal > 0 || best7DaySum > 0 || sgagoMonthTotal > 0) && (
          <section>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted">
              🏛️ Hall of fame
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

              {/* Sgago Day */}
              {sgagoDayTotal > 0 && (
                <div className="relative overflow-hidden rounded-2xl border border-accent/20 bg-card p-5 shadow-sm">
                  <div className="absolute right-3 top-2 text-3xl opacity-10 select-none">🚽</div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-muted">Sgago Day</p>
                  <p className="mt-2 text-sm font-semibold text-foreground">{fmtDate(sgagoDayDate)}</p>
                  <p className="mt-1 text-4xl font-black tabular-nums leading-none text-accent">
                    {sgagoDayTotal}
                  </p>
                  <p className="mt-1 text-xs text-muted">record single-day output</p>
                  {mvpDayName && (
                    <>
                      <div className="my-3 border-t border-accent/10" />
                      <p className="text-xs font-semibold uppercase tracking-widest text-muted">💩 Day MVP</p>
                      <p className="mt-1 text-lg font-black text-accent">{mvpDayName}</p>
                    </>
                  )}
                </div>
              )}

              {/* Sgago Week */}
              {best7DaySum > 0 && sgagoWeekStart && sgagoWeekEnd && (
                <div className="relative overflow-hidden rounded-2xl border border-accent/20 bg-card p-5 shadow-sm">
                  <div className="absolute right-3 top-2 text-3xl opacity-10 select-none">📅</div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-muted">Sgago Week</p>
                  <p className="mt-2 text-sm font-semibold text-foreground">
                    {fmtDate(sgagoWeekStart)} → {fmtDate(sgagoWeekEnd)}
                  </p>
                  <p className="mt-1 text-4xl font-black tabular-nums leading-none text-accent">
                    {best7DaySum}
                  </p>
                  <p className="mt-1 text-xs text-muted">record 7-day sprint</p>
                  {mvpBestWeek && (
                    <>
                      <div className="my-3 border-t border-accent/10" />
                      <p className="text-xs font-semibold uppercase tracking-widest text-muted">👑 Week MVP</p>
                      <p className="mt-1 text-lg font-black text-accent">{mvpBestWeek}</p>
                    </>
                  )}
                </div>
              )}

              {/* Sgago Month */}
              {sgagoMonthTotal > 0 && (
                <div className="relative overflow-hidden rounded-2xl border border-accent/20 bg-card p-5 shadow-sm">
                  <div className="absolute right-3 top-2 text-3xl opacity-10 select-none">🗓️</div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-muted">Sgago Month</p>
                  <p className="mt-2 text-sm font-semibold text-foreground">{fmtMonth(sgagoMonthKey)}</p>
                  <p className="mt-1 text-4xl font-black tabular-nums leading-none text-accent">
                    {sgagoMonthTotal}
                  </p>
                  <p className="mt-1 text-xs text-muted">record calendar month</p>
                  {mvpMonthName && (
                    <>
                      <div className="my-3 border-t border-accent/10" />
                      <p className="text-xs font-semibold uppercase tracking-widest text-muted">🎖️ Month MVP</p>
                      <p className="mt-1 text-lg font-black text-accent">{mvpMonthName}</p>
                    </>
                  )}
                </div>
              )}

            </div>
          </section>
        )}

        {/* Leaderboard */}
        <section className="overflow-hidden rounded-2xl border border-accent/15 bg-card shadow-sm">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-accent/10 px-4 py-3 sm:px-5">
            <span className="text-xs font-semibold uppercase tracking-widest text-muted">🏅 Scoreboard</span>
            <Link
              href={hrefForYear("/leaderboard", data.year)}
              className="text-xs font-semibold text-accent transition hover:opacity-70"
            >
              See the race →
            </Link>
          </div>

          {sorted.map((u, i) => {
            const maxTotal = sorted[0]?.total ?? 1;
            const pct = maxTotal > 0 ? (u.total / maxTotal) * 100 : 0;
            const color = PIE_COLORS[i % PIE_COLORS.length]!;
            const icon = (["🥇", "🥈", "🥉", "💩", "😤", "🥴", "😩", "💀", "🤡", "👻", "🚽", "🧻"] as const)[i] ?? "🪣";
            return (
              <Link
                key={u.name}
                href={hrefForYear(`/user/${nameToSlug(u.name)}`, data.year)}
                className={`block px-4 py-3 transition hover:bg-accent/5 sm:px-5 sm:py-3.5 ${i > 0 ? "border-t border-accent/10" : ""}`}
              >
                {/* Name row */}
                <div className="flex items-center gap-2.5">
                  <span className="shrink-0 text-lg">{icon}</span>
                  <RankBadge rank={i + 1} />
                  <span className="min-w-0 flex-1 truncate font-bold text-foreground sm:text-lg">
                    {u.name}
                  </span>
                  <StreakPill streak={currentStreak(u.dailyCounts)} />
                  <span
                    className="shrink-0 text-xl font-black tabular-nums sm:text-2xl"
                    style={{ color }}
                  >
                    {u.total.toLocaleString()}
                  </span>
                </div>
                {/* Progress bar */}
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-accent/10">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: color }}
                  />
                </div>
              </Link>
            );
          })}
        </section>

        {/* Trend period filter */}
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted">📉 Trends</h2>
          <div className="flex gap-1.5">
            {(["7d", "30d", "all"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPreset(p)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  preset === p
                    ? "bg-accent text-white"
                    : "bg-card border border-accent/20 text-muted hover:text-accent"
                }`}
              >
                {p === "7d" ? "7 days" : p === "30d" ? "30 days" : "All time"}
              </button>
            ))}
          </div>
        </div>

        {/* Group daily trend — area chart */}
        {groupDaily.length > 0 && (
          <section>
            <h2 className="mb-1 text-base font-bold text-foreground">Daily group activity</h2>
            <p className="mb-3 text-xs text-muted">Daily Sgago Activity.</p>
            <div className="h-52 rounded-2xl border border-accent/15 bg-card p-3 sm:h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={groupDaily} margin={{ top: 5, right: 8, left: -20, bottom: 5 }}>
                  <defs>
                    <linearGradient id="groupGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--chart-fill)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="var(--chart-fill)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="var(--muted)" tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 10 }} stroke="var(--muted)" allowDecimals={false} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value: number | undefined) => [value ?? 0, "Group total"]}
                    labelFormatter={(label) => `Day: ${label}`}
                  />
                  <Area
                    type="monotone"
                    dataKey="total"
                    stroke="var(--chart-fill)"
                    strokeWidth={2.5}
                    fill="url(#groupGrad)"
                    dot={false}
                    name="Group total"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        {/* Sgago Stock */}
        {sgagoStock.length > 0 && (
          <section>
            <h2 className="mb-1 text-base font-bold text-foreground">Sgago Stock</h2>
            <p className="mb-3 text-xs text-muted">
            The sgago stock is the daily derivative of the group total shits number. When the value is high or low, it mirrors an high volatility that reflects an intrisic inability to deliver shits consistently. Is this bad? Up to you to decide.
            </p>
            <div className="h-52 rounded-2xl border border-accent/15 bg-card p-3 sm:h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sgagoStock} margin={{ top: 5, right: 8, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="var(--muted)" tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 10 }} stroke="var(--muted)" allowDecimals={false} tickLine={false} axisLine={false} />
                  <ReferenceLine y={0} stroke="var(--muted)" strokeDasharray="4 4" />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value: number | undefined) => [value ?? 0, "Δ daily"]}
                    labelFormatter={(l: unknown) => `Day: ${String(l ?? "")}`}
                  />
                  <Line
                    type="monotone"
                    dataKey="delta"
                    stroke="var(--chart-fill)"
                    strokeWidth={2}
                    dot={(props: { cx?: number; cy?: number; payload?: { delta?: number } }) => {
                      const cx = props.cx ?? 0;
                      const cy = props.cy ?? 0;
                      const delta = props.payload?.delta ?? 0;
                      return (
                        <circle
                          key={`dot-${cx}-${cy}`}
                          cx={cx}
                          cy={cy}
                          r={3}
                          fill={delta >= 0 ? "#22c55e" : "#ef4444"}
                          strokeWidth={0}
                        />
                      );
                    }}
                    name="Δ daily"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        {/* Share of total + Day of week */}
        <div className="grid gap-8 lg:grid-cols-2">
          {shareData.length > 0 && (
            <section>
              <h2 className="mb-1 text-base font-bold text-foreground">Share of Total</h2>
              <p className="mb-3 text-xs text-muted">each member&apos;s contribution to the group</p>
              <div className="rounded-2xl border border-accent/15 bg-card p-3" style={{ height: shareBarHeight }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={shareData}
                    layout="vertical"
                    margin={{ top: 5, right: 56, left: 80, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" horizontal={false} />
                    <XAxis
                      type="number"
                      domain={[0, 100]}
                      tick={{ fontSize: 10 }}
                      stroke="var(--muted)"
                      tickFormatter={(v) => `${v}%`}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={76}
                      tick={{ fontSize: 11 }}
                      stroke="var(--muted)"
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value: number | undefined, name?: string, props?: { payload?: { pct?: number } }) => [
                        `${Number(value ?? 0).toLocaleString()} (${props?.payload?.pct?.toFixed(1) ?? "0"}%)`,
                        name ?? "",
                      ]}
                      labelFormatter={() => ""}
                    />
                    <Bar dataKey="pct" name="Share" maxBarSize={32} shape={<ShareBarShape />}>
                      <LabelList
                        dataKey="pct"
                        position="right"
                        formatter={(v: unknown) => `${Number(v ?? 0).toFixed(1)}%`}
                        style={{ fill: "var(--foreground)", fontSize: 12, fontWeight: 600 }}
                      />
                      {shareData.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}

          {dowData.some((d) => d.count > 0) && (
            <section>
              <h2 className="mb-1 text-base font-bold text-foreground">By Day of Week</h2>
              <p className="mb-3 text-xs text-muted">
                <span style={{ color: "var(--scoreboard-separator)" }}>■</span> peak day {"  "}
                <span className="text-muted">■</span> worst day
              </p>
              <div className="h-52 rounded-2xl border border-accent/15 bg-card p-3 sm:h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dowData} margin={{ top: 22, right: 8, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 10 }} stroke="var(--muted)" tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 10 }} stroke="var(--muted)" allowDecimals={false} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" radius={[5, 5, 0, 0]} maxBarSize={40}>
                      <LabelList
                        dataKey="count"
                        position="top"
                        style={{ fill: "var(--foreground)", fontSize: 11, fontWeight: 600 }}
                      />
                      {dowData.map((_, i) => (
                        <Cell
                          key={i}
                          fill={
                            i === dowBestIdx
                              ? "var(--scoreboard-separator)"
                              : i === dowWorstIdx
                                ? "var(--muted)"
                                : "var(--chart-fill)"
                          }
                          opacity={i === dowBestIdx || i === dowWorstIdx ? 1 : 0.75}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}
        </div>

        {groupOutputHistogram.length > 1 && (
          <section>
            <h2 className="mb-1 text-base font-bold text-foreground">Output Distribution</h2>
            <p className="mb-3 text-xs text-muted">
              distribution of total group poops per day
            </p>
            <div className="h-56 rounded-2xl border border-accent/15 bg-card p-3 sm:h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={groupOutputHistogram}
                  margin={{ top: 18, right: 8, left: -20, bottom: 5 }}
                  barCategoryGap="15%"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis
                    dataKey="value"
                    tick={{ fontSize: 10 }}
                    stroke="var(--muted)"
                    tickLine={false}
                    axisLine={false}
                    interval="preserveStartEnd"
                    label={{ value: "daily group total", position: "insideBottom", offset: -2, style: { fontSize: 10, fill: "var(--muted)" } }}
                  />
                  <YAxis
                    tick={{ fontSize: 10 }}
                    stroke="var(--muted)"
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value: number | undefined) => [value ?? 0, "days"]}
                    labelFormatter={(label: unknown) => `Group total: ${String(label ?? "")}`}
                  />
                  <Bar dataKey="days" fill="var(--chart-fill)" radius={[5, 5, 0, 0]} maxBarSize={36}>
                    <LabelList
                      dataKey="days"
                      position="top"
                      style={{ fill: "var(--foreground)", fontSize: 10, fontWeight: 700 }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}


        {/* Member profiles + compare selection */}
        <section>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-foreground">Member Profiles</h2>
            <span className="text-xs text-muted">tap + to compare</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {data.users.map((u) => {
              const todayDow = (new Date().getDay() + 6) % 7;
              let sameWeekdayTotal = 0;
              let sameWeekdayActive = 0;
              for (let i = 0; i < u.dates.length; i++) {
                const dow = (new Date(u.dates[i]!).getDay() + 6) % 7;
                if (dow !== todayDow) continue;
                sameWeekdayTotal++;
                if ((u.dailyCounts[i] ?? 0) > 0) sameWeekdayActive++;
              }
              const totalDays = u.dailyCounts.length;
              const activeDays = u.dailyCounts.filter((c) => c > 0).length;
              const pToday =
                sameWeekdayTotal > 0
                  ? sameWeekdayActive / sameWeekdayTotal
                  : totalDays > 0
                    ? activeDays / totalDays
                    : 0;
              const streak = currentStreak(u.dailyCounts);
              const rank = 1 + data.users.filter((uu) => uu.total > u.total).length;
              const inCompare = compareSet.has(u.name);
              return (
                <div key={u.name} className="relative">
                  <Link
                    href={hrefForYear(`/user/${nameToSlug(u.name)}`, data.year)}
                    className={`card-hover block rounded-2xl border bg-card p-4 pr-12 transition ${
                      inCompare ? "border-accent/50 ring-1 ring-accent/30" : "border-accent/15"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-foreground">{u.name}</p>
                      <div className="flex items-center gap-1.5">
                        {streak > 0 && <StreakPill streak={streak} />}
                        <span className="text-xs font-semibold text-muted">#{rank}</span>
                      </div>
                    </div>
                    <div className="mt-2 flex gap-4 text-sm">
                      <span>
                        <span className="text-xs text-muted">Total</span>{" "}
                        <span className="font-bold text-accent">{u.total}</span>
                      </span>
                      <span>
                        <span className="text-xs text-muted">Avg</span>{" "}
                        <span className="font-semibold text-foreground">{u.avgPerDay.toFixed(2)}</span>
                      </span>
                      <span>
                        <span className="text-xs text-muted">Max</span>{" "}
                        <span className="font-semibold text-foreground">{u.maxInDay}</span>
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-muted">
                      P(💩 today) = <span className="font-mono font-semibold text-foreground">{pToday.toFixed(2)}</span>
                      {sameWeekdayTotal > 0 ? " · weekday-adjusted" : ""}
                    </p>
                  </Link>
                  {/* Compare toggle */}
                  <button
                    onClick={() => toggleCompare(u.name)}
                    className={`absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-lg border text-sm font-bold transition ${
                      inCompare
                        ? "border-accent bg-accent text-white"
                        : "border-accent/30 bg-card text-muted hover:border-accent hover:text-accent"
                    }`}
                    aria-label={inCompare ? `Remove ${u.name} from comparison` : `Add ${u.name} to comparison`}
                  >
                    {inCompare ? "✓" : "+"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Floating compare bar */}
      {compareSet.size >= 2 && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 px-4">
          <div className="flex items-center gap-3 rounded-2xl border border-accent/30 bg-card/95 px-5 py-3 shadow-2xl backdrop-blur">
            <span className="text-sm font-medium text-foreground">
              {compareSet.size} members selected
            </span>
            <button
              onClick={() => {
                const slugs = [...compareSet].map(nameToSlug).join(",");
                const params = new URLSearchParams({ year: data.year, members: slugs });
                router.push(`/compare?${params.toString()}`);
              }}
              className="rounded-xl bg-accent px-4 py-1.5 text-sm font-bold text-white transition hover:opacity-90"
            >
              Compare →
            </button>
            <button
              onClick={() => setCompareSet(new Set())}
              className="text-xs text-muted hover:text-foreground"
            >
              clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
