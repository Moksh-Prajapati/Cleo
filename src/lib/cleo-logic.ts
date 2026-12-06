import type { TaskDTO } from "@/types/cleo";

/** Format a Date as local YYYY-MM-DD. */
export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Format a Date as local YYYY-MM-DDTHH:mm. */
export function toLocalDateTimeInput(date: Date): string {
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${toLocalDateKey(date)}T${hh}:${mm}`;
}

/** Extract YYYY-MM-DD from a date or datetime string. */
export function extractDateKey(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : null;
}

/** Determine whether a task has any schedule/time marker. */
export function isTaskScheduled(task: Pick<TaskDTO, "startAt" | "dueAt" | "scheduledStart">): boolean {
  return Boolean(task.scheduledStart || task.dueAt || task.startAt);
}

/** Effective day key used for Inbox day grouping and Next 7 Days. */
export function getTaskScheduleDayKey(
  task: Pick<TaskDTO, "startAt" | "dueAt" | "scheduledStart">
): string | null {
  return (
    extractDateKey(task.scheduledStart) ||
    extractDateKey(task.dueAt) ||
    extractDateKey(task.startAt)
  );
}

/**
 * Determine whether a task is overdue relative to `now`.
 * - Completed or canceled tasks are never overdue.
 * - Date-only deadlines (YYYY-MM-DD) are overdue when strictly before today's local date.
 * - Datetime deadlines (YYYY-MM-DDTHH:mm...) are overdue when parsed timestamp < now.
 */
export function isTaskOverdue(
  task: Pick<TaskDTO, "status" | "dueAt" | "scheduledEnd">,
  now: Date = new Date()
): boolean {
  if (task.status === "done" || task.status === "canceled") {
    return false;
  }
  const deadline = task.dueAt || task.scheduledEnd;
  if (!deadline) return false;

  const todayKey = toLocalDateKey(now);
  if (/^\d{4}-\d{2}-\d{2}$/.test(deadline)) {
    return deadline < todayKey;
  }

  const parsed = new Date(deadline);
  if (Number.isNaN(parsed.getTime())) {
    const dayKey = extractDateKey(deadline);
    return dayKey ? dayKey < todayKey : false;
  }
  return parsed.getTime() < now.getTime();
}

/**
 * Today main tab contains tasks scheduled/due for today AND unscheduled tasks
 * (excluding completed/canceled? No, completed today can be toggled in UI; here we classify open + today items).
 */
export function isTaskInTodayMain(
  task: Pick<TaskDTO, "status" | "startAt" | "dueAt" | "scheduledStart" | "scheduledEnd">,
  now: Date = new Date()
): boolean {
  if (isTaskOverdue(task, now)) return false;
  if (!isTaskScheduled(task)) return true;
  const todayKey = toLocalDateKey(now);
  return (
    extractDateKey(task.dueAt) === todayKey ||
    extractDateKey(task.scheduledStart) === todayKey ||
    extractDateKey(task.startAt) === todayKey
  );
}

/**
 * Check if a task falls in the Next 7 Days window (today through today + 6 days, inclusive).
 */
export function isTaskInNext7Days(
  task: Pick<TaskDTO, "status" | "startAt" | "dueAt" | "scheduledStart">,
  now: Date = new Date()
): boolean {
  if (task.status === "done" || task.status === "canceled") return false;
  const dayKey = getTaskScheduleDayKey(task);
  if (!dayKey) return false;
  const startKey = toLocalDateKey(now);
  const endDate = new Date(now);
  endDate.setDate(endDate.getDate() + 6);
  const endKey = toLocalDateKey(endDate);
  return dayKey >= startKey && dayKey <= endKey;
}

/** Group scheduled tasks by YYYY-MM-DD ascending and unscheduled tasks separately. */
export function groupInboxTasks(tasks: TaskDTO[]): {
  scheduledByDay: Array<{ dayKey: string; tasks: TaskDTO[] }>;
  unscheduled: TaskDTO[];
} {
  const byDay = new Map<string, TaskDTO[]>();
  const unscheduled: TaskDTO[] = [];

  for (const task of tasks) {
    const dayKey = getTaskScheduleDayKey(task);
    if (!dayKey) {
      unscheduled.push(task);
    } else {
      const list = byDay.get(dayKey) ?? [];
      list.push(task);
      byDay.set(dayKey, list);
    }
  }

  const scheduledByDay = Array.from(byDay.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dayKey, dayTasks]) => ({ dayKey, tasks: dayTasks }));

  return { scheduledByDay, unscheduled };
}

/** Calculate project progress percentage (0-100), excluding canceled tasks from denominator. */
export function calculateProjectProgress(
  tasks: Array<Pick<TaskDTO, "status">>
): { totalTasks: number; completedTasks: number; progress: number } {
  const active = tasks.filter((t) => t.status !== "canceled");
  const totalTasks = active.length;
  const completedTasks = active.filter((t) => t.status === "done").length;
  const progress = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);
  return { totalTasks, completedTasks, progress };
}

/** Format YYYY-MM-DD into a human-friendly label relative to `now`. */
export function formatDayLabel(dayKey: string, now: Date = new Date()): string {
  const todayKey = toLocalDateKey(now);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowKey = toLocalDateKey(tomorrow);

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = toLocalDateKey(yesterday);

  if (dayKey === todayKey) return `Today · ${dayKey}`;
  if (dayKey === tomorrowKey) return `Tomorrow · ${dayKey}`;
  if (dayKey === yesterdayKey) return `Yesterday · ${dayKey}`;

  const parsed = new Date(`${dayKey}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dayKey;
  return parsed.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

/** Slugify a project name into a URL-safe slug. */
export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "project"
  );
}
