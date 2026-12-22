"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  History,
  Megaphone,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import { api } from "@/lib/api";
import type { BrandBrief, BrandProduct, Campaign, TargetMarket } from "@/lib/types";
import { EmptyState } from "@/components/EmptyState";
import { ConfirmDialog, Modal } from "@/components/Modal";

const APPROVAL_STYLES: Record<string, string> = {
  draft: "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
  submitted_for_review: "border-amber-500/35 bg-amber-500/15 text-amber-300",
  changes_requested: "border-orange-500/35 bg-orange-500/15 text-orange-300",
  approved: "border-emerald-500/35 bg-emerald-500/15 text-emerald-300",
  rejected: "border-red-500/35 bg-red-500/15 text-red-300",
};

export default function BrandPromotionPage() {
  const [briefs, setBriefs] = useState<BrandBrief[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [products, setProducts] = useState<BrandProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState({
    campaign_id: "",
    product_id: "",
    exact_product_name: "",
    brand_name: "",
    product_category: "General",
    objective: "",
    target_audience: "",
    market: "india" as TargetMarket,
    language: "en",
    selected_features_text: "",
    client_claims_text: "",
    concept_summary: "",
    script_body: "",
    cta_text: "",
    destination_url: "",
    disclosure_required: true,
    disclosure_text: "Paid partnership / Sponsored advertisement",
  });

  const [historyBrief, setHistoryBrief] = useState<BrandBrief | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BrandBrief | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [briefList, campRes, prodList] = await Promise.all([
        api.brandPromotion.listBriefs(),
        api.campaigns.list({ mode: "brand_promotion", limit: 100 }),
        api.products.list(),
      ]);
      setBriefs(briefList);
      setCampaigns(campRes.items);
      setProducts(prodList);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load Brand Promotion briefs."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const applyProductPreset = (prodId: string) => {
    const p = products.find((item) => item.id === prodId);
    if (!p) {
      setForm((prev) => ({ ...prev, product_id: "" }));
      return;
    }
    setForm((prev) => ({
      ...prev,
      product_id: p.id,
      exact_product_name: p.name,
      brand_name: p.brand_name,
      product_category: p.category,
      selected_features_text: p.verified_specs.join("\n"),
      client_claims_text: p.client_claims.join("\n"),
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      await api.brandPromotion.createBrief({
        campaign_id: form.campaign_id,
        product_id: form.product_id || null,
        exact_product_name: form.exact_product_name,
        brand_name: form.brand_name,
        product_category: form.product_category,
        objective: form.objective,
        target_audience: form.target_audience,
        market: form.market,
        language: form.language,
        selected_features: form.selected_features_text
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        client_claims: form.client_claims_text
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        concept_summary: form.concept_summary,
        script_body: form.script_body,
        cta_text: form.cta_text,
        destination_url: form.destination_url,
        disclosure_required: form.disclosure_required,
        disclosure_text: form.disclosure_text,
      });
      setCreateOpen(false);
      await loadData();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to create commercial brief."
      );
    } finally {
      setSaving(false);
    }
  };

  const triggerApproval = async (
    brief: BrandBrief,
    action: "submit" | "request_changes" | "approve" | "reject"
  ) => {
    setError(null);
    try {
      await api.brandPromotion.approvalAction(brief.id, { action });
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Workflow transition failed."
      );
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.brandPromotion.deleteBrief(deleteTarget.id);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete brief.");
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
            Mode B · Commercial Client Workflow
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">
            Brand Promotion Studio
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-zinc-400">
            Authorized product commercials with verified facts separated from
            client claims, disclosures, approval state machine, and immutable
            revision history.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/products" className="studio-btn-secondary">
            Product Library
          </Link>
          <button
            type="button"
            disabled={campaigns.length === 0}
            onClick={() => {
              setForm((prev) => ({
                ...prev,
                campaign_id: campaigns[0]?.id || "",
                exact_product_name: "",
                brand_name: "",
                product_id: "",
              }));
              setFormError(null);
              setCreateOpen(true);
            }}
            className="studio-btn-primary"
          >
            <Plus className="h-4 w-4" />
            New Commercial Brief
          </button>
        </div>
      </div>

      {campaigns.length === 0 && !loading && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          <span>
            Create a campaign with mode set to Brand Promotion first.
          </span>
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
          Loading commercial briefs...
        </div>
      ) : briefs.length === 0 ? (
        <div className="studio-card p-6">
          <EmptyState
            icon={Megaphone}
            title="No commercial briefs yet"
            description="Create a Brand Promotion brief with authorized product details, verified features, CTAs, and client approval tracking."
            action={
              campaigns.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="studio-btn-primary"
                >
                  <Plus className="h-4 w-4" />
                  Create Brief
                </button>
              ) : (
                <Link href="/campaigns" className="studio-btn-primary">
                  Create Brand Campaign
                </Link>
              )
            }
          />
        </div>
      ) : (
        <div className="space-y-4">
          {briefs.map((b) => (
            <article key={b.id} className="studio-card space-y-4 p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-white">
                    {b.brand_name} — {b.exact_product_name}
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    {b.campaign_name} · Rev {b.revision_number} · {b.market} ·{" "}
                    {b.language.toUpperCase()}
                  </p>
                </div>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${
                    APPROVAL_STYLES[b.approval_status] || ""
                  }`}
                >
                  {b.approval_status.replace(/_/g, " ")}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                    Verified Product Features
                  </p>
                  <ul className="mt-2 space-y-1 text-xs text-zinc-300">
                    {b.selected_features.length > 0 ? (
                      b.selected_features.map((f, i) => <li key={i}>• {f}</li>)
                    ) : (
                      <li className="text-zinc-500">None listed</li>
                    )}
                  </ul>
                </div>

                <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                    Client-Provided Claims (Verify Before Airing)
                  </p>
                  <ul className="mt-2 space-y-1 text-xs text-zinc-300">
                    {b.client_claims.length > 0 ? (
                      b.client_claims.map((c, i) => <li key={i}>• {c}</li>)
                    ) : (
                      <li className="text-zinc-500">None listed</li>
                    )}
                  </ul>
                </div>
              </div>

              {(b.cta_text || b.destination_url) && (
                <div className="flex flex-wrap gap-4 text-xs text-zinc-400">
                  {b.cta_text && (
                    <span>
                      <strong className="text-zinc-200">CTA:</strong> {b.cta_text}
                    </span>
                  )}
                  {b.destination_url && (
                    <span>
                      <strong className="text-zinc-200">URL:</strong>{" "}
                      {b.destination_url}
                    </span>
                  )}
                  {b.disclosure_required && (
                    <span className="text-amber-300">
                      Disclosure: {b.disclosure_text}
                    </span>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  {(b.approval_status === "draft" ||
                    b.approval_status === "changes_requested" ||
                    b.approval_status === "rejected") && (
                    <button
                      type="button"
                      onClick={() => void triggerApproval(b, "submit")}
                      className="studio-btn-primary py-1.5 text-xs"
                    >
                      <Send className="h-3.5 w-3.5" /> Submit for Review
                    </button>
                  )}
                  {b.approval_status === "submitted_for_review" && (
                    <>
                      <button
                        type="button"
                        onClick={() => void triggerApproval(b, "approve")}
                        className="studio-btn-primary py-1.5 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void triggerApproval(b, "request_changes")
                        }
                        className="studio-btn-secondary py-1.5 text-xs"
                      >
                        Request Changes
                      </button>
                      <button
                        type="button"
                        onClick={() => void triggerApproval(b, "reject")}
                        className="studio-btn-danger py-1.5 text-xs"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setHistoryBrief(b)}
                    className="studio-btn-secondary py-1.5 text-xs"
                  >
                    <History className="h-3.5 w-3.5" /> Revisions ({b.revisions.length})
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setDeleteTarget(b)}
                  className="rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-300 hover:bg-red-500/20"
                  aria-label={`Delete brief ${b.exact_product_name}`}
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
        title="New Brand Promotion Brief"
        subtitle="Only brand_promotion campaigns appear here. Keep verified facts separate from client claims."
        onClose={() => setCreateOpen(false)}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="studio-label" htmlFor="bp-campaign">
                Brand Campaign *
              </label>
              <select
                id="bp-campaign"
                required
                value={form.campaign_id}
                onChange={(e) =>
                  setForm({ ...form, campaign_id: e.target.value })
                }
                className="studio-input"
              >
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="studio-label" htmlFor="bp-product">
                Link Product Reference (Optional)
              </label>
              <select
                id="bp-product"
                value={form.product_id}
                onChange={(e) => applyProductPreset(e.target.value)}
                className="studio-input"
              >
                <option value="">Manual entry</option>
                {products.map((p) => (
                  <option
                    key={p.id}
                    value={p.id}
                    disabled={p.permission_status === "revoked"}
                  >
                    {p.brand_name} — {p.name} ({p.permission_status})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="studio-label" htmlFor="bp-brand">
                Brand Name *
              </label>
              <input
                id="bp-brand"
                required
                minLength={2}
                value={form.brand_name}
                onChange={(e) =>
                  setForm({ ...form, brand_name: e.target.value })
                }
                className="studio-input"
              />
            </div>
            <div>
              <label className="studio-label" htmlFor="bp-prod-name">
                Exact Product Name *
              </label>
              <input
                id="bp-prod-name"
                required
                minLength={2}
                value={form.exact_product_name}
                onChange={(e) =>
                  setForm({ ...form, exact_product_name: e.target.value })
                }
                className="studio-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="studio-label" htmlFor="bp-features">
                Verified Features (one per line)
              </label>
              <textarea
                id="bp-features"
                rows={3}
                value={form.selected_features_text}
                onChange={(e) =>
                  setForm({ ...form, selected_features_text: e.target.value })
                }
                className="studio-input"
              />
            </div>
            <div>
              <label className="studio-label" htmlFor="bp-claims">
                Client-Provided Claims (one per line)
              </label>
              <textarea
                id="bp-claims"
                rows={3}
                value={form.client_claims_text}
                onChange={(e) =>
                  setForm({ ...form, client_claims_text: e.target.value })
                }
                className="studio-input"
              />
            </div>
          </div>

          <div>
            <label className="studio-label" htmlFor="bp-script">
              Commercial Script
            </label>
            <textarea
              id="bp-script"
              rows={3}
              value={form.script_body}
              onChange={(e) =>
                setForm({ ...form, script_body: e.target.value })
              }
              className="studio-input"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="studio-label" htmlFor="bp-cta">
                Advertising CTA
              </label>
              <input
                id="bp-cta"
                value={form.cta_text}
                onChange={(e) => setForm({ ...form, cta_text: e.target.value })}
                placeholder="Learn more at brand website"
                className="studio-input"
              />
            </div>
            <div>
              <label className="studio-label" htmlFor="bp-url">
                Destination URL (https://)
              </label>
              <input
                id="bp-url"
                value={form.destination_url}
                onChange={(e) =>
                  setForm({ ...form, destination_url: e.target.value })
                }
                placeholder="https://example.com/product"
                className="studio-input"
              />
            </div>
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
              {saving ? "Creating..." : "Create Commercial Brief"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(historyBrief)}
        title="Revision & Approval History"
        subtitle={historyBrief ? `${historyBrief.brand_name} — ${historyBrief.exact_product_name}` : ""}
        onClose={() => setHistoryBrief(null)}
        maxWidth="max-w-lg"
      >
        <ul className="space-y-3">
          {historyBrief?.revisions.map((r) => (
            <li
              key={r.id}
              className="rounded-xl border border-white/[0.08] bg-obsidian-900/70 p-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold capitalize text-white">
                  Rev {r.revision_number} · {r.action.replace(/_/g, " ")}
                </span>
                <span className="text-zinc-500">
                  {new Date(r.created_at).toLocaleString()}
                </span>
              </div>
              <p className="mt-1 text-zinc-400">By {r.actor_name}</p>
              {r.notes && <p className="mt-1 text-zinc-300">{r.notes}</p>}
            </li>
          ))}
        </ul>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Commercial Brief"
        message={
          deleteTarget
            ? `Delete brief "${deleteTarget.brand_name} — ${deleteTarget.exact_product_name}" and its revision history?`
            : ""
        }
        busy={deleting}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
