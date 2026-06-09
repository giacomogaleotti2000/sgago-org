"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  BarChart,
  Bar,
  Line,
  ComposedChart,
  Cell,
  LabelList,
} from "recharts";

export type DailyChartPoint = {
  /** Display label, usually MM-DD. */
  date: string;
  /** Full ISO date used for calendar calculations. */
  fullDate: string;
  daily: number;
  cumulative: number;
};

const tooltipStyle = {
  backgroundColor: "var(--card)",
  border: "1px solid var(--accent-light)",
  borderRadius: 8,
  fontSize: 12,
};

const WEEKDAY_COLORS = [
  "#8b5a2b",
  "#a67c52",
  "#c4956a",
  "#b87333",
  "#c9a227",
  "#6b8e23",
  "#557a45",
];

export function UserCharts({ data }: { data: DailyChartPoint[] }) {
  if (data.length === 0) return null;

  // 7-day moving average on daily counts
  const windowSize = 7;
  const withMovingAvg = data.map((point, idx) => {
    let sum = 0;
    let count = 0;
    for (let i = Math.max(0, idx - windowSize + 1); i <= idx; i++) {
      sum += data[i]!.daily;
      count++;
    }
    const ma7 = count === windowSize ? sum / windowSize : null;
    return { ...point, ma7 };
  });

  // Histogram of daily counts (all, including zeros)
  const histMap = new Map<number, number>();
  for (const p of data) {
    histMap.set(p.daily, (histMap.get(p.daily) ?? 0) + 1);
  }
  const histogram = Array.from(histMap.entries())
    .map(([value, days]) => ({ value, days }))
    .sort((a, b) => a.value - b.value);

  const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const dowCounts = [0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < data.length; i++) {
    const d = new Date(data[i]!.fullDate);
    const dow = (d.getDay() + 6) % 7;
    dowCounts[dow] += data[i]!.daily;
  }
  const dowData = WEEKDAYS.map((day, i) => ({ day, count: dowCounts[i] }));
  const dowMax = Math.max(...dowData.map((d) => d.count));

  return (
    <div className="space-y-6">
      {/* Daily count with 7-day MA */}
      <div className="rounded-2xl border border-accent/15 bg-card p-4 shadow-sm">
        <h3 className="mb-1 text-sm font-semibold text-foreground">Daily output</h3>
        <p className="mb-3 text-xs text-muted">bars = daily · line = 7-day rolling avg</p>
        <div className="h-52 sm:h-64">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={withMovingAvg} margin={{ top: 5, right: 8, left: -20, bottom: 5 }}>
              <defs>
                <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-fill)" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="var(--chart-fill)" stopOpacity={0.5} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="var(--muted)" tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10 }} stroke="var(--muted)" allowDecimals={false} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value: number | undefined, name?: string) => {
                  if (name === "daily") return [value ?? 0, "That day"];
                  if (name === "ma7") return [typeof value === "number" ? value.toFixed(2) : "—", "7-day avg"];
                  return [value ?? 0, name ?? ""];
                }}
                labelFormatter={(label: unknown) => `Date: ${String(label ?? "")}`}
              />
              <Bar dataKey="daily" fill="url(#barGrad)" radius={[4, 4, 0, 0]} name="daily" maxBarSize={24} />
              <Line
                type="monotone"
                dataKey="ma7"
                stroke="var(--accent)"
                strokeWidth={2}
                dot={false}
                name="ma7"
                connectNulls
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Cumulative — area chart with gradient */}
      <div className="rounded-2xl border border-accent/15 bg-card p-4 shadow-sm">
        <h3 className="mb-1 text-sm font-semibold text-foreground">Cumulative trajectory</h3>
        <p className="mb-3 text-xs text-muted">total delivered output over time</p>
        <div className="h-52 sm:h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 5, right: 8, left: -20, bottom: 5 }}>
              <defs>
                <linearGradient id="cumulGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--chart-fill)" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="var(--chart-fill)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="var(--muted)" tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10 }} stroke="var(--muted)" allowDecimals={false} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value: number | undefined) => [value ?? 0, "Cumulative"]}
                labelFormatter={(label: unknown) => `Date: ${String(label ?? "")}`}
              />
              <Area
                type="monotone"
                dataKey="cumulative"
                stroke="var(--chart-fill)"
                strokeWidth={2.5}
                fill="url(#cumulGrad)"
                dot={false}
                name="Cumulative"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Day of week + Distribution side by side on desktop */}
      <div className="grid gap-6 lg:grid-cols-2">
        {dowData.some((d) => d.count > 0) && (
          <div className={`rounded-2xl border border-accent/15 bg-card p-4 shadow-sm ${histogram.length === 0 ? "lg:col-span-2" : ""}`}>
            <h3 className="mb-1 text-sm font-semibold text-foreground">By day of week</h3>
            <p className="mb-3 text-xs text-muted">which weekday you deliver the most</p>
            <div className="h-52 sm:h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dowData} margin={{ top: 16, right: 8, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 10 }} stroke="var(--muted)" tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 10 }} stroke="var(--muted)" allowDecimals={false} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" radius={[5, 5, 0, 0]} maxBarSize={36}>
                    <LabelList
                      dataKey="count"
                      position="top"
                      style={{ fill: "var(--foreground)", fontSize: 10, fontWeight: 700 }}
                    />
                    {dowData.map((d, i) => (
                      <Cell
                        key={i}
                        fill={d.count === dowMax ? "var(--accent)" : WEEKDAY_COLORS[i % WEEKDAY_COLORS.length]}
                        opacity={d.count === dowMax ? 1 : 0.65}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {histogram.length > 1 && (
          <div className={`rounded-2xl border border-accent/15 bg-card p-4 shadow-sm ${!dowData.some((d) => d.count > 0) ? "lg:col-span-2" : ""}`}>
            <h3 className="mb-1 text-sm font-semibold text-foreground">Output distribution</h3>
            <p className="mb-3 text-xs text-muted">how many days you hit each count</p>
            <div className="h-52 sm:h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={histogram} margin={{ top: 16, right: 8, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis
                    dataKey="value"
                    tick={{ fontSize: 10 }}
                    stroke="var(--muted)"
                    tickLine={false}
                    axisLine={false}
                    label={{ value: "daily count", position: "insideBottom", offset: -2, style: { fontSize: 10, fill: "var(--muted)" } }}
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
                    labelFormatter={(label: unknown) => `Count: ${String(label ?? "")}`}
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
          </div>
        )}
      </div>
    </div>
  );
}
