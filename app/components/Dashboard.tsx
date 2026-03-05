"use client";

import Link from "next/link";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  Cell,
  LabelList,
} from "recharts";
import type { SheetData, UserStats } from "@/lib/types";
import { nameToSlug } from "@/lib/slug";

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
  // Bar height from 50% to 100% of band, scaled by pct (0–100)
  const scale = 0.5 + 0.5 * Math.min(100, Math.max(0, pct)) / 100;
  const barHeight = height * scale;
  const barY = y + (height - barHeight) / 2;
  return (
    <rect
      x={x}
      y={barY}
      width={width}
      height={barHeight}
      fill={fill}
      rx={4}
      ry={4}
    />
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
    <span
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${style}`}
    >
      {rank}
    </span>
  );
}

export function Dashboard({ data }: { data: SheetData }) {
  const sorted = [...data.users].sort((a, b) => b.total - a.total);
  const groupDaily = data.dates.map((date, i) => {
    const total = data.users.reduce((s, u) => s + (u.dailyCounts[i] ?? 0), 0);
    return { date: date.slice(5), total, fullDate: date };
  });

  // Sgago stock: day-over-day change in daily group count (derivative)
  const sgagoStock = groupDaily.map((d, i) => {
    const prev = i > 0 ? groupDaily[i - 1].total : 0;
    const delta = d.total - prev;
    return { date: d.date, delta, total: d.total };
  }).filter((_, i) => i > 0); // skip first day for delta

  const barData = sorted.map((u) => ({ name: u.name, total: u.total }));

  // Share of total (horizontal bar by %)
  const shareData = sorted.map((u) => ({
    name: u.name,
    value: u.total,
    pct: data.groupTotal > 0 ? (u.total / data.groupTotal) * 100 : 0,
  }));
  const shareBarHeight = Math.max(220, shareData.length * 28);

  // Day-of-week: which weekdays are busiest (group)
  const dowCounts = [0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < data.dates.length; i++) {
    const d = new Date(data.dates[i]);
    const dow = (d.getDay() + 6) % 7; // Mon=0
    const dayTotal = data.users.reduce((s, u) => s + (u.dailyCounts[i] ?? 0), 0);
    dowCounts[dow] += dayTotal;
  }
  const dowData = WEEKDAYS.map((label, i) => ({ day: label, count: dowCounts[i] }));
  const dowBestIdx = dowData.reduce((best, d, i) => (d.count > dowData[best].count ? i : best), 0);
  const dowWorstIdx = dowData.reduce((worst, d, i) => (d.count < dowData[worst].count ? i : worst), 0);

  // Best 7-day window (sliding)
  let best7DaySum = 0;
  let best7DayEndIdx = 0;
  for (let i = 6; i < groupDaily.length; i++) {
    let sum = 0;
    for (let j = i - 6; j <= i; j++) sum += groupDaily[j].total;
    if (sum > best7DaySum) {
      best7DaySum = sum;
      best7DayEndIdx = i;
    }
  }
  const best7DayLabel =
    groupDaily.length >= 7
      ? `${groupDaily[best7DayEndIdx - 6].date} → ${groupDaily[best7DayEndIdx].date}`
      : "—";

  // MVP of best week: who contributed most in that window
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

  const tooltipStyle = {
    backgroundColor: "var(--card)",
    border: "1px solid var(--accent-light)",
    borderRadius: 8,
  };

  return (
    <div className="min-h-screen pb-24">
      <header className="sticky top-0 z-10 border-b border-accent/20 bg-background/95 px-4 py-4 backdrop-blur sm:px-6">
        <h1 className="text-xl font-bold tracking-tight text-accent sm:text-2xl">
          Sgago Sito
        </h1>
        <p className="mt-1 text-sm text-muted">
          Total count: <span className="font-semibold text-foreground">{data.groupTotal.toLocaleString()}</span> across {data.users.length} members
        </p>
      </header>

      <main className="mx-auto max-w-4xl space-y-8 px-4 py-6 sm:px-6">
        {/* Leaderboard – Monsters Inc / tabellone style */}
        <section className="overflow-hidden rounded-xl border-2 border-[var(--scoreboard-header-bg)] shadow-lg">
          <div className="grid grid-cols-[1fr_auto] scoreboard-header px-4 py-3 sm:px-5">
            <span className="text-sm sm:text-base">MEMBER</span>
            <span className="text-sm sm:text-base">TOTALS</span>
          </div>
          <Link
            href="/leaderboard"
            className="flex items-center justify-center gap-2 border-t border-[var(--scoreboard-separator)]/30 bg-[var(--scoreboard-row-bg)] px-4 py-3 font-semibold text-accent transition hover:bg-accent/10 sm:px-5 sm:py-3.5"
          >
            🏆 See the ongoing race
          </Link>
          {sorted.map((u, i) => (
            <Link
              key={u.name}
              href={`/user/${nameToSlug(u.name)}`}
              className="block border-t border-[var(--scoreboard-separator)]/30"
            >
              <div className="scoreboard-row grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3 sm:px-5 sm:py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted/40 text-lg sm:h-12 sm:w-12">
                    {i < 3 ? ["🥇", "🥈", "🥉"][i] : "👤"}
                  </div>
                  <div className="flex min-w-0 items-center gap-2">
                    <RankBadge rank={i + 1} />
                    <span className="truncate font-bold text-foreground sm:text-lg">
                      {u.name.toUpperCase()}
                    </span>
                  </div>
                </div>
                <span className="text-xl font-black tabular-nums text-foreground sm:text-2xl">
                  {u.total.toLocaleString()}
                </span>
              </div>
              <div className="scoreboard-separator" />
            </Link>
          ))}
        </section>

        {/* Group daily trend */}
        {groupDaily.length > 0 && (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-foreground">
              Daily group activity
            </h2>
            <div className="h-56 rounded-xl border border-accent/15 bg-card p-3 sm:h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={groupDaily} margin={{ top: 5, right: 5, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="var(--muted)" />
                  <YAxis tick={{ fontSize: 10 }} stroke="var(--muted)" allowDecimals={false} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value: number | undefined) => [value ?? 0, "Count"]}
                    labelFormatter={(label) => `Day: ${label}`}
                  />
                  <Line
                    type="monotone"
                    dataKey="total"
                    stroke="var(--chart-fill)"
                    strokeWidth={2}
                    dot={{ r: 2 }}
                    name="Count"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        {/* Sgago Stock – derivative of daily totals */}
        {sgagoStock.length > 0 && (
          <section>
            <h2 className="mb-1 text-lg font-bold text-foreground">
              Sgago Stock
            </h2>
            <p className="mb-3 text-xs text-muted">
              The sgago stock is the daily derivative of the group total shits number. When the value is high or low, it mirrors an high volatility that reflects an intrisic inability to deliver shits consistently. Is this bad? Up to you to decide.
            </p>
            <div className="h-56 rounded-xl border border-accent/15 bg-card p-3 sm:h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sgagoStock} margin={{ top: 5, right: 5, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="var(--muted)" />
                  <YAxis tick={{ fontSize: 10 }} stroke="var(--muted)" allowDecimals={false} />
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
                    dot={{ r: 2 }}
                    name="Δ daily"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        {/* Share of total + Day of week side by side on desktop */}
        <div className="grid gap-8 lg:grid-cols-2">
          {shareData.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                Share of total
              </h2>
              <div
                className="rounded-xl border border-accent/15 bg-card p-3"
                style={{ height: shareBarHeight }}
              >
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
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={76}
                      tick={{ fontSize: 11 }}
                      stroke="var(--muted)"
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value: number | undefined, name?: string, props?: { payload?: { pct?: number } }) => [
                        `${Number(value ?? 0).toLocaleString()} (${props?.payload?.pct?.toFixed(1) ?? "0"}%)`,
                        name ?? "",
                      ]}
                      labelFormatter={() => ""}
                    />
                    <Bar
                      dataKey="pct"
                      name="Share"
                      maxBarSize={32}
                      shape={<ShareBarShape />}
                    >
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
              <h2 className="mb-3 text-lg font-semibold text-foreground">
                By day of week
              </h2>
              <div className="h-56 rounded-xl border border-accent/15 bg-card p-3 sm:h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dowData} margin={{ top: 22, right: 5, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                    <XAxis dataKey="day" tick={{ fontSize: 10 }} stroke="var(--muted)" />
                    <YAxis tick={{ fontSize: 10 }} stroke="var(--muted)" allowDecimals={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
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
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}
        </div>

        {/* Peak & MVP */}
        <section className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-accent/15 bg-card p-4">
            <h3 className="text-sm font-semibold text-muted">Best 7-day window</h3>
            <p className="mt-1 text-2xl font-bold text-foreground">{best7DaySum}</p>
            <p className="text-xs text-muted">{best7DayLabel}</p>
          </div>
          <div className="rounded-xl border border-accent/15 bg-card p-4">
            <h3 className="text-sm font-semibold text-muted">MVP of that week</h3>
            <p className="mt-1 text-xl font-bold text-foreground">
              {mvpBestWeek ? mvpBestWeek : "—"}
            </p>
          </div>
        </section>

        {/* Totals by member (horizontal bar) */}
        {barData.length > 0 && (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-foreground">
              Totals by member
            </h2>
            <div className="h-56 rounded-xl border border-accent/15 bg-card p-3 sm:h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={barData}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 60, bottom: 5 }}
                >
                  <XAxis type="number" tick={{ fontSize: 10 }} stroke="var(--muted)" />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={56}
                    tick={{ fontSize: 10 }}
                    stroke="var(--muted)"
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="total" fill="var(--chart-fill)" radius={[0, 4, 4, 0]} name="Total" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        {/* User cards grid */}
        <section>
          <h2 className="mb-3 text-lg font-semibold text-foreground">
            View member
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {data.users.map((u) => {
              const todayDow = (new Date().getDay() + 6) % 7;
              let sameWeekdayTotal = 0;
              let sameWeekdayActive = 0;
              for (let i = 0; i < u.dates.length; i++) {
                const dow = (new Date(u.dates[i]).getDay() + 6) % 7;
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
              return (
                <Link
                  key={u.name}
                  href={`/user/${nameToSlug(u.name)}`}
                  className="card-hover block rounded-xl border border-accent/15 bg-card p-4"
                >
                  <p className="font-medium">{u.name}</p>
                  <p className="mt-1 text-sm text-muted">
                    Total: <span className="font-semibold text-foreground">{u.total}</span>
                    {" · "}Avg/day: {u.avgPerDay.toFixed(2)} · Max/day: {u.maxInDay}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    P(taking a shit today) = {pToday.toFixed(2)}
                    {sameWeekdayTotal > 0 ? " (considering day of the week)" : ""}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
