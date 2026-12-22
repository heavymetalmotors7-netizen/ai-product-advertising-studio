"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Save } from "lucide-react";
import { api } from "@/lib/api";
import type {
  AppSettings,
  AspectRatio,
  CurrencyCode,
  TargetMarket,
} from "@/lib/types";

export default function SettingsPage() {
  const [form, setForm] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.settings.get();
      setForm(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setError(null);
    setSavedNotice(null);
    try {
      const updated = await api.settings.update({
        studio_name: form.studio_name,
        studio_tagline: form.studio_tagline,
        default_market: form.default_market,
        default_currency: form.default_currency,
        default_language: form.default_language,
        default_aspect_ratio: form.default_aspect_ratio,
        timezone: form.timezone,
        strict_mode_separation: form.strict_mode_separation,
        watermark_drafts: form.watermark_drafts,
      });
      setForm(updated);
      setSavedNotice("Settings saved to database.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cinema-amber">
          System Configuration
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">
          Application Settings
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Persisted studio defaults for India and international production
          workflows. Secrets and API keys stay strictly in environment variables.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
          <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
          <span>{savedNotice}</span>
        </div>
      )}

      {loading || !form ? (
        <div className="studio-card p-10 text-center text-sm text-zinc-400">
          Loading studio settings...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="studio-card space-y-6 p-6">
          <div className="space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
              Studio Identity
            </h2>
            <div>
              <label className="studio-label" htmlFor="set-name">
                Studio Name
              </label>
              <input
                id="set-name"
                type="text"
                required
                minLength={2}
                value={form.studio_name}
                onChange={(e) =>
                  setForm({ ...form, studio_name: e.target.value })
                }
                className="studio-input"
              />
            </div>
            <div>
              <label className="studio-label" htmlFor="set-tagline">
                Tagline
              </label>
              <textarea
                id="set-tagline"
                rows={2}
                value={form.studio_tagline}
                onChange={(e) =>
                  setForm({ ...form, studio_tagline: e.target.value })
                }
                className="studio-input"
              />
            </div>
          </div>

          <div className="space-y-4 border-t border-white/[0.08] pt-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
              Regional & Production Defaults
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="studio-label" htmlFor="set-market">
                  Default Market
                </label>
                <select
                  id="set-market"
                  value={form.default_market}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      default_market: e.target.value as TargetMarket,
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
                <label className="studio-label" htmlFor="set-currency">
                  Default Currency
                </label>
                <select
                  id="set-currency"
                  value={form.default_currency}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      default_currency: e.target.value as CurrencyCode,
                    })
                  }
                  className="studio-input"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="AED">AED</option>
                </select>
              </div>
              <div>
                <label className="studio-label" htmlFor="set-lang">
                  Default Language
                </label>
                <input
                  id="set-lang"
                  type="text"
                  value={form.default_language}
                  onChange={(e) =>
                    setForm({ ...form, default_language: e.target.value })
                  }
                  className="studio-input"
                />
              </div>
              <div>
                <label className="studio-label" htmlFor="set-ratio">
                  Default Export Ratio
                </label>
                <select
                  id="set-ratio"
                  value={form.default_aspect_ratio}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      default_aspect_ratio: e.target.value as AspectRatio,
                    })
                  }
                  className="studio-input"
                >
                  <option value="9:16">9:16 (Vertical Reels/Shorts)</option>
                  <option value="16:9">16:9 (Horizontal YouTube)</option>
                  <option value="1:1">1:1 (Square)</option>
                  <option value="4:5">4:5 (Social Feed)</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="studio-label" htmlFor="set-tz">
                  Timezone
                </label>
                <input
                  id="set-tz"
                  type="text"
                  value={form.timezone}
                  onChange={(e) =>
                    setForm({ ...form, timezone: e.target.value })
                  }
                  className="studio-input"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3 border-t border-white/[0.08] pt-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
              Production Guardrails
            </h2>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/[0.08] bg-obsidian-900/70 p-4">
              <input
                type="checkbox"
                checked={form.strict_mode_separation}
                onChange={(e) =>
                  setForm({
                    ...form,
                    strict_mode_separation: e.target.checked,
                  })
                }
                className="mt-1 h-4 w-4 accent-amber-500"
              />
              <div>
                <p className="text-sm font-medium text-white">
                  Enforce Strict Mode Separation
                </p>
                <p className="text-xs text-zinc-400">
                  Keep Growth Reels free of brands, product names, logos,
                  promotional messaging, and shopping links.
                </p>
              </div>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/[0.08] bg-obsidian-900/70 p-4">
              <input
                type="checkbox"
                checked={form.watermark_drafts}
                onChange={(e) =>
                  setForm({ ...form, watermark_drafts: e.target.checked })
                }
                className="mt-1 h-4 w-4 accent-amber-500"
              />
              <div>
                <p className="text-sm font-medium text-white">
                  Watermark Unapproved Drafts
                </p>
                <p className="text-xs text-zinc-400">
                  Apply review watermark preference for pre-approval renders
                  (used by Phase 3 FFmpeg assembly).
                </p>
              </div>
            </label>
          </div>

          <div className="flex items-center justify-between border-t border-white/[0.08] pt-5">
            <span className="text-xs text-zinc-500">
              Last updated: {new Date(form.updated_at).toLocaleString()}
            </span>
            <button
              type="submit"
              disabled={saving}
              className="studio-btn-primary"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
