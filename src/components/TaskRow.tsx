"use client";

import React from "react";
import Link from "next/link";
import { CalendarClock, Trash2 } from "lucide-react";
import type { TaskDTO, TaskStatus } from "@/types/cleo";
import { useCleo } from "./CleoContext";
import { PriorityBadge, STATUS_OPTIONS, StatusIcon } from "./TaskBadges";
import { isTaskOverdue } from "@/lib/cleo-logic";

function formatShortTime(value: string | null): string | null {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function TaskRow({
  task,
  onQuickSchedule,
}: {
  task: TaskDTO;
  onQuickSchedule?: (task: TaskDTO) => void;
}) {
  const { updateTask, deleteTask, openTaskDetail, selectedTaskId } = useCleo();
  const overdue = isTaskOverdue(task);
  const isSelected = selectedTaskId === task.id;

  function cycleDone(e: React.MouseEvent) {
    e.stopPropagation();
    const next: TaskStatus = task.status === "done" ? "todo" : "done";
    void updateTask({ id: task.id, status: next });
  }

  return (
    <div
      onClick={() => openTaskDetail(task.id)}
      className={`group flex cursor-pointer flex-wrap items-center gap-3 border-b border-[#1c1f29] px-4 py-2.5 text-sm transition-colors ${
        isSelected ? "bg-[#191d2d]" : "hover:bg-[#141720]"
      }`}
    >
      <button
        type="button"
        onClick={cycleDone}
        title="Toggle complete"
        className="shrink-0 rounded p-0.5 hover:bg-[#1d2029]"
      >
        <StatusIcon status={task.status} />
      </button>

      <select
        value={task.status}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) =>
          void updateTask({ id: task.id, status: e.target.value as TaskStatus })
        }
        aria-label="Task status"
        className="rounded border border-transparent bg-transparent px-1 py-0.5 text-[11px] text-[#656c7c] hover:border-[#2a2e3d] focus:outline-none"
      >
        {STATUS_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-[#14161e] text-[#eef0f4]">
            {opt.label}
          </option>
        ))}
      </select>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`truncate font-medium ${
              task.status === "done" || task.status === "canceled"
                ? "text-[#656c7c] line-through"
                : "text-[#eef0f4]"
            }`}
          >
            {task.title}
          </span>
          {task.projectName && task.projectSlug && (
            <Link
              href={`/projects/${task.projectSlug}`}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1.5 rounded bg-[#1a1d27] px-1.5 py-0.5 text-[11px] text-[#9aa0ae] hover:text-[#eef0f4]"
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: task.projectColor ?? "#5e6ad2" }}
              />
              {task.projectName}
            </Link>
          )}
          {task.tags.map((tag) => (
            <span
              key={tag.id}
              className="rounded px-1.5 py-0.5 text-[10px] font-medium"
              style={{
                backgroundColor: `${tag.color}22`,
                color: tag.color,
              }}
            >
              #{tag.name}
            </span>
          ))}
        </div>

        {(task.startAt || task.dueAt || task.scheduledStart) && (
          <div className="mt-0.5 flex flex-wrap items-center gap-3 text-[11px] text-[#656c7c]">
            {task.startAt && <span>Start: {formatShortTime(task.startAt)}</span>}
            {task.dueAt && (
              <span className={overdue ? "font-medium text-red-400" : ""}>
                {overdue ? "Overdue: " : "Due: "}
                {formatShortTime(task.dueAt)}
              </span>
            )}
            {task.scheduledStart && (
              <span className="text-indigo-400">
                Block: {formatShortTime(task.scheduledStart)}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <PriorityBadge priority={task.priority} />

        {onQuickSchedule && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickSchedule(task);
            }}
            title="Time-block on Calendar"
            className="rounded p-1 text-[#656c7c] opacity-0 transition-opacity hover:bg-[#1d2029] hover:text-indigo-400 group-hover:opacity-100"
          >
            <CalendarClock className="h-3.5 w-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void deleteTask(task.id);
          }}
          title="Delete task"
          className="rounded p-1 text-[#656c7c] opacity-0 transition-opacity hover:bg-[#1d2029] hover:text-red-400 group-hover:opacity-100"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
