"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, Package, Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import type { BrandProduct, PermissionStatus } from "@/lib/types";
import { EmptyState } from "@/components/EmptyState";
import { ConfirmDialog, Modal } from "@/components/Modal";

const PERMISSION_STYLES: Record<PermissionStatus, string> = {
  pending: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  authorized: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  restricted: "border-orange-500/30 bg-orange-500/10 text-orange-300",
  revoked: "border-red-500/30 bg-red-500/10 text-red-300",
};

export default function ProductsPage() {
  const [products, setProducts] = useState<BrandProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BrandProduct | null>(null);

  const [form, setForm] = useState({
    name: "",
    brand_name: "",
    category: "General",
    description: "",
    verified_specs_text: "",
    client_claims_text: "",
    permission_status: "pending" as PermissionStatus,
    licensing_notes: "",
  });

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setProducts(await api.products.list());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load products.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      await api.products.create({
        name: form.name,
        brand_name: form.brand_name,
        category: form.category,
        description: form.description,
        verified_specs: form.verified_specs_text
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        client_claims: form.client_claims_text
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        permission_status: form.permission_status,
        licensing_notes: form.licensing_notes,
      });
      setCreateOpen(false);
      await loadProducts();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to create product.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.products.delete(deleteTarget.id);
      setDeleteTarget(null);
      await loadProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete product.");
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cinema-amber">
            Brand Promotion Library
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">
            Product Library
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Authorized products only. All registered brand and product names are
            automatically blocked inside Growth Reels.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm({
              name: "",
              brand_name: "",
              category: "General",
              description: "",
              verified_specs_text: "",
              client_claims_text: "",
              permission_status: "pending",
              licensing_notes: "",
            });
            setFormError(null);
            setCreateOpen(true);
          }}
          className="studio-btn-primary"
        >
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
          <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="studio-card p-10 text-center text-sm text-zinc-400">
          Loading products...
        </div>
      ) : products.length === 0 ? (
        <div className="studio-card p-6">
          <EmptyState
            icon={Package}
            title="No products registered"
            description="Register authorized client products with verified specifications separated from client-provided claims."
            action={
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="studio-btn-primary"
              >
                <Plus className="h-4 w-4" /> Add Product
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {products.map((p) => (
            <article key={p.id} className="studio-card space-y-3 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-white">{p.name}</h2>
                  <p className="text-xs text-zinc-400">
                    {p.brand_name} · {p.category}
                  </p>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${PERMISSION_STYLES[p.permission_status]}`}
                >
                  {p.permission_status}
                </span>
              </div>
              {p.description && (
                <p className="text-xs text-zinc-400">{p.description}</p>
              )}
              <div className="text-[11px] text-zinc-500">
                {p.verified_specs.length} verified specs ·{" "}
                {p.client_claims.length} client claims · {p.asset_count} assets
              </div>
              <div className="flex justify-end border-t border-white/[0.06] pt-3">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(p)}
                  className="rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-300 hover:bg-red-500/20"
                  aria-label={`Delete ${p.name}`}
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
        title="Register Product Reference"
        onClose={() => setCreateOpen(false)}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="studio-label" htmlFor="p-brand">
                Brand Name *
              </label>
              <input
                id="p-brand"
                required
                minLength={2}
                value={form.brand_name}
                onChange={(e) => setForm({ ...form, brand_name: e.target.value })}
                className="studio-input"
              />
            </div>
            <div>
              <label className="studio-label" htmlFor="p-name">
                Product Name *
              </label>
              <input
                id="p-name"
                required
                minLength={2}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="studio-input"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="studio-label" htmlFor="p-cat">
                Category
              </label>
              <input
                id="p-cat"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="studio-input"
              />
            </div>
            <div>
              <label className="studio-label" htmlFor="p-perm">
                Permission Status
              </label>
              <select
                id="p-perm"
                value={form.permission_status}
                onChange={(e) =>
                  setForm({
                    ...form,
                    permission_status: e.target.value as PermissionStatus,
                  })
                }
                className="studio-input"
              >
                <option value="pending">Pending</option>
                <option value="authorized">Authorized</option>
                <option value="restricted">Restricted</option>
                <option value="revoked">Revoked</option>
              </select>
            </div>
          </div>
          <div>
            <label className="studio-label" htmlFor="p-specs">
              Verified Specifications (one per line)
            </label>
            <textarea
              id="p-specs"
              rows={2}
              value={form.verified_specs_text}
              onChange={(e) =>
                setForm({ ...form, verified_specs_text: e.target.value })
              }
              className="studio-input"
            />
          </div>
          <div>
            <label className="studio-label" htmlFor="p-claims">
              Client-Provided Claims (one per line)
            </label>
            <textarea
              id="p-claims"
              rows={2}
              value={form.client_claims_text}
              onChange={(e) =>
                setForm({ ...form, client_claims_text: e.target.value })
              }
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
              {saving ? "Saving..." : "Register Product"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product"
        message={deleteTarget ? `Delete "${deleteTarget.name}"?` : ""}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
