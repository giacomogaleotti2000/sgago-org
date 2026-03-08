"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/** Silently refreshes server data every `intervalMs` (default 60s). */
export function AutoRefresh({ intervalMs = 60_000 }: { intervalMs?: number }) {
  const router = useRouter();
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const id = setInterval(() => {
      setIsRefreshing(true);
      router.refresh();
      setLastRefresh(new Date());
      setTimeout(() => setIsRefreshing(false), 800);
    }, intervalMs);
    return () => clearInterval(id);
  }, [router, intervalMs]);

  const timeStr = lastRefresh.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <span className="flex items-center gap-1.5 text-xs text-muted">
      <span
        className={`h-1.5 w-1.5 rounded-full transition-colors ${isRefreshing ? "bg-amber-400" : "bg-green-500"}`}
      />
      live · updated {timeStr}
    </span>
  );
}
