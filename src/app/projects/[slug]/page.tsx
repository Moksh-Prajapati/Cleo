"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Columns3,
  ExternalLink,
  GitCommit,
  List,
  Plus,
  RefreshCw,
} from "lucide-react";
import {
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { useCleo } from "@/components/CleoContext";
import { TaskRow } from "@/components/TaskRow";
import { PriorityBadge, StatusIcon } from "@/components/TaskBadges";
import { TimeBlockDialog } from "@/components/TimeBlockDialog";
import type {
  CommitDTO,
  ProjectDTO,
  ProjectUpdateDTO,
  TaskDTO,
  TaskStatus,
} from "@/types/cleo";

const BOARD_COLUMNS: Array<{ status: TaskStatus; label: string }> = [
  { status: "backlog", label: "Backlog" },
  { status: "todo", label: "Todo" },
  { status: "in_progress", label: "In Progress" },
  { status: "done", label: "Done" },
];

function DraggableBoardCard({
  task,
  isSelected,
  onSelect,
}: {
  task: TaskDTO;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: task.id,
  });
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={onSelect}
      className={`cursor-pointer rounded-lg border p-3 shadow-xs transition-colors ${
        isSelected
          ? "border-[#5e6ad2] bg-[#191d2d]"
          : "border-[#232632] bg-[#161820] hover:border-[#2f3344]"
      }`}
    >
      <div className="flex items-start gap-2">
        <StatusIcon status={task.status} className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span className="text-xs font-medium text-[#eef0f4]">{task.title}</span>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
        <PriorityBadge priority={task.priority} />
        <div className="flex flex-wrap gap-1">
          {task.tags.map((tag) => (
            <span
              key={tag.id}
              className="rounded px-1 py-0.5 text-[10px]"
              style={{ backgroundColor: `${tag.color}22`, color: tag.color }}
            >
              #{tag.name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function DroppableBoardColumn({
  status,
  label,
  tasks,
  selectedTaskId,
  onSelectTask,
}: {
  status: TaskStatus;
  label: string;
  tasks: TaskDTO[];
  selectedTaskId: string | null;
  onSelectTask: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <div
      ref={setNodeRef}
      className={`flex min-h-64 flex-col rounded-xl border p-3 transition-colors ${
        isOver
          ? "border-[#5e6ad2] bg-[#161926]"
          : "border-[#232632] bg-[#111318]"
      }`}
    >
      <div className="mb-3 flex items-center justify-between text-xs font-medium text-[#9aa0ae]">
        <div className="flex items-center gap-1.5">
          <StatusIcon status={status} className="h-3.5 w-3.5" />
          <span>{label}</span>
        </div>
        <span className="text-[#656c7c]">{tasks.length}</span>
      </div>
      <div className="space-y-2">
        {tasks.map((t) => (
          <DraggableBoardCard
            key={t.id}
            task={t}
            isSelected={selectedTaskId === t.id}
            onSelect={() => onSelectTask(t.id)}
          />
        ))}
      </div>
    </div>
  );
}

export default function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const {
    tasks: globalTasks,
    openQuickCreate,
    updateTask,
    refreshAll,
    openTaskDetail,
    selectedTaskId,
  } = useCleo();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const [project, setProject] = useState<ProjectDTO | null>(null);
  const [updates, setUpdates] = useState<ProjectUpdateDTO[]>([]);
  const [commits, setCommits] = useState<CommitDTO[]>([]);
  const [commitErrors, setCommitErrors] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<"list" | "board">("list");
  const [blockTask, setBlockTask] = useState<TaskDTO | null>(null);

  const [updateTitle, setUpdateTitle] = useState("");
  const [updateContent, setUpdateContent] = useState("");
  const [repoPathInput, setRepoPathInput] = useState("");
  const [repoUrlInput, setRepoUrlInput] = useState("");
  const [loadingCommits, setLoadingCommits] = useState(false);

  const loadProject = useCallback(async () => {
    const res = await fetch(`/api/projects/${slug}`);
    if (!res.ok) return;
    const data = (await res.json()) as {
      project: ProjectDTO;
      updates: ProjectUpdateDTO[];
    };
    setProject(data.project);
    setUpdates(data.updates);
    setRepoPathInput(data.project.repoPath ?? "");
    setRepoUrlInput(data.project.repoUrl ?? "");
  }, [slug]);

  const loadCommits = useCallback(async () => {
    setLoadingCommits(true);
    try {
      const res = await fetch(`/api/projects/${slug}/commits`);
      if (res.ok) {
        const data = (await res.json()) as {
          commits: CommitDTO[];
          errors: string[];
        };
        setCommits(data.commits ?? []);
        setCommitErrors(data.errors ?? []);
      }
    } finally {
      setLoadingCommits(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadProject();
    void loadCommits();
  }, [loadProject, loadCommits]);

  const projectTasks = project
    ? globalTasks.filter((t) => t.projectId === project.id)
    : [];

  async function handlePostUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!updateTitle.trim() || !updateContent.trim()) return;
    const res = await fetch(`/api/projects/${slug}/updates`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: updateTitle.trim(),
        content: updateContent.trim(),
      }),
    });
    if (res.ok) {
      setUpdateTitle("");
      setUpdateContent("");
      const data = (await res.json()) as { updates: ProjectUpdateDTO[] };
      setUpdates(data.updates);
    }
  }

  async function handleSaveRepo(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/projects/${slug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        isCodingProject: true,
        repoPath: repoPathInput.trim() || null,
        repoUrl: repoUrlInput.trim() || null,
      }),
    });
    if (res.ok) {
      await loadProject();
      await loadCommits();
      await refreshAll();
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const taskId = String(event.active.id);
    const overStatus = event.over?.id as TaskStatus | undefined;
    if (!overStatus) return;
    const task = projectTasks.find((t) => t.id === taskId);
    if (task && task.status !== overStatus) {
      void updateTask({ id: taskId, status: overStatus });
    }
  }

  if (!project) {
    return (
      <div className="mx-auto max-w-6xl px-8 py-8 text-sm text-[#656c7c]">
        Loading project...
      </div>
    );
  }

  const doneCount = projectTasks.filter((t) => t.status === "done").length;
  const activeCount = projectTasks.filter((t) => t.status !== "canceled").length;
  const liveProgress = activeCount === 0 ? 0 : Math.round((doneCount / activeCount) * 100);

  return (
    <div className="mx-auto max-w-6xl px-8 py-8">
      <div className="mb-6 border-b border-[#232632] pb-5">
        <Link
          href="/projects"
          className="mb-3 inline-flex items-center gap-1.5 text-xs text-[#656c7c] hover:text-[#eef0f4]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Projects
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span
                className="h-3.5 w-3.5 rounded-full"
                style={{ backgroundColor: project.color }}
              />
              <h1 className="text-xl font-semibold tracking-tight">{project.name}</h1>
              <span className="rounded bg-[#1d2029] px-2 py-0.5 text-[11px] capitalize text-[#9aa0ae]">
                {project.status}
              </span>
            </div>
            <p className="mt-1 text-sm text-[#9aa0ae]">{project.description}</p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-md border border-[#232632] bg-[#111318] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs ${
                  viewMode === "list"
                    ? "bg-[#1d2029] text-[#eef0f4]"
                    : "text-[#656c7c]"
                }`}
              >
                <List className="h-3.5 w-3.5" /> List
              </button>
              <button
                type="button"
                onClick={() => setViewMode("board")}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs ${
                  viewMode === "board"
                    ? "bg-[#1d2029] text-[#eef0f4]"
                    : "text-[#656c7c]"
                }`}
              >
                <Columns3 className="h-3.5 w-3.5" /> Board
              </button>
            </div>

            <button
              type="button"
              onClick={() => openQuickCreate({ projectId: project.id })}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#5e6ad2] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#6e7ae2]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Task
            </button>
          </div>
        </div>

        <div className="mt-4 max-w-md">
          <div className="mb-1 flex items-center justify-between text-xs text-[#9aa0ae]">
            <span>
              Progress: {doneCount} / {activeCount} completed
            </span>
            <span className="font-semibold text-[#eef0f4]">{liveProgress}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#1d2029]">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${liveProgress}%`, backgroundColor: project.color }}
            />
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {viewMode === "list" ? (
            <div className="overflow-hidden rounded-xl border border-[#232632] bg-[#111318]">
              <div className="border-b border-[#232632] bg-[#141720] px-4 py-2 text-xs font-medium text-[#9aa0ae]">
                Project Tasks ({projectTasks.length})
              </div>
              {projectTasks.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#656c7c]">
                  No tasks in this project yet.
                </div>
              ) : (
                projectTasks.map((t) => (
                  <TaskRow key={t.id} task={t} onQuickSchedule={setBlockTask} />
                ))
              )}
            </div>
          ) : (
            <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {BOARD_COLUMNS.map((col) => (
                  <DroppableBoardColumn
                    key={col.status}
                    status={col.status}
                    label={col.label}
                    tasks={projectTasks.filter((t) => t.status === col.status)}
                    selectedTaskId={selectedTaskId}
                    onSelectTask={openTaskDetail}
                  />
                ))}
              </div>
            </DndContext>
          )}
        </div>

        <div className="space-y-6">
          <section className="rounded-xl border border-[#232632] bg-[#111318] p-4">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#9aa0ae]">
              Latest Updates — Manual Updates
            </h2>
            <form onSubmit={handlePostUpdate} className="mb-4 space-y-2">
              <input
                type="text"
                placeholder="Update title (e.g. Changed auth flow)"
                value={updateTitle}
                onChange={(e) => setUpdateTitle(e.target.value)}
                className="w-full rounded-md border border-[#232632] bg-[#0e1016] px-2.5 py-1.5 text-xs text-[#eef0f4]"
              />
              <textarea
                rows={2}
                placeholder="Plan changes, progress notes, blockers..."
                value={updateContent}
                onChange={(e) => setUpdateContent(e.target.value)}
                className="w-full rounded-md border border-[#232632] bg-[#0e1016] px-2.5 py-1.5 text-xs text-[#eef0f4]"
              />
              <button
                type="submit"
                className="w-full rounded-md bg-[#1d2029] py-1.5 text-xs font-medium text-[#eef0f4] hover:bg-[#262a36]"
              >
                Post Manual Update
              </button>
            </form>

            <div className="space-y-3">
              {updates.length === 0 ? (
                <p className="text-xs text-[#656c7c]">No manual updates yet.</p>
              ) : (
                updates.map((u) => (
                  <div
                    key={u.id}
                    className="rounded-lg border border-[#232632] bg-[#141720] p-3"
                  >
                    <div className="text-xs font-medium text-[#eef0f4]">{u.title}</div>
                    <p className="mt-1 text-xs text-[#9aa0ae]">{u.content}</p>
                    <div className="mt-1.5 text-[10px] text-[#656c7c]">
                      {new Date(u.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {project.isCodingProject && (
            <section className="rounded-xl border border-[#232632] bg-[#111318] p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#9aa0ae]">
                  <GitCommit className="h-3.5 w-3.5 text-indigo-400" />
                  Latest Updates — Commits
                </h2>
                <button
                  type="button"
                  onClick={() => void loadCommits()}
                  className="rounded p-1 text-[#656c7c] hover:bg-[#1d2029] hover:text-[#eef0f4]"
                  title="Refresh commits"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${loadingCommits ? "animate-spin" : ""}`}
                  />
                </button>
              </div>

              <form onSubmit={handleSaveRepo} className="mb-3 space-y-1.5">
                <input
                  type="text"
                  placeholder="Local Git path (e.g. /home/mico/Projects-Linux/cleo)"
                  value={repoPathInput}
                  onChange={(e) => setRepoPathInput(e.target.value)}
                  className="w-full rounded border border-[#232632] bg-[#0e1016] px-2 py-1 text-[11px] text-[#eef0f4]"
                />
                <input
                  type="text"
                  placeholder="GitHub URL (https://github.com/owner/repo)"
                  value={repoUrlInput}
                  onChange={(e) => setRepoUrlInput(e.target.value)}
                  className="w-full rounded border border-[#232632] bg-[#0e1016] px-2 py-1 text-[11px] text-[#eef0f4]"
                />
                <button
                  type="submit"
                  className="w-full rounded bg-[#1d2029] py-1 text-[11px] text-[#9aa0ae] hover:text-[#eef0f4]"
                >
                  Save Repo Sources
                </button>
              </form>

              {commitErrors.length > 0 && (
                <div className="mb-2 rounded border border-amber-500/20 bg-amber-500/10 p-2 text-[11px] text-amber-300">
                  {commitErrors.join(" · ")}
                </div>
              )}

              <div className="space-y-2">
                {commits.length === 0 ? (
                  <p className="text-xs text-[#656c7c]">
                    Link a local git folder or public GitHub URL to view commits.
                  </p>
                ) : (
                  commits.map((c) => (
                    <div
                      key={`${c.source}-${c.hash}`}
                      className="rounded-lg border border-[#232632] bg-[#141720] p-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-medium text-[#eef0f4]">
                          {c.message}
                        </span>
                        <span className="shrink-0 rounded bg-[#1d2029] px-1.5 py-0.5 text-[10px] uppercase text-[#9aa0ae]">
                          {c.source}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[10px] text-[#656c7c]">
                        <span>
                          {c.shortHash} · {c.author}
                        </span>
                        {c.url && (
                          <a
                            href={c.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 text-indigo-400 hover:underline"
                          >
                            GitHub <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}
        </div>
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
