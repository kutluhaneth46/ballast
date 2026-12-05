export function usd(v: number, locale: string, compact = false): string {
  if (!Number.isFinite(v)) return "n/a";
  const abs = Math.abs(v);
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "USD",
    notation: compact && abs >= 100_000 ? "compact" : "standard",
    maximumFractionDigits: compact && abs >= 100_000 ? 2 : abs < 1 ? 4 : abs < 100 ? 2 : 0,
  }).format(v);
}
export function pct(v: number, locale: string, digits = 1): string {
  if (!Number.isFinite(v)) return "n/a";
  return new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: digits, minimumFractionDigits: digits }).format(v);
}
/** Plain number. With `digits` the precision is fixed; without it, small token balances keep more decimals. */
export function num(v: number, locale: string, digits?: number): string {
  if (!Number.isFinite(v)) return "n/a";
  const abs = Math.abs(v);
  if (digits !== undefined)
    return new Intl.NumberFormat(locale, { notation: abs >= 1e6 ? "compact" : "standard", maximumFractionDigits: digits, minimumFractionDigits: abs >= 1e6 ? 0 : digits }).format(v);
  return new Intl.NumberFormat(locale, {
    notation: abs >= 1e6 ? "compact" : "standard",
    maximumFractionDigits: abs >= 1e6 ? 2 : abs < 1 ? 6 : 2,
  }).format(v);
}
export function day(t: number, locale: string): string {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(t * 1000));
}
export function when(iso: string | number, locale: string): string {
  const d = typeof iso === "number" ? new Date(iso * 1000) : new Date(iso);
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(d);
}
