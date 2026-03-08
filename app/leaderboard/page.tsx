import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSheetData } from "@/lib/sheet-utils";
import { OngoingLeaderboardChart } from "@/app/components/OngoingLeaderboardChart";

export const metadata: Metadata = { title: "🏆 The Race" };

export default async function LeaderboardPage() {
  const url = process.env.GOOGLE_SHEET_URL;
  if (!url) notFound();
  let data;
  try {
    data = await getSheetData(url);
  } catch {
    notFound();
  }
  if (!data.names.length) notFound();
  return <OngoingLeaderboardChart data={data} />;
}
