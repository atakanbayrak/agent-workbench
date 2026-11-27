"use client";

import { useCallback, useState } from "react";
import type { Connections } from "../../../lib/types";
import { t } from "../../../lib/i18n";

/** Talks to /api/connections/<service>. On success, reports the new status via onChange. */
export function useConnectionApi(service: "claude" | "jira", onChange: (c: Connections) => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const request = useCallback(
    async (method: "POST" | "DELETE", body?: object) => {
      setBusy(true);
      setError(null);
      try {
        const res = await fetch(`/api/connections/${service}`, {
          method,
          headers: { "Content-Type": "application/json" },
          body: body ? JSON.stringify(body) : undefined,
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? t("connections.failed"));
          return false;
        }
        onChange(data as Connections);
        return true;
      } catch {
        setError(t("common.serverUnreachable"));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [onChange, service],
  );

  return {
    busy,
    error,
    clearError: useCallback(() => setError(null), []),
    connect: (body: object) => request("POST", body),
    disconnect: () => request("DELETE"),
  };
}
