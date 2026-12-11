import { NextResponse } from "next/server";
import { isValidISODate, utcDateToISODate } from "@/lib/date";
import { DatabaseNotConfiguredError } from "@/lib/prisma";
import type {
  CreateEntriesInput,
  EntryType,
  ForecastEntry,
  ImportEntryInput,
  UpdateEntryInput,
} from "@/types";

const MAX_TITLE_LENGTH = 120;
const MAX_AMOUNT = 999_999_999_999.99;
const MAX_DATES_PER_REQUEST = 366;
const MAX_IMPORT_ENTRIES = 2000;
const POSITIVE_INT_PATTERN = /^[1-9]\d*$/;

export interface SerializedEntryRecord {
  id: bigint;
  date: Date;
  type: EntryType;
  title: string;
  amount: { toString(): string } | number;
  createdAt: Date;
}

export function serializeEntry(record: SerializedEntryRecord): ForecastEntry {
  return {
    id: record.id.toString(),
    date: utcDateToISODate(record.date),
    type: record.type,
    title: record.title,
    amount: Number(record.amount),
    createdAt: record.createdAt.getTime(),
  };
}

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function normalizeTitle(title: string): string {
  return title.trim().toLowerCase();
}

export function parseEntryId(raw: string): bigint | null {
  if (!POSITIVE_INT_PATTERN.test(raw)) return null;
  try {
    return BigInt(raw);
  } catch {
    return null;
  }
}

function parseEntryType(value: unknown): EntryType | null {
  return value === "inflow" || value === "outflow" ? value : null;
}

function parseTitle(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const clean = value.trim();
  if (!clean || clean.length > MAX_TITLE_LENGTH) return null;
  return clean;
}

function parseAmount(value: unknown): number | null {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0 || numeric > MAX_AMOUNT) {
    return null;
  }
  const rounded = roundMoney(numeric);
  return rounded > 0 ? rounded : null;
}

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export function validateCreateEntriesPayload(
  body: unknown,
): ValidationResult<CreateEntriesInput> {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Invalid request payload." };
  }
  const payload = body as Record<string, unknown>;

  const title = parseTitle(payload.title);
  if (!title) {
    return {
      ok: false,
      error: `Description must be between 1 and ${MAX_TITLE_LENGTH} characters.`,
    };
  }

  const type = parseEntryType(payload.type);
  if (!type) {
    return { ok: false, error: "Entry type must be inflow or outflow." };
  }

  const amount = parseAmount(payload.amount);
  if (amount === null) {
    return {
      ok: false,
      error: "Amount must be a positive number.",
    };
  }

  if (!Array.isArray(payload.dates) || payload.dates.length === 0) {
    return { ok: false, error: "Provide at least one expected date." };
  }

  const uniqueDates: string[] = [];
  const seen = new Set<string>();
  for (const item of payload.dates) {
    if (typeof item !== "string" || !isValidISODate(item)) {
      return {
        ok: false,
        error: "All expected dates must be valid YYYY-MM-DD dates.",
      };
    }
    if (!seen.has(item)) {
      seen.add(item);
      uniqueDates.push(item);
    }
  }

  if (uniqueDates.length > MAX_DATES_PER_REQUEST) {
    return {
      ok: false,
      error: `Cannot create more than ${MAX_DATES_PER_REQUEST} dates in a single request.`,
    };
  }

  return {
    ok: true,
    data: {
      dates: uniqueDates,
      type,
      title,
      amount,
    },
  };
}

export function validateUpdateEntryPayload(
  body: unknown,
): ValidationResult<Omit<UpdateEntryInput, "id">> {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Invalid request payload." };
  }
  const payload = body as Record<string, unknown>;

  if (typeof payload.date !== "string" || !isValidISODate(payload.date)) {
    return { ok: false, error: "Expected date must be a valid YYYY-MM-DD date." };
  }

  const title = parseTitle(payload.title);
  if (!title) {
    return {
      ok: false,
      error: `Description must be between 1 and ${MAX_TITLE_LENGTH} characters.`,
    };
  }

  const type = parseEntryType(payload.type);
  if (!type) {
    return { ok: false, error: "Entry type must be inflow or outflow." };
  }

  const amount = parseAmount(payload.amount);
  if (amount === null) {
    return { ok: false, error: "Amount must be a positive number." };
  }

  return {
    ok: true,
    data: {
      date: payload.date,
      type,
      title,
      amount,
    },
  };
}

export function validateDescriptionPayload(
  body: unknown,
): ValidationResult<{ title: string }> {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Invalid request payload." };
  }
  const title = parseTitle((body as Record<string, unknown>).title);
  if (!title) {
    return {
      ok: false,
      error: `Description must be between 1 and ${MAX_TITLE_LENGTH} characters.`,
    };
  }
  return { ok: true, data: { title } };
}

export function validateImportEntriesPayload(
  body: unknown,
): ValidationResult<{ entries: ImportEntryInput[] }> {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Invalid request payload." };
  }

  const rawEntries = (body as Record<string, unknown>).entries;
  if (!Array.isArray(rawEntries) || rawEntries.length === 0) {
    return { ok: false, error: "Provide at least one entry to import." };
  }

  if (rawEntries.length > MAX_IMPORT_ENTRIES) {
    return {
      ok: false,
      error: `Cannot import more than ${MAX_IMPORT_ENTRIES} entries in a single request.`,
    };
  }

  const entries: ImportEntryInput[] = [];
  for (let i = 0; i < rawEntries.length; i += 1) {
    const item = rawEntries[i];
    if (!item || typeof item !== "object") {
      return { ok: false, error: `Entry #${i + 1} is not a valid object.` };
    }
    const payload = item as Record<string, unknown>;

    if (typeof payload.date !== "string" || !isValidISODate(payload.date)) {
      return {
        ok: false,
        error: `Entry #${i + 1} has an invalid date (expected YYYY-MM-DD).`,
      };
    }

    const title = parseTitle(payload.title);
    if (!title) {
      return {
        ok: false,
        error: `Entry #${i + 1} must have a description between 1 and ${MAX_TITLE_LENGTH} characters.`,
      };
    }

    const type = parseEntryType(payload.type);
    if (!type) {
      return {
        ok: false,
        error: `Entry #${i + 1} must have type inflow or outflow.`,
      };
    }

    const amount = parseAmount(payload.amount);
    if (amount === null) {
      return {
        ok: false,
        error: `Entry #${i + 1} must have a positive amount.`,
      };
    }

    entries.push({
      date: payload.date,
      type,
      title,
      amount,
    });
  }

  return { ok: true, data: { entries } };
}

function prismaErrorCode(error: unknown): string | undefined {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}

export function handleApiError(error: unknown) {
  if (error instanceof DatabaseNotConfiguredError) {
    return NextResponse.json({ error: error.message }, { status: 503 });
  }

  const code = prismaErrorCode(error);
  if (code === "P2025") {
    return NextResponse.json({ error: "Entry not found." }, { status: 404 });
  }
  if (code === "P2021") {
    return NextResponse.json(
      {
        error:
          "Database tables are missing. Run `npm run db:deploy` against your Supabase database.",
      },
      { status: 503 },
    );
  }
  if (
    code === "ENOENT" ||
    code === "ENOTFOUND" ||
    code === "EAI_AGAIN" ||
    code === "ENETUNREACH" ||
    code === "EHOSTUNREACH"
  ) {
    return NextResponse.json(
      {
        error:
          "Could not resolve the Supabase database host. Direct connections (db.<ref>.supabase.co) are IPv6-only — on IPv4 networks, use the Shared Pooler URL from Supabase Dashboard -> Connect (Transaction pooler on port 6543 for DATABASE_URL, Session pooler on port 5432 for DIRECT_URL).",
      },
      { status: 503 },
    );
  }
  if (code === "P1000" || code === "28P01") {
    return NextResponse.json(
      {
        error:
          "Database authentication failed. Check the database password and username (postgres.<project-ref> for Supabase shared pooler URLs) in .env.",
      },
      { status: 503 },
    );
  }
  if (
    code === "P1001" ||
    code === "P1002" ||
    code === "ECONNREFUSED" ||
    code === "ETIMEDOUT"
  ) {
    return NextResponse.json(
      {
        error:
          "Could not connect to the Supabase PostgreSQL database. Check DATABASE_URL in .env.",
      },
      { status: 503 },
    );
  }

  console.error("[api] unexpected database error:", error);
  return NextResponse.json(
    { error: "An unexpected database error occurred." },
    { status: 500 },
  );
}
