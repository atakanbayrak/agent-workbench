// Translations: locales/<lang>.json maps (tr.json is the source of truth for keys).
// Works on client and server. Components use `useT()` (re-renders on language change);
// non-component client code uses the module-level `t()`; server code uses `serverT(req)`.

import en from "../locales/en.json";
import tr from "../locales/tr.json";

export const LOCALES = ["tr", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "tr";
export const LOCALE_COOKIE = "aw-lang";
export const LOCALE_NAMES: Record<Locale, string> = { tr: "Türkçe", en: "English" };

type Paths<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Paths<T[K], `${P}${K}.`>;
}[keyof T & string];

/** Every translation key, e.g. "center.run" — a typo is a type error. */
export type TKey = Paths<typeof tr>;
export type TParams = Record<string, string | number | undefined>;
export type TFunction = (key: TKey, params?: TParams) => string;

const DICTS: Record<Locale, unknown> = { tr, en };

export const isLocale = (v: unknown): v is Locale => typeof v === "string" && (LOCALES as readonly string[]).includes(v);

function lookup(dict: unknown, key: string): string | undefined {
  let node: unknown = dict;
  for (const part of key.split(".")) {
    if (!node || typeof node !== "object") return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === "string" ? node : undefined;
}

/** Translates `key` (falls back to Turkish, then the key itself) and fills `{name}` placeholders. */
export function translate(locale: Locale, key: TKey, params?: TParams): string {
  const template = lookup(DICTS[locale], key) ?? lookup(DICTS.tr, key) ?? key;
  return params ? template.replace(/\{(\w+)\}/g, (m, name) => (params[name] === undefined ? m : String(params[name]))) : template;
}

// --- module-level locale for non-component client code (hooks, lib helpers) ---
let active: Locale = DEFAULT_LOCALE;
export const setActiveLocale = (l: Locale) => {
  active = l;
};
export const t: TFunction = (key, params) => translate(active, key, params);

/** Parses the language cookie from a Cookie header. */
export function localeFromCookieHeader(cookie: string | null | undefined): Locale {
  const m = /(?:^|;\s*)aw-lang=([a-z]{2})/.exec(cookie ?? "");
  return m && isLocale(m[1]) ? m[1] : DEFAULT_LOCALE;
}
