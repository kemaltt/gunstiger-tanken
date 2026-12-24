interface Entry {
  expiresAt: number;
  data: Promise<unknown>;
}

const MAX_ENTRIES = 500;
const FAILURE_TTL_MS = 30_000;

// Shared across route bundles, which each load their own copy of this module.
const globalForCache = globalThis as unknown as { upstreamCache?: Map<string, Entry> };
const cache = (globalForCache.upstreamCache ??= new Map());

/**
 * Fetches JSON and keeps it for the given time. Unlike the Next.js fetch cache it
 * never serves expired data, which would show outdated prices as current ones.
 * onFresh runs once per actual request.
 */
export function fetchCached<T extends { ok: boolean; message?: string }>(
  url: string,
  ttlMs: number,
  onFresh?: (data: T) => void
): Promise<T> {
  const now = Date.now();
  const hit = cache.get(url);
  if (hit && hit.expiresAt > now) return hit.data as Promise<T>;

  const entry: Entry = {
    expiresAt: now + ttlMs,
    data: load<T>(url).then(
      (data) => {
        onFresh?.(data);
        return data;
      },
      (error) => {
        // Keep failures briefly so that an outage does not multiply requests.
        entry.expiresAt = Date.now() + FAILURE_TTL_MS;
        throw error;
      }
    ),
  };

  cache.delete(url);
  if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value!);
  cache.set(url, entry);
  return entry.data as Promise<T>;
}

async function load<T extends { ok: boolean; message?: string }>(url: string): Promise<T> {
  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`TankerKoenig HTTP error: ${response.status}`);
  const data: T = await response.json();
  if (!data.ok) throw new Error(`TankerKoenig error: ${data.message}`);
  return data;
}
