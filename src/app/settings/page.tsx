"use client";

import { useState } from "react";
import { Calendar, CheckCircle2, Cloud, Mail, ShieldCheck } from "lucide-react";
import { useCleo } from "@/components/CleoContext";

export default function SettingsPage() {
  const { syncConnections, refreshAll } = useCleo();
  const [savingProvider, setSavingProvider] = useState<string | null>(null);

  async function toggleAutoSync(
    provider: "google_auth" | "gmail" | "google_calendar",
    autoSyncEnabled: boolean
  ) {
    setSavingProvider(provider);
    try {
      await fetch("/api/sync", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, autoSyncEnabled }),
      });
      await refreshAll();
    } finally {
      setSavingProvider(null);
    }
  }

  function iconFor(provider: string) {
    if (provider === "google_calendar") return <Calendar className="h-4 w-4 text-indigo-400" />;
    if (provider === "gmail") return <Mail className="h-4 w-4 text-rose-400" />;
    return <ShieldCheck className="h-4 w-4 text-emerald-400" />;
  }

  return (
    <div className="mx-auto max-w-4xl px-8 py-8">
      <div className="mb-8 border-b border-[#232632] pb-4">
        <h1 className="text-xl font-semibold tracking-tight">Settings & Sync</h1>
        <p className="mt-1 text-sm text-[#9aa0ae]">
          Cleo runs locally on SQLite right now. Connect options below are pre-wired for
          future Google OAuth, Gmail, and online deployment builds.
        </p>
      </div>

      <section className="space-y-4">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#656c7c]">
          <Cloud className="h-3.5 w-3.5" />
          <span>Google & Mail Sync (Future Builds)</span>
        </div>

        <div className="divide-y divide-[#232632] rounded-xl border border-[#232632] bg-[#111318]">
          {syncConnections.map((conn) => (
            <div
              key={conn.id}
              className="flex flex-wrap items-center justify-between gap-4 p-4"
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-lg border border-[#232632] bg-[#161820] p-2">
                  {iconFor(conn.provider)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-[#eef0f4]">
                      {conn.label}
                    </span>
                    <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                      Planned / Ready for OAuth
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#656c7c]">
                    {conn.provider === "google_auth" &&
                      "Sign in with Google for online hosting and multi-device sync."}
                    {conn.provider === "gmail" &&
                      "Import coursework announcements or action items from Gmail."}
                    {conn.provider === "google_calendar" &&
                      "Two-way sync for classes, events, and time blocks."}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#9aa0ae]">
                  <input
                    type="checkbox"
                    checked={conn.autoSyncEnabled}
                    disabled={savingProvider === conn.provider}
                    onChange={(e) => toggleAutoSync(conn.provider, e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-[#5e6ad2]"
                  />
                  <span>Enable when sync ships</span>
                </label>

                <button
                  type="button"
                  disabled
                  title="Google OAuth will be enabled in a later online build"
                  className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-md border border-[#2a2e3d] bg-[#161820] px-3 py-1.5 text-xs font-medium text-[#656c7c]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Connect Google (Later)</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8 rounded-xl border border-[#232632] bg-[#111318] p-4">
        <h2 className="text-sm font-medium text-[#eef0f4]">Local Storage & Shortcuts</h2>
        <div className="mt-2 grid gap-2 text-xs text-[#9aa0ae] sm:grid-cols-2">
          <div>Database: Local SQLite (`cleo.db` via Drizzle ORM)</div>
          <div>Quick Create Task: Press `C` anywhere</div>
          <div>Command Palette: Press `Ctrl+K` / `Cmd+K`</div>
          <div>Future Hosting: Ready to swap SQLite adapter to PostgreSQL</div>
        </div>
      </section>
    </div>
  );
}
