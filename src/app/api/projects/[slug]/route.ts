import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { projects } from "@/db/schema";
import { getProjectBySlug, listProjectUpdates, listTasks } from "@/lib/cleo-store";
import type { ProjectStatus } from "@/types/cleo";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const project = getProjectBySlug(slug);
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }
  const tasks = listTasks().filter((t) => t.projectId === project.id);
  const updates = listProjectUpdates(project.id);
  return NextResponse.json({ project, tasks, updates });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  ensureDbInitialized();
  const { slug } = await context.params;
  const existing = db.select().from(projects).where(eq(projects.slug, slug)).get();
  if (!existing) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const body = (await req.json()) as {
    name?: string;
    description?: string;
    status?: ProjectStatus;
    isCodingProject?: boolean;
    repoPath?: string | null;
    repoUrl?: string | null;
    targetDate?: string | null;
  };

  db.update(projects)
    .set({
      name: body.name !== undefined ? body.name.trim() || existing.name : existing.name,
      description: body.description !== undefined ? body.description : existing.description,
      status: body.status ?? existing.status,
      isCodingProject:
        body.isCodingProject !== undefined ? body.isCodingProject : existing.isCodingProject,
      repoPath: body.repoPath !== undefined ? body.repoPath?.trim() || null : existing.repoPath,
      repoUrl: body.repoUrl !== undefined ? body.repoUrl?.trim() || null : existing.repoUrl,
      targetDate: body.targetDate !== undefined ? body.targetDate : existing.targetDate,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(projects.id, existing.id))
    .run();

  return NextResponse.json({ project: getProjectBySlug(slug) });
}
