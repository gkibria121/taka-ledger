export const STORAGE_KEYS = {
  entries: "taka-ledger-v1",
  descriptions: "taka-ledger-desc-v1",
} as const;

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

/** Read and parse a JSON value, returning a fallback on any failure. */
export function readJSON<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** Persist a JSON value. Storage failures (quota, private mode) are ignored. */
export function writeJSON(key: string, value: unknown): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The app is still usable for the current session when storage is full.
  }
}

export function removeKey(key: string): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage failures.
  }
}
