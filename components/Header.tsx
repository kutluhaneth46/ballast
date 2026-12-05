"use client";
import { useEffect, useRef, useState } from "react";
import { LANGS, NATIVE, type Lang } from "@/lib/i18n";
import { useWallet } from "@/lib/wallet";
import { short } from "@/lib/config";
import { useI18n } from "./I18n";

function LangSwitch() {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("click", h);
    return () => document.removeEventListener("click", h);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button className="btn btn-line gap-2" onClick={() => setOpen(!open)} aria-label={t.nav.language} aria-expanded={open}>
        <svg width="16" height="16" viewBox="0 0 16 16" className="fill-current text-ink-3">
          <path d="M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0Zm5.9 7h-2.5a12 12 0 0 0-1-4.6A6 6 0 0 1 13.9 7ZM8 2c.6.7 1.3 2.4 1.4 5H6.6C6.7 4.4 7.4 2.7 8 2ZM5.6 2.4A12 12 0 0 0 4.6 7H2.1a6 6 0 0 1 3.5-4.6ZM2.1 9h2.5a12 12 0 0 0 1 4.6A6 6 0 0 1 2.1 9ZM8 14c-.6-.7-1.3-2.4-1.4-5h2.8c-.1 2.6-.8 4.3-1.4 5Zm2.4-.4a12 12 0 0 0 1-4.6h2.5a6 6 0 0 1-3.5 4.6Z" />
        </svg>
        <span className="hidden sm:inline">{NATIVE[lang]}</span>
      </button>
      {open && (
        <ul className="absolute end-0 mt-2 w-44 card py-1.5 z-50">
          {LANGS.map((l: Lang) => (
            <li key={l}>
              <button
                className={`w-full text-start px-3 py-1.5 text-sm hover:bg-paper ${l === lang ? "text-plim-600 font-semibold" : "text-ink"}`}
                onClick={() => {
                  setLang(l);
                  setOpen(false);
                }}
              >
                {NATIVE[l]}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function WalletButton() {
  const { t } = useI18n();
  const { wallets, ready, publicKey, connect, disconnect, walletName } = useWallet();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState(false);
  if (publicKey)
    return (
      <button className="btn btn-line gap-2" onClick={() => disconnect()} title={t.wallet.disconnect}>
        <span className="w-2 h-2 rounded-full bg-sea-500" />
        <span className="num">{short(publicKey)}</span>
        <span className="hidden md:inline text-ink-3">{walletName}</span>
      </button>
    );
  return (
    <div className="relative">
      <button className="btn btn-ink" onClick={() => setOpen(!open)} disabled={!ready}>
        {t.wallet.connect}
      </button>
      {open && (
        <div className="absolute end-0 mt-2 w-64 card p-2 z-50">
          {wallets.length === 0 && <p className="text-sm p-2">{t.wallet.none}</p>}
          {wallets.map((w) => (
            <button
              key={w.name}
              className="w-full text-start px-3 py-2 rounded-lg hover:bg-paper text-sm text-ink flex items-center gap-2"
              onClick={async () => {
                setErr(false);
                try {
                  await connect(w.name);
                  setOpen(false);
                } catch {
                  setErr(true);
                }
              }}
            >
              <span>{w.icon}</span>
              {w.name}
            </button>
          ))}
          {err && <p className="text-xs text-plim-600 p-2">{t.limits.signFail}</p>}
        </div>
      )}
    </div>
  );
}

export function Header({ setOpen }: { setOpen: (b: boolean) => void }) {
  return (
    <header className="sticky top-0 z-30 before:absolute before:inset-0 before:backdrop-blur-md before:bg-paper/85 before:-z-10">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 border-b border-rule">
          <button className="text-ink-3 hover:text-ink lg:hidden" onClick={(e) => (e.stopPropagation(), setOpen(true))} aria-label="Menu">
            <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
              <rect x="4" y="5" width="16" height="2" />
              <rect x="4" y="11" width="16" height="2" />
              <rect x="4" y="17" width="16" height="2" />
            </svg>
          </button>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-2">
            <LangSwitch />
            <WalletButton />
          </div>
        </div>
      </div>
    </header>
  );
}
