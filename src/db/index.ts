import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import path from "path";
import * as schema from "./schema";
import { seedInitialData } from "./seed";

const globalForDb = globalThis as unknown as {
  __cleoSqlite?: Database.Database;
  __cleoInitialized?: boolean;
};

const dbPath = path.join(process.cwd(), "cleo.db");
const sqlite = globalForDb.__cleoSqlite ?? new Database(dbPath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

if (!globalForDb.__cleoSqlite) {
  globalForDb.__cleoSqlite = sqlite;
}

export const db = drizzle(sqlite, { schema });

export function ensureDbInitialized() {
  if (globalForDb.__cleoInitialized) return;

  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      color TEXT NOT NULL DEFAULT '#5e6ad2',
      icon TEXT NOT NULL DEFAULT 'folder',
      status TEXT NOT NULL DEFAULT 'active',
      is_coding_project INTEGER NOT NULL DEFAULT 0,
      repo_path TEXT,
      repo_url TEXT,
      target_date TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'todo',
      priority TEXT NOT NULL DEFAULT 'none',
      start_at TEXT,
      due_at TEXT,
      scheduled_start TEXT,
      scheduled_end TEXT,
      completed_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tags (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      color TEXT NOT NULL DEFAULT '#6366f1'
    );

    CREATE TABLE IF NOT EXISTS task_tags (
      task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
      tag_id TEXT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
      PRIMARY KEY (task_id, tag_id)
    );

    CREATE TABLE IF NOT EXISTS project_updates (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS calendar_sources (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'personal',
      provider TEXT NOT NULL DEFAULT 'local',
      color TEXT NOT NULL DEFAULT '#5e6ad2',
      is_visible INTEGER NOT NULL DEFAULT 1,
      external_calendar_id TEXT
    );

    CREATE TABLE IF NOT EXISTS calendar_events (
      id TEXT PRIMARY KEY,
      source_id TEXT NOT NULL REFERENCES calendar_sources(id) ON DELETE CASCADE,
      task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      start_at TEXT NOT NULL,
      end_at TEXT NOT NULL,
      all_day INTEGER NOT NULL DEFAULT 0,
      external_id TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sync_connections (
      id TEXT PRIMARY KEY,
      provider TEXT NOT NULL UNIQUE,
      label TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'placeholder',
      account_email TEXT,
      auto_sync_enabled INTEGER NOT NULL DEFAULT 0,
      last_synced_at TEXT
    );
  `);

  sqlite.exec(`
    UPDATE tasks
    SET
      start_at = COALESCE(start_at, scheduled_start),
      due_at = COALESCE(due_at, scheduled_end),
      scheduled_start = NULL,
      scheduled_end = NULL
    WHERE scheduled_start IS NOT NULL OR scheduled_end IS NOT NULL;

    UPDATE calendar_sources
    SET name = 'Scheduled Tasks'
    WHERE id = 'src-timeblocks' AND name = 'Time Blocks';
  `);

  globalForDb.__cleoInitialized = true;
  seedInitialData(sqlite);
}
