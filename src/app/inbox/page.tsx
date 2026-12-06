"use client";

import { useMemo, useState } from "react";
import { Calendar, Inbox as InboxIcon, Plus, Search } from "lucide-react";
import { useCleo } from "@/components/CleoContext";
import { TaskRow } from "@/components/TaskRow";
import { TimeBlockDialog } from "@/components/TimeBlockDialog";
import { formatDayLabel, groupInboxTasks } from "@/lib/cleo-logic";
import type { TaskDTO } from "@/types/cleo";

export default function InboxPage() {
  const { tasks, openQuickCreate, loading } = useCleo();
  const [query, setQuery] = useState("");
  const [showDone, setShowDone] = useState(true);
  const [blockTask, setBlockTask] = useState<TaskDTO | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter((t) => {
      if (!showDone && (t.status === "done" || t.status === "canceled")) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.name.toLowerCase().includes(q)) ||
        (t.projectName ?? "").toLowerCase().includes(q)
      );
    });
  }, [tasks, query, showDone]);

  const { scheduledByDay, unscheduled } = useMemo(
    () => groupInboxTasks(filtered),
    [filtered]
  );

  return (
    <div className="mx-auto max-w-5xl px-8 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#232632] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <InboxIcon className="h-5 w-5 text-[#5e6ad2]" />
            <h1 className="text-xl font-semibold tracking-tight">Inbox</h1>
            <span className="rounded-full bg-[#1d2029] px-2 py-0.5 text-xs text-[#9aa0ae]">
              {filtered.length}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#656c7c]">
            All tasks & to-dos live here and automatically sync to Today, Next 7 Days,
            Calendar, Projects, and Tags.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-md border border-[#232632] bg-[#111318] px-2.5 py-1.5">
            <Search className="h-3.5 w-3.5 text-[#656c7c]" />
            <input
              type="text"
              placeholder="Filter tasks, tags..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-44 bg-transparent text-xs text-[#eef0f4] placeholder-[#656c7c] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowDone((s) => !s)}
            className={`rounded-md border px-2.5 py-1.5 text-xs ${
              showDone
                ? "border-[#2a2e3d] bg-[#161820] text-[#eef0f4]"
                : "border-[#232632] text-[#656c7c]"
            }`}
          >
            {showDone ? "Hide Completed" : "Show Completed"}
          </button>

          <button
            type="button"
            onClick={() => openQuickCreate()}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#5e6ad2] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#6e7ae2]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Task
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#656c7c]">Loading Inbox...</div>
      ) : (
        <div className="space-y-8">
          <section>
            <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#9aa0ae]">
              <Calendar className="h-3.5 w-3.5 text-indigo-400" />
              <span>Scheduled / Time-Marked (Grouped by Day)</span>
            </div>

            {scheduledByDay.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#232632] p-6 text-center text-xs text-[#656c7c]">
                No scheduled tasks yet.
              </div>
            ) : (
              <div className="space-y-4">
                {scheduledByDay.map((group) => (
                  <div
                    key={group.dayKey}
                    className="overflow-hidden rounded-xl border border-[#232632] bg-[#111318]"
                  >
                    <div className="flex items-center justify-between border-b border-[#232632] bg-[#141720] px-4 py-2 text-xs font-medium text-[#eef0f4]">
                      <span>{formatDayLabel(group.dayKey)}</span>
                      <span className="text-[#656c7c]">{group.tasks.length}</span>
                    </div>
                    <div>
                      {group.tasks.map((task) => (
                        <TaskRow
                          key={task.id}
                          task={task}
                          onQuickSchedule={setBlockTask}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-[#9aa0ae]">
                Unscheduled Tasks ({unscheduled.length})
              </span>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#232632] bg-[#111318]">
              {unscheduled.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#656c7c]">
                  No unscheduled tasks.
                </div>
              ) : (
                unscheduled.map((task) => (
                  <TaskRow key={task.id} task={task} onQuickSchedule={setBlockTask} />
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {blockTask && (
        <TimeBlockDialog
          key={blockTask.id}
          task={blockTask}
          onClose={() => setBlockTask(null)}
        />
      )}
    </div>
  );
}
