import { execFile } from "child_process";
import { promisify } from "util";
import fs from "fs";
import path from "path";
import type { CommitDTO } from "@/types/cleo";

const execFileAsync = promisify(execFile);

/** Parse GitHub owner/repo from common URL formats. */
export function parseGitHubRepo(url: string): { owner: string; repo: string } | null {
  const match = url.trim().match(/github\.com[/:]([^/\s]+)\/([^/\s#?]+)/i);
  if (!match) return null;
  return {
    owner: match[1],
    repo: match[2].replace(/\.git$/i, ""),
  };
}

/** Read recent commits from a local git repository path. */
export async function fetchLocalCommits(repoPath: string, limit = 12): Promise<{
  commits: CommitDTO[];
  error?: string;
}> {
  const resolved = path.resolve(repoPath);
  if (!fs.existsSync(resolved)) {
    return { commits: [], error: `Local path not found: ${resolved}` };
  }
  try {
    const { stdout } = await execFileAsync(
      "git",
      ["-C", resolved, "log", `-n`, String(limit), "--pretty=format:%H%x1f%h%x1f%s%x1f%an%x1f%aI"],
      { timeout: 4000 }
    );
    const commits: CommitDTO[] = stdout
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        const [hash, shortHash, message, author, date] = line.split("\x1f");
        return { hash, shortHash, message, author, date, source: "local" };
      });
    return { commits };
  } catch (err) {
    return {
      commits: [],
      error: err instanceof Error ? err.message : "Failed to read local git log",
    };
  }
}

/** Fetch recent commits from a public GitHub repository URL. */
export async function fetchGitHubCommits(repoUrl: string, limit = 12): Promise<{
  commits: CommitDTO[];
  error?: string;
}> {
  const parsed = parseGitHubRepo(repoUrl);
  if (!parsed) {
    return { commits: [], error: "Invalid GitHub URL" };
  }
  try {
    const res = await fetch(
      `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/commits?per_page=${limit}`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "Cleo-Student-Planner",
        },
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!res.ok) {
      return { commits: [], error: `GitHub API returned ${res.status}` };
    }
    const data = (await res.json()) as Array<{
      sha: string;
      html_url?: string;
      commit: { message: string; author?: { name?: string; date?: string } };
    }>;
    const commits: CommitDTO[] = data.map((item) => ({
      hash: item.sha,
      shortHash: item.sha.slice(0, 7),
      message: item.commit.message.split("\n")[0],
      author: item.commit.author?.name ?? "Unknown",
      date: item.commit.author?.date ?? "",
      source: "github",
      url: item.html_url,
    }));
    return { commits };
  } catch (err) {
    return {
      commits: [],
      error: err instanceof Error ? err.message : "Failed to fetch GitHub commits",
    };
  }
}
