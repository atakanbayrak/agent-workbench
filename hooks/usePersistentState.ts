"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * useState that is mirrored to localStorage.
 *
 * Temporary persistence until the SQLite DB lands (development step 3).
 * The first render always uses `initial` so server and client markup match;
 * the stored value is loaded right after mount.
 */
export function usePersistentState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  // State (not a ref) so the save effect only runs on renders *after* the
  // stored value has been applied — otherwise the initial value overwrites it.
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) setValue(JSON.parse(raw) as T);
    } catch {
      // storage unavailable or corrupt — keep the initial value
    }
    setHydrated(true);
  }, [key]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore quota / privacy-mode errors
    }
  }, [key, value, hydrated]);

  const set = useCallback((next: T | ((prev: T) => T)) => setValue(next), []);
  return [value, set] as const;
}
