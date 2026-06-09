import { getSheetData } from "@/lib/sheet-utils";
import { getSheetSeason } from "@/lib/sheet-config";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const season = getSheetSeason(searchParams.get("year"));
  if (!season) {
    return NextResponse.json(
      { error: "No sheet is configured" },
      { status: 500 }
    );
  }
  try {
    const data = await getSheetData(season);
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Sheet fetch failed" },
      { status: 502 }
    );
  }
}
