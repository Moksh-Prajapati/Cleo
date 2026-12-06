import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { projects, projectUpdates } from "@/db/schema";
import { listProjectUpdates } from "@/lib/cleo-store";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  ensureDbInitialized();
  const { slug } = await context.params;
  const project = db.select().from(projects).where(eq(projects.slug, slug)).get();
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const body = (await req.json()) as { title?: string; content?: string };
  const title = body.title?.trim();
  const content = body.content?.trim();
  if (!title || !content) {
    return NextResponse.json(
      { error: "Update title and content are required" },
      { status: 400 }
    );
  }

  const id = `upd-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  db.insert(projectUpdates)
    .values({ id, projectId: project.id, title, content, createdAt: now })
    .run();

  return NextResponse.json({ updates: listProjectUpdates(project.id) }, { status: 201 });
}
