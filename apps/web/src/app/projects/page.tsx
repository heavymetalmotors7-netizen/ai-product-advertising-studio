"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Edit3,
  FolderKanban,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { api } from "@/lib/api";
import type { Project, ProjectStatus, TargetMarket } from "@/lib/types";
import { EmptyState } from "@/components/EmptyState";
import { MarketBadge, StatusBadge } from "@/components/StatusBadge";
import { ConfirmDialog, Modal } from "@/components/Modal";

interface ProjectFormState {
  title: string;
  description: string;
  market: TargetMarket;
  status: ProjectStatus;
  primary_language: string;
  tags: string;
}

const DEFAULT_FORM: ProjectFormState = {
  title: "",
  description: "",
  market: "india",
  status: "planning",
  primary_language: "English",
  tags: "",
};

function ProjectsContent() {
  const searchParams = useSearchParams();
  const selectedId = searchParams.get("selected");
  const openedSelectedRef = useRef<string | null>(null);

  const [projects, setProjects] = useState<Project[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [marketFilter, setMarketFilter] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [form, setForm] = useState<ProjectFormState>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.projects.list({
        q: query.trim() || undefined,
        status: statusFilter || undefined,
        market: marketFilter || undefined,
      });
      setProjects(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load projects.");
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter, marketFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadProjects(), 150);
    return () => window.clearTimeout(timer);
  }, [loadProjects]);

  const openCreate = () => {
    setEditing(null);
    setForm(DEFAULT_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = useCallback((project: Project) => {
    setEditing(project);
    setForm({
      title: project.title,
      description: project.description,
      market: project.market,
      status: project.status,
      primary_language: project.primary_language,
      tags: project.tags,
    });
    setFormError(null);
    setModalOpen(true);
  }, []);

  useEffect(() => {
    if (!selectedId || openedSelectedRef.current === selectedId) return;
    const match = projects.find((p) => p.id === selectedId);
    if (match) {
      openedSelectedRef.current = selectedId;
      openEdit(match);
    }
  }, [selectedId, projects, openEdit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.title.trim().length < 2) {
      setFormError("Project title must be at least 2 characters.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (editing) {
        await api.projects.update(editing.id, form);
      } else {
        await api.projects.create(form);
      }
      setModalOpen(false);
      await loadProjects();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save project."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.projects.delete(deleteTarget.id);
      setDeleteTarget(null);
      await loadProjects();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete project.");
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
            Projects
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Organize regional and global production slates across India and
            international markets ({total} total).
          </p>
        </div>
        <button type="button" onClick={openCreate} className="studio-btn-primary">
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      {/* Filters */}
      <div className="studio-card grid grid-cols-1 gap-3 p-4 md:grid-cols-4">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects by title, description, or tag..."
            className="studio-input pl-10"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="studio-input"
          aria-label="Filter by status"
        >
          <option value="">All Statuses</option>
          <option value="planning">Planning</option>
          <option value="active">Active</option>
          <option value="in_review">In Review</option>
          <option value="completed">Completed</option>
          <option value="archived">Archived</option>
        </select>
        <select
          value={marketFilter}
          onChange={(e) => setMarketFilter(e.target.value)}
          className="studio-input"
          aria-label="Filter by market"
        >
          <option value="">All Markets</option>
          <option value="india">India</option>
          <option value="international">International</option>
          <option value="global">Global</option>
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
          Loading projects from database...
        </div>
      ) : projects.length === 0 ? (
        <div className="studio-card p-6">
          <EmptyState
            icon={FolderKanban}
            title="No matching projects"
            description="Create your first production project to begin managing campaigns."
            action={
              <button
                type="button"
                onClick={openCreate}
                className="studio-btn-primary"
              >
                <Plus className="h-4 w-4" />
                Create Project
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <article
              key={project.id}
              className="studio-card flex flex-col justify-between p-5 transition hover:border-white/[0.16]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-base font-semibold text-white">
                    {project.title}
                  </h2>
                  <StatusBadge status={project.status} />
                </div>
                <p className="mt-2 line-clamp-3 text-sm text-zinc-400">
                  {project.description || "No description provided yet."}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <MarketBadge market={project.market} />
                  <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[11px] text-zinc-300">
                    {project.primary_language}
                  </span>
                  <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[11px] text-zinc-400">
                    {project.campaign_count}{" "}
                    {project.campaign_count === 1 ? "campaign" : "campaigns"}
                  </span>
                </div>

                {project.tags && (
                  <p className="mt-3 text-xs text-zinc-500">
                    Tags: {project.tags}
                  </p>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-4">
                <span className="text-[11px] text-zinc-500">
                  Updated {new Date(project.updated_at).toLocaleDateString()}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(project)}
                    aria-label={`Edit ${project.title}`}
                    className="rounded-lg border border-white/[0.08] bg-obsidian-800 p-2 text-zinc-300 transition hover:bg-obsidian-700 hover:text-white"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(project)}
                    aria-label={`Delete ${project.title}`}
                    className="rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-300 transition hover:bg-red-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? "Edit Project" : "New Project"}
        subtitle="Projects persist directly in your configured database."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
              {formError}
            </div>
          )}

          <div>
            <label className="studio-label" htmlFor="proj-title">
              Project Title *
            </label>
            <input
              id="proj-title"
              type="text"
              required
              minLength={2}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Festive Electronics Launch"
              className="studio-input"
            />
          </div>

          <div>
            <label className="studio-label" htmlFor="proj-desc">
              Description
            </label>
            <textarea
              id="proj-desc"
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="Creative goals, deliverables, and market scope..."
              className="studio-input"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="studio-label" htmlFor="proj-market">
                Target Market
              </label>
              <select
                id="proj-market"
                value={form.market}
                onChange={(e) =>
                  setForm({ ...form, market: e.target.value as TargetMarket })
                }
                className="studio-input"
              >
                <option value="india">India</option>
                <option value="international">International</option>
                <option value="global">Global</option>
              </select>
            </div>
            <div>
              <label className="studio-label" htmlFor="proj-status">
                Status
              </label>
              <select
                id="proj-status"
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as ProjectStatus })
                }
                className="studio-input"
              >
                <option value="planning">Planning</option>
                <option value="active">Active</option>
                <option value="in_review">In Review</option>
                <option value="completed">Completed</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="studio-label" htmlFor="proj-lang">
                Primary Language
              </label>
              <input
                id="proj-lang"
                type="text"
                value={form.primary_language}
                onChange={(e) =>
                  setForm({ ...form, primary_language: e.target.value })
                }
                placeholder="English, Hindi, Tamil..."
                className="studio-input"
              />
            </div>
            <div>
              <label className="studio-label" htmlFor="proj-tags">
                Tags (comma-separated)
              </label>
              <input
                id="proj-tags"
                type="text"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                placeholder="cinema, reels, q1"
                className="studio-input"
              />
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
                  : "Create Project"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Project"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.title}" and all ${deleteTarget.campaign_count} linked campaign(s)? This cannot be undone.`
            : ""
        }
        confirmLabel="Delete Project"
        busy={deleting}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default function ProjectsPage() {
  return (
    <Suspense
      fallback={
        <div className="studio-card p-10 text-center text-sm text-zinc-400">
          Loading projects...
        </div>
      }
    >
      <ProjectsContent />
    </Suspense>
  );
}
