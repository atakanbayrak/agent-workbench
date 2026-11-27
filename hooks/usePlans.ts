"use client";

import { useCallback, useMemo } from "react";
import type { TaskPlan } from "../lib/types";
import { usePersistentState } from "./usePersistentState";

/** Approved task plans, keyed by issue key. */
export function usePlans(seed: Record<string, TaskPlan>) {
  const [stored, setPlans] = usePersistentState<Record<string, TaskPlan>>("aw.plans", seed);
  // Plans saved before branch info existed get a default branch.
  const plans = useMemo(() => {
    const out: Record<string, TaskPlan> = {};
    for (const [key, p] of Object.entries(stored)) {
      out[key] = p.branch ? p : { ...p, branch: { base: "main", name: `feature/${key.toLowerCase()}` } };
    }
    return out;
  }, [stored]);

  const savePlan = useCallback(
    (plan: TaskPlan) => setPlans((all) => ({ ...all, [plan.issueKey]: plan })),
    [setPlans],
  );

  return { plans, savePlan };
}
