"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Calendar,
  CalendarDays,
  Command,
  FolderKanban,
  Inbox,
  Plus,
  Settings,
  Sparkles,
  Sun,
  Tag,
} from "lucide-react";
import { useCleo } from "./CleoContext";
import { isTaskOverdue } from "@/lib/cleo-logic";
import { CommandPalette } from "./CommandPalette";
import { QuickCreateModal } from "./QuickCreateModal";
import { TaskDetailDrawer } from "./TaskDetailDrawer";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { tasks, projects, openQuickCreate, setCommandOpen } = useCleo();

  const overdueCount = tasks.filter((t) => isTaskOverdue(t)).length;

  const navItems = [
    { href: "/inbox", label: "Inbox", icon: Inbox, badge: tasks.length },
    {
      href: "/today",
      label: "Today",
      icon: Sun,
      overdueBadge: overdueCount > 0 ? overdueCount : undefined,
    },
    { href: "/upcoming", label: "Next 7 Days", icon: CalendarDays },
    { href: "/calendar", label: "Calendar", icon: Calendar },
    { href: "/projects", label: "Projects", icon: FolderKanban },
    { href: "/tags", label: "Tags", icon: Tag },
  ];

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0b0c10] text-[#eef0f4]">
      <aside className="flex w-60 shrink-0 flex-col border-r border-[#232632] bg-[#111318]">
        <div className="flex items-center justify-between px-4 py-3.5">
          <Link href="/today" className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#5e6ad2] text-white">
              <Sparkles className="h-3.5 w-3.5" />
            </div>
            <span className="text-sm font-semibold tracking-tight">Cleo</span>
          </Link>
          <button
            onClick={() => openQuickCreate()}
            title="Quick Create (C)"
            className="rounded-md border border-[#232632] bg-[#161820] p-1.5 text-[#9aa0ae] hover:border-[#2f3344] hover:text-[#eef0f4]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="px-3 pb-2">
          <button
            onClick={() => setCommandOpen(true)}
            className="flex w-full items-center gap-2 rounded-md border border-[#232632] bg-[#0e1015] px-2.5 py-1.5 text-xs text-[#656c7c] hover:border-[#2f3344] hover:text-[#9aa0ae]"
          >
            <Command className="h-3.5 w-3.5" />
            <span>Search / Jump...</span>
            <kbd className="ml-auto rounded bg-[#1d2029] px-1 py-0.5 text-[10px]">
              ⌘K
            </kbd>
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 py-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href === "/projects" && pathname.startsWith("/projects"));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] transition-colors ${
                  active
                    ? "bg-[#1d2029] font-medium text-[#eef0f4]"
                    : "text-[#9aa0ae] hover:bg-[#161820] hover:text-[#eef0f4]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
                {item.overdueBadge !== undefined && (
                  <span className="ml-auto rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-red-400">
                    {item.overdueBadge}
                  </span>
                )}
                {item.badge !== undefined && item.overdueBadge === undefined && (
                  <span className="ml-auto text-[11px] text-[#656c7c]">{item.badge}</span>
                )}
              </Link>
            );
          })}

          <div className="pt-4">
            <div className="flex items-center justify-between px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-[#656c7c]">
              <span>Projects</span>
              <Link href="/projects" className="hover:text-[#eef0f4]">
                All
              </Link>
            </div>
            <div className="space-y-0.5">
              {projects.map((p) => {
                const active = pathname === `/projects/${p.slug}`;
                return (
                  <Link
                    key={p.id}
                    href={`/projects/${p.slug}`}
                    className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] transition-colors ${
                      active
                        ? "bg-[#1d2029] font-medium text-[#eef0f4]"
                        : "text-[#9aa0ae] hover:bg-[#161820] hover:text-[#eef0f4]"
                    }`}
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: p.color }}
                    />
                    <span className="truncate">{p.name}</span>
                    <span className="ml-auto text-[11px] text-[#656c7c]">
                      {p.progress}%
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>

        <div className="border-t border-[#232632] p-2">
          <Link
            href="/settings"
            className={`flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] ${
              pathname === "/settings"
                ? "bg-[#1d2029] font-medium text-[#eef0f4]"
                : "text-[#9aa0ae] hover:bg-[#161820] hover:text-[#eef0f4]"
            }`}
          >
            <Settings className="h-4 w-4" />
            <span>Settings & Sync</span>
          </Link>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto bg-[#0b0c10]">{children}</main>
      <TaskDetailDrawer />
      <CommandPalette />
      <QuickCreateModal />
    </div>
  );
}
