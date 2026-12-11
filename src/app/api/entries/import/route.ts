import { NextRequest, NextResponse } from "next/server";
import { isoDateToUTCDate } from "@/lib/date";
import { getPrisma } from "@/lib/prisma";
import {
  handleApiError,
  normalizeTitle,
  validateImportEntriesPayload,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

const BATCH_SIZE = 500;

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

    const parsed = validateImportEntriesPayload(body);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const { entries } = parsed.data;
    const prisma = getPrisma();

    const uniqueDescriptions = new Map<string, string>();
    for (const entry of entries) {
      const normalized = normalizeTitle(entry.title);
      if (!uniqueDescriptions.has(normalized)) {
        uniqueDescriptions.set(normalized, entry.title);
      }
    }

    const descriptionRows = [...uniqueDescriptions.entries()].map(
      ([normalizedTitle, title]) => ({
        title,
        normalizedTitle,
      }),
    );

    const entryRows = entries.map((entry) => ({
      date: isoDateToUTCDate(entry.date),
      type: entry.type,
      title: entry.title,
      amount: entry.amount,
    }));

    const importedCount = await prisma.$transaction(async (tx) => {
      if (descriptionRows.length > 0) {
        await tx.description.createMany({
          data: descriptionRows,
          skipDuplicates: true,
        });
      }

      let inserted = 0;
      for (let offset = 0; offset < entryRows.length; offset += BATCH_SIZE) {
        const chunk = entryRows.slice(offset, offset + BATCH_SIZE);
        const result = await tx.forecastEntry.createMany({ data: chunk });
        inserted += result.count;
      }

      return inserted;
    });

    return NextResponse.json({ importedCount }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
