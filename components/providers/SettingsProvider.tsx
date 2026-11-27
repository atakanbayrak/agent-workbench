"use client";

import { createContext, useCallback, useContext, useMemo } from "react";
import { usePersistentState } from "../../hooks/usePersistentState";
import type { Locale } from "../../lib/i18n";
import { DEFAULT_SETTINGS, normalizeSettings } from "../../lib/settings";
import type { AppSettings } from "../../lib/types";

interface SettingsContextValue {
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

/** One shared copy of the user's settings (persisted), for the whole app. */
export function SettingsProvider({ initialLanguage, children }: { initialLanguage: Locale; children: React.ReactNode }) {
  const [stored, setStored] = usePersistentState<AppSettings>("aw.settings", { ...DEFAULT_SETTINGS, language: initialLanguage });
  const settings = useMemo(() => normalizeSettings(stored, initialLanguage), [stored, initialLanguage]);
  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => setStored((prev) => ({ ...normalizeSettings(prev, initialLanguage), ...patch })),
    [setStored, initialLanguage],
  );
  const value = useMemo(() => ({ settings, updateSettings }), [settings, updateSettings]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside <SettingsProvider>");
  return ctx;
}
