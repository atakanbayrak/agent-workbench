"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { GithubPr } from "../lib/types";

/** Repos the user can access on GitHub (+ the project's origin repo as a suggestion). */
export function useGithubRepos(connected: boolean, projectPath: string) {
  const [repos, setRepos] = useState<{ fullName: string; private: boolean }[] | null>(null);
  const [suggested, setSuggested] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);
  useEffect(() => {
    if (!connected) return setRepos(null);
    // Only the newest request may update state (an older, slower one must not overwrite it).
    const seq = ++latest.current;
    const qs = projectPath ? `?project=${encodeURIComponent(projectPath)}` : "";
    fetch(`/api/github/repos${qs}`, { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (seq !== latest.current) return;
        if (!r.ok) return setError(d.error ?? "Repo'lar alınamadı.");
        setRepos(d.repos);
        setSuggested(d.suggested ?? null);
        setError(null);
      })
      .catch(() => setError("Sunucuya ulaşılamadı."));
  }, [connected, projectPath]);
  return { repos, suggested, reposError: error };
}

const REFRESH_MS = 60_000;

/** Open PRs of a repo; refreshes every minute while visible and on demand. */
export function useGithubPrs(connected: boolean, repo: string, mine: boolean) {
  const [prs, setPrs] = useState<GithubPr[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    if (!connected || !repo) return;
    const seq = ++latest.current;
    setLoading(true);
    try {
      const qs = new URLSearchParams({ repo, ...(mine ? { mine: "1" } : {}) });
      const r = await fetch(`/api/github/prs?${qs}`, { cache: "no-store" });
      const d = await r.json().catch(() => ({}));
      if (seq !== latest.current) return;
      if (r.ok) {
        setPrs(d.prs);
        setError(null);
      } else setError(d.error ?? "PR'lar alınamadı.");
    } catch {
      setError("Sunucuya ulaşılamadı.");
    } finally {
      setLoading(false);
    }
  }, [connected, repo, mine]);

  useEffect(() => {
    setPrs(null);
    void refresh();
    const id = window.setInterval(() => document.visibilityState === "visible" && void refresh(), REFRESH_MS);
    return () => window.clearInterval(id);
  }, [refresh]);

  return { prs, prsError: error, prsLoading: loading, refreshPrs: refresh };
}
