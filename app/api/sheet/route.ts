import { getSheetData } from "@/lib/sheet-utils";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const url = process.env.GOOGLE_SHEET_URL;
  if (!url) {
    return NextResponse.json(
      { error: "GOOGLE_SHEET_URL is not set" },
      { status: 500 }
    );
  }
  try {
    const data = await getSheetData(url);
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Sheet fetch failed" },
      { status: 502 }
    );
  }
}
