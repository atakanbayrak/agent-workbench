"use client";

import { useCallback, useEffect, useState } from "react";
import { t } from "../../../lib/i18n";

export interface DirEntry {
  name: string;
  path: string;
  isGitRepo: boolean;
}
export interface DirListing {
  path: string;
  parent: string | null;
  home: string;
  isGitRepo: boolean;
  entries: DirEntry[];
  truncated: boolean;
}

/** Browses local folders through /api/local/dirs. */
export function useDirectoryListing(start: string | undefined) {
  const [listing, setListing] = useState<DirListing | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showHidden, setShowHidden] = useState(false);

  const go = useCallback(
    async (dir?: string) => {
      setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams();
        if (dir) qs.set("path", dir);
        if (showHidden) qs.set("hidden", "1");
        const res = await fetch(`/api/local/dirs?${qs}`, { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) setError(data.error ?? t("folder.readError"));
        else setListing(data as DirListing);
      } catch {
        setError(t("common.serverUnreachable"));
      } finally {
        setLoading(false);
      }
    },
    [showHidden],
  );

  // First load (and reload when "show hidden" toggles) at the current folder.
  const current = listing?.path ?? start;
  useEffect(() => {
    void go(current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showHidden]);

  return { listing, error, loading, go, showHidden, setShowHidden };
}
