import { readJSON, STORAGE_KEYS, writeJSON } from "./storage";

function readDescriptions(): string[] {
  const raw = readJSON<unknown>(STORAGE_KEYS.descriptions, []);
  if (!Array.isArray(raw)) return [];

  const seen = new Set<string>();
  const descriptions: string[] = [];

  for (const value of raw) {
    if (typeof value !== "string") continue;
    const clean = value.trim();
    if (!clean || seen.has(clean.toLowerCase())) continue;
    seen.add(clean.toLowerCase());
    descriptions.push(clean);
  }

  return descriptions;
}

export const descriptionsService = {
  async list(): Promise<string[]> {
    return readDescriptions();
  },

  /** Add a description once (case-insensitive) so suggestions survive deletions. */
  async add(title: string): Promise<string[]> {
    const clean = title.trim();
    const descriptions = readDescriptions();
    if (!clean) return descriptions;

    const exists = descriptions.some(
      (description) => description.toLowerCase() === clean.toLowerCase(),
    );
    if (exists) return descriptions;

    const next = [...descriptions, clean];
    writeJSON(STORAGE_KEYS.descriptions, next);
    return next;
  },
};
