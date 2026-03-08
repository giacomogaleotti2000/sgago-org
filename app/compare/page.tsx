import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSheetData } from "@/lib/sheet-utils";

export const metadata: Metadata = { title: "Compare" };
import { CompareView } from "@/app/components/CompareView";
import { nameToSlug, slugToName } from "@/lib/slug";

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ members?: string }>;
}) {
  const url = process.env.GOOGLE_SHEET_URL;
  if (!url) notFound();

  let data;
  try {
    data = await getSheetData(url);
  } catch {
    notFound();
  }
  if (!data.names.length) notFound();

  const { members } = await searchParams;
  const initialSlugs = (members ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => slugToName(s, data.names) !== null);

  return <CompareView data={data} initialSlugs={initialSlugs} />;
}
