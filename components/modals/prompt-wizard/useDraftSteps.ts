"use client";

import { useCallback, useEffect, useState } from "react";
import type { Issue } from "../../../lib/types";
import { t } from "../../../lib/i18n";

export interface DraftStep {
  id: number;
  text: string;
  approved: boolean;
}

export type PlanError = { message: string; notConnected: boolean };

let nextId = 1;
const toDraft = (text: string, approved: boolean): DraftStep => ({ id: nextId++, text, approved });

/** Asks Claude (via /api/plan) to split the prompt into steps. */
async function requestSteps(issue: Issue, prompt: string): Promise<string[]> {
  const res = await fetch("/api/plan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ issue, prompt }),
  });
  const data = (await res.json().catch(() => ({}))) as { steps?: string[]; error?: string; code?: string };
  if (!res.ok || !data.steps) {
    const err: PlanError = {
      message: data.error ?? t("wizard.stepsError"),
      notConnected: data.code === "not_connected",
    };
    throw err;
  }
  return data.steps;
}

/**
 * The approvable step list of the prompt wizard. Claude generates the steps — either through the API
 * (`generate`, in the wizard) or in the user's Claude Code session (`generated`, delivered via the draft).
 * `initial` (an existing plan's steps) starts out approved; generated steps start unapproved.
 */
export function useDraftSteps(
  issue: Issue,
  initial?: { prompt: string; steps: string[] },
  generated?: { steps: string[]; prompt: string; version: number },
) {
  const latest = generated ?? (initial ? { ...initial, version: 0 } : undefined);
  const [items, setItems] = useState<DraftStep[]>(() => latest?.steps.map((s) => toDraft(s, !generated)) ?? []);
  const [generatedFor, setGeneratedFor] = useState<string | null>(latest?.prompt ?? null);

  // Steps that arrive from Claude Code while the wizard is open replace the list.
  const [seenVersion, setSeenVersion] = useState(generated?.version ?? 0);
  useEffect(() => {
    if (!generated || generated.version === seenVersion) return;
    setSeenVersion(generated.version);
    setItems(generated.steps.map((s) => toDraft(s, false)));
    setGeneratedFor(generated.prompt);
  }, [generated, seenVersion]);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<PlanError | null>(null);

  /** Returns true when steps were generated. */
  const generate = useCallback(
    async (prompt: string) => {
      setGenerating(true);
      setError(null);
      try {
        const steps = await requestSteps(issue, prompt);
        setItems(steps.map((s) => toDraft(s, false)));
        setGeneratedFor(prompt);
        return true;
      } catch (e) {
        setError(
          e && typeof e === "object" && "message" in e && "notConnected" in e
            ? (e as PlanError)
            : { message: t("common.serverUnreachable"), notConnected: false },
        );
        return false;
      } finally {
        setGenerating(false);
      }
    },
    [issue],
  );

  const update = useCallback(
    (id: number, patch: Partial<Omit<DraftStep, "id">>) =>
      setItems((list) => list.map((i) => (i.id === id ? { ...i, ...patch } : i))),
    [],
  );
  const remove = useCallback((id: number) => setItems((list) => list.filter((i) => i.id !== id)), []);
  const add = useCallback(() => setItems((list) => [...list, toDraft("", true)]), []);
  const move = useCallback(
    (id: number, dir: -1 | 1) =>
      setItems((list) => {
        const idx = list.findIndex((i) => i.id === id);
        const to = idx + dir;
        if (idx < 0 || to < 0 || to >= list.length) return list;
        const copy = [...list];
        [copy[idx], copy[to]] = [copy[to], copy[idx]];
        return copy;
      }),
    [],
  );

  const allApproved = items.length > 0 && items.every((i) => i.approved);
  const toggleAll = useCallback(() => setItems((list) => list.map((i) => ({ ...i, approved: !allApproved }))), [allApproved]);

  return {
    items,
    approved: items.filter((i) => i.approved && i.text.trim()),
    allApproved,
    generating,
    error,
    /** True when the current list was generated from (or loaded with) this prompt. */
    isFresh: (prompt: string) => generatedFor === prompt && items.length > 0,
    generate,
    update,
    remove,
    add,
    move,
    toggleAll,
  };
}

export type DraftStepsState = ReturnType<typeof useDraftSteps>;
