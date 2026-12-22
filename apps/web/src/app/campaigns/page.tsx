"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Clapperboard,
  Edit3,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { api } from "@/lib/api";
import type {
  AspectRatio,
  Campaign,
  CampaignMode,
  CampaignStatus,
  CurrencyCode,
  Project,
  TargetMarket,
} from "@/lib/types";
import { EmptyState } from "@/components/EmptyState";
import { MarketBadge, ModeBadge, StatusBadge } from "@/components/StatusBadge";
import { ConfirmDialog, Modal } from "@/components/Modal";

interface CampaignFormState {
  project_id: string;
  name: string;
  mode: CampaignMode;
  status: CampaignStatus;
  objective: string;
  target_market: TargetMarket;
  target_platform: string;
  aspect_ratio: AspectRatio;
  budget_amount: string;
  currency: CurrencyCode;
  target_launch_date: string;
}

const DEFAULT_FORM: CampaignFormState = {
  project_id: "",
  name: "",
  mode: "growth_reel",
  status: "draft",
  objective: "",
  target_market: "india",
  target_platform: "multi_platform",
  aspect_ratio: "9:16",
  budget_amount: "",
  currency: "INR",
  target_launch_date: "",
};

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [modeFilter, setModeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [form, setForm] = useState<CampaignFormState>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Campaign | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [campRes, projRes] = await Promise.all([
        api.campaigns.list({
          q: query.trim() || undefined,
          mode: modeFilter || undefined,
          status: statusFilter || undefined,
        }),
        api.projects.list({ limit: 100 }),
      ]);
      setCampaigns(campRes.items);
      setTotal(campRes.total);
      setProjects(projRes.items);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load campaigns."
      );
    } finally {
      setLoading(false);
    }
  }, [query, modeFilter, statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadData(), 150);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...DEFAULT_FORM,
      project_id: projects[0]?.id || "",
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (campaign: Campaign) => {
    setEditing(campaign);
    setForm({
      project_id: campaign.project_id,
      name: campaign.name,
      mode: campaign.mode,
      status: campaign.status,
      objective: campaign.objective,
      target_market: campaign.target_market,
      target_platform: campaign.target_platform,
      aspect_ratio: campaign.aspect_ratio,
      budget_amount: campaign.budget_amount ?? "",
      currency: campaign.currency,
      target_launch_date: campaign.target_launch_date ?? "",
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing && !form.project_id) {
      setFormError("Please select a project first.");
      return;
    }
    setSaving(true);
    setFormError(null);
    const parsedBudget =
      form.budget_amount.trim() === "" ? null : Number(form.budget_amount);
    if (parsedBudget !== null && (Number.isNaN(parsedBudget) || parsedBudget < 0)) {
      setFormError("Budget must be a non-negative number.");
      setSaving(false);
      return;
    }

    try {
      if (editing) {
        await api.campaigns.update(editing.id, {
          name: form.name,
          status: form.status,
          objective: form.objective,
          target_market: form.target_market,
          target_platform: form.target_platform,
          aspect_ratio: form.aspect_ratio,
          budget_amount: parsedBudget,
          currency: form.currency,
          target_launch_date: form.target_launch_date || null,
        });
      } else {
        await api.campaigns.create({
          project_id: form.project_id,
          name: form.name,
          mode: form.mode,
          status: form.status,
          objective: form.objective,
          target_market: form.target_market,
          target_platform: form.target_platform,
          aspect_ratio: form.aspect_ratio,
          budget_amount: parsedBudget,
          currency: form.currency,
          target_launch_date: form.target_launch_date || null,
        });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save campaign."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.campaigns.delete(deleteTarget.id);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete campaign."
      );
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cinema-amber">
            Studio Core
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">
            Campaigns
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Strictly separated Growth Reels and Brand Promotion campaigns (
            {total} total). Mode is locked at creation.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={projects.length === 0}
          className="studio-btn-primary"
          title={
            projects.length === 0 ? "Create a project first" : "New campaign"
          }
        >
          <Plus className="h-4 w-4" />
          New Campaign
        </button>
      </div>

      {projects.length === 0 && !loading && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          <span>
            Create at least one Project before adding campaigns.
          </span>
          <Link href="/projects" className="studio-btn-primary">
            Go to Projects
          </Link>
        </div>
      )}

      {/* Filters */}
      <div className="studio-card grid grid-cols-1 gap-3 p-4 md:grid-cols-4">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search campaigns by name, objective, or platform..."
            className="studio-input pl-10"
          />
        </div>
        <select
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value)}
          className="studio-input"
          aria-label="Filter by mode"
        >
          <option value="">All Modes</option>
          <option value="growth_reel">Growth Reels (Brand-Free)</option>
          <option value="brand_promotion">Brand Promotion</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="studio-input"
          aria-label="Filter by status"
        >
          <option value="">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="briefing">Briefing</option>
          <option value="in_production">In Production</option>
          <option value="review">Review</option>
          <option value="approved">Approved</option>
          <option value="scheduled">Scheduled</option>
          <option value="completed">Completed</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {error && (
        <div className="flex items-center gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
          <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="studio-card p-10 text-center text-sm text-zinc-400">
          Loading campaigns from database...
        </div>
      ) : campaigns.length === 0 ? (
        <div className="studio-card p-6">
          <EmptyState
            icon={Clapperboard}
            title="No campaigns found"
            description="Launch a Growth Reel (no brands or promos) or a Brand Promotion campaign linked to an active project."
            action={
              projects.length > 0 ? (
                <button
                  type="button"
                  onClick={openCreate}
                  className="studio-btn-primary"
                >
                  <Plus className="h-4 w-4" />
                  Create Campaign
                </button>
              ) : (
                <Link href="/projects" className="studio-btn-primary">
                  Create Project First
                </Link>
              )
            }
          />
        </div>
      ) : (
        <div className="studio-card overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-white/[0.08] bg-obsidian-900/70 text-[11px] uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="px-5 py-3.5 font-medium">Campaign</th>
                <th className="px-4 py-3.5 font-medium">Mode</th>
                <th className="px-4 py-3.5 font-medium">Status</th>
                <th className="px-4 py-3.5 font-medium">Market</th>
                <th className="px-4 py-3.5 font-medium">Format</th>
                <th className="px-4 py-3.5 font-medium">Budget</th>
                <th className="px-5 py-3.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {campaigns.map((c) => (
                <tr key={c.id} className="transition hover:bg-white/[0.02]">
                  <td className="px-5 py-4">
                    <div className="font-medium text-white">{c.name}</div>
                    <div className="mt-0.5 text-xs text-zinc-500">
                      {c.project_title} ·{" "}
                      <span className="capitalize">
                        {c.target_platform.replace(/_/g, " ")}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <ModeBadge mode={c.mode} />
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="px-4 py-4">
                    <MarketBadge market={c.target_market} />
                  </td>
                  <td className="px-4 py-4 font-mono text-xs text-zinc-300">
                    {c.aspect_ratio}
                  </td>
                  <td className="px-4 py-4 text-xs text-zinc-300 tabular-nums">
                    {c.budget_amount !== null
                      ? `${c.currency} ${Number(c.budget_amount).toLocaleString()}`
                      : "—"}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        aria-label={`Edit ${c.name}`}
                        className="rounded-lg border border-white/[0.08] bg-obsidian-800 p-2 text-zinc-300 hover:bg-obsidian-700 hover:text-white"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(c)}
                        aria-label={`Delete ${c.name}`}
                        className="rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-300 hover:bg-red-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? "Edit Campaign" : "New Campaign"}
        subtitle={
          editing
            ? "Production mode is permanently locked after creation to enforce strict separation."
            : "Select a strict production mode: Growth Reel or Brand Promotion."
        }
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
              {formError}
            </div>
          )}

          {!editing && (
            <div>
              <label className="studio-label" htmlFor="camp-project">
                Project *
              </label>
              <select
                id="camp-project"
                required
                value={form.project_id}
                onChange={(e) =>
                  setForm({ ...form, project_id: e.target.value })
                }
                className="studio-input"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="studio-label" htmlFor="camp-name">
              Campaign Name *
            </label>
            <input
              id="camp-name"
              type="text"
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Monsoon Cinematic Reel"
              className="studio-input"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="studio-label" htmlFor="camp-mode">
                Production Mode *
              </label>
              <select
                id="camp-mode"
                disabled={Boolean(editing)}
                value={form.mode}
                onChange={(e) =>
                  setForm({ ...form, mode: e.target.value as CampaignMode })
                }
                className="studio-input disabled:opacity-60"
              >
                <option value="growth_reel">Growth Reel (No Brands)</option>
                <option value="brand_promotion">Brand Promotion</option>
              </select>
            </div>
            <div>
              <label className="studio-label" htmlFor="camp-status">
                Status
              </label>
              <select
                id="camp-status"
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as CampaignStatus })
                }
                className="studio-input"
              >
                <option value="draft">Draft</option>
                <option value="briefing">Briefing</option>
                <option value="in_production">In Production</option>
                <option value="review">Review</option>
                <option value="approved">Approved</option>
                <option value="scheduled">Scheduled</option>
                <option value="completed">Completed</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div>
            <label className="studio-label" htmlFor="camp-objective">
              Objective
            </label>
            <textarea
              id="camp-objective"
              rows={2}
              value={form.objective}
              onChange={(e) => setForm({ ...form, objective: e.target.value })}
              placeholder="Creative goal or commercial brief..."
              className="studio-input"
            />
          </div>

          <div>
            <label className="studio-label" htmlFor="camp-platform">
              Target Platform
            </label>
            <select
              id="camp-platform"
              value={form.target_platform}
              onChange={(e) =>
                setForm({ ...form, target_platform: e.target.value })
              }
              className="studio-input"
            >
              <option value="multi_platform">Multi-Platform</option>
              <option value="instagram">Instagram Reels / Feed</option>
              <option value="youtube">YouTube / Shorts</option>
              <option value="facebook">Facebook</option>
              <option value="web_commercial">Web / Landing Page</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="studio-label" htmlFor="camp-market">
                Market
              </label>
              <select
                id="camp-market"
                value={form.target_market}
                onChange={(e) =>
                  setForm({
                    ...form,
                    target_market: e.target.value as TargetMarket,
                  })
                }
                className="studio-input"
              >
                <option value="india">India</option>
                <option value="international">International</option>
                <option value="global">Global</option>
              </select>
            </div>
            <div>
              <label className="studio-label" htmlFor="camp-ratio">
                Aspect Ratio
              </label>
              <select
                id="camp-ratio"
                value={form.aspect_ratio}
                onChange={(e) =>
                  setForm({
                    ...form,
                    aspect_ratio: e.target.value as AspectRatio,
                  })
                }
                className="studio-input"
              >
                <option value="9:16">9:16 (Vertical)</option>
                <option value="16:9">16:9 (Horizontal)</option>
                <option value="1:1">1:1 (Square)</option>
                <option value="4:5">4:5 (Feed)</option>
              </select>
            </div>
            <div>
              <label className="studio-label" htmlFor="camp-date">
                Launch Date
              </label>
              <input
                id="camp-date"
                type="date"
                value={form.target_launch_date}
                onChange={(e) =>
                  setForm({ ...form, target_launch_date: e.target.value })
                }
                className="studio-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="studio-label" htmlFor="camp-budget">
                Budget (Optional)
              </label>
              <input
                id="camp-budget"
                type="number"
                min="0"
                step="0.01"
                value={form.budget_amount}
                onChange={(e) =>
                  setForm({ ...form, budget_amount: e.target.value })
                }
                placeholder="0.00"
                className="studio-input"
              />
            </div>
            <div>
              <label className="studio-label" htmlFor="camp-currency">
                Currency
              </label>
              <select
                id="camp-currency"
                value={form.currency}
                onChange={(e) =>
                  setForm({
                    ...form,
                    currency: e.target.value as CurrencyCode,
                  })
                }
                className="studio-input"
              >
                <option value="INR">INR</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="AED">AED</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="studio-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="studio-btn-primary"
            >
              {saving
                ? "Saving..."
                : editing
                  ? "Save Changes"
                  : "Create Campaign"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Campaign"
        message={
          deleteTarget
            ? `Delete campaign "${deleteTarget.name}"? This cannot be undone.`
            : ""
        }
        confirmLabel="Delete Campaign"
        busy={deleting}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
