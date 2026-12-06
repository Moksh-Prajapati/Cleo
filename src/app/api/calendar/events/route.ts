import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { calendarEvents } from "@/db/schema";
import { listCalendarEvents } from "@/lib/cleo-store";

export async function GET() {
  return NextResponse.json({ events: listCalendarEvents() });
}

export async function POST(req: NextRequest) {
  ensureDbInitialized();
  const body = (await req.json()) as {
    sourceId?: string;
    taskId?: string | null;
    title?: string;
    description?: string;
    startAt?: string;
    endAt?: string;
    allDay?: boolean;
  };
  const title = body.title?.trim();
  if (!title || !body.startAt || !body.endAt) {
    return NextResponse.json(
      { error: "title, startAt, and endAt are required" },
      { status: 400 }
    );
  }
  const id = `evt-${crypto.randomUUID().slice(0, 8)}`;
  db.insert(calendarEvents)
    .values({
      id,
      sourceId: body.sourceId ?? "src-personal",
      taskId: body.taskId ?? null,
      title,
      description: body.description ?? "",
      startAt: body.startAt,
      endAt: body.endAt,
      allDay: Boolean(body.allDay),
      externalId: null,
      createdAt: new Date().toISOString(),
    })
    .run();
  return NextResponse.json({ events: listCalendarEvents() }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  ensureDbInitialized();
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Event id is required" }, { status: 400 });
  }
  db.delete(calendarEvents).where(eq(calendarEvents.id, id)).run();
  return NextResponse.json({ deleted: true });
}
