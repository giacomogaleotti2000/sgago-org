import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSheetData } from "@/lib/sheet-utils";
import { getSheetSeason, getSheetSeasonOptions } from "@/lib/sheet-config";
import { OngoingLeaderboardChart } from "@/app/components/OngoingLeaderboardChart";

export const metadata: Metadata = { title: "🏆 The Race" };

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>;
}) {
  const { year } = await searchParams;
  const season = getSheetSeason(year);
  if (!season) notFound();
  let data;
  try {
    data = await getSheetData(season);
  } catch {
    notFound();
  }
  if (!data.names.length) notFound();
  return <OngoingLeaderboardChart data={data} seasons={getSheetSeasonOptions()} />;
}
