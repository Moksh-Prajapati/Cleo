"use client";

import { Command } from "cmdk";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CalendarDays,
  FolderKanban,
  Inbox,
  Plus,
  Settings,
  Sun,
  Tag,
} from "lucide-react";
import { useCleo } from "./CleoContext";

export function CommandPalette() {
  const router = useRouter();
  const { commandOpen, setCommandOpen, openQuickCreate, projects } = useCleo();

  if (!commandOpen) return null;

  function go(path: string) {
    setCommandOpen(false);
    router.push(path);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 pt-24 backdrop-blur-xs"
      onClick={() => setCommandOpen(false)}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-xl border border-[#2a2e3d] bg-[#14161e] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <Command className="text-sm text-[#eef0f4]">
          <Command.Input
            autoFocus
            placeholder="Type a command or jump to..."
            className="w-full border-b border-[#232632] bg-transparent px-4 py-3 text-sm text-[#eef0f4] placeholder-[#656c7c] focus:outline-none"
          />
          <Command.List className="max-h-80 overflow-y-auto p-2">
            <Command.Empty className="px-3 py-6 text-center text-xs text-[#656c7c]">
              No matching commands.
            </Command.Empty>

            <Command.Group heading="Actions" className="px-2 py-1 text-[11px] text-[#656c7c]">
              <Command.Item
                onSelect={() => {
                  setCommandOpen(false);
                  openQuickCreate();
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-xs text-[#eef0f4] aria-selected:bg-[#1d2029]"
              >
                <Plus className="h-4 w-4 text-[#5e6ad2]" />
                <span>Create new Task / To-Do</span>
                <kbd className="ml-auto rounded bg-[#232632] px-1.5 py-0.5 text-[10px] text-[#9aa0ae]">
                  C
                </kbd>
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Navigation" className="px-2 py-1 text-[11px] text-[#656c7c]">
              <Command.Item
                onSelect={() => go("/inbox")}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-xs text-[#eef0f4] aria-selected:bg-[#1d2029]"
              >
                <Inbox className="h-4 w-4 text-[#9aa0ae]" />
                <span>Go to Inbox (All Tasks)</span>
              </Command.Item>
              <Command.Item
                onSelect={() => go("/today")}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-xs text-[#eef0f4] aria-selected:bg-[#1d2029]"
              >
                <Sun className="h-4 w-4 text-amber-400" />
                <span>Go to Today & Overdue</span>
              </Command.Item>
              <Command.Item
                onSelect={() => go("/upcoming")}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-xs text-[#eef0f4] aria-selected:bg-[#1d2029]"
              >
                <CalendarDays className="h-4 w-4 text-emerald-400" />
                <span>Go to Next 7 Days</span>
              </Command.Item>
              <Command.Item
                onSelect={() => go("/calendar")}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-xs text-[#eef0f4] aria-selected:bg-[#1d2029]"
              >
                <Calendar className="h-4 w-4 text-indigo-400" />
                <span>Go to Calendar & Time-Blocking</span>
              </Command.Item>
              <Command.Item
                onSelect={() => go("/projects")}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-xs text-[#eef0f4] aria-selected:bg-[#1d2029]"
              >
                <FolderKanban className="h-4 w-4 text-violet-400" />
                <span>Go to Projects</span>
              </Command.Item>
              <Command.Item
                onSelect={() => go("/tags")}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-xs text-[#eef0f4] aria-selected:bg-[#1d2029]"
              >
                <Tag className="h-4 w-4 text-pink-400" />
                <span>Go to Tags</span>
              </Command.Item>
              <Command.Item
                onSelect={() => go("/settings")}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-xs text-[#eef0f4] aria-selected:bg-[#1d2029]"
              >
                <Settings className="h-4 w-4 text-[#9aa0ae]" />
                <span>Go to Settings & Sync</span>
              </Command.Item>
            </Command.Group>

            {projects.length > 0 && (
              <Command.Group heading="Projects" className="px-2 py-1 text-[11px] text-[#656c7c]">
                {projects.map((p) => (
                  <Command.Item
                    key={p.id}
                    onSelect={() => go(`/projects/${p.slug}`)}
                    className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-xs text-[#eef0f4] aria-selected:bg-[#1d2029]"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: p.color }}
                    />
                    <span>{p.name}</span>
                    <span className="ml-auto text-[11px] text-[#656c7c]">
                      {p.progress}%
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
