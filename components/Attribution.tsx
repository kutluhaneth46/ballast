"use client";
import { useI18n } from "./I18n";

/** CoinGecko attribution, shown wherever CoinGecko data appears (brand.coingecko.com attribution guide). */
export function Attribution({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  return (
    <a
      href="https://www.coingecko.com/en/api"
      target="_blank"
      rel="noreferrer"
      className={`inline-flex items-center gap-1.5 text-xs text-ink-3 hover:text-ink ${className}`}
    >
      <span>{t.attr.by}</span>
      <img src="/coingecko.svg" alt="" width={14} height={14} />
      <span className="font-semibold">{t.attr.cg}</span>
    </a>
  );
}
