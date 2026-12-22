"use client";

import type { CampaignMode } from "@/lib/types";

const STATUS_STYLES: Record<string, string> = {
  planning: "border-slate-500/30 bg-slate-500/10 text-slate-300",
  draft: "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
  briefing: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  active: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  in_production: "border-amber-500/30 bg-amber-500/15 text-amber-300",
  in_review: "border-violet-500/30 bg-violet-500/15 text-violet-300",
  review: "border-violet-500/30 bg-violet-500/15 text-violet-300",
  approved: "border-teal-500/30 bg-teal-500/15 text-teal-300",
  scheduled: "border-blue-500/30 bg-blue-500/15 text-blue-300",
  completed: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
  archived: "border-zinc-600/30 bg-zinc-700/20 text-zinc-400",
};

export function StatusBadge({ status }: { status: string }) {
  const style =
    STATUS_STYLES[status] || "border-white/15 bg-white/5 text-zinc-300";
  const label = status.replace(/_/g, " ");
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize tracking-wide ${style}`}
    >
      {label}
    </span>
  );
}

export function ModeBadge({ mode }: { mode: CampaignMode }) {
  if (mode === "growth_reel") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-500/30 bg-teal-500/10 px-2.5 py-0.5 text-[11px] font-medium text-teal-300">
        <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
        Growth Reel
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
      <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
      Brand Promotion
    </span>
  );
}

export function MarketBadge({ market }: { market: string }) {
  const label =
    market === "india"
      ? "India"
      : market === "international"
        ? "International"
        : "Global";
  return (
    <span className="inline-flex items-center rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[11px] font-medium text-zinc-300">
      {label}
    </span>
  );
}
