import { integer, sqliteTable, text, primaryKey } from "drizzle-orm/sqlite-core";

export const projects = sqliteTable("projects", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull().default(""),
  color: text("color").notNull().default("#5e6ad2"),
  icon: text("icon").notNull().default("folder"),
  status: text("status", {
    enum: ["planned", "active", "paused", "completed"],
  })
    .notNull()
    .default("active"),
  isCodingProject: integer("is_coding_project", { mode: "boolean" })
    .notNull()
    .default(false),
  repoPath: text("repo_path"),
  repoUrl: text("repo_url"),
  targetDate: text("target_date"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const tasks = sqliteTable("tasks", {
  id: text("id").primaryKey(),
  projectId: text("project_id").references(() => projects.id, {
    onDelete: "set null",
  }),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  status: text("status", {
    enum: ["backlog", "todo", "in_progress", "done", "canceled"],
  })
    .notNull()
    .default("todo"),
  priority: text("priority", {
    enum: ["urgent", "high", "medium", "low", "none"],
  })
    .notNull()
    .default("none"),
  startAt: text("start_at"),
  dueAt: text("due_at"),
  scheduledStart: text("scheduled_start"),
  scheduledEnd: text("scheduled_end"),
  completedAt: text("completed_at"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const tags = sqliteTable("tags", {
  id: text("id").primaryKey(),
  name: text("name").notNull().unique(),
  color: text("color").notNull().default("#6366f1"),
});

export const taskTags = sqliteTable(
  "task_tags",
  {
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    tagId: text("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.taskId, t.tagId] })]
);

export const projectUpdates = sqliteTable("project_updates", {
  id: text("id").primaryKey(),
  projectId: text("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  content: text("content").notNull(),
  createdAt: text("created_at").notNull(),
});

export const calendarSources = sqliteTable("calendar_sources", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category", {
    enum: ["time_blocks", "classes", "holidays", "personal", "external"],
  })
    .notNull()
    .default("personal"),
  provider: text("provider", { enum: ["local", "google"] })
    .notNull()
    .default("local"),
  color: text("color").notNull().default("#5e6ad2"),
  isVisible: integer("is_visible", { mode: "boolean" }).notNull().default(true),
  externalCalendarId: text("external_calendar_id"),
});

export const calendarEvents = sqliteTable("calendar_events", {
  id: text("id").primaryKey(),
  sourceId: text("source_id")
    .notNull()
    .references(() => calendarSources.id, { onDelete: "cascade" }),
  taskId: text("task_id").references(() => tasks.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  startAt: text("start_at").notNull(),
  endAt: text("end_at").notNull(),
  allDay: integer("all_day", { mode: "boolean" }).notNull().default(false),
  externalId: text("external_id"),
  createdAt: text("created_at").notNull(),
});

export const syncConnections = sqliteTable("sync_connections", {
  id: text("id").primaryKey(),
  provider: text("provider", {
    enum: ["google_auth", "gmail", "google_calendar"],
  })
    .notNull()
    .unique(),
  label: text("label").notNull(),
  status: text("status", {
    enum: ["placeholder", "disconnected", "connected"],
  })
    .notNull()
    .default("placeholder"),
  accountEmail: text("account_email"),
  autoSyncEnabled: integer("auto_sync_enabled", { mode: "boolean" })
    .notNull()
    .default(false),
  lastSyncedAt: text("last_synced_at"),
});
