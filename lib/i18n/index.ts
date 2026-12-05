import en, { type Dict } from "./en";
import tr from "./tr";
import es from "./es";
import fr from "./fr";
import ru from "./ru";
import zh from "./zh";
import ar from "./ar";
import az from "./az";

export type { Dict };
export const LANGS = ["en", "tr", "es", "fr", "ru", "zh", "ar", "az"] as const;
export type Lang = (typeof LANGS)[number];
export const NATIVE: Record<Lang, string> = {
  en: "English",
  tr: "Türkçe",
  es: "Español",
  fr: "Français",
  ru: "Русский",
  zh: "中文",
  ar: "العربية",
  az: "Azərbaycanca",
};
export const LOCALE: Record<Lang, string> = { en: "en-US", tr: "tr-TR", es: "es-ES", fr: "fr-FR", ru: "ru-RU", zh: "zh-CN", ar: "ar", az: "az-Latn-AZ" };
export const DICTS: Record<Lang, Dict> = { en, tr, es, fr, ru, zh, ar, az };

/** Replaces {name} placeholders. */
export function fill(s: string, v: Record<string, string | number>): string {
  return s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
}
