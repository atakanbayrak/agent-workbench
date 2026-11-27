"use client";

import { useCallback, useEffect, useState } from "react";
import type { ExecutionState } from "../lib/types";

const POLL_MS = 2_000;

/** Polls a running task (/api/execution/:id). `lost` when the session no longer exists (app restarted). */
export function useExecution(sessionId: string | undefined) {
  const [state, setState] = useState<ExecutionState | null>(null);
  const [lost, setLost] = useState(false);

  const refresh = useCallback(async () => {
    if (!sessionId) return;
    const res = await fetch(`/api/execution/${encodeURIComponent(sessionId)}`, { cache: "no-store" }).catch(() => null);
    if (!res) return;
    if (res.status === 404) {
      setLost(true);
      setState(null);
      return;
    }
    if (res.ok) {
      setState((await res.json()) as ExecutionState);
      setLost(false);
    }
  }, [sessionId]);

  useEffect(() => {
    setState(null);
    setLost(false);
    if (!sessionId) return;
    void refresh();
    const id = window.setInterval(refresh, POLL_MS);
    return () => window.clearInterval(id);
  }, [sessionId, refresh]);

  return { execution: state, executionLost: lost, refreshExecution: refresh };
}
