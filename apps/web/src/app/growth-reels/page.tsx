"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import { api } from "@/lib/api";
import type {
  Campaign,
  GrowthReelCategory,
  GrowthReelConcept,
} from "@/lib/types";
import { EmptyState } from "@/components/EmptyState";
import { ConfirmDialog, Modal } from "@/components/Modal";

const CATEGORIES: Array<{ value: GrowthReelCategory; label: string }> = [
  { value: "cinematic_storytelling", label: "Cinematic Storytelling" },
  { value: "futuristic_tech", label: "Futuristic Tech Concepts" },
  { value: "fantasy_scifi", label: "Fantasy & Sci-Fi" },
  { value: "abstract_visual", label: "Abstract Visual Experiences" },
  { value: "emotional_storytelling", label: "Emotional Storytelling" },
  { value: "satisfying_vfx", label: "Satisfying VFX" },
  { value: "creative_transformation", label: "Creative Transformations" },
  { value: "surreal_environment", label: "Surreal Environments" },
  { value: "original_entertainment", label: "Original Entertainment" },
  { value: "visual_experiment", label: "Visual Experiments" },
];

export default function GrowthReelsPage() {
  const [concepts, setConcepts] = useState<GrowthReelConcept[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState({
    campaign_id: "",
    title: "",
    category: "cinematic_storytelling" as GrowthReelCategory,
    language: "en",
    target_duration_sec: 30,
    hook_text: "",
    script_body: "",
    visual_prompts_text: "",
  });

  const [reviewTarget, setReviewTarget] = useState<GrowthReelConcept | null>(null);
  const [reviewNotes, setReviewNotes] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<GrowthReelConcept | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [conceptList, campRes] = await Promise.all([
        api.growthReels.list(),
        api.campaigns.list({ mode: "growth_reel", limit: 100 }),
      ]);
      setConcepts(conceptList);
      setCampaigns(campRes.items);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load Growth Reels."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreate = () => {
    setForm({
      campaign_id: campaigns[0]?.id || "",
      title: "",
      category: "cinematic_storytelling",
      language: "en",
      target_duration_sec: 30,
      hook_text: "",
      script_body: "",
      visual_prompts_text: "",
    });
    setFormError(null);
    setCreateOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.campaign_id) {
      setFormError("Select a Growth Reel campaign first.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await api.growthReels.create({
        campaign_id: form.campaign_id,
        title: form.title,
        category: form.category,
        language: form.language,
        target_duration_sec: Number(form.target_duration_sec),
        hook_text: form.hook_text,
        script_body: form.script_body,
        storyboard: [],
        visual_prompts: form.visual_prompts_text
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean),
      });
      setCreateOpen(false);
      await loadData();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save concept."
      );
    } finally {
      setSaving(false);
    }
  };

  const submitReview = async (decision: "approved" | "rejected") => {
    if (!reviewTarget) return;
    if (reviewNotes.trim().length < 5) {
      setReviewError("Provide at least 5 characters of review notes.");
      return;
    }
    setReviewBusy(true);
    setReviewError(null);
    try {
      await api.growthReels.review(reviewTarget.id, {
        decision,
        notes: reviewNotes.trim(),
      });
      setReviewTarget(null);
      setReviewNotes("");
      await loadData();
    } catch (err) {
      setReviewError(
        err instanceof Error ? err.message : "Failed to submit review."
      );
    } finally {
      setReviewBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.growthReels.delete(deleteTarget.id);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete concept."
      );
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const badgeForCompliance = (status: GrowthReelConcept["compliance_status"]) => {
    if (status === "passed") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
          <CheckCircle2 className="h-3 w-3" /> Passed
        </span>
      );
    }
    if (status === "override_approved") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
          <AlertTriangle className="h-3 w-3" /> Override Approved
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-500/35 bg-red-500/15 px-2.5 py-0.5 text-[11px] font-medium text-red-300">
        <ShieldAlert className="h-3 w-3" /> Flagged
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cinema-teal">
            Mode A · Strictly Brand-Free
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">
            Growth Reels Studio
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-zinc-400">
            Original viral short-form concepts with mandatory backend compliance
            scanning for brand names, product names, pricing, links, and sales
            CTAs.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={campaigns.length === 0}
          className="studio-btn-primary"
        >
          <Plus className="h-4 w-4" />
          New Concept
        </button>
      </div>

      <div className="rounded-2xl border border-teal-500/25 bg-teal-500/5 p-4 text-xs text-teal-200/90">
        <strong>Strict Rules Enforced:</strong> No product names, no brand names,
        no logos, no pricing, no shopping links, and no promotional CTAs. Every
        save automatically cross-checks your text against all registered entries
        in the Brand Promotion Product Library.
      </div>

      {campaigns.length === 0 && !loading && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          <span>Create a campaign with mode set to Growth Reel first.</span>
          <Link href="/campaigns" className="studio-btn-primary">
            Go to Campaigns
          </Link>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
          <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="studio-card p-10 text-center text-sm text-zinc-400">
          Loading Growth Reel concepts...
        </div>
      ) : concepts.length === 0 ? (
        <div className="studio-card p-6">
          <EmptyState
            icon={Sparkles}
            title="No Growth Reel concepts yet"
            description="Create an original cinematic, sci-fi, VFX, or storytelling concept. Our compliance validator will scan every field automatically."
            action={
              campaigns.length > 0 ? (
                <button
                  type="button"
                  onClick={openCreate}
                  className="studio-btn-primary"
                >
                  <Plus className="h-4 w-4" />
                  Create First Concept
                </button>
              ) : (
                <Link href="/campaigns" className="studio-btn-primary">
                  Create Growth Reel Campaign
                </Link>
              )
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {concepts.map((c) => (
            <article key={c.id} className="studio-card space-y-4 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-white">
                    {c.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    {c.campaign_name} · {c.category.replace(/_/g, " ")} ·{" "}
                    {c.target_duration_sec}s · {c.language.toUpperCase()}
                  </p>
                </div>
                {badgeForCompliance(c.compliance_status)}
              </div>

              {c.hook_text && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    Hook
                  </p>
                  <p className="mt-1 text-sm text-zinc-200">{c.hook_text}</p>
                </div>
              )}

              {c.script_body && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    Script
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-xs text-zinc-400">
                    {c.script_body}
                  </p>
                </div>
              )}

              {c.compliance_findings.length > 0 && (
                <div className="rounded-xl border border-red-500/25 bg-red-500/10 p-3.5">
                  <p className="text-xs font-semibold text-red-200">
                    Compliance Findings ({c.compliance_findings.length})
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs text-red-300/90">
                    {c.compliance_findings.map((f, idx) => (
                      <li key={idx}>
                        <span className="font-mono text-red-200">
                          [{f.field}]
                        </span>{" "}
                        Matched <strong>&ldquo;{f.matched_term}&rdquo;</strong> —{" "}
                        {f.explanation}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {c.human_review_notes && (
                <p className="text-xs text-zinc-400">
                  <strong>Human Review ({c.reviewed_by}):</strong>{" "}
                  {c.human_review_notes}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setReviewTarget(c);
                    setReviewNotes(c.human_review_notes || "");
                    setReviewError(null);
                  }}
                  className="studio-btn-secondary py-1.5 text-xs"
                >
                  Human Review
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(c)}
                  className="rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-300 hover:bg-red-500/20"
                  aria-label={`Delete ${c.title}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={createOpen}
        title="New Growth Reel Concept"
        subtitle="Only Growth Reel campaigns appear here. Compliance validation runs automatically on save."
        onClose={() => setCreateOpen(false)}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
              {formError}
            </div>
          )}

          <div>
            <label className="studio-label" htmlFor="gr-campaign">
              Growth Reel Campaign *
            </label>
            <select
              id="gr-campaign"
              required
              value={form.campaign_id}
              onChange={(e) =>
                setForm({ ...form, campaign_id: e.target.value })
              }
              className="studio-input"
            >
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.project_title})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="studio-label" htmlFor="gr-title">
                Concept Title *
              </label>
              <input
                id="gr-title"
                required
                minLength={2}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Gravity-Free Rain Over Neon Alley"
                className="studio-input"
              />
            </div>
            <div>
              <label className="studio-label" htmlFor="gr-cat">
                Category
              </label>
              <select
                id="gr-cat"
                value={form.category}
                onChange={(e) =>
                  setForm({
                    ...form,
                    category: e.target.value as GrowthReelCategory,
                  })
                }
                className="studio-input"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="studio-label" htmlFor="gr-dur">
                Duration (sec)
              </label>
              <input
                id="gr-dur"
                type="number"
                min={5}
                max={180}
                value={form.target_duration_sec}
                onChange={(e) =>
                  setForm({
                    ...form,
                    target_duration_sec: Number(e.target.value),
                  })
                }
                className="studio-input"
              />
            </div>
            <div>
              <label className="studio-label" htmlFor="gr-lang">
                Language
              </label>
              <select
                id="gr-lang"
                value={form.language}
                onChange={(e) => setForm({ ...form, language: e.target.value })}
                className="studio-input"
              >
                <option value="en">English (en)</option>
                <option value="hi">Hindi (hi)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="studio-label" htmlFor="gr-hook">
              Opening Hook
            </label>
            <input
              id="gr-hook"
              value={form.hook_text}
              onChange={(e) => setForm({ ...form, hook_text: e.target.value })}
              placeholder="First 3 seconds visual/audio hook..."
              className="studio-input"
            />
          </div>

          <div>
            <label className="studio-label" htmlFor="gr-script">
              Script
            </label>
            <textarea
              id="gr-script"
              rows={4}
              value={form.script_body}
              onChange={(e) =>
                setForm({ ...form, script_body: e.target.value })
              }
              placeholder="Full original narrative script (no brands, prices, or promo CTAs)..."
              className="studio-input"
            />
          </div>

          <div>
            <label className="studio-label" htmlFor="gr-prompts">
              Visual Prompts (one per line)
            </label>
            <textarea
              id="gr-prompts"
              rows={3}
              value={form.visual_prompts_text}
              onChange={(e) =>
                setForm({ ...form, visual_prompts_text: e.target.value })
              }
              placeholder="Slow-motion macro raindrop reflecting amber city lights..."
              className="studio-input"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="studio-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className="studio-btn-primary">
              {saving ? "Validating & Saving..." : "Save & Run Compliance Check"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(reviewTarget)}
        title="Human Compliance Review"
        subtitle="Decisions and manual overrides are permanently recorded in audit_logs."
        onClose={() => setReviewTarget(null)}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          {reviewError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
              {reviewError}
            </div>
          )}
          <div>
            <label className="studio-label" htmlFor="gr-review-notes">
              Review Notes *
            </label>
            <textarea
              id="gr-review-notes"
              rows={3}
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder="Explain why this concept is approved or rejected..."
              className="studio-input"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              disabled={reviewBusy}
              onClick={() => void submitReview("rejected")}
              className="studio-btn-danger"
            >
              Reject
            </button>
            <button
              type="button"
              disabled={reviewBusy}
              onClick={() => void submitReview("approved")}
              className="studio-btn-primary"
            >
              Approve / Override
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Growth Reel Concept"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.title}"? This cannot be undone.`
            : ""
        }
        busy={deleting}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
