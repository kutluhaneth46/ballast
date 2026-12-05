"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/I18n";
import { usd, num, when } from "@/lib/format";
import { parseMemo } from "@/lib/hash";
import { explorer, short } from "@/lib/config";

interface Snap {
  sig: string;
  slot: number;
  time: number | null;
  signer: string | null;
  memo: string;
}

export default function Snapshots() {
  const { t, locale } = useI18n();
  const [rows, setRows] = useState<Snap[] | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    fetch("/api/snapshots")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setRows)
      .catch(() => setErr(true));
  }, []);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="h2">{t.snaps.title}</h1>
        <p className="mt-1">{t.snaps.sub}</p>
      </div>
      <div className="card">
        {!rows && !err && <p className="p-5 text-ink-3">{t.snaps.loading}</p>}
        {err && <p className="p-5 text-plim-600">{t.desk.errUpstream}</p>}
        {rows && rows.length === 0 && <p className="p-5 text-ink-3">{t.snaps.none}</p>}
        {rows && rows.length > 0 && (
          <div className="overflow-x-auto">
            <table className="data w-full text-sm">
              <thead>
                <tr>
                  <th>{t.snaps.thWhen}</th>
                  <th>{t.snaps.thWallet}</th>
                  <th>{t.snaps.thSigner}</th>
                  <th>{t.snaps.thMark}</th>
                  <th>{t.snaps.thExit}</th>
                  <th>{t.snaps.thEs}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => {
                  const m = parseMemo(s.memo);
                  if (!m) return null;
                  return (
                    <tr key={s.sig} className="hover:bg-paper/50">
                      <td>{s.time ? when(s.time, locale) : num(s.slot, locale, 0)}</td>
                      <td className="num">{short(m.w, 5)}</td>
                      <td className="num">
                        {s.signer ? short(s.signer, 5) : "·"}
                        {s.signer === m.w && <span className="pill pill-sea ms-2">{t.snaps.owner}</span>}
                      </td>
                      <td className="num text-ink">{usd(m.mark, locale, true)}</td>
                      <td className="num">{usd(m.exit, locale, true)}</td>
                      <td className="num text-plim-600">{usd(m.es95, locale, true)}</td>
                      <td className="flex gap-3">
                        <Link className="text-navy-700 underline" href={`/snapshots/${s.sig}`}>
                          {t.snaps.detailT}
                        </Link>
                        <a className="text-ink-3 underline" href={explorer("tx", s.sig)} target="_blank" rel="noreferrer">
                          {t.snaps.tx}
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
