"use client";

import { useCallback } from "react";
import { DEFAULT_SETTINGS, normalizeSettings } from "../lib/settings";
import type { AppSettings } from "../lib/types";
import { usePersistentState } from "./usePersistentState";

/** User preferences (Settings modal), persisted in the browser. */
export function useSettings() {
  const [stored, setStored] = usePersistentState<AppSettings>("aw.settings", DEFAULT_SETTINGS);
  const settings = normalizeSettings(stored);

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => setStored((prev) => ({ ...normalizeSettings(prev), ...patch })),
    [setStored],
  );

  return { settings, updateSettings };
}
