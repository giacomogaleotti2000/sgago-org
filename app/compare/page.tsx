import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSheetData } from "@/lib/sheet-utils";
import { getSheetSeason, getSheetSeasonOptions } from "@/lib/sheet-config";
import { CompareView } from "@/app/components/CompareView";
import { slugToName } from "@/lib/slug";

export const metadata: Metadata = { title: "Compare" };

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ members?: string; year?: string }>;
}) {
  const { members, year } = await searchParams;
  const season = getSheetSeason(year);
  if (!season) notFound();

  let data;
  try {
    data = await getSheetData(season);
  } catch {
    notFound();
  }
  if (!data.names.length) notFound();

  const initialSlugs = (members ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => slugToName(s, data.names) !== null);

  return (
    <CompareView
      data={data}
      initialSlugs={initialSlugs}
      seasons={getSheetSeasonOptions()}
    />
  );
}
