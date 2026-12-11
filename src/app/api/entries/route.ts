import { NextRequest, NextResponse } from "next/server";
import { isoDateToUTCDate, isValidISODate } from "@/lib/date";
import { getPrisma } from "@/lib/prisma";
import {
  handleApiError,
  normalizeTitle,
  roundMoney,
  serializeEntry,
  validateCreateEntriesPayload,
} from "@/lib/validation";
import type { EntriesListResponse } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const fromParam = searchParams.get("from")?.trim() ?? "";
    const toParam = searchParams.get("to")?.trim() ?? "";

    if (fromParam && !isValidISODate(fromParam)) {
      return NextResponse.json(
        { error: "Invalid `from` date. Expected YYYY-MM-DD." },
        { status: 400 },
      );
    }

    if (toParam && !isValidISODate(toParam)) {
      return NextResponse.json(
        { error: "Invalid `to` date. Expected YYYY-MM-DD." },
        { status: 400 },
      );
    }

    if (fromParam && toParam && fromParam > toParam) {
      return NextResponse.json(
        { error: "From date must be on or before To date." },
        { status: 400 },
      );
    }

    const prisma = getPrisma();
    const dateRange: { gte?: Date; lte?: Date } = {};
    if (fromParam) dateRange.gte = isoDateToUTCDate(fromParam);
    if (toParam) dateRange.lte = isoDateToUTCDate(toParam);

    const where = Object.keys(dateRange).length > 0 ? { date: dateRange } : undefined;

    const [records, openingGroups, anyEntry] = await Promise.all([
      prisma.forecastEntry.findMany({
        where,
        orderBy: [{ date: "asc" }, { createdAt: "asc" }, { id: "asc" }],
      }),
      fromParam
        ? prisma.forecastEntry.groupBy({
            by: ["type"],
            where: { date: { lt: isoDateToUTCDate(fromParam) } },
            _sum: { amount: true },
          })
        : Promise.resolve([]),
      prisma.forecastEntry.findFirst({ select: { id: true } }),
    ]);

    let openingInflow = 0;
    let openingOutflow = 0;
    for (const group of openingGroups) {
      const sum = Number(group._sum.amount ?? 0);
      if (group.type === "inflow") {
        openingInflow += sum;
      } else {
        openingOutflow += sum;
      }
    }

    const payload: EntriesListResponse = {
      entries: records.map(serializeEntry),
      openingBalance: fromParam
        ? roundMoney(openingInflow - openingOutflow)
        : 0,
      hasAnyEntries: anyEntry !== null,
      fromDate: fromParam || null,
      toDate: toParam || null,
    };

    return NextResponse.json(payload);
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

    const parsed = validateCreateEntriesPayload(body);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const { dates, type, title, amount } = parsed.data;
    const prisma = getPrisma();

    const created = await prisma.$transaction(async (tx) => {
      await tx.description.upsert({
        where: { normalizedTitle: normalizeTitle(title) },
        update: {},
        create: {
          title,
          normalizedTitle: normalizeTitle(title),
        },
      });

      return tx.forecastEntry.createManyAndReturn({
        data: dates.map((isoDate) => ({
          date: isoDateToUTCDate(isoDate),
          type,
          title,
          amount,
        })),
      });
    });

    return NextResponse.json(
      { entries: created.map(serializeEntry) },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
