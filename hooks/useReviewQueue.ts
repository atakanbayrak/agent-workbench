"use client";

import { useEffect, useState } from "react";
import type { ReviewItem } from "../lib/types";

const POLL_MS = 3_000;

/** Live tasks that reached the review (GET /api/execution), polled while the tab is visible. */
export function useReviewQueue() {
  const [items, setItems] = useState<ReviewItem[]>([]);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (document.visibilityState !== "visible") return;
      const res = await fetch("/api/execution", { cache: "no-store" }).catch(() => null);
      if (alive && res?.ok) setItems((await res.json()) as ReviewItem[]);
    };
    void load();
    const id = window.setInterval(load, POLL_MS);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, []);
  return items;
}
