"use client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useI18n } from "./I18n";
import { useReport } from "@/lib/report-store";
import { useWallet } from "@/lib/wallet";
import { SAMPLES, short } from "@/lib/config";

const valid = (s: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);

export function WalletBar() {
  const { t } = useI18n();
  const { wallet, load, status } = useReport();
  const { publicKey } = useWallet();
  const router = useRouter();
  const path = usePathname();
  const [v, setV] = useState("");
  const [bad, setBad] = useState(false);
  useEffect(() => {
    if (wallet) setV(wallet);
  }, [wallet]);
  const go = (w: string) => {
    if (!valid(w)) return setBad(true);
    setBad(false);
    router.replace(`${path}?w=${w}`, { scroll: false });
    load(w);
  };
  return (
    <div className="card p-4 sm:p-5">
      <form
        className="flex flex-col sm:flex-row gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          go(v.trim());
        }}
      >
        <input
          className="form-input grow num"
          placeholder={t.desk.placeholder}
          value={v}
          onChange={(e) => setV(e.target.value)}
          spellCheck={false}
          aria-label={t.desk.placeholder}
        />
        <div className="flex gap-2">
          {publicKey && (
            <button type="button" className="btn btn-line" onClick={() => go(publicKey)}>
              {t.wallet.useMine}
            </button>
          )}
          <button className="btn btn-ink px-5" disabled={status === "loading"}>
            {t.desk.analyze}
          </button>
        </div>
      </form>
      {bad && <p className="text-sm text-plim-600 mt-2">{t.desk.errInvalid}</p>}
      <div className="flex flex-wrap gap-2 mt-3">
        {SAMPLES.map((s) => (
          <button
            key={s.id}
            onClick={() => go(s.address)}
            className={`text-xs rounded-full border px-3 py-1 transition ${wallet === s.address ? "border-plim-500 text-plim-700 bg-plim-50" : "border-rule text-ink-2 hover:border-rule-2 bg-paper/50"}`}
          >
            {t.home[`sample_${s.id}` as "sample_trader"]} <span className="num text-ink-3">{short(s.address, 4)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function LoadState() {
  const { t } = useI18n();
  const { status, error } = useReport();
  if (status === "loading")
    return (
      <div className="card p-8 flex items-start gap-4">
        <svg className="animate-spin shrink-0 mt-1" width="22" height="22" viewBox="0 0 32 32">
          <circle cx="16" cy="16" r="11" fill="none" stroke="#0b1f33" strokeWidth="3" opacity="0.2" />
          <path d="M16 5a11 11 0 0 1 11 11" fill="none" stroke="#cf3b2f" strokeWidth="3" />
        </svg>
        <div>
          <div className="text-ink font-medium">{t.desk.loading}</div>
          <p className="text-sm mt-1">{t.desk.loadingSteps}</p>
        </div>
      </div>
    );
  if (status === "error")
    return (
      <div className="card p-6 border-plim-500/40">
        <p className="text-plim-700">{error === "invalid_wallet" ? t.desk.errInvalid : error === "empty_wallet" ? t.desk.errEmpty : t.desk.errUpstream}</p>
      </div>
    );
  if (status === "idle") return <div className="card p-6 text-ink-3">{t.desk.empty}</div>;
  return null;
}
