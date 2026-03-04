"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";

export type DailyChartPoint = { date: string; daily: number; cumulative: number };

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

const tooltipStyle = {
  backgroundColor: "var(--card)",
  border: "1px solid var(--accent-light)",
  borderRadius: 8,
};

export function UserCharts({ data }: { data: DailyChartPoint[] }) {
  if (data.length === 0) return null;

  // 7-day moving average on daily counts
  const windowSize = 7;
  const withMovingAvg = data.map((point, idx) => {
    let sum = 0;
    let count = 0;
    for (let i = Math.max(0, idx - windowSize + 1); i <= idx; i++) {
      sum += data[i].daily;
      count++;
    }
    // Only show MA once we have a full window
    const ma7 = count === windowSize ? sum / windowSize : null;
    return { ...point, ma7 };
  });

  // Histogram of daily counts > 0
  const histMap = new Map<number, number>();
  for (const p of data) {
    if (p.daily <= 0) continue;
    histMap.set(p.daily, (histMap.get(p.daily) ?? 0) + 1);
  }
  const histogram = Array.from(histMap.entries())
    .map(([value, days]) => ({ value, days }))
    .sort((a, b) => a.value - b.value);

  return (
    <>
      <section>
        <h2 className="mb-3 text-lg font-semibold text-foreground">
          Daily count (with 7‑day moving average)
        </h2>
        <div className="h-56 rounded-xl border border-accent/15 bg-card p-3 sm:h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={withMovingAvg}
              margin={{ top: 5, right: 5, left: -10, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="var(--muted)" />
              <YAxis tick={{ fontSize: 10 }} stroke="var(--muted)" allowDecimals={false} />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value: number | undefined, name?: string) => {
                  if (name === "daily") return [value ?? 0, "That day"];
                  if (name === "ma7") return [value ?? 0, "7‑day avg"];
                  return [value ?? 0, name ?? ""];
                }}
                labelFormatter={(label: unknown) => formatDate("2026-" + String(label ?? ""))}
              />
              <Bar dataKey="daily" fill="var(--chart-fill)" radius={[4, 4, 0, 0]} name="daily" />
              <Line
                type="monotone"
                dataKey="ma7"
                stroke="var(--accent-light)"
                strokeWidth={2}
                dot={false}
                name="ma7"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-foreground">
          Cumulative over time
        </h2>
        <div className="h-56 rounded-xl border border-accent/15 bg-card p-3 sm:h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 5, right: 5, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="var(--muted)" />
              <YAxis tick={{ fontSize: 10 }} stroke="var(--muted)" allowDecimals={false} />
              <Tooltip
                contentStyle={tooltipStyle}
                labelFormatter={(label: unknown) => formatDate("2026-" + String(label ?? ""))}
              />
              <Line
                type="monotone"
                dataKey="cumulative"
                stroke="var(--accent-light)"
                strokeWidth={2}
                dot={{ r: 2 }}
                name="Cumulative"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {histogram.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold text-foreground">
            Daily distribution (histogram)
          </h2>
          <div className="h-56 rounded-xl border border-accent/15 bg-card p-3 sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={histogram} margin={{ top: 5, right: 5, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis
                  dataKey="value"
                  tick={{ fontSize: 10 }}
                  stroke="var(--muted)"
                  label={{ value: "Daily count", position: "insideBottom", offset: -4 }}
                />
                <YAxis
                  tick={{ fontSize: 10 }}
                  stroke="var(--muted)"
                  allowDecimals={false}
                  label={{ value: "Days", angle: -90, position: "insideLeft" }}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value: number | undefined, name?: string) => [
                    value ?? 0,
                    name === "days" ? "Days" : name ?? "",
                  ]}
                  labelFormatter={(label: unknown) => `Count: ${String(label ?? "")}`}
                />
                <Bar dataKey="days" fill="var(--chart-fill)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
    </>
  );
}
