import { eq, desc, inArray } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import {
  calendarEvents,
  calendarSources,
  projects,
  projectUpdates,
  syncConnections,
  tags,
  tasks,
  taskTags,
} from "@/db/schema";
import { calculateProjectProgress } from "@/lib/cleo-logic";
import type {
  CalendarEventDTO,
  CalendarSourceDTO,
  ProjectDTO,
  ProjectUpdateDTO,
  SyncConnectionDTO,
  TagDTO,
  TaskDTO,
} from "@/types/cleo";

export function listTasks(): TaskDTO[] {
  ensureDbInitialized();
  const allTasks = db.select().from(tasks).orderBy(desc(tasks.createdAt)).all();
  const allProjects = db.select().from(projects).all();
  const projectMap = new Map(allProjects.map((p) => [p.id, p]));

  const allTaskTags = db
    .select({
      taskId: taskTags.taskId,
      tag: tags,
    })
    .from(taskTags)
    .innerJoin(tags, eq(taskTags.tagId, tags.id))
    .all();

  const tagMap = new Map<string, TagDTO[]>();
  for (const row of allTaskTags) {
    const arr = tagMap.get(row.taskId) ?? [];
    arr.push(row.tag);
    tagMap.set(row.taskId, arr);
  }

  return allTasks.map((t) => {
    const proj = t.projectId ? projectMap.get(t.projectId) : undefined;
    return {
      ...t,
      projectName: proj?.name ?? null,
      projectSlug: proj?.slug ?? null,
      projectColor: proj?.color ?? null,
      tags: tagMap.get(t.id) ?? [],
    };
  });
}

export function listProjects(): ProjectDTO[] {
  ensureDbInitialized();
  const allProjects = db.select().from(projects).orderBy(desc(projects.updatedAt)).all();
  const allTasks = db.select().from(tasks).all();

  return allProjects.map((p) => {
    const projectTasks = allTasks.filter((t) => t.projectId === p.id);
    const stats = calculateProjectProgress(projectTasks);
    return {
      ...p,
      ...stats,
    };
  });
}

export function getProjectBySlug(slug: string): ProjectDTO | null {
  ensureDbInitialized();
  const project = db.select().from(projects).where(eq(projects.slug, slug)).get();
  if (!project) return null;
  const projectTasks = db
    .select()
    .from(tasks)
    .where(eq(tasks.projectId, project.id))
    .all();
  return {
    ...project,
    ...calculateProjectProgress(projectTasks),
  };
}

export function listProjectUpdates(projectId: string): ProjectUpdateDTO[] {
  ensureDbInitialized();
  return db
    .select()
    .from(projectUpdates)
    .where(eq(projectUpdates.projectId, projectId))
    .orderBy(desc(projectUpdates.createdAt))
    .all();
}

export function listTags(): TagDTO[] {
  ensureDbInitialized();
  return db.select().from(tags).all();
}

export function listCalendarSources(): CalendarSourceDTO[] {
  ensureDbInitialized();
  return db.select().from(calendarSources).all();
}

export function listCalendarEvents(): CalendarEventDTO[] {
  ensureDbInitialized();
  const rows = db
    .select({
      event: calendarEvents,
      source: calendarSources,
    })
    .from(calendarEvents)
    .innerJoin(calendarSources, eq(calendarEvents.sourceId, calendarSources.id))
    .all();

  return rows.map(({ event, source }) => ({
    ...event,
    sourceName: source.name,
    sourceColor: source.color,
    sourceCategory: source.category,
  }));
}

export function listSyncConnections(): SyncConnectionDTO[] {
  ensureDbInitialized();
  return db.select().from(syncConnections).all();
}

export function syncTaskTags(taskId: string, tagNames: string[]) {
  ensureDbInitialized();
  db.delete(taskTags).where(eq(taskTags.taskId, taskId)).run();
  const cleanNames = Array.from(
    new Set(tagNames.map((n) => n.trim()).filter(Boolean))
  );
  if (cleanNames.length === 0) return;

  const existing = db.select().from(tags).where(inArray(tags.name, cleanNames)).all();
  const existingMap = new Map(existing.map((t) => [t.name.toLowerCase(), t]));
  const palette = ["#5e6ad2", "#10b981", "#f59e0b", "#ec4899", "#06b6d4", "#f43f5e"];

  for (const name of cleanNames) {
    let tag = existingMap.get(name.toLowerCase());
    if (!tag) {
      const id = `tag-${crypto.randomUUID().slice(0, 8)}`;
      const color = palette[Math.floor(Math.random() * palette.length)];
      db.insert(tags).values({ id, name, color }).run();
      tag = { id, name, color };
    }
    db.insert(taskTags).values({ taskId, tagId: tag.id }).run();
  }
}
