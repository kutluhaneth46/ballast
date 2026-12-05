import "server-only";

const BASE = process.env.COINGECKO_API_BASE || "https://pro-api.coingecko.com/api/v3";

export interface Source {
  label: string;
  path: string;
  requestId: string | null;
  at: string;
  cached: boolean;
}

interface Entry {
  until: number;
  data: unknown;
  requestId: string | null;
  at: string;
}
const cache = new Map<string, Entry>();

export class CgError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

/** Calls CoinGecko Pro from the server only. The key never leaves this module. */
export async function cg<T>(path: string, label: string, sources: Source[], ttlSec = 300): Promise<T> {
  const key = process.env.COINGECKO_API_KEY;
  if (!key) throw new CgError("CoinGecko key is not configured on the server", 500);
  const hit = cache.get(path);
  if (hit && hit.until > Date.now()) {
    sources.push({ label, path, requestId: hit.requestId, at: hit.at, cached: true });
    return hit.data as T;
  }
  let lastErr: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(BASE + path, {
        headers: { "x-cg-pro-api-key": key, accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
      if (res.status === 429 || res.status >= 500) {
        lastErr = new CgError(`CoinGecko ${res.status}`, res.status);
        await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
        continue;
      }
      if (!res.ok) throw new CgError(`CoinGecko ${res.status} on ${label}`, res.status);
      const data = (await res.json()) as T;
      const requestId = res.headers.get("x-request-id");
      const at = new Date().toISOString();
      cache.set(path, { until: Date.now() + ttlSec * 1000, data, requestId, at });
      if (cache.size > 4000) cache.delete(cache.keys().next().value as string);
      sources.push({ label, path, requestId, at, cached: false });
      return data;
    } catch (e) {
      lastErr = e;
      if (e instanceof CgError && e.status < 500 && e.status !== 429) throw e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("CoinGecko request failed");
}

export async function pool<T, R>(items: T[], n: number, fn: (x: T, i: number) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k], k);
      }
    }),
  );
  return out;
}
