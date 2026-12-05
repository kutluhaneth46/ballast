"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { useI18n } from "@/components/I18n";
import { Kpi } from "@/components/Kpi";
import { usd, num, when } from "@/lib/format";
import { parseMemo, reportHash } from "@/lib/hash";
import { explorer } from "@/lib/config";
import type { Report } from "@/lib/types";

interface Snap {
  sig: string;
  slot: number;
  time: number | null;
  signer: string | null;
  memo: string;
}

export default function SnapshotDetail({ params }: { params: Promise<{ sig: string }> }) {
  const { sig } = use(params);
  const { t, locale } = useI18n();
  const [s, setS] = useState<Snap | null>(null);
  const [err, setErr] = useState(false);
  const [verdict, setVerdict] = useState<null | boolean>(null);
  useEffect(() => {
    fetch(`/api/snapshots?sig=${sig}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setS)
      .catch(() => setErr(true));
  }, [sig]);
  const m = s ? parseMemo(s.memo) : null;
  const check = async (f: File) => {
    try {
      const r = JSON.parse(await f.text()) as Report;
      const h = await reportHash(r);
      setVerdict(!!m && h.slice(0, 32) === m.h && r.wallet === m.w);
    } catch {
      setVerdict(false);
    }
  };
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="h2">{t.snaps.detailT}</h1>
        <Link className="btn btn-line" href="/snapshots">
          {t.snaps.back}
        </Link>
      </div>
      {!s && !err && <div className="card p-5 text-ink-3">{t.snaps.loading}</div>}
      {err && <div className="card p-5 text-plim-600">{t.desk.errUpstream}</div>}
      {s && m && (
        <>
          <div className="card p-5 space-y-2 text-sm">
            <div>
              <span className="text-ink-3">{t.snaps.thWallet}: </span>
              <a className="num text-ink underline" href={`/desk?w=${m.w}`}>
                {m.w}
              </a>
            </div>
            <div>
              <span className="text-ink-3">{t.snaps.thSigner}: </span>
              <span className="num text-ink">{s.signer}</span>
              {s.signer === m.w && <span className="pill pill-sea ms-2">{t.snaps.owner}</span>}
            </div>
            <div>
              <span className="text-ink-3">{t.snaps.thWhen}: </span>
              {when(m.t, locale)}
            </div>
            <div>
              <span className="text-ink-3">{t.snaps.tx}: </span>
              <a className="num underline text-navy-700 break-all" href={explorer("tx", s.sig)} target="_blank" rel="noreferrer">
                {s.sig}
              </a>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <Kpi label={t.desk.kMark} value={usd(m.mark, locale, true)} help={t.desk.kMarkH} />
            <Kpi label={t.desk.kExit} value={usd(m.exit, locale, true)} help={t.desk.kExitH} />
            <Kpi label={t.desk.kEs} value={usd(m.es95, locale, true)} tone="red" help={t.desk.kEsH} />
            <Kpi label={t.desk.kEff} value={num(m.eff, locale, 2)} help={t.desk.kEffH} />
          </div>
          <div className="card">
            <div className="card-head">
              <h2 className="card-title">{t.snaps.memo}</h2>
            </div>
            <pre className="p-5 text-xs num whitespace-pre-wrap break-all text-ink">{s.memo}</pre>
          </div>
          <div className="card p-5">
            <h2 className="card-title">{t.snaps.verifyT}</h2>
            <p className="text-sm mt-1">{t.snaps.verifyB}</p>
            <label className="btn btn-ink mt-4">
              {t.snaps.pick}
              <input type="file" accept="application/json,.json" className="hidden" onChange={(e) => e.target.files?.[0] && check(e.target.files[0])} />
            </label>
            {verdict !== null && <p className={`mt-3 font-medium ${verdict ? "text-sea-700" : "text-plim-600"}`}>{verdict ? t.snaps.match : t.snaps.nomatch}</p>}
          </div>
        </>
      )}
    </div>
  );
}
