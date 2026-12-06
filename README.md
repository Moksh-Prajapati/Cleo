# Cleo — Student & CS Productivity Planner

**Cleo** is a local-first, dark-mode productivity planner inspired by **Linear** (projects, boards, keyboard shortcuts) and **Akiflow / TickTick** (calendar scheduling, unified inbox, split-pane task inspector). Built for students and CS students to manage daily to-dos, deadlines, schedules, and coding projects.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router, TypeScript) + React 19
- **Styling:** Tailwind CSS v4 (dark Linear-inspired theme)
- **Database:** SQLite (`cleo.db`) via Drizzle ORM + `better-sqlite3` *(structured in `src/db/` for easy migration to PostgreSQL when deploying online)*
- **UI & Interactions:** `lucide-react`, `cmdk` (command palette), `@dnd-kit/core` (Kanban board)
- **Testing & Linting:** Vitest (`vitest.config.ts`) + ESLint (`eslint.config.mjs`)

---

## Implemented Features

### 1. Unified Inbox & Views (`/inbox`, `/today`, `/upcoming`, `/tags`)
- **Single Source of Truth:** All tasks and to-dos live in the `tasks` table and immediately reflect across **Inbox**, **Today**, **Next 7 Days**, **Calendar**, **Projects**, and **Tags**.
- **Inbox (`/inbox`):** Separates tasks into **Scheduled / Time-Marked (grouped by day)** and **Unscheduled Tasks**, with search and completed-task filtering.
- **Today (`/today`):**
  - **Today** tab: tasks scheduled/due today + unscheduled tasks.
  - **Overdue** tab (styled in red with count badge): all incomplete tasks past their deadline (`dueAt < now` for timed tasks or `< today` for date-only tasks).
- **Next 7 Days (`/upcoming`):** Upcoming tasks grouped day-by-day across a 7-day window.
- **Tags (`/tags`):** Filter tasks across Inbox and Projects by `#tag`.

### 2. Right-Side Task Inspector & Priorities
- **Click any task anywhere** (Inbox, Today, Next 7 Days, Tags, Projects List/Board, or Calendar) to open the right-side inspector (`TaskDetailDrawer`).
- Edit **title**, **description**, **status** (`Backlog`, `Todo`, `In Progress`, `Done`, `Canceled`), **priority**, **project**, **tags**, and **unified schedule** (`Start Time`, `Completion / End Time`, quick presets `Today` / `Tomorrow` / `+7 Days`, and duration buttons `30m` / `1h` / `1.5h` / `2h`).
- Clicking **Schedule** after **Unschedule** automatically fills today's date and the next 1-hour slot.
- **Priority Flag Colors:**
  - `Urgent`: Dark Red
  - `High`: Red
  - `Medium`: Yellow
  - `Low`: Green
  - `None`: Uncolored outline flag

### 3. Calendar & Unified Scheduling (`/calendar`)
- **Day & Week Views:** Continuous proportional time grid (`06:00` – `24:00`, `64px/hour`). Events and scheduled tasks span their exact time range (e.g., `10:30–13:45`) and pack side-by-side when overlapping.
- **Drag-and-Drop Scheduling:** Drag tasks from the sidebar or move existing tasks/events directly on the grid. Dropping snaps to 15-minute increments and aligns with the top edge of the translucent drag preview (`grabOffsetY`), with a live dashed snap-preview box.
- **Expandable Day Columns:** In Week view, click any day column header (e.g., `Sun, Dec 6`) to expand/collapse that column's width.
- **Collapsible Panels & Category Toggles:**
  - Collapse/expand the **Calendar Categories** section or collapse the entire Calendar left panel.
  - Toggle category checkboxes (e.g., hide **Holidays**, **CS Classes & Labs**, **Personal**, or **Scheduled Tasks**), persisted in SQLite.

### 4. Linear-Style Projects (`/projects`, `/projects/[slug]`)
- **Projects Overview:** Cards showing status, Git/coding badge, and auto-calculated progress bars (`done / active tasks`).
- **Project Detail:**
  - **List** and drag-and-drop **Kanban Board** views.
  - **Latest Updates — Manual Updates:** Timeline for plan changes, notes, and milestones.
  - **Latest Updates — Commits:** For coding projects, fetches recent commits from a **local Git folder path** (`git log`) and/or a **public GitHub URL** (GitHub REST API).

### 5. Settings & Future Online/Google Sync (`/settings`)
- Pre-wired `sync_connections` and `calendar_sources` tables and UI placeholders for **Sign in with Google**, **Gmail Integration**, and **Google Calendar Two-Way Sync** (ready for OAuth in a future online build).

### 6. Keyboard Shortcuts & Linux Desktop Shortcut
- `Ctrl+K` / `Cmd+K`: Open Command Palette
- `C`: Open Quick-Create Task modal
- `Esc`: Close right-side Task Inspector
- **Linux Desktop Launcher:** `/home/mico/.local/share/applications/cleo.desktop` runs `scripts/launch-cleo.sh`, which ensures the production server is running on `http://localhost:3000` (auto-restarting if `.next/BUILD_ID` changed) and opens Cleo in a standalone Brave app window.

---

## Project Structure

```text
cleo/
├── scripts/
│   ├── launch-cleo.sh        # Desktop launcher (auto-starts/updates server + opens Brave app window)
│   └── restart-cleo.sh       # Restarts background Next.js server on port 3000
├── src/
│   ├── app/
│   │   ├── api/              # Route handlers: tasks, projects, updates, commits, calendar, tags, sync
│   │   ├── calendar/         # Day/Week calendar & drag-and-drop scheduling
│   │   ├── inbox/            # Unified Inbox (Scheduled by Day + Unscheduled)
│   │   ├── projects/         # Projects overview & [slug] detail (List/Board/Updates/Commits)
│   │   ├── settings/         # Google Sign-In / Gmail / Calendar sync placeholders
│   │   ├── tags/             # Tag-filtered task view
│   │   ├── today/            # Today + red Overdue tab
│   │   └── upcoming/         # Next 7 Days view
│   ├── components/
│   │   ├── AppShell.tsx      # Left sidebar + main viewport + right-side inspector
│   │   ├── CleoContext.tsx   # Client state, optimistic updates, global shortcuts
│   │   ├── CommandPalette.tsx
│   │   ├── QuickCreateModal.tsx
│   │   ├── TaskBadges.tsx    # Status icons & priority flag colors
│   │   ├── TaskDetailDrawer.tsx
│   │   ├── TaskRow.tsx
│   │   └── TimeBlockDialog.tsx
│   ├── db/
│   │   ├── index.ts          # SQLite connection, schema init & automatic migrations
│   │   ├── schema.ts         # Drizzle SQLite tables
│   │   └── seed.ts           # Initial student/CS sample seed data
│   ├── lib/
│   │   ├── calendar-layout.ts # Proportional positioning, overlap packing, grabOffsetY snapping
│   │   ├── cleo-logic.ts     # Overdue, Today, Next 7 Days, Inbox grouping, progress math
│   │   ├── cleo-logic.test.ts
│   │   ├── cleo-store.ts     # Server-side DB query helpers
│   │   └── git-commits.ts    # Local `git log` + GitHub REST commit fetcher
│   └── types/cleo.ts
├── drizzle.config.ts
├── eslint.config.mjs
├── next.config.ts
└── vitest.config.ts
```

---

## Commands & Workflow

### Development (hot reload)
```bash
npm run dev
```

### Verification (run after edits)
```bash
npm test        # Vitest unit tests (src/lib/cleo-logic.test.ts)
npm run lint    # ESLint
npm run build   # Next.js production build & TypeScript check
```

### Database Schema Push
```bash
npx drizzle-kit push
```
*(Tables and initial seed data also auto-initialize on first server request via `ensureDbInitialized()` in `src/db/index.ts`.)*

### Restarting the Background Desktop App Server
If Cleo was launched via the GNOME desktop shortcut, it runs `next start` on port `3000`. After making code changes and running `npm run build`, restart the live server with:
```bash
./scripts/restart-cleo.sh
```
*(Then refresh the Cleo window with `Ctrl+R` or `F5`.)*

---

## Notes for AI Agents (Claude Code / `agy` / Others)
- `cleo.db` is local-only and listed in `.gitignore`—do not commit or wipe it unless intentionally resetting sample data.
- Keep `src/lib/cleo-logic.ts` and `src/lib/calendar-layout.ts` pure so Vitest unit tests stay fast without needing a DOM or database.
- Always run `npm test && npm run lint && npm run build` after changes, and run `./scripts/restart-cleo.sh` if the production app is running on port `3000`.
