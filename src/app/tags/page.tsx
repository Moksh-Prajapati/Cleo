"use client";

import { useMemo, useState } from "react";
import { Tag as TagIcon } from "lucide-react";
import { useCleo } from "@/components/CleoContext";
import { TaskRow } from "@/components/TaskRow";
import { TimeBlockDialog } from "@/components/TimeBlockDialog";
import type { TaskDTO } from "@/types/cleo";

export default function TagsPage() {
  const { tasks, tags } = useCleo();
  const [selectedTag, setSelectedTag] = useState<string>("all");
  const [blockTask, setBlockTask] = useState<TaskDTO | null>(null);

  const filtered = useMemo(() => {
    if (selectedTag === "all") return tasks;
    return tasks.filter((t) => t.tags.some((tg) => tg.name === selectedTag));
  }, [tasks, selectedTag]);

  return (
    <div className="mx-auto max-w-5xl px-8 py-8">
      <div className="mb-6 border-b border-[#232632] pb-4">
        <div className="flex items-center gap-2">
          <TagIcon className="h-5 w-5 text-pink-400" />
          <h1 className="text-xl font-semibold tracking-tight">Tags</h1>
        </div>
        <p className="mt-1 text-xs text-[#656c7c]">
          Tasks from Inbox automatically filter here by tag.
        </p>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedTag("all")}
          className={`rounded-full border px-3 py-1 text-xs ${
            selectedTag === "all"
              ? "border-[#5e6ad2] bg-[#5e6ad2]/15 text-[#eef0f4]"
              : "border-[#232632] bg-[#111318] text-[#9aa0ae]"
          }`}
        >
          All ({tasks.length})
        </button>
        {tags.map((tag) => {
          const count = tasks.filter((t) => t.tags.some((tg) => tg.name === tag.name)).length;
          return (
            <button
              key={tag.id}
              type="button"
              onClick={() => setSelectedTag(tag.name)}
              className={`rounded-full border px-3 py-1 text-xs ${
                selectedTag === tag.name
                  ? "border-[#5e6ad2] bg-[#5e6ad2]/15 text-[#eef0f4]"
                  : "border-[#232632] bg-[#111318] text-[#9aa0ae]"
              }`}
            >
              #{tag.name} ({count})
            </button>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-xl border border-[#232632] bg-[#111318]">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#656c7c]">
            No tasks with this tag.
          </div>
        ) : (
          filtered.map((t) => (
            <TaskRow key={t.id} task={t} onQuickSchedule={setBlockTask} />
          ))
        )}
      </div>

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
