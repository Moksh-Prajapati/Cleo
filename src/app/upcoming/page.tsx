"use client";

import { useMemo, useState } from "react";
import { CalendarDays, Plus } from "lucide-react";
import { useCleo } from "@/components/CleoContext";
import { TaskRow } from "@/components/TaskRow";
import { TimeBlockDialog } from "@/components/TimeBlockDialog";
import {
  formatDayLabel,
  getTaskScheduleDayKey,
  isTaskInNext7Days,
  toLocalDateKey,
} from "@/lib/cleo-logic";
import type { TaskDTO } from "@/types/cleo";

export default function UpcomingPage() {
  const { tasks, openQuickCreate, loading } = useCleo();
  const [blockTask, setBlockTask] = useState<TaskDTO | null>(null);

  const days = useMemo(() => {
    const now = new Date();
    const result: Array<{ dayKey: string; tasks: TaskDTO[] }> = [];
    const upcoming = tasks.filter((t) => isTaskInNext7Days(t, now));

    for (let i = 0; i < 7; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() + i);
      const dayKey = toLocalDateKey(d);
      result.push({
        dayKey,
        tasks: upcoming.filter((t) => getTaskScheduleDayKey(t) === dayKey),
      });
    }
    return result;
  }, [tasks]);

  return (
    <div className="mx-auto max-w-5xl px-8 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#232632] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-emerald-400" />
            <h1 className="text-xl font-semibold tracking-tight">Next 7 Days</h1>
          </div>
          <p className="mt-1 text-xs text-[#656c7c]">
            Upcoming assignments, deadlines, and scheduled tasks for the next 7 days.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openQuickCreate()}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#5e6ad2] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#6e7ae2]"
        >
          <Plus className="h-3.5 w-3.5" />
          New Task
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#656c7c]">Loading...</div>
      ) : (
        <div className="space-y-4">
          {days.map((day) => (
            <div
              key={day.dayKey}
              className="overflow-hidden rounded-xl border border-[#232632] bg-[#111318]"
            >
              <div className="flex items-center justify-between border-b border-[#232632] bg-[#141720] px-4 py-2">
                <span className="text-xs font-medium text-[#eef0f4]">
                  {formatDayLabel(day.dayKey)}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-[#656c7c]">{day.tasks.length}</span>
                  <button
                    type="button"
                    onClick={() => openQuickCreate({ dueAt: `${day.dayKey}T18:00` })}
                    className="rounded px-1.5 py-0.5 text-[11px] text-[#9aa0ae] hover:bg-[#1d2029] hover:text-[#eef0f4]"
                  >
                    + Add
                  </button>
                </div>
              </div>
              {day.tasks.length === 0 ? (
                <div className="px-4 py-3 text-xs text-[#656c7c]">No tasks due.</div>
              ) : (
                day.tasks.map((task) => (
                  <TaskRow key={task.id} task={task} onQuickSchedule={setBlockTask} />
                ))
              )}
            </div>
          ))}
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
