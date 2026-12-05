/**
 * Ballast risk math. Pure functions, no network, so every number on the desk
 * can be reproduced from the inputs shown next to it. Covered by test/risk.test.ts.
 */

export const Z95 = 1.6448536269514722;
export const Z99 = 2.3263478740408408;
export const DAY = 86400;

export interface Candle {
  t: number; // unix seconds, start of the UTC day
  c: number; // close in USD
}

export interface SeriesInput {
  key: string;
  candles: Candle[];
}

/**
 * Daily simple returns keyed by the day of the close. A day with no candle means
 * the pool had no trades, so the last close carries forward (zero return that day)
 * and the move is booked on the day trading resumed.
 */
export function dailyReturns(candles: Candle[]): Map<number, number> {
  const s = [...candles].filter((x) => x.c > 0 && Number.isFinite(x.c)).sort((a, b) => a.t - b.t);
  const out = new Map<number, number>();
  for (let i = 1; i < s.length; i++) {
    for (let d = s[i - 1].t + DAY; d < s[i].t; d += DAY) out.set(d, 0);
    out.set(s[i].t, s[i].c / s[i - 1].c - 1);
  }
  return out;
}

export interface Aligned {
  days: number[];
  /** returns[key][dayIndex] */
  returns: Record<string, number[]>;
  /** days filled with the proxy return because the token did not exist or had no candle yet */
  proxied: Record<string, number>;
  /** days after the last trade, carried flat at the last close */
  stale: Record<string, number>;
}

/**
 * Aligns every series on the proxy calendar (SOL).
 * Before a token's first candle the proxy return is used and counted (young token).
 * After its last candle the price is carried flat and counted as stale (no trades).
 * A token with no candles at all is flat for the whole window, so its price risk
 * reads as zero and its risk shows up in the exit value instead.
 */
export function align(series: SeriesInput[], proxyKey: string, window: number): Aligned {
  const maps = new Map(series.map((s) => [s.key, dailyReturns(s.candles)]));
  const proxy = maps.get(proxyKey);
  if (!proxy) throw new Error("proxy series missing");
  const days = [...proxy.keys()].sort((a, b) => a - b).slice(-window);
  const returns: Record<string, number[]> = {};
  const proxied: Record<string, number> = {};
  const stale: Record<string, number> = {};
  for (const s of series) {
    const m = maps.get(s.key)!;
    const ts = s.candles.filter((c) => c.c > 0).map((c) => c.t);
    const first = ts.length ? Math.min(...ts) : Infinity;
    const last = ts.length ? Math.max(...ts) : -Infinity;
    let p = 0;
    let st = 0;
    returns[s.key] = days.map((d) => {
      const v = m.get(d);
      if (v !== undefined) return v;
      if (!ts.length || d > last) {
        st++;
        return 0;
      }
      if (d <= first) {
        p++;
        return proxy.get(d)!;
      }
      return 0;
    });
    proxied[s.key] = p;
    stale[s.key] = st;
  }
  return { days, returns, proxied, stale };
}

/** Quantile with linear interpolation between order statistics (Hyndman and Fan type 7). */
export function quantile(xs: number[], q: number): number {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const h = (s.length - 1) * q;
  const lo = Math.floor(h);
  const hi = Math.ceil(h);
  return s[lo] + (h - lo) * (s[hi] - s[lo]);
}

export const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);

export function stdev(xs: number[]): number {
  if (xs.length < 2) return NaN;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
}

export function beta(x: number[], m: number[]): number {
  const mx = mean(x);
  const mm = mean(m);
  let cov = 0;
  let vm = 0;
  for (let i = 0; i < x.length; i++) {
    cov += (x[i] - mx) * (m[i] - mm);
    vm += (m[i] - mm) ** 2;
  }
  return vm === 0 ? 0 : cov / vm;
}

/** Daily portfolio returns for constant weights (rebalanced daily, stated on the method page). */
export function portfolioReturns(al: Aligned, weights: Record<string, number>): number[] {
  return al.days.map((_, t) => Object.entries(weights).reduce((acc, [k, w]) => acc + w * (al.returns[k]?.[t] ?? 0), 0));
}

export interface TailStats {
  var95: number; // as positive fraction of value
  var99: number;
  es95: number;
  es99: number;
  pVar95: number; // parametric (normal, zero mean)
  pVar99: number;
  vol: number; // daily stdev
  volAnnual: number;
  tail95: number[]; // indices of tail days used for ES95
  worstIdx: number;
  maxDrawdown: number;
  n: number;
}

export function tailStats(pr: number[]): TailStats {
  const q95 = quantile(pr, 0.05);
  const q99 = quantile(pr, 0.01);
  const tail95 = pr.map((r, i) => [r, i] as const).filter(([r]) => r <= q95).map(([, i]) => i);
  const tail99 = pr.filter((r) => r <= q99);
  const vol = stdev(pr);
  let worstIdx = 0;
  pr.forEach((r, i) => {
    if (r < pr[worstIdx]) worstIdx = i;
  });
  let peak = 1;
  let eq = 1;
  let mdd = 0;
  for (const r of pr) {
    eq *= 1 + r;
    peak = Math.max(peak, eq);
    mdd = Math.max(mdd, 1 - eq / peak);
  }
  return {
    var95: Math.max(0, -q95),
    var99: Math.max(0, -q99),
    es95: Math.max(0, -mean(tail95.map((i) => pr[i]))),
    es99: Math.max(0, -mean(tail99)),
    pVar95: Z95 * vol,
    pVar99: Z99 * vol,
    vol,
    volAnnual: vol * Math.sqrt(365),
    tail95,
    worstIdx,
    maxDrawdown: mdd,
    n: pr.length,
  };
}

/** Component expected shortfall: each holding's share of ES95. The parts add up to ES95 exactly. */
export function componentEs(al: Aligned, weights: Record<string, number>, tail: number[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, w] of Object.entries(weights)) out[k] = -w * mean(tail.map((t) => al.returns[k][t]));
  return out;
}

/** Constant product estimate of what selling `value` USD into a pool side holding `sideUsd` returns, after fee. */
export function cpmmOut(value: number, sideUsd: number, feeRate: number): number {
  if (value <= 0) return 0;
  if (sideUsd <= 0) return 0;
  const v = value * (1 - feeRate);
  return (v * sideUsd) / (sideUsd + v);
}

export function hhi(weights: number[]): number {
  return weights.reduce((a, w) => a + w * w, 0);
}

export interface TrimInput {
  key: string;
  value: number; // current mark USD
  stable: boolean;
  vol24: number; // 24h USD volume across pools
}

export interface Limits {
  maxPosition: number; // fraction, non stable holdings
  maxEs95: number; // fraction of total value
  maxDaysToExit: number; // days at the participation rate
  participation: number; // fraction of daily volume one can sell without moving the market much
}

export interface TrimResult {
  sells: Record<string, number>; // USD to sell per key
  after: Record<string, number>; // USD per key after trims, stable proceeds under "__usdc"
  es95Before: number;
  es95After: number;
  steps: number;
  reasons: Record<string, string[]>;
}

/**
 * Greedy trim plan. Sells only, proceeds go to USDC (zero return). Order:
 * 1) liquidity cap, 2) position cap, 3) cut the largest ES contributor in 5% slices until ES fits.
 */
export function planTrims(items: TrimInput[], al: Aligned, limits: Limits, usdcKey: string | null): TrimResult {
  const v: Record<string, number> = Object.fromEntries(items.map((i) => [i.key, i.value]));
  let cash = 0;
  const reasons: Record<string, string[]> = {};
  const note = (k: string, r: string) => {
    reasons[k] = reasons[k] ?? [];
    if (!reasons[k].includes(r)) reasons[k].push(r);
  };
  const total = () => Object.values(v).reduce((a, b) => a + b, 0) + cash;
  const esOf = () => {
    const T = total();
    const w: Record<string, number> = {};
    for (const [k, x] of Object.entries(v)) w[k] = x / T;
    if (usdcKey && al.returns[usdcKey]) w[usdcKey] = (w[usdcKey] ?? 0) + cash / T;
    const pr = portfolioReturns(al, w);
    const ts = tailStats(pr);
    return { es: ts.es95, comp: componentEs(al, w, ts.tail95) };
  };
  const es95Before = esOf().es;
  for (const it of items) {
    if (it.stable) continue;
    const cap = limits.maxDaysToExit * limits.participation * it.vol24;
    if (v[it.key] > cap) {
      cash += v[it.key] - cap;
      v[it.key] = cap;
      note(it.key, "liquidity");
    }
  }
  for (const it of items) {
    if (it.stable) continue;
    const cap = limits.maxPosition * total();
    if (v[it.key] > cap + 1e-9) {
      cash += v[it.key] - cap;
      v[it.key] = cap;
      note(it.key, "position");
    }
  }
  let steps = 0;
  let cur = esOf();
  const stable = new Set(items.filter((i) => i.stable).map((i) => i.key));
  while (cur.es > limits.maxEs95 && steps < 400) {
    const cand = Object.entries(cur.comp)
      .filter(([k]) => !stable.has(k) && k !== usdcKey && v[k] > 0.01)
      .sort((a, b) => b[1] - a[1])[0];
    if (!cand) break;
    const k = cand[0];
    const slice = Math.max(v[k] * 0.05, Math.min(v[k], 1));
    v[k] -= slice;
    cash += slice;
    note(k, "shortfall");
    steps++;
    cur = esOf();
  }
  const sells: Record<string, number> = {};
  for (const it of items) {
    const s = it.value - v[it.key];
    if (s > 0.005) sells[it.key] = s;
  }
  return { sells, after: { ...v, __usdc: cash }, es95Before, es95After: cur.es, steps, reasons };
}
