import { getSheetData } from "@/lib/sheet-utils";
import { getSheetSeason, getSheetSeasonOptions } from "@/lib/sheet-config";
import { Dashboard } from "./components/Dashboard";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>;
}) {
  const { year } = await searchParams;
  const season = getSheetSeason(year);
  const seasons = getSheetSeasonOptions();
  if (!season) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="rounded-xl border border-accent/30 bg-card p-6 text-center">
          <p className="font-medium text-foreground">Missing config</p>
          <p className="mt-2 text-sm text-muted">
            Add at least one sheet in <code className="rounded bg-muted/50 px-1">lib/sheet-config.ts</code>
            {" "}or set <code className="rounded bg-muted/50 px-1">GOOGLE_SHEET_URL</code> in .env
          </p>
        </div>
      </div>
    );
  }
  let data;
  try {
    data = await getSheetData(season);
  } catch (e) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="rounded-xl border border-red-500/30 bg-card p-6 text-center">
          <p className="font-medium text-foreground">Could not load sheet</p>
          <p className="mt-2 text-sm text-muted">
            {e instanceof Error ? e.message : "Unknown error"}
          </p>
        </div>
      </div>
    );
  }
  if (!data.names.length) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="rounded-xl border border-accent/30 bg-card p-6 text-center max-w-md">
          <p className="font-medium text-foreground">No data yet</p>
          <p className="mt-2 text-sm text-muted">
            Add names in row 1 (columns {data.memberColumns.start}–{data.memberColumns.end}) and daily cumulative counts from row 2. If the sheet already has data, share it: <strong>Share → General access → Anyone with the link (Viewer)</strong>, and use the same tab’s URL in <code className="rounded bg-muted/50 px-1">lib/sheet-config.ts</code>.
          </p>
        </div>
      </div>
    );
  }
  return <Dashboard data={data} seasons={seasons} />;
}
