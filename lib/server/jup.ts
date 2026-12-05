import "server-only";

export const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const JUP = process.env.JUPITER_QUOTE_URL || "https://lite-api.jup.ag/swap/v1/quote";

export interface Quote {
  ok: boolean;
  /** share of the position the quote covers; below 1 when no route took the full size */
  fraction?: number;
  outUsdc: number;
  impactPct: number | null;
  route: string[];
  error?: "no_route" | "unavailable";
}

const memo = new Map<string, { until: number; q: Quote }>();

/** Live Jupiter quote: sell `amountRaw` of `mint` for USDC. Mainnet routing, read only, nothing is signed. */
export async function quoteToUsdc(mint: string, amountRaw: string): Promise<Quote> {
  if (mint === USDC) return { ok: true, outUsdc: Number(amountRaw) / 1e6, impactPct: 0, route: ["USDC"] };
  if (!/^\d+$/.test(amountRaw) || amountRaw === "0") return { ok: false, outUsdc: 0, impactPct: null, route: [], error: "no_route" };
  const k = mint + ":" + amountRaw;
  const m = memo.get(k);
  if (m && m.until > Date.now()) return m.q;
  const url = `${JUP}?inputMint=${mint}&outputMint=${USDC}&amount=${amountRaw}&slippageBps=100&restrictIntermediateTokens=true`;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(12000) });
      if (res.status === 429) {
        await new Promise((r) => setTimeout(r, 900 * (attempt + 1)));
        continue;
      }
      const j = (await res.json()) as {
        outAmount?: string;
        priceImpactPct?: string;
        routePlan?: { swapInfo: { label?: string } }[];
        errorCode?: string;
        error?: string;
      };
      if (!res.ok || !j.outAmount) {
        const q: Quote = { ok: false, outUsdc: 0, impactPct: null, route: [], error: res.status === 400 || j.errorCode ? "no_route" : "unavailable" };
        if (q.error === "no_route") memo.set(k, { until: Date.now() + 60_000, q });
        return q;
      }
      const q: Quote = {
        ok: true,
        outUsdc: Number(j.outAmount) / 1e6,
        impactPct: j.priceImpactPct != null ? Number(j.priceImpactPct) * 100 : null,
        route: [...new Set((j.routePlan ?? []).map((r) => r.swapInfo.label ?? "?"))],
      };
      memo.set(k, { until: Date.now() + 60_000, q });
      return q;
    } catch {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  return { ok: false, outUsdc: 0, impactPct: null, route: [], error: "unavailable" };
}

/**
 * Exit quote for the whole position. If Jupiter has no route for the full size,
 * it tries 50%, 25% and 10%. The routable slice is quoted and the rest counts as
 * zero for an immediate exit, which the desk states next to the number.
 */
export async function exitQuote(mint: string, amountRaw: string): Promise<Quote> {
  const full = await quoteToUsdc(mint, amountRaw);
  if (full.ok || full.error !== "no_route" || !/^\d+$/.test(amountRaw)) return { ...full, fraction: full.ok ? 1 : 0 };
  for (const f of [50n, 25n, 10n]) {
    const part = (BigInt(amountRaw) * f) / 100n;
    if (part === 0n) break;
    const q = await quoteToUsdc(mint, part.toString());
    if (q.ok) return { ...q, fraction: Number(f) / 100 };
    if (q.error !== "no_route") return { ...q, fraction: 0 };
  }
  return { ...full, fraction: 0 };
}
