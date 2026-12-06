import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { projects } from "@/db/schema";
import { fetchGitHubCommits, fetchLocalCommits } from "@/lib/git-commits";
import type { CommitDTO } from "@/types/cleo";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  ensureDbInitialized();
  const { slug } = await context.params;
  const project = db.select().from(projects).where(eq(projects.slug, slug)).get();
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }
  if (!project.isCodingProject) {
    return NextResponse.json({ commits: [], errors: [] });
  }

  const commits: CommitDTO[] = [];
  const errors: string[] = [];

  if (project.repoPath) {
    const local = await fetchLocalCommits(project.repoPath);
    commits.push(...local.commits);
    if (local.error) errors.push(`Local Git: ${local.error}`);
  }

  if (project.repoUrl) {
    const gh = await fetchGitHubCommits(project.repoUrl);
    commits.push(...gh.commits);
    if (gh.error) errors.push(`GitHub: ${gh.error}`);
  }

  commits.sort((a, b) => b.date.localeCompare(a.date));
  return NextResponse.json({ commits, errors });
}
