"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Clock,
  Flag,
  Folder,
  Hash,
  Inbox,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useCleo } from "./CleoContext";
import { PRIORITY_OPTIONS, STATUS_OPTIONS, StatusIcon, getPriorityFlagClass } from "./TaskBadges";
import { isTaskOverdue, toLocalDateKey, toLocalDateTimeInput } from "@/lib/cleo-logic";
import type { TaskPriority, TaskStatus } from "@/types/cleo";

function addMinutesToLocalIso(iso: string, minutes: number): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  d.setMinutes(d.getMinutes() + minutes);
  return toLocalDateTimeInput(d);
}

function getDefaultScheduleWindow(dayKeyOverride?: string): {
  startAt: string;
  dueAt: string;
} {
  const now = new Date();
  const dayKey = dayKeyOverride ?? toLocalDateKey(now);
  const startHour = Math.min(Math.max(now.getHours() + 1, 9), 22);
  const endHour = Math.min(startHour + 1, 23);
  return {
    startAt: `${dayKey}T${String(startHour).padStart(2, "0")}:00`,
    dueAt: `${dayKey}T${String(endHour).padStart(2, "0")}:00`,
  };
}

export function TaskDetailDrawer() {
  const {
    tasks,
    projects,
    tags: allTags,
    selectedTaskId,
    closeTaskDetail,
    updateTask,
    deleteTask,
  } = useCleo();

  const task = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId]
  );

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startAt, setStartAt] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [tagDraft, setTagDraft] = useState("");
  const [tagList, setTagList] = useState<string[]>([]);
  const [showSchedulePopover, setShowSchedulePopover] = useState(false);

  useEffect(() => {
    if (!task) return;
    setTitle(task.title);
    setDescription(task.description ?? "");
    setStartAt(task.startAt ?? "");
    setDueAt(task.dueAt ?? "");
    setTagList(task.tags.map((t) => t.name));
    setTagDraft("");
    setShowSchedulePopover(false);
  }, [task]);

  if (!task) return null;

  const overdue = isTaskOverdue(task);
  const todayKey = toLocalDateKey(new Date());
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrowKey = toLocalDateKey(tomorrowDate);
  const nextWeekDate = new Date();
  nextWeekDate.setDate(nextWeekDate.getDate() + 7);
  const nextWeekKey = toLocalDateKey(nextWeekDate);

  function saveTitleIfChanged() {
    if (!task) return;
    const trimmed = title.trim();
    if (trimmed && trimmed !== task.title) {
      void updateTask({ id: task.id, title: trimmed });
    }
  }

  function saveDescriptionIfChanged() {
    if (!task) return;
    if (description !== task.description) {
      void updateTask({ id: task.id, description });
    }
  }

  function applyDefaultSchedule() {
    if (!task) return;
    const defaults = getDefaultScheduleWindow();
    setStartAt(defaults.startAt);
    setDueAt(defaults.dueAt);
    void updateTask({
      id: task.id,
      startAt: defaults.startAt,
      dueAt: defaults.dueAt,
    });
  }

  function applySchedulePreset(dayKey: string | null) {
    if (!task) return;
    if (!dayKey) {
      setStartAt("");
      setDueAt("");
      void updateTask({
        id: task.id,
        startAt: null,
        dueAt: null,
        scheduledStart: null,
        scheduledEnd: null,
      });
      return;
    }
    const defaults = getDefaultScheduleWindow(dayKey);
    const existingStartTime = startAt.match(/T(\d{2}:\d{2})/)?.[1];
    const existingEndTime = dueAt.match(/T(\d{2}:\d{2})/)?.[1];
    const nextStart = existingStartTime ? `${dayKey}T${existingStartTime}` : defaults.startAt;
    const nextDue = existingEndTime ? `${dayKey}T${existingEndTime}` : defaults.dueAt;
    setStartAt(nextStart);
    setDueAt(nextDue);
    void updateTask({ id: task.id, startAt: nextStart, dueAt: nextDue });
  }

  function applyDurationPreset(minutes: number) {
    if (!task) return;
    const baseStart = startAt || `${todayKey}T10:00`;
    const nextEnd = addMinutesToLocalIso(baseStart, minutes);
    setStartAt(baseStart);
    setDueAt(nextEnd);
    void updateTask({
      id: task.id,
      startAt: baseStart,
      dueAt: nextEnd,
    });
  }

  function commitTags(nextTags: string[]) {
    if (!task) return;
    const cleaned = Array.from(new Set(nextTags.map((t) => t.trim()).filter(Boolean)));
    setTagList(cleaned);
    void updateTask({ id: task.id, tags: cleaned });
  }

  function handleAddTag(name?: string) {
    const val = (name ?? tagDraft).replace(/^#/, "").trim();
    if (!val) return;
    commitTags([...tagList, val]);
    setTagDraft("");
  }

  const headerDateLabel = task.startAt
    ? `${task.startAt.replace("T", " ")}${
        task.dueAt ? ` → ${task.dueAt.slice(11, 16) || task.dueAt}` : ""
      }`
    : task.dueAt
    ? task.dueAt.replace("T", " ")
    : "No date";

  const suggestedTags = allTags.filter(
    (t) =>
      !tagList.some((existing) => existing.toLowerCase() === t.name.toLowerCase()) &&
      (!tagDraft.trim() ||
        t.name.toLowerCase().includes(tagDraft.replace(/^#/, "").toLowerCase()))
  );

  return (
    <aside className="flex h-full w-full max-w-[420px] shrink-0 flex-col border-l border-[#232632] bg-[#111318]">
      <div className="flex items-center justify-between border-b border-[#232632] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              void updateTask({
                id: task.id,
                status: task.status === "done" ? "todo" : "done",
              })
            }
            title="Toggle complete"
            className="rounded p-1 hover:bg-[#1d2029]"
          >
            <StatusIcon status={task.status} className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowSchedulePopover((s) => !s)}
            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
              overdue
                ? "bg-red-500/15 text-red-400 hover:bg-red-500/20"
                : task.startAt || task.dueAt
                ? "bg-[#5e6ad2]/15 text-indigo-300 hover:bg-[#5e6ad2]/25"
                : "bg-[#1a1d27] text-[#9aa0ae] hover:text-[#eef0f4]"
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>{headerDateLabel}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="relative flex items-center">
            <Flag
              className={`pointer-events-none absolute left-2 h-3.5 w-3.5 ${getPriorityFlagClass(
                task.priority
              )}`}
            />
            <select
              value={task.priority}
              onChange={(e) =>
                void updateTask({
                  id: task.id,
                  priority: e.target.value as TaskPriority,
                })
              }
              aria-label="Priority"
              className="rounded-md border border-transparent bg-[#161820] py-1 pl-7 pr-2 text-xs text-[#eef0f4] hover:border-[#2a2e3d] focus:outline-none"
            >
              {PRIORITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-[#14161e]">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={closeTaskDetail}
            title="Close panel (Esc)"
            className="rounded p-1.5 text-[#656c7c] hover:bg-[#1d2029] hover:text-[#eef0f4]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {showSchedulePopover && (
        <div className="space-y-2.5 border-b border-[#232632] bg-[#141720] px-4 py-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => applySchedulePreset(todayKey)}
              className="rounded bg-[#1d2029] px-2.5 py-1 text-[11px] text-[#eef0f4] hover:bg-[#272b38]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => applySchedulePreset(tomorrowKey)}
              className="rounded bg-[#1d2029] px-2.5 py-1 text-[11px] text-[#eef0f4] hover:bg-[#272b38]"
            >
              Tomorrow
            </button>
            <button
              type="button"
              onClick={() => applySchedulePreset(nextWeekKey)}
              className="rounded bg-[#1d2029] px-2.5 py-1 text-[11px] text-[#eef0f4] hover:bg-[#272b38]"
            >
              +7 Days
            </button>
            <button
              type="button"
              onClick={() => applySchedulePreset(null)}
              className="rounded bg-[#1d2029] px-2.5 py-1 text-[11px] text-red-400 hover:bg-red-500/15"
            >
              Clear
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#9aa0ae]">
            <span>Duration:</span>
            {[30, 60, 90, 120].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => applyDurationPreset(mins)}
                className="rounded border border-[#2a2e3d] bg-[#0e1016] px-2 py-0.5 text-[11px] text-[#eef0f4] hover:border-[#5e6ad2]"
              >
                {mins >= 60 ? `${mins / 60}h` : `${mins}m`}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
        <div>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={saveTitleIfChanged}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.currentTarget.blur();
              }
            }}
            className="w-full bg-transparent text-base font-semibold text-[#eef0f4] placeholder-[#656c7c] focus:outline-none"
            placeholder="Task title..."
          />

          <textarea
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onBlur={saveDescriptionIfChanged}
            placeholder="Write notes, study plan, or details..."
            className="mt-2 w-full resize-none rounded-lg border border-transparent bg-[#0d0f14] p-2.5 text-sm leading-relaxed text-[#d3d7e0] placeholder-[#585e6e] focus:border-[#2f3344] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-[#1e212b] pt-4">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#656c7c]">
              Status
            </label>
            <select
              value={task.status}
              onChange={(e) =>
                void updateTask({ id: task.id, status: e.target.value as TaskStatus })
              }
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
            <label className="mb-1 block text-[11px] font-medium text-[#656c7c]">
              Project
            </label>
            <select
              value={task.projectId ?? ""}
              onChange={(e) =>
                void updateTask({
                  id: task.id,
                  projectId: e.target.value || null,
                })
              }
              className="w-full rounded-md border border-[#232632] bg-[#0e1016] px-2.5 py-1.5 text-xs text-[#eef0f4]"
            >
              <option value="">Inbox (No Project)</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Unified Schedule (automatically reflects on Calendar) */}
        <div className="space-y-3 border-t border-[#1e212b] pt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#9aa0ae]">
              <Clock className="h-3.5 w-3.5 text-indigo-400" />
              <span>Schedule</span>
            </div>
            {startAt || dueAt ? (
              <button
                type="button"
                onClick={() => applySchedulePreset(null)}
                className="text-[11px] text-[#656c7c] hover:text-red-400"
              >
                Unschedule
              </button>
            ) : (
              <button
                type="button"
                onClick={applyDefaultSchedule}
                className="rounded bg-[#5e6ad2]/15 px-2 py-0.5 text-[11px] font-medium text-indigo-300 hover:bg-[#5e6ad2]/25"
              >
                Schedule
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] text-[#656c7c]">Start Time</label>
              <input
                type="datetime-local"
                value={startAt}
                onChange={(e) => {
                  const val = e.target.value;
                  setStartAt(val);
                  void updateTask({ id: task.id, startAt: val || null });
                }}
                className="w-full rounded-md border border-[#232632] bg-[#0e1016] px-2.5 py-1.5 text-xs text-[#eef0f4]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-[#656c7c]">
                Completion / End Time
              </label>
              <input
                type="datetime-local"
                value={dueAt}
                onChange={(e) => {
                  const val = e.target.value;
                  setDueAt(val);
                  void updateTask({ id: task.id, dueAt: val || null });
                }}
                className="w-full rounded-md border border-[#232632] bg-[#0e1016] px-2.5 py-1.5 text-xs text-[#eef0f4]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#656c7c]">
              <span>Quick duration:</span>
              {[30, 60, 90, 120].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => applyDurationPreset(mins)}
                  className="rounded border border-[#232632] bg-[#0e1016] px-2 py-0.5 text-[11px] text-[#9aa0ae] hover:border-[#5e6ad2] hover:text-[#eef0f4]"
                >
                  {mins >= 60 ? `${mins / 60}h` : `${mins}m`}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-2.5 border-t border-[#1e212b] pt-4">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#9aa0ae]">
            <Hash className="h-3.5 w-3.5 text-pink-400" />
            <span>Tags</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {tagList.map((tagName) => (
              <span
                key={tagName}
                className="inline-flex items-center gap-1 rounded-full bg-[#5e6ad2]/20 px-2.5 py-0.5 text-xs text-indigo-200"
              >
                #{tagName}
                <button
                  type="button"
                  onClick={() =>
                    commitTags(tagList.filter((existing) => existing !== tagName))
                  }
                  className="text-indigo-300 hover:text-white"
                >
                  ×
                </button>
              </span>
            ))}
          </div>

          <div className="flex gap-1.5">
            <input
              type="text"
              placeholder="Add tag (e.g. CS, Exam)"
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddTag();
                }
              }}
              className="flex-1 rounded-md border border-[#232632] bg-[#0e1016] px-2.5 py-1.5 text-xs text-[#eef0f4] placeholder-[#656c7c] focus:border-[#5e6ad2] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleAddTag()}
              className="inline-flex items-center gap-1 rounded-md border border-[#232632] bg-[#161820] px-2.5 py-1.5 text-xs text-[#eef0f4] hover:bg-[#1d2029]"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>

          {suggestedTags.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {suggestedTags.slice(0, 6).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleAddTag(st.name)}
                  className="rounded border border-[#232632] px-2 py-0.5 text-[10px] text-[#9aa0ae] hover:border-[#2f3344] hover:text-[#eef0f4]"
                >
                  + #{st.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[#232632] px-4 py-2.5 text-xs text-[#9aa0ae]">
        {task.projectSlug && task.projectName ? (
          <Link
            href={`/projects/${task.projectSlug}`}
            className="inline-flex items-center gap-1.5 hover:text-[#eef0f4]"
          >
            <Folder className="h-3.5 w-3.5" style={{ color: task.projectColor ?? "#5e6ad2" }} />
            <span>{task.projectName}</span>
          </Link>
        ) : (
          <Link href="/inbox" className="inline-flex items-center gap-1.5 hover:text-[#eef0f4]">
            <Inbox className="h-3.5 w-3.5" />
            <span>Inbox</span>
          </Link>
        )}

        <button
          type="button"
          onClick={() => void deleteTask(task.id)}
          className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-red-400 hover:bg-red-500/10"
        >
          <Trash2 className="h-3.5 w-3.5" /> Delete
        </button>
      </div>
    </aside>
  );
}
