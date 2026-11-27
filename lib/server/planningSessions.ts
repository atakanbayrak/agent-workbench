// Planning sessions: the app hands a task to the user's own Claude Code session (in the terminal),
// which reads it with the `get_task` MCP tool and returns steps with `submit_plan`. Server-side only.

import { randomBytes } from "node:crypto";
import type { Issue } from "../types";

export const MAX_PLAN_STEPS = 8;
const TTL_MS = 60 * 60 * 1000;

export type PlanningStatus = "waiting" | "received";

export interface PlanningSession {
  id: string;
  issue: Pick<Issue, "key" | "type" | "summary" | "description">;
  prompt: string;
  status: PlanningStatus;
  steps?: string[];
  summary?: string;
  branchSuggestion?: string;
  createdAt: number;
}

// globalThis so dev hot-reloads keep the sessions (the route modules may be re-evaluated).
const g = globalThis as typeof globalThis & { __awPlanning?: Map<string, PlanningSession> };
const sessions: Map<string, PlanningSession> = (g.__awPlanning ??= new Map<string, PlanningSession>());

function sweep() {
  const now = Date.now();
  for (const [id, s] of sessions) if (now - s.createdAt > TTL_MS) sessions.delete(id);
}

export function createPlanningSession(issue: PlanningSession["issue"], prompt: string): PlanningSession {
  sweep();
  const session: PlanningSession = {
    id: randomBytes(24).toString("base64url"),
    issue,
    prompt,
    status: "waiting",
    createdAt: Date.now(),
  };
  sessions.set(session.id, session);
  return session;
}

export function getPlanningSession(id: string): PlanningSession | undefined {
  sweep();
  return sessions.get(id);
}

export function submitPlan(id: string, steps: string[], summary?: string, branchSuggestion?: string) {
  const s = getPlanningSession(id);
  if (!s) return false;
  s.steps = steps;
  s.summary = summary;
  s.branchSuggestion = branchSuggestion;
  s.status = "received";
  return true;
}

/** The task as Claude reads it through `get_task`. */
export function taskBrief(s: PlanningSession) {
  return [
    `Issue: ${s.issue.key} (${s.issue.type}) — ${s.issue.summary}`,
    s.issue.description ? `Issue description:\n${s.issue.description}` : null,
    `Developer's request:\n${s.prompt}`,
    [
      "What to do:",
      "- Look around the repository only as much as you need to plan (read-only; do not change files).",
      `- Break the request into a short, ordered list of steps (usually 3–6, at most ${MAX_PLAN_STEPS}).`,
      "  Each step becomes one lane in a progress graph and is carried out later, usually ending in one or more commits.",
      "- Write each step as a short imperative phrase (at most ~70 characters) in the same language as the request.",
      "- Leave out opening a pull request, code review and Jira updates; the app handles those.",
      "- Optionally suggest a git branch name (e.g. feature/<issue-key>-<short-slug>).",
      "- Then call submit_plan once. The developer approves the steps in the Agent Workbench app.",
    ].join("\n"),
  ]
    .filter(Boolean)
    .join("\n\n");
}
