export type TaskStatus = "backlog" | "todo" | "in_progress" | "done" | "canceled";
export type TaskPriority = "urgent" | "high" | "medium" | "low" | "none";
export type ProjectStatus = "planned" | "active" | "paused" | "completed";
export type CalendarCategory =
  | "time_blocks"
  | "classes"
  | "holidays"
  | "personal"
  | "external";

export interface TagDTO {
  id: string;
  name: string;
  color: string;
}

export interface TaskDTO {
  id: string;
  projectId: string | null;
  projectName?: string | null;
  projectSlug?: string | null;
  projectColor?: string | null;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  startAt: string | null;
  dueAt: string | null;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  tags: TagDTO[];
}

export interface ProjectDTO {
  id: string;
  name: string;
  slug: string;
  description: string;
  color: string;
  icon: string;
  status: ProjectStatus;
  isCodingProject: boolean;
  repoPath: string | null;
  repoUrl: string | null;
  targetDate: string | null;
  createdAt: string;
  updatedAt: string;
  totalTasks: number;
  completedTasks: number;
  progress: number;
}

export interface ProjectUpdateDTO {
  id: string;
  projectId: string;
  title: string;
  content: string;
  createdAt: string;
}

export interface CommitDTO {
  hash: string;
  shortHash: string;
  message: string;
  author: string;
  date: string;
  source: "local" | "github";
  url?: string;
}

export interface CalendarSourceDTO {
  id: string;
  name: string;
  category: CalendarCategory;
  provider: "local" | "google";
  color: string;
  isVisible: boolean;
  externalCalendarId: string | null;
}

export interface CalendarEventDTO {
  id: string;
  sourceId: string;
  taskId: string | null;
  title: string;
  description: string;
  startAt: string;
  endAt: string;
  allDay: boolean;
  externalId: string | null;
  createdAt: string;
  sourceName?: string;
  sourceColor?: string;
  sourceCategory?: CalendarCategory;
}

export interface SyncConnectionDTO {
  id: string;
  provider: "google_auth" | "gmail" | "google_calendar";
  label: string;
  status: "placeholder" | "disconnected" | "connected";
  accountEmail: string | null;
  autoSyncEnabled: boolean;
  lastSyncedAt: string | null;
}
