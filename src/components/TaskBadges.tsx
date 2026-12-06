"use client";

import {
  AlertCircle,
  CheckCircle2,
  Circle,
  CircleDashed,
  Clock,
  Minus,
  SignalHigh,
  SignalLow,
  SignalMedium,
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
  switch (priority) {
    case "urgent":
      return (
        <span className="inline-flex items-center gap-1 rounded bg-rose-500/15 px-1.5 py-0.5 text-[11px] font-medium text-rose-400">
          <AlertCircle className="h-3 w-3" /> Urgent
        </span>
      );
    case "high":
      return (
        <span className="inline-flex items-center gap-1 rounded bg-orange-500/15 px-1.5 py-0.5 text-[11px] font-medium text-orange-300">
          <SignalHigh className="h-3 w-3" /> High
        </span>
      );
    case "medium":
      return (
        <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-medium text-amber-300">
          <SignalMedium className="h-3 w-3" /> Med
        </span>
      );
    case "low":
      return (
        <span className="inline-flex items-center gap-1 rounded bg-zinc-500/15 px-1.5 py-0.5 text-[11px] font-medium text-zinc-400">
          <SignalLow className="h-3 w-3" /> Low
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center text-zinc-600">
          <Minus className="h-3 w-3" />
        </span>
      );
  }
}
