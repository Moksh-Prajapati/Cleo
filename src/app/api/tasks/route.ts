import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { tasks } from "@/db/schema";
import { listTasks, syncTaskTags } from "@/lib/cleo-store";
import type { TaskPriority, TaskStatus } from "@/types/cleo";

export async function GET() {
  return NextResponse.json({ tasks: listTasks() });
}

export async function POST(req: NextRequest) {
  ensureDbInitialized();
  const body = (await req.json()) as {
    title?: string;
    description?: string;
    projectId?: string | null;
    status?: TaskStatus;
    priority?: TaskPriority;
    startAt?: string | null;
    dueAt?: string | null;
    scheduledStart?: string | null;
    scheduledEnd?: string | null;
    tags?: string[];
  };

  const title = body.title?.trim();
  if (!title) {
    return NextResponse.json({ error: "Title is required" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const id = `task-${crypto.randomUUID().slice(0, 8)}`;
  const status: TaskStatus = body.status ?? "todo";

  db.insert(tasks)
    .values({
      id,
      projectId: body.projectId || null,
      title,
      description: body.description ?? "",
      status,
      priority: body.priority ?? "none",
      startAt: body.startAt || null,
      dueAt: body.dueAt || null,
      scheduledStart: body.scheduledStart || null,
      scheduledEnd: body.scheduledEnd || null,
      completedAt: status === "done" ? now : null,
      createdAt: now,
      updatedAt: now,
    })
    .run();

  if (Array.isArray(body.tags)) {
    syncTaskTags(id, body.tags);
  }

  const created = listTasks().find((t) => t.id === id);
  return NextResponse.json({ task: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  ensureDbInitialized();
  const body = (await req.json()) as {
    id?: string;
    title?: string;
    description?: string;
    projectId?: string | null;
    status?: TaskStatus;
    priority?: TaskPriority;
    startAt?: string | null;
    dueAt?: string | null;
    scheduledStart?: string | null;
    scheduledEnd?: string | null;
    tags?: string[];
  };

  if (!body.id) {
    return NextResponse.json({ error: "Task id is required" }, { status: 400 });
  }

  const existing = db.select().from(tasks).where(eq(tasks.id, body.id)).get();
  if (!existing) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  const now = new Date().toISOString();
  const nextStatus = body.status ?? existing.status;
  const completedAt =
    nextStatus === "done"
      ? existing.completedAt ?? now
      : body.status !== undefined
      ? null
      : existing.completedAt;

  db.update(tasks)
    .set({
      title: body.title !== undefined ? body.title.trim() || existing.title : existing.title,
      description: body.description !== undefined ? body.description : existing.description,
      projectId: body.projectId !== undefined ? body.projectId : existing.projectId,
      status: nextStatus,
      priority: body.priority !== undefined ? body.priority : existing.priority,
      startAt: body.startAt !== undefined ? body.startAt : existing.startAt,
      dueAt: body.dueAt !== undefined ? body.dueAt : existing.dueAt,
      scheduledStart:
        body.scheduledStart !== undefined ? body.scheduledStart : existing.scheduledStart,
      scheduledEnd:
        body.scheduledEnd !== undefined ? body.scheduledEnd : existing.scheduledEnd,
      completedAt,
      updatedAt: now,
    })
    .where(eq(tasks.id, body.id))
    .run();

  if (Array.isArray(body.tags)) {
    syncTaskTags(body.id, body.tags);
  }

  const updated = listTasks().find((t) => t.id === body.id);
  return NextResponse.json({ task: updated });
}
