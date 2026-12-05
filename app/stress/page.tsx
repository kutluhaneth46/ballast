"use client";
import { useMemo } from "react";
import type { ChartConfiguration } from "chart.js";
import { useI18n } from "@/components/I18n";
import { useReport, useWalletParam } from "@/lib/report-store";
import { WalletBar, LoadState } from "@/components/WalletBar";
import { Attribution } from "@/components/Attribution";
import { ChartCanvas, C } from "@/components/Chart";
import { usd, pct, day } from "@/lib/format";
import { fill } from "@/lib/i18n";
import type { Report, StressRow } from "@/lib/types";

function PathChart({ r }: { r: Report }) {
  const { locale } = useI18n();
  const config = useMemo<ChartConfiguration>(() => {
    let eq = r.portfolio.mark;
    const path = [eq, ...r.portfolio.series.map((x) => (eq = eq * (1 + x)))];
    const labels = ["", ...r.days.map((d) => day(d, locale))];
    const worst = r.days.indexOf(r.portfolio.worstDay.t) + 1;
    return {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            data: path,
            borderColor: C.navy,
            borderWidth: 2,
            fill: true,
            backgroundColor: "rgba(11,31,51,0.06)",
            pointRadius: path.map((_, i) => (i === worst ? 5 : 0)),
            pointBackgroundColor: C.red,
            tension: 0.15,
          },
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
  return <ChartCanvas config={config} height={300} />;
}

function Scenario({ s, r }: { s: StressRow; r: Report }) {
  const { t, locale } = useI18n();
  const title = t.stress[s.id];
  const body =
    s.id === "worst_day"
      ? fill(t.stress.worst_dayB, { day: day(Number(s.detail.day), locale), sol: pct(Number(s.detail.solMove), locale) })
      : s.id === "sol_shock"
        ? t.stress.sol_shockB
        : s.id === "every_worst"
          ? t.stress.every_worstB
          : fill(t.stress.droughtB, { now: usd(Number(s.detail.exitNow), locale, true), dr: usd(Number(s.detail.exitDrought), locale, true) });
  const sev = Math.min(1, s.lossPct / 0.5);
  return (
    <div className="card p-5 flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <h2 className="card-title">{title}</h2>
        <span className="pill pill-red num">{pct(s.lossPct, locale)}</span>
      </div>
      <div className="num text-3xl font-semibold text-plim-600 mt-3">{usd(-s.loss, locale, true)}</div>
      <div className="mt-3 h-2 rounded bg-paper-2">
        <div className="h-2 rounded bg-plim-500" style={{ width: `${Math.max(2, sev * 100)}%` }} />
      </div>
      <p className="text-sm mt-4 leading-relaxed">{body}</p>
      <p className="text-xs text-ink-3 mt-auto pt-3">{usd(r.portfolio.mark, locale, true)}</p>
    </div>
  );
}

export default function Stress() {
  const { t, locale } = useI18n();
  useWalletParam();
  const { report: r, status } = useReport();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="h2">{t.stress.title}</h1>
        <p className="mt-1">{t.stress.sub}</p>
      </div>
      <WalletBar />
      <LoadState />
      {r && status === "ready" && (
        <>
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {r.stress.map((s) => (
              <Scenario key={s.id} s={s} r={r} />
            ))}
          </div>
          <div className="grid xl:grid-cols-[1.4fr_1fr] gap-6">
            <div className="card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">{t.stress.pathT}</h2>
                  <p className="text-sm mt-0.5">{fill(t.stress.pathB, { dd: pct(r.portfolio.maxDrawdown, locale) })}</p>
                </div>
                <Attribution />
              </div>
              <div className="p-4 chartpaper rounded-b-xl">
                <PathChart r={r} />
              </div>
            </div>
            <div className="card">
              <div className="card-head">
                <h2 className="card-title">{t.stress.betaT}</h2>
              </div>
              <div className="max-h-[360px] overflow-auto">
                <table className="data w-full text-sm">
                  <thead>
                    <tr>
                      <th>{t.desk.thToken}</th>
                      <th>{t.desk.thBeta}</th>
                      <th>{t.stress.thMove}</th>
                      <th>{t.stress.thLoss}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...r.holdings]
                      .map((h) => ({ h, mv: Math.max(-1, h.beta * r.assumptions.solShock) }))
                      .sort((a, b) => a.mv * a.h.mark - b.mv * b.h.mark)
                      .map(({ h, mv }) => (
                        <tr key={h.key}>
                          <td className="text-ink font-medium">{h.symbol}</td>
                          <td className="num">{h.beta.toFixed(2)}</td>
                          <td className={`num ${mv < 0 ? "text-plim-600" : "text-sea-700"}`}>{pct(mv, locale)}</td>
                          <td className="num">{usd(mv * h.mark, locale, true)}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          <p className="text-xs text-ink-3">{t.desk.ours}</p>
        </>
      )}
    </div>
  );
}
