"use client";

import { MotifProvider } from "@motif-ui/react";
import type { Locale } from "../../lib/i18n";
import { I18nProvider, useLocale } from "./I18nProvider";
import { SettingsProvider } from "./SettingsProvider";

/**
 * App-wide providers: settings (persisted) → i18n (UI language) → Motif UI.
 * Motif: icons by name are Material Symbols ligatures (font loaded in app/layout.tsx); compact
 * defaults for the dense layout; modals are closable (outside click, Escape, ×); its own texts
 * follow the UI language (Motif ships "tr" and "en").
 */
function MotifWithLocale({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  return (
    <MotifProvider
      locale={locale}
      baseIconClass="material-symbols-outlined"
      componentDefaults={{
        Button: { size: "sm" },
        IconButton: { size: "sm" },
        InputText: { size: "sm" },
        Textarea: { size: "sm" },
        Chip: { size: "xs" },
        Link: { size: "sm" },
        Modal: { closable: true },
      }}
    >
      {children}
    </MotifProvider>
  );
}

export default function AppProviders({ initialLanguage, children }: { initialLanguage: Locale; children: React.ReactNode }) {
  return (
    <SettingsProvider initialLanguage={initialLanguage}>
      <I18nProvider>
        <MotifWithLocale>{children}</MotifWithLocale>
      </I18nProvider>
    </SettingsProvider>
  );
}
