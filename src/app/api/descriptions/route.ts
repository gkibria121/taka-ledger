import { NextRequest, NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import {
  handleApiError,
  normalizeTitle,
  validateDescriptionPayload,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const prisma = getPrisma();

    const [savedDescriptions, entryTitles] = await Promise.all([
      prisma.description.findMany({
        select: { title: true },
        orderBy: { title: "asc" },
      }),
      prisma.forecastEntry.findMany({
        distinct: ["title"],
        select: { title: true },
      }),
    ]);

    const seen = new Map<string, string>();
    for (const item of [...savedDescriptions, ...entryTitles]) {
      const clean = item.title.trim();
      const key = clean.toLowerCase();
      if (clean && !seen.has(key)) {
        seen.set(key, clean);
      }
    }

    const descriptions = [...seen.values()].sort((a, b) => a.localeCompare(b));
    return NextResponse.json({ descriptions });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Request body must be valid JSON." },
        { status: 400 },
      );
    }

    const parsed = validateDescriptionPayload(body);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const { title } = parsed.data;
    const prisma = getPrisma();

    await prisma.description.upsert({
      where: { normalizedTitle: normalizeTitle(title) },
      update: {},
      create: {
        title,
        normalizedTitle: normalizeTitle(title),
      },
    });

    return NextResponse.json({ title }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
