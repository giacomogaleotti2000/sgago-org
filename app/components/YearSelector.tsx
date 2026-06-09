"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { SheetSeasonOption } from "@/lib/types";

export function YearSelector({
  seasons,
  selectedYear,
}: {
  seasons: SheetSeasonOption[];
  selectedYear: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (seasons.length <= 1) return null;

  return (
    <label className="flex shrink-0 items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted">
      Year
      <select
        value={selectedYear}
        onChange={(event) => {
          const params = new URLSearchParams(searchParams.toString());
          params.set("year", event.target.value);
          router.push(`${pathname}?${params.toString()}`);
        }}
        className="rounded-lg border border-accent/20 bg-card px-2.5 py-1.5 text-sm font-bold normal-case tracking-normal text-foreground outline-none transition hover:border-accent/40 focus:border-accent"
        aria-label="Select year"
      >
        {seasons.map((season) => (
          <option key={season.year} value={season.year}>
            {season.label}
          </option>
        ))}
      </select>
    </label>
  );
}
