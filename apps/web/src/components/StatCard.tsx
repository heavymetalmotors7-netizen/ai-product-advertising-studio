"use client";

import React from "react";

export function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  accent = "default",
}: {
  label: string;
  value: number | string;
  sublabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: "default" | "amber" | "teal" | "violet";
}) {
  const iconTone =
    accent === "amber"
      ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
      : accent === "teal"
        ? "border-teal-500/30 bg-teal-500/10 text-teal-300"
        : accent === "violet"
          ? "border-violet-500/30 bg-violet-500/10 text-violet-300"
          : "border-white/[0.1] bg-white/[0.04] text-zinc-300";

  return (
    <div className="studio-card p-5 transition hover:border-white/[0.15]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            {label}
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-white tabular-nums">
            {value}
          </p>
          {sublabel && (
            <p className="mt-1.5 text-xs text-zinc-500">{sublabel}</p>
          )}
        </div>
        <div className={`rounded-xl border p-2.5 ${iconTone}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
