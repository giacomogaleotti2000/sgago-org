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
} from "recharts";
import type { SheetData, UserStats } from "@/lib/types";
import { nameToSlug } from "@/lib/slug";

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
      className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${style}`}
    >
      {rank}
    </span>
  );
}

export function Dashboard({ data }: { data: SheetData }) {
  const sorted = [...data.users].sort((a, b) => b.total - a.total);
  const groupDaily = data.dates.map((date, i) => {
    const total = data.users.reduce((s, u) => s + (u.dailyCounts[i] ?? 0), 0);
    return { date: date.slice(5), total };
  });
  const barData = sorted.map((u) => ({ name: u.name, total: u.total }));

  return (
    <div className="min-h-screen pb-24">
      <header className="sticky top-0 z-10 border-b border-accent/20 bg-background/95 px-4 py-4 backdrop-blur sm:px-6">
        <h1 className="text-xl font-bold tracking-tight text-accent sm:text-2xl">
          📊 Group stats
        </h1>
        <p className="mt-1 text-sm text-muted">
          Total count: <span className="font-semibold text-foreground">{data.groupTotal}</span> across {data.users.length} members
        </p>
      </header>

      <main className="mx-auto max-w-4xl space-y-8 px-4 py-6 sm:px-6">
        {/* Leaderboard */}
        <section>
          <h2 className="mb-3 text-lg font-semibold text-foreground">
            Leaderboard
          </h2>
          <ul className="space-y-2">
            {sorted.map((u, i) => (
              <li key={u.name}>
                <Link
                  href={`/user/${nameToSlug(u.name)}`}
                  className="card-hover flex items-center gap-3 rounded-xl border border-accent/15 bg-card px-4 py-3"
                >
                  <RankBadge rank={i + 1} />
                  <span className="flex-1 font-medium">{u.name}</span>
                  <span className="text-lg font-bold text-accent">{u.total}</span>
                </Link>
              </li>
            ))}
          </ul>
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
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10 }}
                    stroke="var(--muted)"
                  />
                  <YAxis tick={{ fontSize: 10 }} stroke="var(--muted)" allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      border: "1px solid var(--accent-light)",
                      borderRadius: 8,
                    }}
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

        {/* Per-user totals bar chart */}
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
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      border: "1px solid var(--accent-light)",
                      borderRadius: 8,
                    }}
                  />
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
            {data.users.map((u) => (
              <Link
                key={u.name}
                href={`/user/${nameToSlug(u.name)}`}
                className="card-hover block rounded-xl border border-accent/15 bg-card p-4"
              >
                <p className="font-medium">{u.name}</p>
                <p className="mt-1 text-sm text-muted">
                  Total: <span className="font-semibold text-foreground">{u.total}</span>
                  {" · "}Avg/day: {u.avgPerDay.toFixed(1)} · Max/day: {u.maxInDay}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
