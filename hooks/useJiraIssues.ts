"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Issue } from "../lib/types";

const REFRESH_MS = 2 * 60_000;

/** Issues assigned to the user from Jira (GET /api/jira/issues). Refreshes on focus and every 2 minutes. */
export function useJiraIssues(connected: boolean, project: string) {
  const [issues, setIssues] = useState<Issue[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const lastLoad = useRef(0);

  const refresh = useCallback(async () => {
    if (!connected) return;
    setLoading(true);
    lastLoad.current = Date.now();
    try {
      const qs = new URLSearchParams(project ? { project } : {});
      const res = await fetch(`/api/jira/issues?${qs}`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setIssues(data.issues as Issue[]);
        setError(null);
      } else setError(data.error ?? "Jira işleri alınamadı.");
    } catch {
      setError("Sunucuya ulaşılamadı.");
    } finally {
      setLoading(false);
    }
  }, [connected, project]);

  useEffect(() => {
    if (!connected) {
      setIssues(null);
      setError(null);
      return;
    }
    void refresh();
    const onFocus = () => Date.now() - lastLoad.current > 30_000 && void refresh();
    window.addEventListener("focus", onFocus);
    const id = window.setInterval(() => document.visibilityState === "visible" && void refresh(), REFRESH_MS);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.clearInterval(id);
    };
  }, [connected, refresh]);

  return { jiraIssues: issues, jiraError: error, jiraLoading: loading, refreshJira: refresh };
}
