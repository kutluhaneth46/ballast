"use client";
import { useI18n } from "@/components/I18n";
import { Attribution } from "@/components/Attribution";

const F = [
  "w_i = mark_i / Σ mark",
  "r_p,t = Σ w_i · r_i,t",
  "VaR95 = −Q(r_p, 0.05) · V",
  "ES95 = −mean(r_p,t | r_p,t ≤ Q(r_p, 0.05)) · V",
  "ES_i = −w_i · mean(r_i,t | t ∈ tail) · V,  Σ ES_i = ES95",
  "LVaR95 = VaR95 + (mark − exit)",
  "out_cpmm = v(1−f) · R / (R + v(1−f)),  R = depth / 2",
  "days_i = mark_i / (p · volume24h_i)",
  "HHI = Σ w_i²,  N_eff = 1 / HHI",
  "β_i = cov(r_i, r_SOL) / var(r_SOL)",
];

export default function Method() {
  const { t } = useI18n();
  const secs = [
    [t.method.s1t, t.method.s1b],
    [t.method.s2t, t.method.s2b],
    [t.method.s3t, t.method.s3b],
    [t.method.s4t, t.method.s4b],
    [t.method.s5t, t.method.s5b],
    [t.method.s6t, t.method.s6b],
  ];
  const eps: [string, string][] = [
    ["CoinGecko /onchain/wallets/{address}/balances", t.method.e1],
    ["CoinGecko /onchain/networks/solana/tokens/{mint}/pools", t.method.e2],
    ["CoinGecko /onchain/networks/solana/pools/{pool}/ohlcv/day", t.method.e3],
    ["CoinGecko /onchain/networks/solana/tokens/{mint}/info", t.method.e4],
    ["CoinGecko /onchain/networks/solana/tokens/multi/{mints}", t.method.e5],
    ["Jupiter quote API, mainnet", t.method.e6],
    ["Solana mainnet RPC getBalance, getTokenAccountsByOwner", t.method.e7],
    ["Solana devnet Memo program", t.method.e8],
  ];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="h2">{t.method.title}</h1>
        <p className="mt-1">{t.method.sub}</p>
      </div>
      <div className="grid xl:grid-cols-[1fr_420px] gap-6">
        <div className="space-y-4">
          {secs.map(([a, b], i) => (
            <div key={a} className="card p-6">
              <div className="flex items-baseline gap-3">
                <span className="num text-plim-600 text-sm font-semibold">{String(i + 1).padStart(2, "0")}</span>
                <h2 className="h3">{a}</h2>
              </div>
              <p className="mt-3 leading-relaxed">{b}</p>
            </div>
          ))}
        </div>
        <div className="space-y-6">
          <div className="card bg-navy-900 border-navy-800">
            <div className="px-5 py-4 border-b border-navy-800 text-white font-semibold">{t.method.formulas}</div>
            <ul className="p-5 space-y-3">
              {F.map((f) => (
                <li key={f} className="num text-[13px] text-navy-100" dir="ltr">
                  {f}
                </li>
              ))}
            </ul>
          </div>
          <div className="card">
            <div className="card-head">
              <h2 className="card-title">{t.method.endpoints}</h2>
              <Attribution />
            </div>
            <table className="data w-full text-sm table-fixed">
              <thead>
                <tr>
                  <th>{t.method.thEndpoint}</th>
                  <th>{t.method.thUse}</th>
                </tr>
              </thead>
              <tbody>
                {eps.map(([e, u]) => (
                  <tr key={e}>
                    <td className="num text-[12px] text-ink whitespace-normal break-all w-[55%]" dir="ltr">
                      {e}
                    </td>
                    <td className="whitespace-normal">{u}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
