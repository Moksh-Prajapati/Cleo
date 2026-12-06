import { NextResponse } from "next/server";
import { listTags } from "@/lib/cleo-store";

export async function GET() {
  return NextResponse.json({ tags: listTags() });
}
