"use client";

import { useCallback, useEffect, useState } from "react";

export interface ProjectInfo {
  path: string;
  name: string;
  isGitRepo: boolean;
  currentBranch?: string;
  branches: string[];
  defaultBranch?: string;
}

/** Git info of the selected project folder (name, current branch, branches). Refreshes on focus. */
export function useProject(repoPath: string) {
  const [info, setInfo] = useState<ProjectInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!repoPath) {
      setInfo(null);
      setError(null);
      return;
    }
    try {
      const res = await fetch(`/api/local/project?path=${encodeURIComponent(repoPath)}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setInfo(null);
        setError(data.error ?? "Proje okunamadı.");
      } else {
        setInfo(data as ProjectInfo);
        setError(null);
      }
    } catch {
      // keep last known info
    }
  }, [repoPath]);

  useEffect(() => {
    void refresh();
    window.addEventListener("focus", refresh); // branch may change in the terminal / IDE
    return () => window.removeEventListener("focus", refresh);
  }, [refresh]);

  return { project: info, projectError: error, refreshProject: refresh };
}
