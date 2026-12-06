import type Database from "better-sqlite3";
import { toLocalDateKey } from "@/lib/cleo-logic";

function offsetDateKey(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toLocalDateKey(d);
}

export function seedInitialData(sqlite: Database.Database) {
  const existingSources = sqlite
    .prepare("SELECT COUNT(*) as count FROM calendar_sources")
    .get() as { count: number };

  if (existingSources.count > 0) return;

  const nowIso = new Date().toISOString();
  const today = offsetDateKey(0);
  const yesterday = offsetDateKey(-1);
  const tomorrow = offsetDateKey(1);
  const day3 = offsetDateKey(3);

  const insertSync = sqlite.prepare(`
    INSERT OR IGNORE INTO sync_connections (id, provider, label, status, account_email, auto_sync_enabled, last_synced_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertSync.run("sync-google-auth", "google_auth", "Sign in with Google", "placeholder", null, 0, null);
  insertSync.run("sync-gmail", "gmail", "Gmail Integration", "placeholder", null, 0, null);
  insertSync.run("sync-gcal", "google_calendar", "Google Calendar Two-Way Sync", "placeholder", null, 0, null);

  const insertSource = sqlite.prepare(`
    INSERT INTO calendar_sources (id, name, category, provider, color, is_visible, external_calendar_id)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertSource.run("src-timeblocks", "Time Blocks", "time_blocks", "local", "#5e6ad2", 1, null);
  insertSource.run("src-classes", "CS Classes & Labs", "classes", "local", "#10b981", 1, null);
  insertSource.run("src-personal", "Personal", "personal", "local", "#f59e0b", 1, null);
  insertSource.run("src-holidays", "Holidays", "holidays", "local", "#ef4444", 1, null);

  const insertTag = sqlite.prepare(`INSERT INTO tags (id, name, color) VALUES (?, ?, ?)`);
  insertTag.run("tag-cs", "CS", "#5e6ad2");
  insertTag.run("tag-study", "Study", "#10b981");
  insertTag.run("tag-exam", "Exam", "#f43f5e");
  insertTag.run("tag-errand", "Personal", "#f59e0b");

  const insertProject = sqlite.prepare(`
    INSERT INTO projects (id, name, slug, description, color, icon, status, is_coding_project, repo_path, repo_url, target_date, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertProject.run(
    "proj-cleo",
    "Cleo Planner",
    "cleo-planner",
    "Linear-inspired student planner with time-blocking and project tracking.",
    "#5e6ad2",
    "code",
    "active",
    1,
    process.cwd(),
    null,
    offsetDateKey(14),
    nowIso,
    nowIso
  );
  insertProject.run(
    "proj-os",
    "Operating Systems Lab",
    "operating-systems-lab",
    "C++ process scheduler & virtual memory coursework.",
    "#10b981",
    "cpu",
    "active",
    1,
    null,
    null,
    offsetDateKey(10),
    nowIso,
    nowIso
  );

  const insertUpdate = sqlite.prepare(`
    INSERT INTO project_updates (id, project_id, title, content, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertUpdate.run(
    "upd-1",
    "proj-cleo",
    "v1 Local-First Architecture Locked",
    "Using Next.js + SQLite (Drizzle ORM) locally with clean hooks for future online hosting and Google Calendar sync.",
    nowIso
  );

  const insertTask = sqlite.prepare(`
    INSERT INTO tasks (id, project_id, title, description, status, priority, start_at, due_at, scheduled_start, scheduled_end, completed_at, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertTask.run(
    "task-1",
    "proj-os",
    "Submit OS Lab 4 memory allocator",
    "Finish buddy allocator test cases and upload report.",
    "todo",
    "urgent",
    `${yesterday}T10:00`,
    `${yesterday}T23:59`,
    null,
    null,
    null,
    nowIso,
    nowIso
  );
  insertTask.run(
    "task-2",
    "proj-cleo",
    "Review DBMS indexing & B+ trees notes",
    "Focus on clustered vs non-clustered indexes for quiz.",
    "in_progress",
    "high",
    `${today}T14:00`,
    `${today}T18:00`,
    `${today}T14:00`,
    `${today}T15:30`,
    null,
    nowIso,
    nowIso
  );
  insertTask.run(
    "task-3",
    null,
    "Clean up study desk & backup dotfiles",
    "Unscheduled personal task — appears in Today and Inbox Unscheduled.",
    "todo",
    "low",
    null,
    null,
    null,
    null,
    null,
    nowIso,
    nowIso
  );
  insertTask.run(
    "task-4",
    "proj-cleo",
    "Build Calendar drag-and-drop time-blocking",
    "Wire task drawer items onto Day/Week calendar slots.",
    "done",
    "high",
    null,
    `${today}T20:00`,
    null,
    null,
    nowIso,
    nowIso,
    nowIso
  );
  insertTask.run(
    "task-5",
    "proj-os",
    "Practice Graph Algorithms (Dijkstra + Topo Sort)",
    "Solve 4 LeetCode medium problems.",
    "todo",
    "medium",
    `${tomorrow}T16:00`,
    `${tomorrow}T18:00`,
    `${tomorrow}T16:00`,
    `${tomorrow}T17:30`,
    null,
    nowIso,
    nowIso
  );
  insertTask.run(
    "task-6",
    null,
    "Prepare Computer Networks seminar slides",
    "Cover QUIC & HTTP/3 congestion control.",
    "backlog",
    "medium",
    null,
    `${day3}T21:00`,
    null,
    null,
    null,
    nowIso,
    nowIso
  );

  const insertTaskTag = sqlite.prepare(`INSERT INTO task_tags (task_id, tag_id) VALUES (?, ?)`);
  insertTaskTag.run("task-1", "tag-cs");
  insertTaskTag.run("task-2", "tag-study");
  insertTaskTag.run("task-2", "tag-exam");
  insertTaskTag.run("task-3", "tag-errand");
  insertTaskTag.run("task-4", "tag-cs");
  insertTaskTag.run("task-5", "tag-cs");
  insertTaskTag.run("task-6", "tag-study");

  const insertEvent = sqlite.prepare(`
    INSERT INTO calendar_events (id, source_id, task_id, title, description, start_at, end_at, all_day, external_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertEvent.run(
    "evt-class-1",
    "src-classes",
    null,
    "Algorithms & Data Structures Lecture",
    "Room CS-204",
    `${today}T10:00`,
    `${today}T11:30`,
    0,
    null,
    nowIso
  );
  insertEvent.run(
    "evt-holiday-1",
    "src-holidays",
    null,
    "Campus Winter Break Prep Day (Holiday Example)",
    "Toggle Holidays off in the Calendar sidebar to hide this category.",
    `${tomorrow}T09:00`,
    `${tomorrow}T10:00`,
    1,
    null,
    nowIso
  );
}
