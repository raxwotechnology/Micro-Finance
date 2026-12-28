"use client";

import React from "react";
import { RefreshCw } from "lucide-react";
import type { CachedQuery } from "@/lib/dataCache";

/** Tells the collector whether the figures on the screen are confirmed or still being checked. */
export function DataStatus({ queries }: { queries: CachedQuery<any>[] }) {
  const shown = queries.filter((q) => q.savedAt > 0);
  const refreshing = queries.some((q) => q.refreshing);
  const failed = !refreshing && queries.some((q) => q.error);
  if (shown.length === 0 && !failed) return null;

  const time = new Date(
    Math.min(...shown.map((q) => q.savedAt))
  ).toLocaleTimeString("en-US", {
    timeZone: "Asia/Colombo",
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <div
      role="status"
      className={`mb-4 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
        failed
          ? "bg-amber-50 text-amber-800 border-amber-200"
          : "bg-white text-slate-500 border-slate-200"
      }`}
    >
      <span>
        {shown.length === 0
          ? "Could not load the data."
          : refreshing
          ? `Showing data from ${time}. Checking for changes...`
          : failed
            ? `Could not update. Showing data from ${time}.`
            : `Updated at ${time}`}
      </span>
      <button
        type="button"
        onClick={() => queries.forEach((q) => q.refresh())}
        disabled={refreshing}
        className="inline-flex items-center gap-1.5 text-emerald-700 cursor-pointer disabled:opacity-50"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
        Refresh
      </button>
    </div>
  );
}
