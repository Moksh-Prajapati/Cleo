"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Code2, FolderKanban, Plus, X } from "lucide-react";
import { useCleo } from "@/components/CleoContext";
import type { ProjectStatus } from "@/types/cleo";

export default function ProjectsPage() {
  const { projects, refreshAll, loading } = useCleo();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("active");
  const [color, setColor] = useState("#5e6ad2");
  const [isCodingProject, setIsCodingProject] = useState(true);
  const [repoPath, setRepoPath] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          status,
          color,
          isCodingProject,
          repoPath: isCodingProject ? repoPath.trim() || null : null,
          repoUrl: isCodingProject ? repoUrl.trim() || null : null,
          targetDate: targetDate || null,
        }),
      });
      if (res.ok) {
        setModalOpen(false);
        setName("");
        setDescription("");
        setRepoPath("");
        setRepoUrl("");
        setTargetDate("");
        await refreshAll();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-8 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#232632] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <FolderKanban className="h-5 w-5 text-violet-400" />
            <h1 className="text-xl font-semibold tracking-tight">Projects</h1>
          </div>
          <p className="mt-1 text-xs text-[#656c7c]">
            Linear-style project tracking with progress bars, boards, manual updates, and
            Git commits.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#5e6ad2] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#6e7ae2]"
        >
          <Plus className="h-3.5 w-3.5" />
          New Project
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#656c7c]">Loading projects...</div>
      ) : projects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#232632] p-12 text-center text-sm text-[#656c7c]">
          No projects yet. Create one to track coursework or coding builds.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {projects.map((p) => (
            <Link
              key={p.id}
              href={`/projects/${p.slug}`}
              className="group rounded-xl border border-[#232632] bg-[#111318] p-5 transition-colors hover:border-[#2f3344] hover:bg-[#141720]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: p.color }}
                  />
                  <h2 className="text-sm font-semibold text-[#eef0f4] group-hover:text-white">
                    {p.name}
                  </h2>
                </div>
                <div className="flex items-center gap-1.5">
                  {p.isCodingProject && (
                    <span className="inline-flex items-center gap-1 rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-medium text-indigo-300">
                      <Code2 className="h-3 w-3" /> Git
                    </span>
                  )}
                  <span className="rounded bg-[#1d2029] px-1.5 py-0.5 text-[10px] capitalize text-[#9aa0ae]">
                    {p.status}
                  </span>
                </div>
              </div>

              <p className="mt-2 line-clamp-2 min-h-8 text-xs text-[#9aa0ae]">
                {p.description || "No description yet."}
              </p>

              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-[11px] text-[#656c7c]">
                  <span>
                    {p.completedTasks} / {p.totalTasks} tasks done
                  </span>
                  <span className="font-medium text-[#eef0f4]">{p.progress}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1d2029]">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${p.progress}%`,
                      backgroundColor: p.color,
                    }}
                  />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-[#2a2e3d] bg-[#14161e] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-medium">Create Project</span>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded p-1 text-[#656c7c] hover:text-[#eef0f4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3">
              <input
                autoFocus
                type="text"
                required
                placeholder="Project name (e.g. Compiler Design Lab)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-md border border-[#232632] bg-[#0e1016] px-3 py-2 text-sm text-[#eef0f4] focus:border-[#5e6ad2] focus:outline-none"
              />
              <textarea
                rows={2}
                placeholder="Short summary..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-md border border-[#232632] bg-[#0e1016] px-3 py-2 text-xs text-[#eef0f4]"
              />

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] text-[#656c7c]">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                    className="w-full rounded-md border border-[#232632] bg-[#0e1016] px-2 py-1.5 text-xs text-[#eef0f4]"
                  >
                    <option value="planned">Planned</option>
                    <option value="active">Active</option>
                    <option value="paused">Paused</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[#656c7c]">Color</label>
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="h-8 w-full rounded border border-[#232632] bg-[#0e1016] p-0.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[#656c7c]">Target Date</label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full rounded-md border border-[#232632] bg-[#0e1016] px-2 py-1.5 text-xs text-[#eef0f4]"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 text-xs text-[#eef0f4]">
                <input
                  type="checkbox"
                  checked={isCodingProject}
                  onChange={(e) => setIsCodingProject(e.target.checked)}
                  className="accent-[#5e6ad2]"
                />
                <span>Coding / GitHub project (show Commits section)</span>
              </label>

              {isCodingProject && (
                <div className="space-y-2 rounded-lg border border-[#232632] bg-[#0e1016] p-3">
                  <input
                    type="text"
                    placeholder="Local Git path (e.g. /home/mico/Projects-Linux/my-app)"
                    value={repoPath}
                    onChange={(e) => setRepoPath(e.target.value)}
                    className="w-full rounded border border-[#232632] bg-[#14161e] px-2.5 py-1.5 text-xs text-[#eef0f4]"
                  />
                  <input
                    type="url"
                    placeholder="GitHub repo URL (e.g. https://github.com/user/repo)"
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    className="w-full rounded border border-[#232632] bg-[#14161e] px-2.5 py-1.5 text-xs text-[#eef0f4]"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-md border border-[#232632] px-3 py-1.5 text-xs text-[#9aa0ae]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-md bg-[#5e6ad2] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#6e7ae2]"
                >
                  {saving ? "Creating..." : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
