import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDbInitialized } from "@/db";
import { tasks } from "@/db/schema";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  ensureDbInitialized();
  const { id } = await context.params;
  db.delete(tasks).where(eq(tasks.id, id)).run();
  return NextResponse.json({ deleted: true });
}
