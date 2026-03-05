"use client";

import Link from "next/link";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SheetData } from "@/lib/types";

const RACE_COLORS = [
  "#c9a227", // gold
  "#9ca3af", // silver
  "#b87333", // bronze
  "#8b5a2b",
  "#22c55e",
  "#4ade80",
  "#3b82f6",
  "#a78bfa",
  "#ec4899",
  "#a67c52",
  "#6b4423",
  "#0ea5e9",
  "#f59e0b",
];

const tooltipStyle = {
  backgroundColor: "var(--card)",
  border: "1px solid var(--accent-light)",
  borderRadius: 8,
};

export function OngoingLeaderboardChart({ data }: { data: SheetData }) {
  const sorted = [...data.users].sort((a, b) => b.total - a.total);
  const names = sorted.map((u) => u.name);

  const chartData = data.dates.map((date, i) => {
    const point: Record<string, string | number> = {
      date: date.slice(5),
      fullDate: date,
    };
    data.users.forEach((u) => {
      point[u.name] = u.cumulativeByDay[i] ?? 0;
    });
    return point;
  });

  if (chartData.length === 0) return null;

  return (
    <div className="min-h-screen pb-24">
      <header className="sticky top-0 z-10 border-b border-accent/20 bg-background/95 px-4 py-5 backdrop-blur sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-accent"
        >
          ← Back to scoreboard
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-accent sm:text-3xl">
          🏆 The Great Shit Race
        </h1>
        <p className="mt-1 text-sm text-muted">
          Cumulative leaderboard over time. Who&apos;s on the throne? (Spoiler: it changes.)
        </p>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="overflow-hidden rounded-2xl border-2 border-accent/20 bg-card p-4 shadow-xl sm:p-6">
          <div className="h-[420px] w-full sm:h-[500px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 12, right: 12, left: -8, bottom: 8 }}
              >
                <defs>
                  {names.map((name, i) => (
                    <linearGradient
                      key={name}
                      id={`grad-${i}`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor={RACE_COLORS[i % RACE_COLORS.length]}
                        stopOpacity={0.4}
                      />
                      <stop
                        offset="100%"
                        stopColor={RACE_COLORS[i % RACE_COLORS.length]}
                        stopOpacity={0}
                      />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--chart-grid)"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11 }}
                  stroke="var(--muted)"
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 11 }}
                  stroke="var(--muted)"
                  allowDecimals={false}
                  width={32}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  labelFormatter={(label: unknown) => `📅 ${String(label ?? "")}`}
                  formatter={(value: number | undefined) => [value ?? 0, ""]}
                  itemStyle={{ paddingLeft: 4 }}
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length || !label) return null;
                    const sortedPayload = [...payload].sort(
                      (a, b) => (b.value as number) - (a.value as number)
                    );
                    return (
                      <div className="rounded-lg border border-accent/20 bg-card p-3 shadow-lg">
                        <p className="mb-2 text-xs font-semibold text-muted">
                          📅 {label}
                        </p>
                        <ul className="space-y-1">
                          {sortedPayload.map((entry, i) => (
                            <li
                              key={entry.dataKey}
                              className="flex items-center justify-between gap-4 text-sm"
                            >
                              <span
                                className="flex items-center gap-2"
                                style={{
                                  color: entry.color,
                                  fontWeight: 600,
                                }}
                              >
                                {i === 0 && "👑 "}
                                {entry.name}
                              </span>
                              <span className="tabular-nums font-bold text-foreground">
                                {(entry.value as number).toLocaleString()}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  }}
                />
                {names.map((name, i) => (
                  <Area
                    key={name}
                    type="monotone"
                    dataKey={name}
                    name={name}
                    stroke={RACE_COLORS[i % RACE_COLORS.length]}
                    strokeWidth={2.5}
                    fill={`url(#grad-${i})`}
                    activeDot={{ r: 5 }}
                    isAnimationActive
                    animationDuration={800}
                    animationEasing="ease-out"
                  />
                ))}
                <Legend
                  wrapperStyle={{ paddingTop: 12 }}
                  formatter={(value, entry) => (
                    <span
                      className="text-sm font-medium"
                      style={{ color: entry.color }}
                    >
                      {value}
                    </span>
                  )}
                  iconType="square"
                  iconSize={10}
                  layout="horizontal"
                  verticalAlign="bottom"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-3 text-center text-xs text-muted">
            Drag the chart to pan · Scroll to zoom (if we add it) · For now just admire the race 🚽
          </p>
        </div>
      </main>
    </div>
  );
}
