"use client";

import {
  CheckCircle2,
  Circle,
  CircleDashed,
  Clock,
  Flag,
  XCircle,
} from "lucide-react";
import type { TaskPriority, TaskStatus } from "@/types/cleo";

export const STATUS_OPTIONS: Array<{ value: TaskStatus; label: string }> = [
  { value: "backlog", label: "Backlog" },
  { value: "todo", label: "Todo" },
  { value: "in_progress", label: "In Progress" },
  { value: "done", label: "Done" },
  { value: "canceled", label: "Canceled" },
];

export const PRIORITY_OPTIONS: Array<{ value: TaskPriority; label: string }> = [
  { value: "urgent", label: "Urgent" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
  { value: "none", label: "No priority" },
];

export function getPriorityFlagClass(priority: TaskPriority): string {
  switch (priority) {
    case "urgent":
      return "text-red-700 fill-red-700";
    case "high":
      return "text-red-500 fill-red-500";
    case "medium":
      return "text-yellow-400 fill-yellow-400";
    case "low":
      return "text-emerald-500 fill-emerald-500";
    default:
      return "text-[#656c7c]";
  }
}

export function StatusIcon({ status, className = "h-4 w-4" }: { status: TaskStatus; className?: string }) {
  switch (status) {
    case "backlog":
      return <CircleDashed className={`${className} text-[#656c7c]`} />;
    case "todo":
      return <Circle className={`${className} text-[#9aa0ae]`} />;
    case "in_progress":
      return <Clock className={`${className} text-amber-400`} />;
    case "done":
      return <CheckCircle2 className={`${className} text-indigo-400`} />;
    case "canceled":
      return <XCircle className={`${className} text-zinc-500`} />;
  }
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  const flagClass = getPriorityFlagClass(priority);
  switch (priority) {
    case "urgent":
      return (
        <span className="inline-flex items-center gap-1 rounded border border-red-900/60 bg-red-950/60 px-1.5 py-0.5 text-[11px] font-medium text-red-500">
          <Flag className={`h-3 w-3 ${flagClass}`} /> Urgent
        </span>
      );
    case "high":
      return (
        <span className="inline-flex items-center gap-1 rounded bg-red-500/15 px-1.5 py-0.5 text-[11px] font-medium text-red-400">
          <Flag className={`h-3 w-3 ${flagClass}`} /> High
        </span>
      );
    case "medium":
      return (
        <span className="inline-flex items-center gap-1 rounded bg-yellow-500/15 px-1.5 py-0.5 text-[11px] font-medium text-yellow-300">
          <Flag className={`h-3 w-3 ${flagClass}`} /> Med
        </span>
      );
    case "low":
      return (
        <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[11px] font-medium text-emerald-400">
          <Flag className={`h-3 w-3 ${flagClass}`} /> Low
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center px-1 py-0.5" title="No priority">
          <Flag className={`h-3.5 w-3.5 ${flagClass}`} />
        </span>
      );
  }
}
