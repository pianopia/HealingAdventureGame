import { desc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { memoryStore } from "@/lib/memoryStore";
import { itemEntries } from "@/lib/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();

  if (!db) {
    return NextResponse.json({ items: memoryStore.list() });
  }

  const items = await db.select().from(itemEntries).orderBy(desc(itemEntries.acquiredAt));
  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const payload = (await request.json()) as {
    name?: string;
    description?: string;
    stage?: string;
    acquiredAt?: number;
  };

  if (!payload.name || !payload.description) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const entry = {
    name: payload.name,
    description: payload.description,
    stage: payload.stage ?? "不明な地",
    acquiredAt: typeof payload.acquiredAt === "number" ? payload.acquiredAt : Date.now()
  };

  const db = getDb();
  if (!db) {
    const item = memoryStore.insert(entry);
    return NextResponse.json({ item });
  }

  const [item] = await db.insert(itemEntries).values(entry).returning();
  return NextResponse.json({ item });
}
