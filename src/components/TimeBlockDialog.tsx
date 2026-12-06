"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { TaskDTO } from "@/types/cleo";
import { useCleo } from "./CleoContext";
import { toLocalDateKey, toLocalDateTimeInput } from "@/lib/cleo-logic";

function addMinutesLocal(iso: string, minutes: number): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  d.setMinutes(d.getMinutes() + minutes);
  return toLocalDateTimeInput(d);
}

function defaultWindow() {
  const now = new Date();
  const day = toLocalDateKey(now);
  const startHour = Math.min(Math.max(now.getHours() + 1, 9), 22);
  const endHour = Math.min(startHour + 1, 23);
  return {
    start: `${day}T${String(startHour).padStart(2, "0")}:00`,
    end: `${day}T${String(endHour).padStart(2, "0")}:00`,
  };
}

export function TimeBlockDialog({
  task,
  onClose,
}: {
  task: TaskDTO | null;
  onClose: () => void;
}) {
  const { updateTask } = useCleo();
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!task) return;
    const defaults = defaultWindow();
    setStart(task.startAt || defaults.start);
    setEnd(task.dueAt || defaults.end);
  }, [task]);

  if (!task) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!task) return;
    setSaving(true);
    try {
      await updateTask({
        id: task.id,
        startAt: start || null,
        dueAt: end || null,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-[#2a2e3d] bg-[#14161e] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-medium text-[#eef0f4]">Schedule Task</h3>
          <button
            onClick={onClose}
            className="rounded p-1 text-[#656c7c] hover:bg-[#1d2029] hover:text-[#eef0f4]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mb-4 text-xs text-[#9aa0ae]">{task.title}</p>

        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="mb-1 block text-[11px] text-[#656c7c]">Start Time</label>
            <input
              type="datetime-local"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              required
              className="w-full rounded-md border border-[#232632] bg-[#0e1016] px-3 py-1.5 text-xs text-[#eef0f4]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-[#656c7c]">
              Completion / End Time
            </label>
            <input
              type="datetime-local"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              required
              className="w-full rounded-md border border-[#232632] bg-[#0e1016] px-3 py-1.5 text-xs text-[#eef0f4]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#656c7c]">
            <span>Duration:</span>
            {[30, 60, 90, 120].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => {
                  const base = start || defaultWindow().start;
                  setStart(base);
                  setEnd(addMinutesLocal(base, mins));
                }}
                className="rounded border border-[#232632] bg-[#0e1016] px-2 py-0.5 text-[11px] text-[#9aa0ae] hover:border-[#5e6ad2] hover:text-[#eef0f4]"
              >
                {mins >= 60 ? `${mins / 60}h` : `${mins}m`}
              </button>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#232632] px-3 py-1.5 text-xs text-[#9aa0ae]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-[#5e6ad2] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#6e7ae2]"
            >
              {saving ? "Saving..." : "Save Schedule"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
