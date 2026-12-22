import React from "react";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";

export function PhasePlaceholder({
  phase,
  title,
  description,
  plannedItems,
  ctaHref,
  ctaLabel,
}: {
  phase: string;
  title: string;
  description: string;
  plannedItems: string[];
  ctaHref?: string;
  ctaLabel?: string;
}) {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="studio-card p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-cinema-amber/30 bg-cinema-amber/10 px-3 py-1 text-xs font-medium text-cinema-gold">
          <Clock className="h-3.5 w-3.5" />
          Scheduled · {phase}
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-white">
          {title}
        </h1>
        <p className="mt-2 text-sm text-zinc-400">{description}</p>

        <div className="mt-6 rounded-xl border border-white/[0.08] bg-obsidian-900/70 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Planned Capabilities (Not Yet Implemented)
          </p>
          <ul className="mt-3 space-y-2 text-sm text-zinc-300">
            {plannedItems.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cinema-amber/80" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {ctaHref && ctaLabel && (
            <Link href={ctaHref} className="studio-btn-primary">
              {ctaLabel}
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
          <Link href="/" className="studio-btn-secondary">
            Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
