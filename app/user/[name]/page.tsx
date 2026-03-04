import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSheetData } from "@/lib/sheet-utils";
import { slugToName } from "@/lib/slug";
import { UserCharts } from "@/app/components/UserCharts";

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

  return (
    <div className="min-h-screen pb-24">
      <header className="sticky top-0 z-10 border-b border-accent/20 bg-background/95 px-4 py-4 backdrop-blur sm:px-6">
        <Link
          href="/"
          className="mb-2 inline-block text-sm font-medium text-muted hover:text-accent"
        >
          ← Back to group
        </Link>
        <h1 className="text-xl font-bold tracking-tight text-accent sm:text-2xl">
          {user.name}
        </h1>
        <p className="mt-1 text-sm text-muted">
          Personal stats
        </p>
      </header>

      <main className="mx-auto max-w-4xl space-y-8 px-4 py-6 sm:px-6">
        {/* Summary cards */}
        <section className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-accent/15 bg-card p-4">
            <p className="text-sm text-muted">Total</p>
            <p className="text-2xl font-bold text-accent">{user.total}</p>
          </div>
          <div className="rounded-xl border border-accent/15 bg-card p-4">
            <p className="text-sm text-muted">Avg per day (active)</p>
            <p className="text-2xl font-bold text-accent">{user.avgPerDay.toFixed(1)}</p>
          </div>
          <div className="rounded-xl border border-accent/15 bg-card p-4">
            <p className="text-sm text-muted">Best day</p>
            <p className="text-2xl font-bold text-accent">{user.maxInDay}</p>
          </div>
        </section>

        <UserCharts data={dailyChartData} />
      </main>
    </div>
  );
}
