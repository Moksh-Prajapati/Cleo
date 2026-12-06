"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useCleo } from "./CleoContext";
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from "./TaskBadges";
import type { TaskPriority, TaskStatus } from "@/types/cleo";

export function QuickCreateModal() {
  const { quickCreateOpen, quickCreateDefaults, closeQuickCreate, createTask, projects } =
    useCleo();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("todo");
  const [priority, setPriority] = useState<TaskPriority>("none");
  const [projectId, setProjectId] = useState<string>("");
  const [startAt, setStartAt] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [scheduledStart, setScheduledStart] = useState("");
  const [scheduledEnd, setScheduledEnd] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!quickCreateOpen) return;
    setTitle(quickCreateDefaults.title ?? "");
    setDescription(quickCreateDefaults.description ?? "");
    setStatus(quickCreateDefaults.status ?? "todo");
    setPriority(quickCreateDefaults.priority ?? "none");
    setProjectId(quickCreateDefaults.projectId ?? "");
    setStartAt(quickCreateDefaults.startAt ?? "");
    setDueAt(quickCreateDefaults.dueAt ?? "");
    setScheduledStart(quickCreateDefaults.scheduledStart ?? "");
    setScheduledEnd(quickCreateDefaults.scheduledEnd ?? "");
    setTagsInput((quickCreateDefaults.tags ?? []).join(", "));
  }, [quickCreateOpen, quickCreateDefaults]);

  if (!quickCreateOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      await createTask({
        title: title.trim(),
        description: description.trim(),
        status,
        priority,
        projectId: projectId || null,
        startAt: startAt || null,
        dueAt: dueAt || null,
        scheduledStart: scheduledStart || null,
        scheduledEnd: scheduledEnd || null,
        tags: tagsInput
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      });
      closeQuickCreate();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 pt-20 backdrop-blur-xs"
      onClick={closeQuickCreate}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-[#2a2e3d] bg-[#14161e] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-[#9aa0ae]">
            New Task / To-Do
          </span>
          <button
            onClick={closeQuickCreate}
            className="rounded p-1 text-[#656c7c] hover:bg-[#1d2029] hover:text-[#eef0f4]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            autoFocus
            type="text"
            placeholder="Task title (e.g. Finish Algorithms Assignment 3)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-transparent text-base font-medium text-[#eef0f4] placeholder-[#656c7c] focus:outline-none"
          />

          <textarea
            rows={2}
            placeholder="Notes, links, or details..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full resize-none rounded-lg border border-[#232632] bg-[#0e1016] px-3 py-2 text-sm text-[#eef0f4] placeholder-[#656c7c] focus:border-[#5e6ad2] focus:outline-none"
          />

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-[11px] text-[#656c7c]">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full rounded-md border border-[#232632] bg-[#0e1016] px-2.5 py-1.5 text-xs text-[#eef0f4]"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#656c7c]">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full rounded-md border border-[#232632] bg-[#0e1016] px-2.5 py-1.5 text-xs text-[#eef0f4]"
              >
                {PRIORITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#656c7c]">Project</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-md border border-[#232632] bg-[#0e1016] px-2.5 py-1.5 text-xs text-[#eef0f4]"
              >
                <option value="">No project (Inbox)</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] text-[#656c7c]">
                Start Time (optional)
              </label>
              <input
                type="datetime-local"
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
                className="w-full rounded-md border border-[#232632] bg-[#0e1016] px-2.5 py-1.5 text-xs text-[#eef0f4]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#656c7c]">
                Completion / Due Time (optional)
              </label>
              <input
                type="datetime-local"
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
                className="w-full rounded-md border border-[#232632] bg-[#0e1016] px-2.5 py-1.5 text-xs text-[#eef0f4]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] text-[#656c7c]">
                Calendar Block Start (optional)
              </label>
              <input
                type="datetime-local"
                value={scheduledStart}
                onChange={(e) => setScheduledStart(e.target.value)}
                className="w-full rounded-md border border-[#232632] bg-[#0e1016] px-2.5 py-1.5 text-xs text-[#eef0f4]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#656c7c]">
                Calendar Block End (optional)
              </label>
              <input
                type="datetime-local"
                value={scheduledEnd}
                onChange={(e) => setScheduledEnd(e.target.value)}
                className="w-full rounded-md border border-[#232632] bg-[#0e1016] px-2.5 py-1.5 text-xs text-[#eef0f4]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-[#656c7c]">
              Tags (comma-separated, e.g. CS, Exam, Study)
            </label>
            <input
              type="text"
              placeholder="CS, Study"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              className="w-full rounded-md border border-[#232632] bg-[#0e1016] px-2.5 py-1.5 text-xs text-[#eef0f4] placeholder-[#656c7c]"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-[11px] text-[#656c7c]">
              Syncs to Inbox and matching Today / Next 7 Days / Project views
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={closeQuickCreate}
                className="rounded-md border border-[#232632] px-3 py-1.5 text-xs text-[#9aa0ae] hover:bg-[#1d2029]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || !title.trim()}
                className="rounded-md bg-[#5e6ad2] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#6e7ae2] disabled:opacity-50"
              >
                {saving ? "Saving..." : "Create Task"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
