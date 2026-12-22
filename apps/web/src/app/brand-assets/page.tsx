"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Download,
  Image as ImageIcon,
  Trash2,
  Upload,
} from "lucide-react";
import { api } from "@/lib/api";
import type {
  AssetType,
  BrandAsset,
  BrandProduct,
  PermissionStatus,
} from "@/lib/types";
import { EmptyState } from "@/components/EmptyState";
import { ConfirmDialog, Modal } from "@/components/Modal";

export default function BrandAssetsPage() {
  const [assets, setAssets] = useState<BrandAsset[]>([]);
  const [products, setProducts] = useState<BrandProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [assetType, setAssetType] = useState<AssetType>("product_image");
  const [productId, setProductId] = useState("");
  const [permissionStatus, setPermissionStatus] =
    useState<PermissionStatus>("pending");
  const [licensingInfo, setLicensingInfo] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<BrandAsset | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [assetList, prodList] = await Promise.all([
        api.brandAssets.list(),
        api.products.list(),
      ]);
      setAssets(assetList);
      setProducts(prodList);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load assets.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setUploadError("Please choose a PNG, JPG, WEBP, MP4, MOV, or WEBM file.");
      return;
    }
    setUploading(true);
    setUploadError(null);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("title", title.trim());
    fd.append("asset_type", assetType);
    fd.append("permission_status", permissionStatus);
    fd.append("product_id", productId);
    fd.append("licensing_info", licensingInfo.trim());

    try {
      await api.brandAssets.upload(fd);
      setUploadOpen(false);
      setFile(null);
      setTitle("");
      setLicensingInfo("");
      await loadData();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.brandAssets.delete(deleteTarget.id);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete asset.");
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
            Brand Asset Library
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Validated uploads (magic-byte verified, SHA-256 hashed, size-capped)
            for authorized commercial campaigns only.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setUploadError(null);
            setUploadOpen(true);
          }}
          className="studio-btn-primary"
        >
          <Upload className="h-4 w-4" /> Upload Asset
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
          Loading brand assets...
        </div>
      ) : assets.length === 0 ? (
        <div className="studio-card p-6">
          <EmptyState
            icon={ImageIcon}
            title="No brand assets uploaded"
            description="Upload authorized product images, transparent PNGs, logos, packaging references, or product videos."
            action={
              <button
                type="button"
                onClick={() => setUploadOpen(true)}
                className="studio-btn-primary"
              >
                <Upload className="h-4 w-4" /> Upload Asset
              </button>
            }
          />
        </div>
      ) : (
        <div className="studio-card overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-white/[0.08] bg-obsidian-900/70 text-[11px] uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="px-5 py-3.5 font-medium">Asset</th>
                <th className="px-4 py-3.5 font-medium">Type</th>
                <th className="px-4 py-3.5 font-medium">Product</th>
                <th className="px-4 py-3.5 font-medium">Permission</th>
                <th className="px-4 py-3.5 font-medium">Size</th>
                <th className="px-5 py-3.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {assets.map((a) => (
                <tr key={a.id} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-white">{a.title}</div>
                    <div className="font-mono text-[11px] text-zinc-500">
                      {a.file_name} · sha256:{a.sha256_hash.slice(0, 10)}...
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs capitalize text-zinc-300">
                    {a.asset_type.replace(/_/g, " ")}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-zinc-400">
                    {a.product_name || "Unlinked"}
                  </td>
                  <td className="px-4 py-3.5 text-xs capitalize text-zinc-300">
                    {a.permission_status}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-zinc-400">
                    {(a.file_size_bytes / 1024).toFixed(1)} KB
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex gap-1.5">
                      <a
                        href={api.brandAssets.fileUrl(a.id)}
                        className="rounded-lg border border-white/[0.08] bg-obsidian-800 p-2 text-zinc-300 hover:bg-obsidian-700 hover:text-white"
                        aria-label={`Download ${a.title}`}
                      >
                        <Download className="h-3.5 w-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(a)}
                        className="rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-300 hover:bg-red-500/20"
                        aria-label={`Delete ${a.title}`}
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
        open={uploadOpen}
        title="Upload Authorized Brand Asset"
        subtitle="Allowed: PNG, JPG, WEBP (max 15 MB) or MP4, MOV, WEBM (max 50 MB). Never upload brand assets for Growth Reels."
        onClose={() => setUploadOpen(false)}
      >
        <form onSubmit={handleUpload} className="space-y-4">
          {uploadError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
              {uploadError}
            </div>
          )}
          <div>
            <label className="studio-label" htmlFor="ba-title">
              Asset Title *
            </label>
            <input
              id="ba-title"
              required
              minLength={2}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="studio-input"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="studio-label" htmlFor="ba-type">
                Asset Type
              </label>
              <select
                id="ba-type"
                value={assetType}
                onChange={(e) => setAssetType(e.target.value as AssetType)}
                className="studio-input"
              >
                <option value="product_image">Product Image</option>
                <option value="transparent_product">Transparent Product</option>
                <option value="brand_logo">Authorized Brand Logo</option>
                <option value="packaging_reference">Packaging Reference</option>
                <option value="product_video">Product Video</option>
                <option value="client_asset">Client-Provided Asset</option>
              </select>
            </div>
            <div>
              <label className="studio-label" htmlFor="ba-perm">
                Permission Status
              </label>
              <select
                id="ba-perm"
                value={permissionStatus}
                onChange={(e) =>
                  setPermissionStatus(e.target.value as PermissionStatus)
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
            <label className="studio-label" htmlFor="ba-prod">
              Link to Product (Optional)
            </label>
            <select
              id="ba-prod"
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="studio-input"
            >
              <option value="">Unlinked</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.brand_name} — {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="studio-label" htmlFor="ba-license">
              Licensing / Authorization Notes
            </label>
            <input
              id="ba-license"
              value={licensingInfo}
              onChange={(e) => setLicensingInfo(e.target.value)}
              placeholder="Client email approval date, license ref..."
              className="studio-input"
            />
          </div>
          <div>
            <label className="studio-label" htmlFor="ba-file">
              File *
            </label>
            <input
              id="ba-file"
              type="file"
              required
              accept="image/png,image/jpeg,image/webp,video/mp4,video/quicktime,video/webm"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="studio-input"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setUploadOpen(false)}
              className="studio-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="studio-btn-primary"
            >
              {uploading ? "Validating & Uploading..." : "Upload Asset"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Brand Asset"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.title}" and remove its stored file?`
            : ""
        }
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
