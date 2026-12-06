"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Plus, Sun } from "lucide-react";
import { useCleo } from "@/components/CleoContext";
import { TaskRow } from "@/components/TaskRow";
import { TimeBlockDialog } from "@/components/TimeBlockDialog";
import { isTaskInTodayMain, isTaskOverdue, toLocalDateKey } from "@/lib/cleo-logic";
import type { TaskDTO } from "@/types/cleo";

export default function TodayPage() {
  const { tasks, openQuickCreate, loading } = useCleo();
  const [activeTab, setActiveTab] = useState<"today" | "overdue">("today");
  const [blockTask, setBlockTask] = useState<TaskDTO | null>(null);

  const now = useMemo(() => new Date(), []);
  const todayKey = toLocalDateKey(now);

  const overdueTasks = useMemo(
    () => tasks.filter((t) => isTaskOverdue(t, new Date())),
    [tasks]
  );

  const todayTasks = useMemo(
    () => tasks.filter((t) => isTaskInTodayMain(t, new Date())),
    [tasks]
  );

  const timedToday = todayTasks.filter((t) => t.dueAt || t.startAt || t.scheduledStart);
  const unscheduledToday = todayTasks.filter(
    (t) => !t.dueAt && !t.startAt && !t.scheduledStart
  );

  return (
    <div className="mx-auto max-w-5xl px-8 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#232632] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Sun className="h-5 w-5 text-amber-400" />
            <h1 className="text-xl font-semibold tracking-tight">Today</h1>
            <span className="text-xs text-[#656c7c]">{todayKey}</span>
          </div>
          <p className="mt-1 text-xs text-[#656c7c]">
            Shows tasks timed for today along with unscheduled to-dos. Overdue items live
            in the Overdue tab.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openQuickCreate({ dueAt: `${todayKey}T18:00` })}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#5e6ad2] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#6e7ae2]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add for Today
        </button>
      </div>

      <div className="mb-6 flex items-center gap-2 border-b border-[#232632]">
        <button
          type="button"
          onClick={() => setActiveTab("today")}
          className={`border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
            activeTab === "today"
              ? "border-[#5e6ad2] text-[#eef0f4]"
              : "border-transparent text-[#9aa0ae] hover:text-[#eef0f4]"
          }`}
        >
          Today ({todayTasks.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("overdue")}
          className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold transition-colors ${
            activeTab === "overdue"
              ? "border-red-500 text-red-400"
              : "border-transparent text-red-400/90 hover:text-red-300"
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5 text-red-400" />
          <span>Overdue</span>
          <span className="rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] text-red-400">
            {overdueTasks.length}
          </span>
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#656c7c]">Loading Today...</div>
      ) : activeTab === "overdue" ? (
        <div className="overflow-hidden rounded-xl border border-red-500/25 bg-[#111318]">
          <div className="border-b border-red-500/20 bg-red-500/5 px-4 py-2 text-xs font-medium text-red-400">
            Overdue Tasks & To-Dos ({overdueTasks.length})
          </div>
          {overdueTasks.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#656c7c]">
              Nothing overdue. You&apos;re all caught up!
            </div>
          ) : (
            overdueTasks.map((task) => (
              <TaskRow key={task.id} task={task} onQuickSchedule={setBlockTask} />
            ))
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="overflow-hidden rounded-xl border border-[#232632] bg-[#111318]">
            <div className="border-b border-[#232632] bg-[#141720] px-4 py-2 text-xs font-medium text-[#eef0f4]">
              Scheduled for Today ({timedToday.length})
            </div>
            {timedToday.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#656c7c]">
                No tasks scheduled for today yet.
              </div>
            ) : (
              timedToday.map((task) => (
                <TaskRow key={task.id} task={task} onQuickSchedule={setBlockTask} />
              ))
            )}
          </div>

          <div className="overflow-hidden rounded-xl border border-[#232632] bg-[#111318]">
            <div className="border-b border-[#232632] bg-[#141720] px-4 py-2 text-xs font-medium text-[#9aa0ae]">
              Unscheduled To-Dos ({unscheduledToday.length})
            </div>
            {unscheduledToday.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#656c7c]">
                No unscheduled tasks.
              </div>
            ) : (
              unscheduledToday.map((task) => (
                <TaskRow key={task.id} task={task} onQuickSchedule={setBlockTask} />
              ))
            )}
          </div>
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
