import type {
  CreateEntriesInput,
  EntryType,
  ForecastEntry,
  UpdateEntryInput,
} from "@/types";
import { readJSON, STORAGE_KEYS, writeJSON } from "./storage";

const TYPE_MAP: Record<string, EntryType> = {
  inflow: "inflow",
  outflow: "outflow",
  // Legacy format stored "c" for credit (inflow) and "d" for debit (outflow).
  c: "inflow",
  d: "outflow",
};

interface RawEntry {
  id?: string | number;
  date?: unknown;
  type?: unknown;
  title?: unknown;
  amount?: unknown;
  createdAt?: unknown;
}

function normalizeEntry(raw: unknown, index: number): ForecastEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const entry = raw as RawEntry;

  const date = typeof entry.date === "string" ? entry.date : "";
  const title = typeof entry.title === "string" ? entry.title.trim() : "";
  const amount =
    typeof entry.amount === "number" ? entry.amount : Number(entry.amount);
  const type = TYPE_MAP[String(entry.type)];

  if (!date || !title || !Number.isFinite(amount) || amount <= 0 || !type) {
    return null;
  }

  return {
    id:
      entry.id !== undefined && entry.id !== null
        ? String(entry.id)
        : `legacy-${index}`,
    date,
    title,
    amount,
    type,
    createdAt:
      typeof entry.createdAt === "number" ? entry.createdAt : index,
  };
}

function readEntries(): ForecastEntry[] {
  const raw = readJSON<unknown>(STORAGE_KEYS.entries, []);
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item, index) => normalizeEntry(item, index))
    .filter((entry): entry is ForecastEntry => entry !== null);
}

function persist(entries: ForecastEntry[]): void {
  writeJSON(STORAGE_KEYS.entries, entries);
}

function makeId(seed: number, index: number): string {
  return `${seed}-${index}-${Math.random().toString(36).slice(2, 8)}`;
}

export const entriesService = {
  async list(): Promise<ForecastEntry[]> {
    return readEntries();
  },

  async create(input: CreateEntriesInput): Promise<ForecastEntry[]> {
    const entries = readEntries();
    const seed = Date.now();
    const dates = [...new Set(input.dates.filter(Boolean))];

    const created: ForecastEntry[] = dates.map((date, index) => ({
      id: makeId(seed, index),
      date,
      type: input.type,
      title: input.title.trim(),
      amount: input.amount,
      createdAt: seed + index,
    }));

    persist([...entries, ...created]);
    return created;
  },

  async update(input: UpdateEntryInput): Promise<ForecastEntry | null> {
    const entries = readEntries();
    let updated: ForecastEntry | null = null;

    const next = entries.map((entry) => {
      if (entry.id !== input.id) return entry;
      updated = {
        ...entry,
        date: input.date,
        type: input.type,
        title: input.title.trim(),
        amount: input.amount,
      };
      return updated;
    });

    persist(next);
    return updated;
  },

  async remove(id: string): Promise<void> {
    persist(readEntries().filter((entry) => entry.id !== id));
  },
};
