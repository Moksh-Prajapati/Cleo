import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { syncConnections } from "@/db/schema";
import { listSyncConnections } from "@/lib/cleo-store";

export async function GET() {
  return NextResponse.json({ connections: listSyncConnections() });
}

export async function PATCH(req: NextRequest) {
  ensureDbInitialized();
  const body = (await req.json()) as {
    provider?: "google_auth" | "gmail" | "google_calendar";
    autoSyncEnabled?: boolean;
    accountEmail?: string | null;
  };
  if (!body.provider) {
    return NextResponse.json({ error: "provider is required" }, { status: 400 });
  }
  const existing = db
    .select()
    .from(syncConnections)
    .where(eq(syncConnections.provider, body.provider))
    .get();
  if (!existing) {
    return NextResponse.json({ error: "Sync connection not found" }, { status: 404 });
  }
  db.update(syncConnections)
    .set({
      autoSyncEnabled:
        body.autoSyncEnabled !== undefined
          ? body.autoSyncEnabled
          : existing.autoSyncEnabled,
      accountEmail:
        body.accountEmail !== undefined ? body.accountEmail : existing.accountEmail,
    })
    .where(eq(syncConnections.provider, body.provider))
    .run();
  return NextResponse.json({ connections: listSyncConnections() });
}
