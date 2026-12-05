"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useI18n } from "@/components/I18n";
import { useReport, useWalletParam } from "@/lib/report-store";
import { WalletBar, LoadState } from "@/components/WalletBar";
import { Attribution } from "@/components/Attribution";
import { Kpi } from "@/components/Kpi";
import { usd, pct, num } from "@/lib/format";
import { planTrims, type Aligned, type Limits } from "@/lib/risk";
import { useWallet } from "@/lib/wallet";
import { explorer, jupLink, short } from "@/lib/config";
import { memoFor, reportHash } from "@/lib/hash";
import type { Report } from "@/lib/types";

function Slider({ label, value, min, max, step, onChange, fmt }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; fmt: string }) {
  return (
    <label className="block">
      <div className="flex items-center justify-between text-sm">
        <span className="text-ink font-medium">{label}</span>
        <span className="num text-plim-600 font-semibold">{fmt}</span>
      </div>
      <input type="range" className="w-full mt-2" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

interface QuoteState {
  [key: string]: { out: number; ok: boolean } | "loading";
}

function Sign({ r }: { r: Report }) {
  const { t } = useI18n();
  const { publicKey, signAndSend } = useWallet();
  const [stage, setStage] = useState<"idle" | "sign" | "confirm" | "done" | "error">("idle");
  const [sig, setSig] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const go = async () => {
    if (!publicKey) return;
    setErr(null);
    setStage("sign");
    try {
      const h = await reportHash(r);
      const memo = memoFor(r, h);
      const res = await fetch("/api/snapshot", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ signer: publicKey, memo }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? "unavailable");
      const s = await signAndSend(j.tx, (st) => setStage(st));
      setSig(s);
      setStage("done");
    } catch (e) {
      setErr(e instanceof Error ? e.message.slice(0, 140) : "error");
      setStage("error");
    }
  };
  return (
    <div className="card p-6 bg-navy-900 border-navy-800 text-navy-200">
      <h2 className="text-white font-semibold text-lg">{t.limits.signT}</h2>
      <p className="mt-2 text-sm leading-relaxed max-w-[75ch]">{t.limits.signB}</p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {!publicKey ? (
          <span className="text-sm text-brass-500">{t.limits.connectFirst}</span>
        ) : (
          <button className="btn btn-red px-5" onClick={go} disabled={stage === "sign" || stage === "confirm"}>
            {stage === "sign" ? t.limits.signing : stage === "confirm" ? t.limits.confirming : t.limits.sign}
          </button>
        )}
        {stage === "done" && sig && (
          <>
            <span className="text-sm text-white">{t.limits.signed}</span>
            <Link className="btn btn-line" href={`/snapshots/${sig}`}>
              {t.limits.viewSnap}
            </Link>
            <a className="text-sm underline num" href={explorer("tx", sig)} target="_blank" rel="noreferrer">
              {short(sig, 6)}
            </a>
          </>
        )}
        {stage === "error" && (
          <span className="text-sm text-plim-100">
            {t.limits.signFail}: {err}
          </span>
        )}
      </div>
    </div>
  );
}

export default function LimitsPage() {
  const { t, locale } = useI18n();
  useWalletParam();
  const { report: r, status } = useReport();
  const [maxPos, setMaxPos] = useState(0.25);
  const [maxEs, setMaxEs] = useState(0.06);
  const [maxDays, setMaxDays] = useState(2);
  const [part, setPart] = useState(0.1);
  const [quotes, setQuotes] = useState<QuoteState>({});

  const plan = useMemo(() => {
    if (!r) return null;
    const al: Aligned = { days: r.days, returns: { ...r.returns, __usdc: r.days.map(() => 0) }, proxied: {}, stale: {} };
    const limits: Limits = { maxPosition: maxPos, maxEs95: maxEs, maxDaysToExit: maxDays, participation: part };
    const res = planTrims(
      r.holdings.map((h) => ({ key: h.key, value: h.mark, stable: h.stable, vol24: h.vol24 })),
      al,
      limits,
      "__usdc",
    );
    const total = Object.values(res.after).reduce((a, b) => a + b, 0);
    const nonStable = r.holdings.filter((h) => !h.stable);
    const topAfter = Math.max(0, ...nonStable.map((h) => res.after[h.key] / total));
    const daysAfter = Math.max(0, ...nonStable.map((h) => (h.vol24 > 0 ? res.after[h.key] / (part * h.vol24) : res.after[h.key] > 0.01 ? Infinity : 0)));
    return { ...res, topAfter, daysAfter, total };
  }, [r, maxPos, maxEs, maxDays, part]);

  const sells = r && plan ? r.holdings.filter((h) => plan.sells[h.key]).map((h) => ({ h, usd: plan.sells[h.key] })) : [];
  const totalSell = sells.reduce((a, s) => a + s.usd, 0);
  const quoted = sells.filter((s) => typeof quotes[s.h.key] === "object");
  const cost = quoted.reduce((a, s) => {
    const q = quotes[s.h.key] as { out: number; ok: boolean };
    return a + (q.ok ? s.usd - q.out : s.usd);
  }, 0);

  const getQuotes = async () => {
    for (const s of sells) {
      setQuotes((q) => ({ ...q, [s.h.key]: "loading" }));
      const raw = BigInt(Math.floor((s.usd / s.h.price) * 10 ** s.h.decimals)).toString();
      try {
        const res = await fetch(`/api/quote?mint=${s.h.priceMint}&amount=${raw}`);
        const j = await res.json();
        setQuotes((q) => ({ ...q, [s.h.key]: { out: j.ok ? j.outUsdc : 0, ok: !!j.ok } }));
      } catch {
        setQuotes((q) => ({ ...q, [s.h.key]: { out: 0, ok: false } }));
      }
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="h2">{t.limits.title}</h1>
        <p className="mt-1">{t.limits.sub}</p>
      </div>
      <WalletBar />
      <LoadState />
      {r && plan && status === "ready" && (
        <>
          <div className="grid xl:grid-cols-[360px_1fr] gap-6">
            <div className="card p-5 space-y-6 h-fit">
              <Slider label={t.limits.maxPos} value={maxPos} min={0.05} max={1} step={0.01} onChange={setMaxPos} fmt={pct(maxPos, locale, 0)} />
              <Slider label={t.limits.maxEs} value={maxEs} min={0.005} max={0.3} step={0.005} onChange={setMaxEs} fmt={`${pct(maxEs, locale)} ${t.limits.ofValue}`} />
              <Slider label={t.limits.maxDays} value={maxDays} min={0.25} max={14} step={0.25} onChange={setMaxDays} fmt={`${num(maxDays, locale, 2)} ${t.desk.days}`} />
              <Slider label={t.limits.part} value={part} min={0.01} max={0.3} step={0.01} onChange={setPart} fmt={pct(part, locale, 0)} />
            </div>
            <div className="space-y-6">
              <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <Kpi label={t.limits.esBefore} value={pct(plan.es95Before, locale)} tone={plan.es95Before > maxEs ? "red" : "sea"} help={usd(plan.es95Before * r.portfolio.mark, locale, true)} />
                <Kpi label={t.limits.esAfter} value={pct(plan.es95After, locale)} tone={plan.es95After > maxEs + 1e-9 ? "red" : "sea"} help={usd(plan.es95After * plan.total, locale, true)} />
                <Kpi label={t.limits.maxPos} value={pct(plan.topAfter, locale)} tone={plan.topAfter > maxPos + 1e-6 ? "red" : "sea"} help={pct(maxPos, locale, 0)} />
                <Kpi label={t.limits.maxDays} value={Number.isFinite(plan.daysAfter) ? num(plan.daysAfter, locale, 2) : t.desk.never} tone={plan.daysAfter > maxDays + 1e-6 ? "red" : "sea"} help={`${num(maxDays, locale, 2)} ${t.desk.days}`} />
              </div>
              <div className="card">
                <div className="card-head">
                  <div>
                    <h2 className="card-title">{t.limits.planT}</h2>
                    <p className="text-sm mt-0.5">{t.limits.planB}</p>
                  </div>
                  {sells.length > 0 && (
                    <button className="btn btn-ink" onClick={getQuotes}>
                      {t.limits.quote}
                    </button>
                  )}
                </div>
                {sells.length === 0 ? (
                  <p className="p-5 text-sea-700">{t.limits.inside}</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="data w-full text-sm">
                      <thead>
                        <tr>
                          <th>{t.desk.thToken}</th>
                          <th>{t.limits.thSell}</th>
                          <th>{t.limits.thWhy}</th>
                          <th>{t.limits.thQuote}</th>
                          <th>{t.limits.thCost}</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {sells.map(({ h, usd: u }) => {
                          const q = quotes[h.key];
                          return (
                            <tr key={h.key}>
                              <td className="text-ink font-medium">{h.symbol}</td>
                              <td className="num">
                                {usd(u, locale, true)}
                                <span className="block text-[11px] text-ink-3">
                                  {num(u / h.price, locale)} {h.symbol} · {pct(u / h.mark, locale, 0)}
                                </span>
                              </td>
                              <td>
                                <div className="flex flex-wrap gap-1">
                                  {(plan.reasons[h.key] ?? []).map((w) => (
                                    <span key={w} className={`pill ${w === "shortfall" ? "pill-red" : w === "position" ? "pill-brass" : "pill-navy"}`}>
                                      {t.limits[`why_${w}` as "why_position"]}
                                    </span>
                                  ))}
                                </div>
                              </td>
                              <td className="num">{q === "loading" ? t.limits.quoting : q ? (q.ok ? usd(q.out, locale, true) : t.desk.srcNone) : "·"}</td>
                              <td className="num">{q && q !== "loading" ? (q.ok ? `${usd(u - q.out, locale, true)} · ${pct((u - q.out) / u, locale, 2)}` : usd(u, locale, true)) : "·"}</td>
                              <td>
                                <a className="text-xs underline text-navy-700" href={jupLink(h.priceMint)} target="_blank" rel="noreferrer">
                                  {t.limits.open}
                                </a>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr>
                          <td className="px-3 py-3 border-t border-rule text-ink font-semibold">{t.limits.totalSell}</td>
                          <td className="px-3 py-3 border-t border-rule num text-ink font-semibold">{usd(totalSell, locale, true)}</td>
                          <td className="px-3 py-3 border-t border-rule" />
                          <td className="px-3 py-3 border-t border-rule text-ink-3 text-xs">{t.limits.totalCost}</td>
                          <td className="px-3 py-3 border-t border-rule num text-plim-600 font-semibold">{quoted.length ? usd(cost, locale, true) : "·"}</td>
                          <td className="px-3 py-3 border-t border-rule" />
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
                <div className="px-5 py-3 border-t border-rule/60 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-ink-3">{t.limits.paper}</p>
                  <Attribution />
                </div>
              </div>
            </div>
          </div>
          <Sign r={r} />
        </>
      )}
    </div>
  );
}
