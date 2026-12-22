"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, User } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { HealthResponse } from "@/lib/types";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    let active = true;
    const check = async () => {
      try {
        const res = await api.health();
        if (active) {
          setHealth(res);
          setHealthError(false);
        }
      } catch {
        if (active) {
          setHealth(null);
          setHealthError(true);
        }
      }
    };
    void check();
    const timer = window.setInterval(() => void check(), 30000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  return (
    <div className="flex min-h-screen w-full">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/[0.08] bg-obsidian-950/85 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="rounded-xl border border-white/[0.08] bg-obsidian-850 p-2 text-zinc-300 hover:bg-obsidian-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-obsidian-850 px-3 py-1.5 text-xs">
              <span
                className={`h-2 w-2 rounded-full ${
                  health?.status === "ok"
                    ? "bg-emerald-400"
                    : healthError
                      ? "bg-red-400"
                      : "bg-amber-400"
                }`}
              />
              <span className="text-zinc-300">
                {health?.status === "ok"
                  ? `API Live · ${health.database.dialect.toUpperCase()}`
                  : healthError
                    ? "API Offline"
                    : "Connecting..."}
              </span>
              {health?.ffmpeg.available && (
                <span className="hidden border-l border-white/[0.1] pl-2 text-zinc-500 sm:inline">
                  FFmpeg Ready
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/auth"
              className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-obsidian-850 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-white/[0.18] hover:bg-obsidian-800"
            >
              <User className="h-3.5 w-3.5 text-cinema-amber" />
              <span>{user ? user.full_name : "Sign In"}</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
