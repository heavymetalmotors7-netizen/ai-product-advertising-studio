"use client";

import React, { useState } from "react";
import { CheckCircle2, LogOut, ShieldCheck, UserCheck } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";

export default function AuthPage() {
  const { user, authRequired, loading, login, register, logout, refreshUser } =
    useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [profileName, setProfileName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === "login") {
        await login(email, password);
        setNotice("Signed in successfully.");
      } else {
        await register(email, fullName, password);
        setNotice("Account created and signed in.");
      }
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetName = profileName.trim();
    if (targetName.length < 2) {
      setError("Full name must be at least 2 characters.");
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await api.auth.updateMe({ full_name: targetName });
      await refreshUser();
      setNotice("Profile updated.");
      setProfileName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cinema-amber">
          Authentication-Ready Architecture
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">
          Auth & Access
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Password-hashed JWT accounts stored in PostgreSQL/SQLite. The first
          registered account automatically receives the <span className="text-zinc-200">admin</span> role.
        </p>
      </div>

      <div className="studio-card flex items-start gap-3 p-4 text-sm">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-cinema-amber" />
        <div>
          <p className="font-medium text-zinc-100">
            Enforcement Mode:{" "}
            <span className="text-cinema-gold">
              {authRequired
                ? "Strict (AUTH_REQUIRED=true)"
                : "Development Open Access (AUTH_REQUIRED=false)"}
            </span>
          </p>
          <p className="mt-0.5 text-xs text-zinc-400">
            Set <code className="font-mono text-zinc-300">AUTH_REQUIRED=true</code>{" "}
            and a strong{" "}
            <code className="font-mono text-zinc-300">JWT_SECRET_KEY</code> in
            your environment before production deployment.
          </p>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-sm text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-3.5 text-sm text-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="studio-card p-8 text-center text-sm text-zinc-400">
          Checking session...
        </div>
      ) : user ? (
        <div className="studio-card space-y-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-cinema-amber/30 bg-cinema-amber/10 text-cinema-gold">
                <UserCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">
                  {user.full_name}
                </h2>
                <p className="text-xs text-zinc-400">
                  {user.email} · Role:{" "}
                  <span className="capitalize text-cinema-gold">{user.role}</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="studio-btn-secondary"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>

          <form onSubmit={handleProfileSave} className="space-y-4">
            <div>
              <label className="studio-label" htmlFor="profile-name">
                Update Display Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder={user.full_name}
                className="studio-input"
              />
            </div>
            <button type="submit" disabled={busy} className="studio-btn-primary">
              {busy ? "Saving..." : "Update Profile"}
            </button>
          </form>
        </div>
      ) : (
        <div className="studio-card p-6">
          <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl border border-white/[0.08] bg-obsidian-900 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`rounded-lg py-2 text-sm font-medium transition ${
                mode === "login"
                  ? "bg-cinema-amber text-obsidian-950"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`rounded-lg py-2 text-sm font-medium transition ${
                mode === "register"
                  ? "bg-cinema-amber text-obsidian-950"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <label className="studio-label" htmlFor="auth-name">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Studio Director"
                  className="studio-input"
                />
              </div>
            )}

            <div>
              <label className="studio-label" htmlFor="auth-email">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@studio.com"
                className="studio-input"
              />
            </div>

            <div>
              <label className="studio-label" htmlFor="auth-password">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={mode === "register" ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === "register" ? "Minimum 8 characters" : "Your password"
                }
                className="studio-input"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="studio-btn-primary w-full"
            >
              {busy
                ? "Please wait..."
                : mode === "login"
                  ? "Sign In"
                  : "Create Studio Account"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
