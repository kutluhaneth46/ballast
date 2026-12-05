"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { ChartConfiguration } from "chart.js";
import { useI18n } from "@/components/I18n";
import { useReport, useWalletParam } from "@/lib/report-store";
import { WalletBar, LoadState } from "@/components/WalletBar";
import { Attribution } from "@/components/Attribution";
import { ChartCanvas, C } from "@/components/Chart";
import { usd, pct, num, when, day } from "@/lib/format";
import { fill } from "@/lib/i18n";
import { solscan, short } from "@/lib/config";
import { Kpi } from "@/components/Kpi";
import { downloadReport } from "@/lib/download";
import type { Holding, Report } from "@/lib/types";

function Flags({ h }: { h: Holding }) {
  const { t, locale } = useI18n();
  const out: [string, string][] = [];
  if (h.stable) out.push(["pill-navy", t.desk.fStable]);
  if (h.info?.mintAuthority) out.push(["pill-red", t.desk.fMint]);
  if (h.info?.freezeAuthority) out.push(["pill-brass", t.desk.fFreeze]);
  if (h.info?.top10 != null && h.info.top10 >= 50 && !h.stable) out.push(["pill-brass", fill(t.desk.fTop10, { p: num(h.info.top10, locale, 0) })]);
  if (h.stale >= 7) out.push(["pill-red", fill(t.desk.fStale, { d: h.stale })]);
  if (h.proxied > 0) out.push(["pill-navy", fill(t.desk.fYoung, { d: h.proxied })]);
  if (h.onchain.status === "match") out.push(["pill-sea", t.desk.fChainOk]);
  if (h.onchain.status === "mismatch") out.push(["pill-red", t.desk.fChainBad]);
  return (
    <div className="flex flex-wrap gap-1 max-w-[340px] whitespace-normal">
      {out.map(([c, s]) => (
        <span key={s} className={`pill ${c}`}>
          {s}
        </span>
      ))}
    </div>
  );
}

type SortKey = "mark" | "haircut" | "days" | "vol" | "share";

function Holdings({ r }: { r: Report }) {
  const { t, locale } = useI18n();
  const [sort, setSort] = useState<SortKey>("mark");
  const rows = useMemo(() => {
    const v = (h: Holding) =>
      sort === "mark" ? h.mark : sort === "haircut" ? 1 - h.exit / h.mark : sort === "days" ? (h.daysToExit ?? (h.stable ? -1 : 1e9)) : sort === "vol" ? h.volDaily : h.esContrib;
    return [...r.holdings].sort((a, b) => v(b) - v(a));
  }, [r, sort]);
  const Th = ({ k, children }: { k?: SortKey; children: React.ReactNode }) => (
    <th>
      {k ? (
        <button className={`uppercase ${sort === k ? "text-plim-600" : ""}`} onClick={() => setSort(k)}>
          {children} {sort === k ? "↓" : ""}
        </button>
      ) : (
        children
      )}
    </th>
  );
  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2 className="card-title">{t.desk.holdT}</h2>
          <p className="text-sm mt-0.5">{t.desk.holdB}</p>
        </div>
        <Attribution />
      </div>
      <div className="overflow-x-auto">
        <table className="data w-full text-sm">
          <thead>
            <tr>
              <Th>{t.desk.thToken}</Th>
              <Th>{t.desk.thBalance}</Th>
              <Th k="mark">{t.desk.thMark}</Th>
              <Th>{t.desk.thExit}</Th>
              <Th k="haircut">{t.desk.thHaircut}</Th>
              <Th k="days">{t.desk.thDays}</Th>
              <Th k="vol">{t.desk.thVol}</Th>
              <Th>{t.desk.thBeta}</Th>
              <Th k="share">{t.desk.thShare}</Th>
              <Th>{t.desk.thFlags}</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((h) => {
              const hc = 1 - h.exit / h.mark;
              return (
                <tr key={h.key} className="hover:bg-paper/50 align-top">
                  <td>
                    <a href={`https://www.coingecko.com/en/search?query=${h.priceMint}`} target="_blank" rel="noreferrer" className="flex items-center gap-2.5">
                      {h.logo ? <img src={h.logo} alt="" width={24} height={24} className="rounded-full bg-paper" /> : <span className="w-6 h-6 rounded-full bg-paper-2" />}
                      <span>
                        <span className="block text-ink font-medium">{h.symbol}</span>
                        <span className="block text-[11px] text-ink-3 num">{short(h.priceMint, 4)}</span>
                      </span>
                    </a>
                  </td>
                  <td className="num">{num(h.balance, locale)}</td>
                  <td className="num text-ink">
                    {usd(h.mark, locale, true)}
                    <span className="block text-[11px] text-ink-3">{pct(h.weight, locale)}</span>
                  </td>
                  <td className="num">
                    <span className={h.exitSource === "none" ? "text-plim-600" : "text-ink"}>{usd(h.exit, locale, true)}</span>
                    <span className="block text-[11px] text-ink-3">
                      {h.exitSource === "jupiter" ? t.desk.srcJup : h.exitSource === "model" ? t.desk.srcModel : t.desk.srcNone}
                      {h.jup.fraction != null && h.jup.fraction > 0 && h.jup.fraction < 1 ? ` · ${fill(t.desk.partial, { p: Math.round(h.jup.fraction * 100) })}` : ""}
                      {h.jup.route.length ? ` · ${h.jup.route.slice(0, 2).join(", ")}` : ""}
                    </span>
                    <span className="block text-[11px] text-ink-3">
                      {t.desk.srcModel}: {usd(h.modelOut, locale, true)}
                    </span>
                  </td>
                  <td className={`num ${hc > 0.1 ? "text-plim-600 font-semibold" : hc < -0.001 ? "text-sea-700" : ""}`}>
                    {pct(hc, locale, Math.abs(hc) < 0.01 ? 2 : 1)}
                    {hc < -0.001 && <span className="block text-[11px] text-ink-3">{t.desk.aboveMark}</span>}
                  </td>
                  <td className="num">{h.stable ? "·" : h.daysToExit == null ? t.desk.never : num(h.daysToExit, locale, 2)}</td>
                  <td className="num">{pct(h.volDaily, locale, h.volDaily < 0.01 ? 2 : 1)}</td>
                  <td className="num">{h.stable ? "·" : num(h.beta, locale, 2)}</td>
                  <td className="num">
                    {usd(h.esContrib, locale, true)}
                    <div className="mt-1 h-1.5 w-20 bg-paper-2 rounded">
                      <div className="h-1.5 rounded bg-plim-500" style={{ width: `${Math.max(0, Math.min(100, (h.esContrib / r.portfolio.es95) * 100))}%` }} />
                    </div>
                  </td>
                  <td>
                    <Flags h={h} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PnlChart({ r }: { r: Report }) {
  const { locale } = useI18n();
  const config = useMemo<ChartConfiguration>(() => {
    const mark = r.portfolio.mark;
    const vals = r.portfolio.series.map((x) => x * mark);
    const labels = r.days.map((d) => day(d, locale));
    return {
      type: "bar",
      data: {
        labels,
        datasets: [
          { type: "bar", data: vals, backgroundColor: vals.map((v) => (v < 0 ? C.redSoft : C.seaSoft)), borderRadius: 2, barPercentage: 0.9, categoryPercentage: 1 },
          { type: "line", data: vals.map(() => -r.portfolio.var95), borderColor: C.red, borderWidth: 1.5, borderDash: [5, 4], pointRadius: 0 },
          { type: "line", data: vals.map(() => -r.portfolio.es95), borderColor: C.navy, borderWidth: 1.5, pointRadius: 0 },
        ],
      },
      options: {
        maintainAspectRatio: false,
        animation: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => usd(Number(c.raw), locale, true) } } },
        scales: {
          x: { grid: { display: false }, ticks: { maxTicksLimit: 6, maxRotation: 0 } },
          y: { grid: { color: C.grid }, ticks: { callback: (v) => usd(Number(v), locale, true) } },
        },
      },
    };
  }, [r, locale]);
  return <ChartCanvas config={config} height={280} />;
}

function LeakChart({ r }: { r: Report }) {
  const { locale } = useI18n();
  const config = useMemo<ChartConfiguration>(() => {
    const rows = [...r.holdings]
      .map((h) => ({ s: h.symbol, gap: h.mark - h.exit, mark: h.mark, exit: h.exit }))
      .filter((x) => x.gap > 0)
      .sort((a, b) => b.gap - a.gap)
      .slice(0, 10);
    return {
      type: "bar",
      data: {
        labels: rows.map((x) => x.s),
        datasets: [
          { label: "exit", data: rows.map((x) => x.exit), backgroundColor: C.navy, borderRadius: 2, stack: "a" },
          { label: "gap", data: rows.map((x) => x.gap), backgroundColor: C.red, borderRadius: 2, stack: "a" },
        ],
      },
      options: {
        indexAxis: "y",
        maintainAspectRatio: false,
        animation: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => usd(Number(c.raw), locale, true) } } },
        scales: {
          x: { stacked: true, grid: { color: C.grid }, ticks: { callback: (v) => usd(Number(v), locale, true), maxTicksLimit: 5 } },
          y: { stacked: true, grid: { display: false } },
        },
      },
    };
  }, [r, locale]);
  return <ChartCanvas config={config} height={280} />;
}

function Quality({ r }: { r: Report }) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const fresh = r.sources.filter((s) => !s.cached).length;
  return (
    <div className="card">
      <div className="card-head">
        <h2 className="card-title">{t.desk.qualityT}</h2>
        <button className="btn-sm btn btn-line" onClick={() => setOpen(!open)}>
          {open ? t.desk.hideSources : t.desk.showSources}
        </button>
      </div>
      <div className="p-5 space-y-2 text-sm">
        <p>{fill(t.desk.coverage, { a: r.coverage.analyzed, l: r.coverage.listed, p: num((r.coverage.valueAnalyzed / r.coverage.valueListed) * 100, locale, 1) })}</p>
        <p>{r.onchainSlot ? fill(t.desk.slot, { s: r.onchainSlot.toLocaleString(locale) }) : t.desk.slotNone}</p>
        <p>{fill(t.desk.calls, { n: r.sources.length })}</p>
        <p className="text-ink-3">
          {t.desk.generated}: {when(r.generatedAt, locale)} · <span className="num">{fresh}</span>
        </p>
        <p className="text-xs text-ink-3 pt-2 border-t border-rule/60">{t.desk.ours}</p>
      </div>
      {open && (
        <div className="max-h-80 overflow-auto border-t border-rule/60">
          <table className="data w-full text-xs">
            <tbody>
              {r.sources.map((s, i) => (
                <tr key={i}>
                  <td className="text-ink">{s.label}</td>
                  <td className="num text-ink-3 max-w-[340px] truncate">{s.path.replace(/\/onchain\/wallets\/[^/]+/, "/onchain/wallets/{wallet}")}</td>
                  <td className="num">{s.requestId ?? "·"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function Desk() {
  const { t, locale } = useI18n();
  useWalletParam();
  const { report: r, status } = useReport();
  const p = r?.portfolio;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="h2">{t.desk.title}</h1>
        <p className="mt-1">{t.desk.sub}</p>
      </div>
      <WalletBar />
      <LoadState />
      {r && p && status === "ready" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <a className="num text-sm text-ink-3 hover:text-ink" href={solscan(r.wallet)} target="_blank" rel="noreferrer">
              {r.wallet}
            </a>
            <div className="flex gap-2">
              <button className="btn btn-line" onClick={() => downloadReport(r)}>
                {t.desk.download}
              </button>
              <Link className="btn btn-line" href={`/stress?w=${r.wallet}`}>
                {t.desk.nextStress}
              </Link>
              <Link className="btn btn-ink" href={`/limits?w=${r.wallet}`}>
                {t.desk.nextLimits}
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <Kpi label={t.desk.kMark} value={usd(p.mark, locale, true)} help={t.desk.kMarkH} />
            <Kpi label={t.desk.kExit} value={usd(p.exit, locale, true)} help={t.desk.kExitH} sub={`${t.desk.srcModel}: ${usd(p.exitModel, locale, true)}`} />
            <Kpi label={t.desk.kHaircut} value={pct(p.haircut, locale)} tone={p.haircut > 0.05 ? "red" : undefined} sub={usd(p.mark - p.exit, locale, true)} help={t.desk.kHaircutH} />
            <Kpi label={t.desk.kVar} value={usd(p.var95, locale, true)} sub={`${pct(p.var95 / p.mark, locale)} ${t.desk.ofMark} · 99%: ${usd(p.var99, locale, true)}`} help={t.desk.kVarH} />
            <Kpi label={t.desk.kEs} value={usd(p.es95, locale, true)} tone="red" sub={`${pct(p.es95 / p.mark, locale)} ${t.desk.ofMark}`} help={t.desk.kEsH} />
            <Kpi label={t.desk.kLvar} value={usd(p.lvar95, locale, true)} sub={`${pct(p.lvar95 / p.mark, locale)} ${t.desk.ofMark}`} help={t.desk.kLvarH} />
            <Kpi
              label={t.desk.kDays}
              value={p.daysToExit90 == null ? t.desk.never : `${num(p.daysToExit90, locale, 2)} ${t.desk.days}`}
              tone={p.daysToExit90 == null || p.daysToExit90 > 3 ? "red" : "sea"}
              help={t.desk.kDaysH}
            />
            <Kpi label={t.desk.kEff} value={num(p.effN, locale, 1)} sub={`${p.top.symbol} ${pct(p.top.weight, locale)}`} help={t.desk.kEffH} />
          </div>
          <div className="grid xl:grid-cols-2 gap-6">
            <div className="card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">{t.desk.pnlT}</h2>
                  <p className="text-sm mt-0.5">{t.desk.pnlB}</p>
                </div>
              </div>
              <div className="p-4 chartpaper rounded-b-xl">
                <PnlChart r={r} />
              </div>
            </div>
            <div className="card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">{t.desk.leakT}</h2>
                  <p className="text-sm mt-0.5">{t.desk.leakB}</p>
                </div>
              </div>
              <div className="p-4 chartpaper rounded-b-xl">
                <LeakChart r={r} />
              </div>
            </div>
          </div>
          <Holdings r={r} />
          <Quality r={r} />
        </>
      )}
    </div>
  );
}
