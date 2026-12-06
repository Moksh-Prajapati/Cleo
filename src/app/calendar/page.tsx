"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Calendar as CalendarIcon,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  X,
} from "lucide-react";
import { useCleo } from "@/components/CleoContext";
import { extractDateKey, toLocalDateKey } from "@/lib/cleo-logic";
import {
  CALENDAR_END_HOUR,
  CALENDAR_START_HOUR,
  HOUR_HEIGHT_PX,
  computeSnappedDropMinutes,
  formatMinutesAsHHmm,
  layoutDayItems,
  parseMinutesOfDay,
} from "@/lib/calendar-layout";
import type { TaskDTO } from "@/types/cleo";

const HOURS = Array.from(
  { length: CALENDAR_END_HOUR - CALENDAR_START_HOUR },
  (_, i) => i + CALENDAR_START_HOUR
);

type GridItem =
  | {
      kind: "event";
      id: string;
      title: string;
      subtitle: string;
      color: string;
      startAt: string;
      endAt: string;
    }
  | {
      kind: "task";
      id: string;
      task: TaskDTO;
      title: string;
      subtitle: string;
      color: string;
      startAt: string;
      endAt: string;
    };

interface DragPayload {
  kind: "task" | "event";
  id: string;
  title: string;
  durationMinutes: number;
  grabOffsetY: number;
}

interface DropPreview {
  dayKey: string;
  startMinutes: number;
  durationMinutes: number;
  title: string;
}

function getTaskDurationMinutes(task: TaskDTO): number {
  const s = parseMinutesOfDay(task.startAt);
  const e = parseMinutesOfDay(task.dueAt);
  if (s !== null && e !== null && e > s) {
    return Math.max(15, e - s);
  }
  return 60;
}

function getTaskCalendarSpan(task: TaskDTO): {
  dayKey: string;
  startAt: string;
  endAt: string;
} | null {
  const startDay = extractDateKey(task.startAt);
  const dueDay = extractDateKey(task.dueAt);

  if (task.startAt && startDay) {
    const startMins = parseMinutesOfDay(task.startAt) ?? 9 * 60;
    const dueMins =
      task.dueAt && dueDay === startDay ? parseMinutesOfDay(task.dueAt) : null;
    const endMins =
      dueMins !== null && dueMins > startMins ? dueMins : Math.min(23 * 60 + 59, startMins + 60);
    return {
      dayKey: startDay,
      startAt: `${startDay}T${formatMinutesAsHHmm(startMins)}`,
      endAt: `${startDay}T${formatMinutesAsHHmm(endMins)}`,
    };
  }

  if (task.dueAt && dueDay) {
    const endMins = parseMinutesOfDay(task.dueAt) ?? 18 * 60;
    const startMins = Math.max(CALENDAR_START_HOUR * 60, endMins - 30);
    return {
      dayKey: dueDay,
      startAt: `${dueDay}T${formatMinutesAsHHmm(startMins)}`,
      endAt: `${dueDay}T${formatMinutesAsHHmm(Math.max(startMins + 15, endMins))}`,
    };
  }

  return null;
}

export default function CalendarPage() {
  const {
    tasks,
    calendarSources,
    calendarEvents,
    toggleSourceVisibility,
    updateTask,
    openTaskDetail,
    selectedTaskId,
    refreshAll,
  } = useCleo();

  const [viewMode, setViewMode] = useState<"day" | "week">("week");
  const [anchorDate, setAnchorDate] = useState(() => new Date());
  const [expandedDayKey, setExpandedDayKey] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [categoriesCollapsed, setCategoriesCollapsed] = useState(false);
  const dragPayloadRef = useRef<DragPayload | null>(null);
  const [dropPreview, setDropPreview] = useState<DropPreview | null>(null);
  const [newEventOpen, setNewEventOpen] = useState(false);
  const [evtTitle, setEvtTitle] = useState("");
  const [evtSourceId, setEvtSourceId] = useState("src-classes");
  const [evtStart, setEvtStart] = useState(() => `${toLocalDateKey(new Date())}T11:00`);
  const [evtEnd, setEvtEnd] = useState(() => `${toLocalDateKey(new Date())}T12:00`);

  const days = useMemo(() => {
    if (viewMode === "day") {
      return [toLocalDateKey(anchorDate)];
    }
    const base = new Date(anchorDate);
    const result: string[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      result.push(toLocalDateKey(d));
    }
    return result;
  }, [anchorDate, viewMode]);

  const visibleSourceIds = useMemo(
    () => new Set(calendarSources.filter((s) => s.isVisible).map((s) => s.id)),
    [calendarSources]
  );

  const scheduledTasksVisible = useMemo(() => {
    const tb = calendarSources.find((s) => s.category === "time_blocks");
    return tb ? tb.isVisible : true;
  }, [calendarSources]);

  const openTasks = useMemo(
    () => tasks.filter((t) => t.status !== "done" && t.status !== "canceled"),
    [tasks]
  );

  const scheduledTasks = useMemo(() => {
    if (!scheduledTasksVisible) return [];
    return tasks.filter((t) => t.status !== "canceled" && Boolean(t.startAt || t.dueAt));
  }, [tasks, scheduledTasksVisible]);

  const visibleEvents = useMemo(
    () => calendarEvents.filter((e) => visibleSourceIds.has(e.sourceId)),
    [calendarEvents, visibleSourceIds]
  );

  function shiftDate(deltaDays: number) {
    const next = new Date(anchorDate);
    next.setDate(next.getDate() + deltaDays);
    setAnchorDate(next);
  }

  async function scheduleTaskAtMinutes(
    taskId: string,
    dayKey: string,
    startMin: number,
    durationMin?: number
  ) {
    const existing = tasks.find((t) => t.id === taskId);
    const duration = durationMin ?? (existing ? getTaskDurationMinutes(existing) : 60);
    const endMin = Math.min(CALENDAR_END_HOUR * 60, startMin + duration);

    await updateTask({
      id: taskId,
      startAt: `${dayKey}T${formatMinutesAsHHmm(startMin)}`,
      dueAt: `${dayKey}T${formatMinutesAsHHmm(endMin)}`,
    });
  }

  async function rescheduleEventAtMinutes(
    eventId: string,
    dayKey: string,
    startMin: number,
    durationMin: number
  ) {
    const endMin = Math.min(CALENDAR_END_HOUR * 60, startMin + durationMin);
    const res = await fetch("/api/calendar/events", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: eventId,
        startAt: `${dayKey}T${formatMinutesAsHHmm(startMin)}`,
        endAt: `${dayKey}T${formatMinutesAsHHmm(endMin)}`,
      }),
    });
    if (res.ok) {
      await refreshAll();
    }
  }

  async function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!evtTitle.trim()) return;
    const res = await fetch("/api/calendar/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: evtTitle.trim(),
        sourceId: evtSourceId,
        startAt: evtStart,
        endAt: evtEnd,
      }),
    });
    if (res.ok) {
      setEvtTitle("");
      setNewEventOpen(false);
      await refreshAll();
    }
  }

  function startDrag(
    e: React.DragEvent<HTMLElement>,
    payload: Omit<DragPayload, "grabOffsetY">,
    fromSidebar = false
  ) {
    const rect = e.currentTarget.getBoundingClientRect();
    const rawOffset = e.clientY - rect.top;
    // Sidebar cards are compact; anchor near top-center so preview aligns cleanly.
    const grabOffsetY = fromSidebar
      ? Math.max(0, Math.min(24, rawOffset))
      : Math.max(0, Math.min(rect.height, rawOffset));

    dragPayloadRef.current = { ...payload, grabOffsetY };
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", payload.id);
  }

  function endDrag() {
    dragPayloadRef.current = null;
    setDropPreview(null);
  }

  const gridTotalHeight = HOURS.length * HOUR_HEIGHT_PX;
  const gridTemplateColumns =
    viewMode === "week" && expandedDayKey && days.includes(expandedDayKey)
      ? `64px ${days
          .map((d) => (d === expandedDayKey ? "minmax(280px, 3fr)" : "minmax(80px, 0.7fr)"))
          .join(" ")}`
      : `64px repeat(${days.length}, minmax(0, 1fr))`;

  return (
    <div className="flex h-full overflow-hidden">
      {!sidebarCollapsed && (
        <aside className="flex w-72 shrink-0 flex-col border-r border-[#232632] bg-[#0e1015] p-4">
          <div className="mb-4">
            <div className="mb-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setCategoriesCollapsed((c) => !c)}
                className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[#9aa0ae] hover:text-[#eef0f4]"
              >
                {categoriesCollapsed ? (
                  <ChevronRight className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
                <span>Calendar Categories</span>
              </button>
              <button
                type="button"
                onClick={() => setNewEventOpen(true)}
                className="rounded border border-[#232632] px-1.5 py-0.5 text-[11px] text-[#9aa0ae] hover:text-[#eef0f4]"
              >
                + Event
              </button>
            </div>
            {!categoriesCollapsed && (
              <>
                <div className="space-y-1.5">
                  {calendarSources.map((src) => (
                    <label
                      key={src.id}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-xs text-[#eef0f4] hover:bg-[#161820]"
                    >
                      <input
                        type="checkbox"
                        checked={src.isVisible}
                        onChange={(e) =>
                          void toggleSourceVisibility(src.id, e.target.checked)
                        }
                        className="accent-[#5e6ad2]"
                      />
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: src.color }}
                      />
                      <span className="truncate">{src.name}</span>
                    </label>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-[#656c7c]">
                  Uncheck <strong>Holidays</strong> or any category to hide those events.
                </p>
              </>
            )}
          </div>

        <div className="flex min-h-0 flex-1 flex-col border-t border-[#232632] pt-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#9aa0ae]">
              Tasks (Drag or Click)
            </span>
            <span className="text-[11px] text-[#656c7c]">{openTasks.length}</span>
          </div>
          <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
            {openTasks.map((task) => (
              <div
                key={task.id}
                draggable
                onClick={() => openTaskDetail(task.id)}
                onDragStart={(e) =>
                  startDrag(
                    e,
                    {
                      kind: "task",
                      id: task.id,
                      title: task.title,
                      durationMinutes: getTaskDurationMinutes(task),
                    },
                    true
                  )
                }
                onDragEnd={endDrag}
                className={`cursor-pointer rounded-lg border p-2.5 text-xs transition-colors ${
                  selectedTaskId === task.id
                    ? "border-[#5e6ad2] bg-[#191d2d]"
                    : "border-[#232632] bg-[#141720] hover:border-[#2f3344]"
                }`}
              >
                <div className="font-medium text-[#eef0f4]">{task.title}</div>
                <div className="mt-1 flex items-center justify-between text-[10px] text-[#656c7c]">
                  <span>
                    {task.startAt
                      ? task.startAt.replace("T", " ")
                      : task.dueAt
                      ? `Due ${task.dueAt.replace("T", " ")}`
                      : "Drag onto calendar"}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const dayKey = days[0] ?? toLocalDateKey(new Date());
                      void scheduleTaskAtMinutes(task.id, dayKey, 15 * 60);
                    }}
                    className="text-indigo-400 hover:underline"
                  >
                    + 15:00
                  </button>
                </div>
              </div>
            ))}
          </div>
          </div>
        </aside>
      )}

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#232632] px-6 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              title={sidebarCollapsed ? "Show calendar sidebar" : "Collapse calendar sidebar"}
              className="rounded border border-[#232632] p-1.5 text-[#9aa0ae] hover:bg-[#161820] hover:text-[#eef0f4]"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
            <CalendarIcon className="h-5 w-5 text-indigo-400" />
            <h1 className="text-lg font-semibold tracking-tight">Calendar</h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => shiftDate(viewMode === "day" ? -1 : -7)}
              className="rounded border border-[#232632] p-1.5 text-[#9aa0ae] hover:bg-[#161820]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setAnchorDate(new Date())}
              className="rounded border border-[#232632] px-2.5 py-1 text-xs text-[#eef0f4] hover:bg-[#161820]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => shiftDate(viewMode === "day" ? 1 : 7)}
              className="rounded border border-[#232632] p-1.5 text-[#9aa0ae] hover:bg-[#161820]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <div className="ml-2 flex rounded-md border border-[#232632] bg-[#111318] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("day")}
                className={`rounded px-2.5 py-1 text-xs ${
                  viewMode === "day" ? "bg-[#1d2029] text-[#eef0f4]" : "text-[#656c7c]"
                }`}
              >
                Day
              </button>
              <button
                type="button"
                onClick={() => setViewMode("week")}
                className={`rounded px-2.5 py-1 text-xs ${
                  viewMode === "week" ? "bg-[#1d2029] text-[#eef0f4]" : "text-[#656c7c]"
                }`}
              >
                Week
              </button>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-auto">
          <div className="min-w-[680px]">
            <div
              className="sticky top-0 z-20 grid border-b border-[#232632] bg-[#111318]"
              style={{
                gridTemplateColumns,
              }}
            >
              <div className="border-r border-[#232632] p-2 text-[11px] text-[#656c7c]">
                Time
              </div>
              {days.map((dayKey) => {
                const isExpanded = viewMode === "week" && expandedDayKey === dayKey;
                return (
                  <button
                    key={dayKey}
                    type="button"
                    onClick={() => {
                      if (viewMode === "week") {
                        setExpandedDayKey((cur) => (cur === dayKey ? null : dayKey));
                      }
                    }}
                    title={
                      viewMode === "week"
                        ? isExpanded
                          ? "Collapse day column"
                          : "Expand day column"
                        : undefined
                    }
                    className={`flex items-center justify-between border-r border-[#232632] px-3 py-2 text-left text-xs font-medium transition-colors ${
                      viewMode === "week" ? "cursor-pointer hover:bg-[#191d2d]" : ""
                    } ${isExpanded ? "bg-[#191d2d] text-indigo-300" : "text-[#eef0f4]"}`}
                  >
                    <span className="truncate">
                      {new Date(`${dayKey}T12:00:00`).toLocaleDateString("en-US", {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                    {viewMode === "week" &&
                      (isExpanded ? (
                        <Minimize2 className="h-3 w-3 shrink-0 text-indigo-300" />
                      ) : (
                        <Maximize2 className="h-3 w-3 shrink-0 text-[#656c7c]" />
                      ))}
                  </button>
                );
              })}
            </div>

            <div
              className="grid"
              style={{
                gridTemplateColumns,
              }}
            >
              <div className="border-r border-[#232632] bg-[#0b0c10]">
                {HOURS.map((hour) => (
                  <div
                    key={hour}
                    style={{ height: HOUR_HEIGHT_PX }}
                    className="border-b border-[#1c1f29] px-2 pt-1 text-right text-[11px] text-[#656c7c]"
                  >
                    {String(hour).padStart(2, "0")}:00
                  </div>
                ))}
              </div>

              {days.map((dayKey) => {
                const taskItems: GridItem[] = [];
                for (const t of scheduledTasks) {
                  const span = getTaskCalendarSpan(t);
                  if (!span || span.dayKey !== dayKey) continue;
                  const sMin = parseMinutesOfDay(span.startAt) ?? 9 * 60;
                  const eMin = parseMinutesOfDay(span.endAt) ?? sMin + 60;
                  taskItems.push({
                    kind: "task",
                    id: t.id,
                    task: t,
                    title: t.title,
                    subtitle: `${formatMinutesAsHHmm(sMin)} – ${formatMinutesAsHHmm(eMin)}`,
                    color: t.projectColor ?? "#5e6ad2",
                    startAt: span.startAt,
                    endAt: span.endAt,
                  });
                }

                const eventItems: GridItem[] = visibleEvents
                  .filter((e) => extractDateKey(e.startAt) === dayKey)
                  .map((e) => {
                    const sMin = parseMinutesOfDay(e.startAt) ?? 9 * 60;
                    const eMin = parseMinutesOfDay(e.endAt) ?? sMin + 60;
                    return {
                      kind: "event",
                      id: e.id,
                      title: e.title,
                      subtitle: `${e.sourceName ?? "Event"} · ${formatMinutesAsHHmm(
                        sMin
                      )} – ${formatMinutesAsHHmm(eMin)}`,
                      color: e.sourceColor ?? "#10b981",
                      startAt: e.startAt,
                      endAt: e.endAt,
                    };
                  });

                const laidOut = layoutDayItems([...eventItems, ...taskItems]);
                const columnPreview =
                  dropPreview && dropPreview.dayKey === dayKey ? dropPreview : null;

                return (
                  <div
                    key={dayKey}
                    style={{ height: gridTotalHeight }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      const payload = dragPayloadRef.current;
                      if (!payload) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const startMin = computeSnappedDropMinutes(
                        e.clientY,
                        rect.top,
                        payload.grabOffsetY,
                        payload.durationMinutes
                      );
                      setDropPreview((prev) =>
                        prev &&
                        prev.dayKey === dayKey &&
                        prev.startMinutes === startMin &&
                        prev.durationMinutes === payload.durationMinutes
                          ? prev
                          : {
                              dayKey,
                              startMinutes: startMin,
                              durationMinutes: payload.durationMinutes,
                              title: payload.title,
                            }
                      );
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const payload = dragPayloadRef.current;
                      if (!payload) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const startMin = computeSnappedDropMinutes(
                        e.clientY,
                        rect.top,
                        payload.grabOffsetY,
                        payload.durationMinutes
                      );
                      if (payload.kind === "task") {
                        void scheduleTaskAtMinutes(
                          payload.id,
                          dayKey,
                          startMin,
                          payload.durationMinutes
                        );
                      } else {
                        void rescheduleEventAtMinutes(
                          payload.id,
                          dayKey,
                          startMin,
                          payload.durationMinutes
                        );
                      }
                      endDrag();
                    }}
                    className="relative border-r border-[#1c1f29]"
                  >
                    {HOURS.map((hour) => (
                      <div
                        key={hour}
                        style={{ height: HOUR_HEIGHT_PX }}
                        className="border-b border-[#1c1f29]"
                      >
                        <div className="h-1/2 border-b border-dashed border-[#151822]" />
                      </div>
                    ))}

                    {columnPreview && (
                      <div
                        style={{
                          top:
                            ((columnPreview.startMinutes - CALENDAR_START_HOUR * 60) /
                              60) *
                              HOUR_HEIGHT_PX +
                            1,
                          height:
                            Math.max(
                              (columnPreview.durationMinutes / 60) * HOUR_HEIGHT_PX,
                              22
                            ) - 2,
                        }}
                        className="pointer-events-none absolute left-1 right-1 z-30 rounded-md border border-dashed border-indigo-400 bg-indigo-500/20 px-2 py-1 text-[11px] text-indigo-200"
                      >
                        <div className="truncate font-medium">{columnPreview.title}</div>
                        <div className="text-[10px]">
                          {formatMinutesAsHHmm(columnPreview.startMinutes)} –{" "}
                          {formatMinutesAsHHmm(
                            columnPreview.startMinutes + columnPreview.durationMinutes
                          )}
                        </div>
                      </div>
                    )}

                    {laidOut.map((pos) => {
                      const { item, topPx, heightPx, column, totalColumns } = pos;
                      const widthPct = 100 / totalColumns;
                      const leftPct = column * widthPct;
                      const isSelected = item.kind === "task" && selectedTaskId === item.id;
                      const durationMins = Math.max(15, pos.endMinutes - pos.startMinutes);

                      return (
                        <div
                          key={`${item.kind}-${item.id}`}
                          draggable
                          onDragStart={(e) =>
                            startDrag(e, {
                              kind: item.kind,
                              id: item.id,
                              title: item.title,
                              durationMinutes: durationMins,
                            })
                          }
                          onDragEnd={endDrag}
                          onClick={() => {
                            if (item.kind === "task") openTaskDetail(item.id);
                          }}
                          style={{
                            top: topPx + 1,
                            height: heightPx - 2,
                            left: `calc(${leftPct}% + 2px)`,
                            width: `calc(${widthPct}% - 4px)`,
                            backgroundColor: `${item.color}28`,
                            borderLeft: `3px solid ${item.color}`,
                          }}
                          className={`absolute z-10 cursor-grab overflow-hidden rounded-md border px-2 py-1 text-[11px] shadow-xs transition-colors active:cursor-grabbing ${
                            isSelected
                              ? "border-indigo-300 ring-1 ring-indigo-400"
                              : "border-white/10 hover:border-white/25"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <span className="truncate font-medium text-[#eef0f4]">
                              {item.title}
                            </span>
                            {item.kind === "task" && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void updateTask({
                                    id: item.id,
                                    startAt: null,
                                    dueAt: null,
                                    scheduledStart: null,
                                    scheduledEnd: null,
                                  });
                                }}
                                title="Unschedule task"
                                className="shrink-0 text-[#9aa0ae] hover:text-white"
                              >
                                ×
                              </button>
                            )}
                          </div>
                          {heightPx >= 34 && (
                            <div className="truncate text-[10px] text-[#c4c8d4]">
                              {item.subtitle}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {newEventOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs"
          onClick={() => setNewEventOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[#2a2e3d] bg-[#14161e] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-medium">Add Calendar Event</span>
              <button onClick={() => setNewEventOpen(false)}>
                <X className="h-4 w-4 text-[#656c7c]" />
              </button>
            </div>
            <form onSubmit={handleCreateEvent} className="space-y-3">
              <input
                autoFocus
                type="text"
                required
                placeholder="Event title (e.g. OS Lecture)"
                value={evtTitle}
                onChange={(e) => setEvtTitle(e.target.value)}
                className="w-full rounded border border-[#232632] bg-[#0e1016] px-3 py-2 text-xs text-[#eef0f4]"
              />
              <select
                value={evtSourceId}
                onChange={(e) => setEvtSourceId(e.target.value)}
                className="w-full rounded border border-[#232632] bg-[#0e1016] px-3 py-1.5 text-xs text-[#eef0f4]"
              >
                {calendarSources
                  .filter((s) => s.category !== "time_blocks")
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="datetime-local"
                  value={evtStart}
                  onChange={(e) => setEvtStart(e.target.value)}
                  className="rounded border border-[#232632] bg-[#0e1016] px-2 py-1.5 text-xs text-[#eef0f4]"
                />
                <input
                  type="datetime-local"
                  value={evtEnd}
                  onChange={(e) => setEvtEnd(e.target.value)}
                  className="rounded border border-[#232632] bg-[#0e1016] px-2 py-1.5 text-xs text-[#eef0f4]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNewEventOpen(false)}
                  className="rounded border border-[#232632] px-3 py-1.5 text-xs text-[#9aa0ae]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded bg-[#5e6ad2] px-3 py-1.5 text-xs font-medium text-white"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
