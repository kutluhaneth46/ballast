export interface Holding {
  key: string; // mint address as reported (native SOL uses 1111...)
  priceMint: string; // mint used for pricing, history and quotes
  symbol: string;
  name: string;
  logo: string | null;
  coinId: string | null;
  decimals: number;
  balance: number;
  balanceRaw: string;
  price: number;
  mark: number;
  change24h: number | null;
  stable: boolean;
  depthUsd: number; // reserve of the pools used for depth
  vol24: number; // 24h USD volume across the pools read
  pools: { address: string; name: string; dex: string; reserve: number; vol24: number }[];
  info: { mintAuthority: boolean | null; freezeAuthority: boolean | null; gtScore: number | null; top10: number | null; holders: number | null } | null;
  jup: { ok: boolean; outUsdc: number; impactPct: number | null; route: string[]; error?: string; fraction?: number };
  modelOut: number;
  exit: number; // value used for exit, Jupiter when available
  exitSource: "jupiter" | "model" | "none";
  onchain: { status: "match" | "mismatch" | "unavailable"; balance: number | null };
  histDays: number; // real daily returns available in window
  proxied: number;
  stale: number;
  beta: number;
  volDaily: number;
  weight: number;
  esContrib: number; // USD
  daysToExit: number | null;
}

export interface StressRow {
  id: "worst_day" | "sol_shock" | "every_worst" | "drought";
  loss: number; // USD, positive is a loss
  lossPct: number;
  detail: Record<string, string | number>;
}

export interface Report {
  version: 1;
  wallet: string;
  generatedAt: string;
  coverage: { listed: number; analyzed: number; valueListed: number; valueAnalyzed: number; walletTotal: number };
  holdings: Holding[];
  days: number[];
  returns: Record<string, number[]>; // keyed by holding key
  portfolio: {
    mark: number;
    exit: number;
    exitModel: number;
    haircut: number;
    var95: number;
    var99: number;
    es95: number;
    es99: number;
    pVar95: number;
    lvar95: number;
    volAnnual: number;
    maxDrawdown: number;
    worstDay: { t: number; ret: number };
    hhi: number;
    effN: number;
    top: { symbol: string; weight: number };
    daysToExit90: number | null;
    flagged: number; // value share in tokens with live mint or freeze authority
    window: number;
    series: number[]; // portfolio daily returns
  };
  stress: StressRow[];
  onchainSlot: number | null;
  sources: { label: string; path: string; requestId: string | null; at: string; cached: boolean }[];
  assumptions: { participation: number; feeModel: number; windowDays: number; solShock: number; proxy: string };
}
