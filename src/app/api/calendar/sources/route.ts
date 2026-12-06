import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { calendarSources } from "@/db/schema";
import { listCalendarSources } from "@/lib/cleo-store";

export async function GET() {
  return NextResponse.json({ sources: listCalendarSources() });
}

export async function PATCH(req: NextRequest) {
  ensureDbInitialized();
  const body = (await req.json()) as { id?: string; isVisible?: boolean };
  if (!body.id || typeof body.isVisible !== "boolean") {
    return NextResponse.json(
      { error: "Source id and boolean isVisible are required" },
      { status: 400 }
    );
  }
  db.update(calendarSources)
    .set({ isVisible: body.isVisible })
    .where(eq(calendarSources.id, body.id))
    .run();
  return NextResponse.json({ sources: listCalendarSources() });
}
