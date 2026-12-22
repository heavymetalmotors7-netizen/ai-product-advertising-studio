"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clapperboard,
  FolderKanban,
  Megaphone,
  Plus,
  RefreshCw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { api } from "@/lib/api";
import type { DashboardStats } from "@/lib/types";
import { StatCard } from "@/components/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { MarketBadge, ModeBadge, StatusBadge } from "@/components/StatusBadge";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.dashboardStats();
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  return (
    <div className="space-y-8">
      {/* Studio Hero Header */}
      <section className="studio-card relative overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-cinema-amber/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-cinema-teal/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cinema-amber">
              Phase 1 · Studio Foundation
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Production Control Room
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-zinc-400">
              Manage cinematic ad projects, strictly separated Growth Reel and
              Brand Promotion campaigns, workspace settings, and live backend
              readiness. All counters below come directly from the connected
              database.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void loadStats()}
              className="studio-btn-secondary"
              disabled={loading}
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <Link href="/projects" className="studio-btn-secondary">
              <Plus className="h-4 w-4" />
              New Project
            </Link>
            <Link href="/campaigns" className="studio-btn-primary">
              <Plus className="h-4 w-4" />
              New Campaign
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
          <div>
            <p className="font-medium">Could not load live studio statistics</p>
            <p className="mt-0.5 text-red-300/90">{error}</p>
          </div>
        </div>
      )}

      {/* Real Database Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Projects"
          value={stats ? stats.total_projects : "—"}
          sublabel={
            stats
              ? `${stats.active_projects} active / in review`
              : "Loading live count..."
          }
          icon={FolderKanban}
        />
        <StatCard
          label="Total Campaigns"
          value={stats ? stats.total_campaigns : "—"}
          sublabel={
            stats
              ? `${stats.campaigns_in_production} in production · ${stats.campaigns_completed} completed`
              : "Loading live count..."
          }
          icon={Clapperboard}
          accent="violet"
        />
        <StatCard
          label="Growth Reels"
          value={stats ? stats.growth_reel_campaigns : "—"}
          sublabel="Brand-free organic concepts"
          icon={Sparkles}
          accent="teal"
        />
        <StatCard
          label="Brand Promotions"
          value={stats ? stats.brand_promotion_campaigns : "—"}
          sublabel="Approved commercial campaigns"
          icon={Megaphone}
          accent="amber"
        />
      </section>

      {/* Phase 2 Studio Counters (Real DB) */}
      {stats && (
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Link
            href="/growth-reels"
            className="studio-card p-4 transition hover:border-teal-500/40"
          >
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">
              Growth Reel Concepts
            </p>
            <p className="mt-1 text-2xl font-semibold text-white tabular-nums">
              {stats.growth_reel_concepts}
            </p>
            <p className="mt-0.5 text-[11px] text-teal-400">
              {stats.flagged_growth_reels} flagged for review
            </p>
          </Link>
          <Link
            href="/brand-promotion"
            className="studio-card p-4 transition hover:border-amber-500/40"
          >
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">
              Pending Approvals
            </p>
            <p className="mt-1 text-2xl font-semibold text-white tabular-nums">
              {stats.pending_approvals}
            </p>
            <p className="mt-0.5 text-[11px] text-amber-400">
              Brand briefs awaiting review
            </p>
          </Link>
          <Link
            href="/products"
            className="studio-card p-4 transition hover:border-white/20"
          >
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">
              Product Library
            </p>
            <p className="mt-1 text-2xl font-semibold text-white tabular-nums">
              {stats.brand_products}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              Registered references
            </p>
          </Link>
          <Link
            href="/brand-assets"
            className="studio-card p-4 transition hover:border-white/20"
          >
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">
              Brand Assets
            </p>
            <p className="mt-1 text-2xl font-semibold text-white tabular-nums">
              {stats.brand_assets}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              Validated media uploads
            </p>
          </Link>
        </section>
      )}

      {/* Recent Activity */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Recent Projects */}
        <div className="studio-card p-6">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                Recent Projects
              </h2>
              <p className="text-xs text-zinc-500">
                Latest updated studio slates
              </p>
            </div>
            <Link
              href="/projects"
              className="inline-flex items-center gap-1 text-xs font-medium text-cinema-amber hover:text-cinema-gold"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {!stats || stats.recent_projects.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title="No projects yet"
              description="Create your first production project to organize Growth Reels and Brand Promotion campaigns."
              action={
                <Link href="/projects" className="studio-btn-primary">
                  <Plus className="h-4 w-4" />
                  Create Project
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {stats.recent_projects.map((p) => (
                <li
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/projects?selected=${encodeURIComponent(p.id)}`}
                      className="block truncate text-sm font-medium text-zinc-100 hover:text-cinema-gold"
                    >
                      {p.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {p.campaign_count}{" "}
                      {p.campaign_count === 1 ? "campaign" : "campaigns"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <MarketBadge market={p.market} />
                    <StatusBadge status={p.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent Campaigns */}
        <div className="studio-card p-6">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                Recent Campaigns
              </h2>
              <p className="text-xs text-zinc-500">
                Mode-isolated campaign pipeline
              </p>
            </div>
            <Link
              href="/campaigns"
              className="inline-flex items-center gap-1 text-xs font-medium text-cinema-amber hover:text-cinema-gold"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {!stats || stats.recent_campaigns.length === 0 ? (
            <EmptyState
              icon={Clapperboard}
              title="No campaigns yet"
              description="Once you have a project, launch a Growth Reel or Brand Promotion campaign to track production."
              action={
                <Link href="/campaigns" className="studio-btn-primary">
                  <Plus className="h-4 w-4" />
                  Create Campaign
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {stats.recent_campaigns.map((c) => (
                <li
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div className="min-w-0">
                    <Link
                      href="/campaigns"
                      className="block truncate text-sm font-medium text-zinc-100 hover:text-cinema-gold"
                    >
                      {c.name}
                    </Link>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {c.project_title} · {c.aspect_ratio}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <ModeBadge mode={c.mode} />
                    <StatusBadge status={c.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Honest Integration & Infrastructure Readiness */}
      <section className="studio-card p-6">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-white">
            System & Integration Readiness
          </h2>
          <p className="text-xs text-zinc-500">
            Live environment checks reported by the backend API. Unconfigured
            external APIs are shown honestly as not configured.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {(stats?.integrations || []).map((item) => (
            <div
              key={item.name}
              className="flex items-start gap-3 rounded-xl border border-white/[0.08] bg-obsidian-900/70 p-4"
            >
              {item.configured ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              ) : (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-zinc-500" />
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-zinc-100">
                    {item.name}
                  </p>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium ${
                      item.configured
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-zinc-700/40 text-zinc-400"
                    }`}
                  >
                    {item.configured ? "Ready" : "Not Configured"}
                  </span>
                </div>
                <p className="mt-1 truncate text-xs text-zinc-500">
                  {item.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
