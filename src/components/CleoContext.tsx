"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type {
  CalendarEventDTO,
  CalendarSourceDTO,
  ProjectDTO,
  SyncConnectionDTO,
  TagDTO,
  TaskDTO,
  TaskPriority,
  TaskStatus,
} from "@/types/cleo";

interface CreateTaskInput {
  title: string;
  description?: string;
  projectId?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  startAt?: string | null;
  dueAt?: string | null;
  scheduledStart?: string | null;
  scheduledEnd?: string | null;
  tags?: string[];
}

interface UpdateTaskInput extends Partial<CreateTaskInput> {
  id: string;
}

interface CleoContextValue {
  tasks: TaskDTO[];
  projects: ProjectDTO[];
  tags: TagDTO[];
  calendarSources: CalendarSourceDTO[];
  calendarEvents: CalendarEventDTO[];
  syncConnections: SyncConnectionDTO[];
  loading: boolean;
  quickCreateOpen: boolean;
  quickCreateDefaults: Partial<CreateTaskInput>;
  commandOpen: boolean;
  selectedTaskId: string | null;
  setCommandOpen: (open: boolean) => void;
  openTaskDetail: (taskId: string) => void;
  closeTaskDetail: () => void;
  openQuickCreate: (defaults?: Partial<CreateTaskInput>) => void;
  closeQuickCreate: () => void;
  refreshAll: () => Promise<void>;
  createTask: (input: CreateTaskInput) => Promise<void>;
  updateTask: (input: UpdateTaskInput) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleSourceVisibility: (id: string, isVisible: boolean) => Promise<void>;
}

const CleoContext = createContext<CleoContextValue | null>(null);

export function CleoProvider({ children }: { children: React.ReactNode }) {
  const [tasks, setTasks] = useState<TaskDTO[]>([]);
  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [tags, setTags] = useState<TagDTO[]>([]);
  const [calendarSources, setCalendarSources] = useState<CalendarSourceDTO[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEventDTO[]>([]);
  const [syncConnections, setSyncConnections] = useState<SyncConnectionDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [quickCreateDefaults, setQuickCreateDefaults] = useState<Partial<CreateTaskInput>>({});
  const [commandOpen, setCommandOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const refreshAll = useCallback(async () => {
    const [tRes, pRes, tagRes, srcRes, evtRes, syncRes] = await Promise.all([
      fetch("/api/tasks"),
      fetch("/api/projects"),
      fetch("/api/tags"),
      fetch("/api/calendar/sources"),
      fetch("/api/calendar/events"),
      fetch("/api/sync"),
    ]);
    if (tRes.ok) setTasks((await tRes.json()).tasks ?? []);
    if (pRes.ok) setProjects((await pRes.json()).projects ?? []);
    if (tagRes.ok) setTags((await tagRes.json()).tags ?? []);
    if (srcRes.ok) setCalendarSources((await srcRes.json()).sources ?? []);
    if (evtRes.ok) setCalendarEvents((await evtRes.json()).events ?? []);
    if (syncRes.ok) setSyncConnections((await syncRes.json()).connections ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
        return;
      }
      if (e.key === "Escape") {
        setSelectedTaskId(null);
      }
      if (!isInput && e.key.toLowerCase() === "c" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setQuickCreateDefaults({});
        setQuickCreateOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const openTaskDetail = useCallback((taskId: string) => {
    setSelectedTaskId(taskId);
  }, []);

  const closeTaskDetail = useCallback(() => {
    setSelectedTaskId(null);
  }, []);

  const openQuickCreate = useCallback((defaults: Partial<CreateTaskInput> = {}) => {
    setQuickCreateDefaults(defaults);
    setQuickCreateOpen(true);
  }, []);

  const closeQuickCreate = useCallback(() => {
    setQuickCreateOpen(false);
    setQuickCreateDefaults({});
  }, []);

  const createTask = useCallback(
    async (input: CreateTaskInput) => {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (res.ok) {
        await refreshAll();
      }
    },
    [refreshAll]
  );

  const updateTask = useCallback(
    async (input: UpdateTaskInput) => {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === input.id
            ? {
                ...t,
                ...input,
                tags: input.tags
                  ? input.tags.map((name) => ({ id: name, name, color: "#5e6ad2" }))
                  : t.tags,
              }
            : t
        )
      );
      const res = await fetch("/api/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (res.ok) {
        await refreshAll();
      }
    },
    [refreshAll]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      setSelectedTaskId((cur) => (cur === id ? null : cur));
      setTasks((prev) => prev.filter((t) => t.id !== id));
      await fetch(`/api/tasks/${id}`, { method: "DELETE" });
      await refreshAll();
    },
    [refreshAll]
  );

  const toggleSourceVisibility = useCallback(
    async (id: string, isVisible: boolean) => {
      setCalendarSources((prev) =>
        prev.map((s) => (s.id === id ? { ...s, isVisible } : s))
      );
      await fetch("/api/calendar/sources", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isVisible }),
      });
      await refreshAll();
    },
    [refreshAll]
  );

  return (
    <CleoContext.Provider
      value={{
        tasks,
        projects,
        tags,
        calendarSources,
        calendarEvents,
        syncConnections,
        loading,
        quickCreateOpen,
        quickCreateDefaults,
        commandOpen,
        selectedTaskId,
        setCommandOpen,
        openTaskDetail,
        closeTaskDetail,
        openQuickCreate,
        closeQuickCreate,
        refreshAll,
        createTask,
        updateTask,
        deleteTask,
        toggleSourceVisibility,
      }}
    >
      {children}
    </CleoContext.Provider>
  );
}

export function useCleo() {
  const ctx = useContext(CleoContext);
  if (!ctx) throw new Error("useCleo must be used inside CleoProvider");
  return ctx;
}
