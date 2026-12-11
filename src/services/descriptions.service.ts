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

export const descriptionsService = {
  async list(): Promise<string[]> {
    const response = await fetch("/api/descriptions", { cache: "no-store" });
    const data = await parseResponse<{ descriptions: string[] }>(response);
    return data.descriptions;
  },

  async add(title: string): Promise<string> {
    const clean = title.trim();
    const response = await fetch("/api/descriptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: clean }),
    });
    const data = await parseResponse<{ title: string }>(response);
    return data.title;
  },
};
