import { NextRequest, NextResponse } from "next/server";
import { isoDateToUTCDate } from "@/lib/date";
import { getPrisma } from "@/lib/prisma";
import {
  handleApiError,
  normalizeTitle,
  parseEntryId,
  serializeEntry,
  validateUpdateEntryPayload,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id: rawId } = await context.params;
    const id = parseEntryId(rawId);
    if (id === null) {
      return NextResponse.json({ error: "Invalid entry ID." }, { status: 400 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Request body must be valid JSON." },
        { status: 400 },
      );
    }

    const parsed = validateUpdateEntryPayload(body);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const { date, type, title, amount } = parsed.data;
    const prisma = getPrisma();

    const updated = await prisma.$transaction(async (tx) => {
      const entry = await tx.forecastEntry.update({
        where: { id },
        data: {
          date: isoDateToUTCDate(date),
          type,
          title,
          amount,
        },
      });

      await tx.description.upsert({
        where: { normalizedTitle: normalizeTitle(title) },
        update: {},
        create: {
          title,
          normalizedTitle: normalizeTitle(title),
        },
      });

      return entry;
    });

    return NextResponse.json({ entry: serializeEntry(updated) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { id: rawId } = await context.params;
    const id = parseEntryId(rawId);
    if (id === null) {
      return NextResponse.json({ error: "Invalid entry ID." }, { status: 400 });
    }

    const prisma = getPrisma();
    await prisma.forecastEntry.delete({ where: { id } });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
