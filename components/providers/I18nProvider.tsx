"use client";

import { createContext, useContext, useEffect, useMemo } from "react";
import { LOCALE_COOKIE, setActiveLocale, translate, type Locale, type TFunction } from "../../lib/i18n";
import { useSettings } from "./SettingsProvider";

const I18nContext = createContext<{ locale: Locale; t: TFunction } | null>(null);

/** Provides `t` for the current UI language and keeps the cookie / <html lang> / module locale in sync. */
export function I18nProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useSettings();
  const locale = settings.language;
  setActiveLocale(locale); // non-component code (hooks, helpers) translates with the same language

  useEffect(() => {
    document.documentElement.lang = locale;
    // The server reads the language from this cookie (API messages, first render).
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
  }, [locale]);

  const value = useMemo(() => ({ locale, t: ((key, params) => translate(locale, key, params)) as TFunction }), [locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** The translate function for the current language; re-renders on language change. */
export function useT(): TFunction {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useT must be used inside <I18nProvider>");
  return ctx.t;
}

export function useLocale(): Locale {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useLocale must be used inside <I18nProvider>");
  return ctx.locale;
}
