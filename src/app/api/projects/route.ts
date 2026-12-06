import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { projects } from "@/db/schema";
import { listProjects } from "@/lib/cleo-store";
import { slugify } from "@/lib/cleo-logic";
import type { ProjectStatus } from "@/types/cleo";

export async function GET() {
  return NextResponse.json({ projects: listProjects() });
}

export async function POST(req: NextRequest) {
  ensureDbInitialized();
  const body = (await req.json()) as {
    name?: string;
    description?: string;
    color?: string;
    status?: ProjectStatus;
    isCodingProject?: boolean;
    repoPath?: string | null;
    repoUrl?: string | null;
    targetDate?: string | null;
  };

  const name = body.name?.trim();
  if (!name) {
    return NextResponse.json({ error: "Project name is required" }, { status: 400 });
  }

  let slug = slugify(name);
  const collision = db.select().from(projects).where(eq(projects.slug, slug)).get();
  if (collision) {
    slug = `${slug}-${crypto.randomUUID().slice(0, 4)}`;
  }

  const now = new Date().toISOString();
  const id = `proj-${crypto.randomUUID().slice(0, 8)}`;

  db.insert(projects)
    .values({
      id,
      name,
      slug,
      description: body.description ?? "",
      color: body.color ?? "#5e6ad2",
      icon: body.isCodingProject ? "code" : "folder",
      status: body.status ?? "active",
      isCodingProject: Boolean(body.isCodingProject),
      repoPath: body.repoPath?.trim() || null,
      repoUrl: body.repoUrl?.trim() || null,
      targetDate: body.targetDate || null,
      createdAt: now,
      updatedAt: now,
    })
    .run();

  const created = listProjects().find((p) => p.id === id);
  return NextResponse.json({ project: created }, { status: 201 });
}
