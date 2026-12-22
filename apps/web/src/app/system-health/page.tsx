"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Activity, CheckCircle2, RefreshCw, XCircle } from "lucide-react";
import { api } from "@/lib/api";
import type { AuditLogEntry, HealthResponse } from "@/lib/types";

export default function SystemHealthPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [h, audit] = await Promise.all([
        api.health(),
        api.auditLogs.list(30),
      ]);
      setHealth(h);
      setLogs(audit);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch system health.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cinema-amber">
            Live Operations
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">
            System Health & Audit Log
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Real runtime status reported by the FastAPI backend and immutable
            audit entries for compliance, approvals, and mode violations.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="studio-btn-secondary"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
          {error}
        </div>
      )}

      {health && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="studio-card p-5">
            <div className="flex items-center gap-2 text-sm font-medium text-white">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              Database ({health.database.dialect})
            </div>
            <p className="mt-2 text-xs text-zinc-400">
              {health.database.connected ? "Connected" : health.database.error}
            </p>
          </div>
          <div className="studio-card p-5">
            <div className="flex items-center gap-2 text-sm font-medium text-white">
              {health.ffmpeg.available ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <XCircle className="h-4 w-4 text-zinc-500" />
              )}
              FFmpeg Media Engine
            </div>
            <p className="mt-2 truncate text-xs text-zinc-400">
              {health.ffmpeg.version || "Not detected on PATH"}
            </p>
          </div>
          <div className="studio-card p-5">
            <div className="flex items-center gap-2 text-sm font-medium text-white">
              <Activity className="h-4 w-4 text-cinema-amber" />
              Auth Enforcement
            </div>
            <p className="mt-2 text-xs text-zinc-400">
              {health.auth_required
                ? "Strict JWT required (production)"
                : "Open local dev mode (AUTH_REQUIRED=false)"}
            </p>
          </div>
        </div>
      )}

      <div className="studio-card p-6">
        <h2 className="mb-4 text-base font-semibold text-white">
          Recent Audit Events
        </h2>
        {logs.length === 0 ? (
          <p className="text-sm text-zinc-500">No audit events recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-white/[0.08] text-[11px] uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="py-2.5 pr-4">Event</th>
                  <th className="py-2.5 pr-4">Entity</th>
                  <th className="py-2.5 pr-4">Actor</th>
                  <th className="py-2.5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-zinc-300">
                {logs.map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-2.5 pr-4 font-mono text-cinema-gold">
                      {entry.event_type}
                    </td>
                    <td className="py-2.5 pr-4">
                      {entry.entity_type} ({entry.entity_id.slice(0, 8)}...)
                    </td>
                    <td className="py-2.5 pr-4">{entry.actor}</td>
                    <td className="py-2.5 text-zinc-500">
                      {new Date(entry.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
