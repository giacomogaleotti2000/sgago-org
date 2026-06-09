"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SheetData, SheetSeasonOption } from "@/lib/types";
import { YearSelector } from "./YearSelector";

const RACE_COLORS = [
  "#c9a227",
  "#9ca3af",
  "#b87333",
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

export function OngoingLeaderboardChart({
  data,
  seasons,
}: {
  data: SheetData;
  seasons: SheetSeasonOption[];
}) {
  const sorted = [...data.users].sort((a, b) => b.total - a.total);
  const names = sorted.map((u) => u.name);

  const fullChartData = data.dates.map((date, i) => {
    const point: Record<string, string | number> = {
      date: date.slice(5),
      fullDate: date,
    };
    data.users.forEach((u) => {
      point[u.name] = u.cumulativeByDay[i] ?? 0;
    });
    return point;
  });

  // Zoom state
  const [refAreaLeft, setRefAreaLeft] = useState<string>("");
  const [refAreaRight, setRefAreaRight] = useState<string>("");
  const [isSelecting, setIsSelecting] = useState(false);
  const [zoomedLeft, setZoomedLeft] = useState<string>("");
  const [zoomedRight, setZoomedRight] = useState<string>("");

  const isZoomed = Boolean(zoomedLeft && zoomedRight);

  const chartData = isZoomed
    ? fullChartData.filter(
        (d) =>
          (d.date as string) >= zoomedLeft && (d.date as string) <= zoomedRight,
      )
    : fullChartData;

  function handleMouseDown(e: { activeLabel?: string | number } | null) {
    const label = String(e?.activeLabel ?? "");
    if (!label) return;
    setRefAreaLeft(label);
    setIsSelecting(true);
  }

  function handleMouseMove(e: { activeLabel?: string | number } | null) {
    if (!isSelecting) return;
    const label = String(e?.activeLabel ?? "");
    if (label) setRefAreaRight(label);
  }

  function handleMouseUp() {
    if (!isSelecting) return;
    setIsSelecting(false);
    if (refAreaLeft && refAreaRight && refAreaLeft !== refAreaRight) {
      const [left, right] = refAreaLeft < refAreaRight
        ? [refAreaLeft, refAreaRight]
        : [refAreaRight, refAreaLeft];
      setZoomedLeft(left);
      setZoomedRight(right);
    }
    setRefAreaLeft("");
    setRefAreaRight("");
  }

  function resetZoom() {
    setZoomedLeft("");
    setZoomedRight("");
    setRefAreaLeft("");
    setRefAreaRight("");
    setIsSelecting(false);
  }

  if (fullChartData.length === 0) return null;

  return (
    <div className="min-h-screen pb-24">
      <header className="sticky top-0 z-10 border-b border-accent/20 bg-background/95 px-4 py-5 backdrop-blur sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href={`/?year=${encodeURIComponent(data.year)}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-accent"
          >
            ← Back to group
          </Link>
          <YearSelector seasons={seasons} selectedYear={data.year} />
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-accent sm:text-3xl">
          🏆 The Great Shit Race
        </h1>
        <p className="mt-1 text-sm text-muted">
          Cumulative leaderboard over time. Who&apos;s on the throne? (Spoiler: it changes.)
        </p>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="overflow-hidden rounded-2xl border-2 border-accent/20 bg-card p-4 shadow-xl sm:p-6">

          {/* Zoom controls */}
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-xs text-muted">
              {isZoomed
                ? `Showing ${zoomedLeft} → ${zoomedRight}`
                : "Click and drag on the chart to zoom into a date range"}
            </p>
            {isZoomed && (
              <button
                onClick={resetZoom}
                className="rounded-lg border border-accent/25 bg-background px-3 py-1 text-xs font-semibold text-accent transition hover:bg-accent/10"
              >
                ↺ Reset zoom
              </button>
            )}
          </div>

          <div
            className="h-[420px] w-full select-none sm:h-[500px]"
            style={{ cursor: isSelecting ? "crosshair" : "default" }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 12, right: 12, left: -8, bottom: 8 }}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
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
                        stopOpacity={0.35}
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
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11 }}
                  stroke="var(--muted)"
                  allowDecimals={false}
                  width={32}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length || !label) return null;
                    const sortedPayload = [...payload].sort(
                      (a, b) => (b.value as number) - (a.value as number),
                    );
                    return (
                      <div className="rounded-lg border border-accent/20 bg-card p-3 shadow-lg">
                        <p className="mb-2 text-xs font-semibold text-muted">📅 {label}</p>
                        <ul className="space-y-1">
                          {sortedPayload.map((entry, i) => (
                            <li
                              key={entry.dataKey as string}
                              className="flex items-center justify-between gap-4 text-sm"
                            >
                              <span
                                className="flex items-center gap-2 font-semibold"
                                style={{ color: entry.color }}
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
                    isAnimationActive={!isZoomed}
                    animationDuration={600}
                    animationEasing="ease-out"
                    dot={false}
                  />
                ))}

                {/* Zoom selection overlay */}
                {isSelecting && refAreaLeft && refAreaRight && (
                  <ReferenceArea
                    x1={refAreaLeft < refAreaRight ? refAreaLeft : refAreaRight}
                    x2={refAreaLeft < refAreaRight ? refAreaRight : refAreaLeft}
                    fill="var(--accent)"
                    fillOpacity={0.12}
                    stroke="var(--accent)"
                    strokeOpacity={0.4}
                    strokeWidth={1}
                  />
                )}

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
            {isZoomed ? "Zoomed view · use Reset zoom to go back 🔍" : "Click and drag to zoom · 🚽"}
          </p>
        </div>
      </main>
    </div>
  );
}
