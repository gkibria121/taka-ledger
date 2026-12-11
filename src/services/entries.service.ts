import type {
  CreateEntriesInput,
  DateRangeFilter,
  EntriesListResponse,
  ForecastEntry,
  ImportEntryInput,
  UpdateEntryInput,
} from "@/types";

async function parseResponse<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | { error?: string }
    | null;

  if (!response.ok) {
    const message =
      payload && typeof payload === "object" && "error" in payload && payload.error
        ? payload.error
        : `Request failed with status ${response.status}.`;
    throw new Error(message);
  }

  return payload as T;
}

export const entriesService = {
  async list(
    filter: Partial<DateRangeFilter> = {},
  ): Promise<EntriesListResponse> {
    const params = new URLSearchParams();
    if (filter.fromDate) params.set("from", filter.fromDate);
    if (filter.toDate) params.set("to", filter.toDate);

    const query = params.toString();
    const url = query ? `/api/entries?${query}` : "/api/entries";
    const response = await fetch(url, { cache: "no-store" });
    return parseResponse<EntriesListResponse>(response);
  },

  async create(input: CreateEntriesInput): Promise<ForecastEntry[]> {
    const response = await fetch("/api/entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dates: [...new Set(input.dates.filter(Boolean))],
        type: input.type,
        title: input.title.trim(),
        amount: input.amount,
      }),
    });

    const data = await parseResponse<{ entries: ForecastEntry[] }>(response);
    return data.entries;
  },

  async update(input: UpdateEntryInput): Promise<ForecastEntry> {
    const response = await fetch(
      `/api/entries/${encodeURIComponent(input.id)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: input.date,
          type: input.type,
          title: input.title.trim(),
          amount: input.amount,
        }),
      },
    );

    const data = await parseResponse<{ entry: ForecastEntry }>(response);
    return data.entry;
  },

  async remove(id: string): Promise<void> {
    const response = await fetch(`/api/entries/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });

    await parseResponse<{ deleted: boolean }>(response);
  },

  async importEntries(
    entries: ImportEntryInput[],
  ): Promise<{ importedCount: number }> {
    const response = await fetch("/api/entries/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entries }),
    });

    return parseResponse<{ importedCount: number }>(response);
  },
};
