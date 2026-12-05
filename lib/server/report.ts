import "server-only";
import { cg, pool, type Source } from "./cg";
import { exitQuote, USDC } from "./jup";
import { onchainBalances } from "./rpc";
import { align, beta, componentEs, cpmmOut, hhi, portfolioReturns, stdev, tailStats, type Candle } from "../risk";
import type { Holding, Report, StressRow } from "../types";

const WSOL = "So11111111111111111111111111111111111111112";
const NATIVE = "11111111111111111111111111111111";
const STABLE_IDS = new Set(["usd-coin", "tether", "paypal-usd", "usds", "global-dollar", "first-digital-usd", "ethena-usde", "dai", "usdd", "sky-dollar-usds"]);
export const ASSUMPTIONS = { participation: 0.1, feeModel: 0.0025, windowDays: 90, solShock: -0.25, proxy: "SOL" };
const MAX_HOLDINGS = 24;

interface BalRow {
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  coingecko_coin_id: string | null;
  balance_raw: string;
  balance: string;
  price_usd: string | null;
  value_usd: string | null;
  h24_price_change_percentage: string | null;
  total_reserve_in_usd: string | null;
}
interface PoolRow {
  attributes: { address: string; name: string; reserve_in_usd: string | null; volume_usd: { h24: string | null } };
  relationships: { dex: { data: { id: string } } };
}

const n = (s: string | null | undefined) => (s == null ? 0 : Number(s) || 0);

async function ohlcv(poolAddr: string, mint: string, sources: Source[], label: string): Promise<Candle[]> {
  const j = await cg<{ data: { attributes: { ohlcv_list: number[][] } } }>(
    `/onchain/networks/solana/pools/${poolAddr}/ohlcv/day?limit=${ASSUMPTIONS.windowDays + 2}&currency=usd&token=${mint}`,
    label,
    sources,
    900,
  );
  return j.data.attributes.ohlcv_list.map((r) => ({ t: r[0], c: r[4] }));
}

async function pools(mint: string, sources: Source[], label: string) {
  const j = await cg<{ data: PoolRow[] }>(`/onchain/networks/solana/tokens/${mint}/pools?page=1&sort=h24_volume_usd_desc`, label, sources, 300);
  return j.data
    .map((p) => ({
      address: p.attributes.address,
      name: p.attributes.name,
      dex: p.relationships.dex.data.id,
      reserve: n(p.attributes.reserve_in_usd),
      vol24: n(p.attributes.volume_usd.h24),
    }))
    .slice(0, 5);
}

async function info(mint: string, sources: Source[], label: string): Promise<Holding["info"]> {
  try {
    const j = await cg<{
      data: {
        attributes: {
          mint_authority: string | null;
          freeze_authority: string | null;
          gt_score: number | null;
          holders: { count: number | null; distribution_percentage: { top_10: string | null } | null } | null;
        };
      };
    }>(`/onchain/networks/solana/tokens/${mint}/info`, label, sources, 1800);
    const a = j.data.attributes;
    const auth = (v: string | null) => (v == null ? null : v !== "no");
    return {
      mintAuthority: auth(a.mint_authority),
      freezeAuthority: auth(a.freeze_authority),
      gtScore: a.gt_score ?? null,
      top10: a.holders?.distribution_percentage?.top_10 != null ? Number(a.holders.distribution_percentage.top_10) : null,
      holders: a.holders?.count ?? null,
    };
  } catch {
    return null;
  }
}

export async function buildReport(wallet: string): Promise<Report> {
  const sources: Source[] = [];
  const balP = cg<{ data: { attributes: { total_value_usd: string; balances: BalRow[] } } }>(
    `/onchain/wallets/${wallet}/balances?networks=solana`,
    "Wallet balances",
    sources,
    60,
  );
  const chainP = onchainBalances(wallet);
  const solPoolsP = pools(WSOL, sources, "SOL pools");
  const bal = await balP;
  const rows = bal.data.attributes.balances.filter((b) => n(b.value_usd) > 0);
  const valueListed = rows.reduce((a, b) => a + n(b.value_usd), 0);
  const picked = rows
    .sort((a, b) => n(b.value_usd) - n(a.value_usd))
    .filter((b) => n(b.value_usd) >= Math.max(1, valueListed * 0.0005))
    .slice(0, MAX_HOLDINGS);

  const solPools = await solPoolsP;
  const solCandles = await ohlcv(solPools[0].address, WSOL, sources, "SOL daily candles");

  const enriched = await pool(picked, 6, async (b) => {
    const priceMint = b.address === NATIVE ? WSOL : b.address;
    const sym = b.symbol;
    const ps = priceMint === WSOL ? solPools : await pools(priceMint, sources, `${sym} pools`).catch(() => []);
    const [inf, candles] = await Promise.all([
      info(priceMint, sources, `${sym} token info`),
      ps.length ? (priceMint === WSOL ? Promise.resolve(solCandles) : ohlcv(ps[0].address, priceMint, sources, `${sym} daily candles`).catch(() => [])) : Promise.resolve([] as Candle[]),
    ]);
    return { b, priceMint, ps, inf, candles };
  });

  // Live exit quotes from Jupiter, gently paced.
  const quotes = await pool(enriched, 3, (e) => exitQuote(e.priceMint, e.b.balance_raw));
  const chain = await chainP;

  const series = [{ key: "__SOL", candles: solCandles }, ...enriched.map((e) => ({ key: e.b.address, candles: e.candles }))];
  const al = align(series, "__SOL", ASSUMPTIONS.windowDays);
  const solR = al.returns.__SOL;
  const markTotal = enriched.reduce((a, e) => a + n(e.b.value_usd), 0);
  const weights: Record<string, number> = {};
  for (const e of enriched) weights[e.b.address] = n(e.b.value_usd) / markTotal;
  const pr = portfolioReturns(al, weights);
  const ts = tailStats(pr);
  const comp = componentEs(al, weights, ts.tail95);

  const holdings: Holding[] = enriched.map((e, i) => {
    const b = e.b;
    const mark = n(b.value_usd);
    const q = quotes[i];
    const depth = e.ps.filter((p) => p.vol24 > 0).reduce((a, p) => a + p.reserve, 0);
    const vol24 = e.ps.reduce((a, p) => a + p.vol24, 0);
    const stable = !!b.coingecko_coin_id && STABLE_IDS.has(b.coingecko_coin_id);
    const modelOut = b.address === USDC ? mark : cpmmOut(mark, depth / 2, ASSUMPTIONS.feeModel);
    const exitSource: Holding["exitSource"] = q.ok ? "jupiter" : q.error === "no_route" ? "none" : "model";
    const exit = q.ok ? q.outUsdc : exitSource === "model" ? modelOut : 0; // partial routes count only the routable slice
    let onchain: Holding["onchain"] = { status: "unavailable", balance: null };
    if (chain) {
      const raw = b.address === NATIVE ? chain.lamports : (chain.mints.get(b.address) ?? BigInt(0));
      const ob = Number(raw) / 10 ** b.decimals;
      const rb = Number(b.balance_raw) / 10 ** b.decimals;
      const ok = Math.abs(ob - rb) <= Math.max(1e-9, rb * 0.005);
      onchain = { status: ok ? "match" : "mismatch", balance: ob };
    }
    const real = al.returns[b.address].length - al.proxied[b.address] - al.stale[b.address];
    return {
      key: b.address,
      priceMint: e.priceMint,
      symbol: b.symbol,
      name: b.name,
      logo: null,
      coinId: b.coingecko_coin_id,
      decimals: b.decimals,
      balance: n(b.balance),
      balanceRaw: b.balance_raw,
      price: n(b.price_usd),
      mark,
      change24h: b.h24_price_change_percentage == null ? null : Number(b.h24_price_change_percentage),
      stable,
      depthUsd: depth,
      vol24,
      pools: e.ps,
      info: e.inf,
      jup: q,
      modelOut,
      exit,
      exitSource,
      onchain,
      histDays: real,
      proxied: al.proxied[b.address],
      stale: al.stale[b.address],
      beta: stable ? 0 : beta(al.returns[b.address], solR),
      volDaily: stdev(al.returns[b.address]),
      weight: weights[b.address],
      esContrib: comp[b.address] * markTotal,
      daysToExit: stable ? null : vol24 > 0 ? mark / (ASSUMPTIONS.participation * vol24) : null,
    };
  });

  // logos in one call
  try {
    const addrs = [...new Set(holdings.map((h) => h.priceMint))].slice(0, 30).join(",");
    const multi = await cg<{ data: { attributes: { address: string; image_url: string | null } }[] }>(
      `/onchain/networks/solana/tokens/multi/${addrs}`,
      "Token logos",
      sources,
      3600,
    );
    const m = new Map(multi.data.map((d) => [d.attributes.address, d.attributes.image_url]));
    for (const h of holdings) {
      const u = m.get(h.priceMint);
      h.logo = u && u !== "missing.png" && u.startsWith("https://") ? u : null;
    }
  } catch {
    /* logos are cosmetic */
  }

  const exit = holdings.reduce((a, h) => a + h.exit, 0);
  const exitModel = holdings.reduce((a, h) => a + h.modelOut, 0);
  const ws = holdings.map((h) => h.weight);
  const H = hhi(ws);
  const top = [...holdings].sort((a, b) => b.weight - a.weight)[0];
  const flagged = holdings.filter((h) => h.info && (h.info.mintAuthority || h.info.freezeAuthority) && !h.stable).reduce((a, h) => a + h.weight, 0);

  // days needed to exit 90% of the value at the participation rate, liquid names first
  let d90: number | null = null;
  {
    const nonStable = holdings.filter((h) => !h.stable);
    const stableVal = holdings.filter((h) => h.stable).reduce((a, h) => a + h.mark, 0);
    const need = 0.9 * markTotal - stableVal;
    if (need <= 0) d90 = 0;
    else {
      const ds = nonStable.map((h) => ({ d: h.daysToExit ?? Infinity, v: h.mark })).sort((a, b) => a.d - b.d);
      let acc = 0;
      for (const x of ds) {
        acc += x.v;
        if (acc >= need) {
          d90 = Number.isFinite(x.d) ? x.d : null;
          break;
        }
      }
    }
  }

  const stress: StressRow[] = [];
  const wd = al.days[ts.worstIdx];
  stress.push({ id: "worst_day", loss: -pr[ts.worstIdx] * markTotal, lossPct: -pr[ts.worstIdx], detail: { day: wd, solMove: solR[ts.worstIdx] } });
  const shock = holdings.reduce((a, h) => a + h.mark * Math.max(-1, h.beta * ASSUMPTIONS.solShock), 0);
  stress.push({ id: "sol_shock", loss: -shock, lossPct: -shock / markTotal, detail: { shock: ASSUMPTIONS.solShock } });
  const everyWorst = holdings.reduce((a, h) => a + h.mark * (h.stable ? Math.min(0, ...al.returns[h.key]) : Math.min(0, ...al.returns[h.key])), 0);
  stress.push({ id: "every_worst", loss: -everyWorst, lossPct: -everyWorst / markTotal, detail: {} });
  const drought = holdings.reduce((a, h) => a + (h.key === USDC ? h.mark : cpmmOut(h.mark, h.depthUsd / 4, ASSUMPTIONS.feeModel)), 0);
  const droughtLoss = markTotal - drought;
  stress.push({ id: "drought", loss: droughtLoss, lossPct: droughtLoss / markTotal, detail: { exitNow: exitModel, exitDrought: drought } });

  const returns: Record<string, number[]> = {};
  for (const h of holdings) returns[h.key] = al.returns[h.key].map((x) => Math.round(x * 1e8) / 1e8);

  return {
    version: 1,
    wallet,
    generatedAt: new Date().toISOString(),
    coverage: { listed: rows.length, analyzed: holdings.length, valueListed, valueAnalyzed: markTotal, walletTotal: n(bal.data.attributes.total_value_usd) },
    holdings,
    days: al.days,
    returns,
    portfolio: {
      mark: markTotal,
      exit,
      exitModel,
      haircut: 1 - exit / markTotal,
      var95: ts.var95 * markTotal,
      var99: ts.var99 * markTotal,
      es95: ts.es95 * markTotal,
      es99: ts.es99 * markTotal,
      pVar95: ts.pVar95 * markTotal,
      lvar95: ts.var95 * markTotal + (markTotal - exit),
      volAnnual: ts.volAnnual,
      maxDrawdown: ts.maxDrawdown,
      worstDay: { t: wd, ret: pr[ts.worstIdx] },
      hhi: H,
      effN: 1 / H,
      top: { symbol: top.symbol, weight: top.weight },
      daysToExit90: d90,
      flagged,
      window: al.days.length,
      series: pr,
    },
    stress,
    onchainSlot: chain?.slot ?? null,
    sources,
    assumptions: ASSUMPTIONS,
  };
}
