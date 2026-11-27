"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Connections } from "../lib/types";

const POLL_MS = 10_000;

/**
 * Connection status, kept fresh so logins done in the terminal (e.g. `claude auth login`)
 * show up without a reload: polls while the tab is visible and re-checks on focus.
 */
export function useConnections(initial: Connections) {
  const [connections, setConnections] = useState(initial);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const res = await fetch("/api/connections", { cache: "no-store" });
      if (res.ok) setConnections((await res.json()) as Connections);
    } catch {
      // offline / server restarting — keep the last known status
    } finally {
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    const tick = () => document.visibilityState === "visible" && refresh();
    const id = window.setInterval(tick, POLL_MS);
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [refresh]);

  return { connections, setConnections, refresh };
}
