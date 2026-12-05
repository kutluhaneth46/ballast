import type { Report } from "./types";

/** The part of a report that a signed snapshot commits to. */
export function canonical(r: Report): string {
  const { series: _s, ...p } = r.portfolio;
  void _s;
  return JSON.stringify({
    v: r.version,
    wallet: r.wallet,
    generatedAt: r.generatedAt,
    portfolio: p,
    holdings: r.holdings.map((h) => [h.key, h.balanceRaw, h.mark, h.exit, h.exitSource]),
  });
}

export async function reportHash(r: Report): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical(r)));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Memo format: ballast:v1 w=<wallet> t=<unix> mark=<usd> exit=<usd> var95=<usd> es95=<usd> lvar95=<usd> eff=<n> h=<sha256 32 hex> */
export function memoFor(r: Report, hash: string): string {
  const p = r.portfolio;
  const f = (x: number) => Math.round(x).toString();
  return [
    "ballast:v1",
    `w=${r.wallet}`,
    `t=${Math.floor(new Date(r.generatedAt).getTime() / 1000)}`,
    `mark=${f(p.mark)}`,
    `exit=${f(p.exit)}`,
    `var95=${f(p.var95)}`,
    `es95=${f(p.es95)}`,
    `lvar95=${f(p.lvar95)}`,
    `eff=${p.effN.toFixed(2)}`,
    `h=${hash.slice(0, 32)}`,
  ].join(" ");
}

export interface ParsedMemo {
  w: string;
  t: number;
  mark: number;
  exit: number;
  var95: number;
  es95: number;
  lvar95: number;
  eff: number;
  h: string;
}
export function parseMemo(s: string): ParsedMemo | null {
  const i = s.indexOf("ballast:v1 ");
  if (i < 0) return null;
  const kv = Object.fromEntries(
    s
      .slice(i + 11)
      .trim()
      .split(/\s+/)
      .map((p) => p.split("=") as [string, string]),
  );
  if (!kv.w || !kv.h) return null;
  return {
    w: kv.w,
    t: Number(kv.t),
    mark: Number(kv.mark),
    exit: Number(kv.exit),
    var95: Number(kv.var95),
    es95: Number(kv.es95),
    lvar95: Number(kv.lvar95),
    eff: Number(kv.eff),
    h: kv.h.replace(/"$/, ""),
  };
}
