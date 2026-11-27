// Execution sessions: the user's Claude Code session (started in the task worktree) works through
// the approved steps and reports back via MCP tools (app/api/mcp/[id]). Server-side only, in memory.
//
// Claude never commits. It may move freely between steps (also back to earlier ones); when everything
// is done it asks for one review of all changes. After approval the developer decides about the commit.

import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import type { BranchInfo, ExecDecision, ExecStep, ExecutionState, ReviewRound } from "../types";

export interface ExecutionSession {
  id: string;
  kind: "execution";
  issueKey: string;
  issueSummary: string;
  prompt: string;
  branch: BranchInfo;
  worktreePath: string;
  steps: ExecStep[];
  decisions: ExecDecision[];
  reviews: ReviewRound[];
  outcome?: ExecutionState["outcome"];
  pr?: ExecutionState["pr"];
  createdAt: number;
}

const g = globalThis as typeof globalThis & { __awExec?: Map<string, ExecutionSession> };
const sessions: Map<string, ExecutionSession> = (g.__awExec ??= new Map<string, ExecutionSession>());

export function createExecutionSession(
  input: Omit<ExecutionSession, "id" | "kind" | "steps" | "decisions" | "reviews" | "outcome" | "pr" | "createdAt"> & {
    steps: string[];
  },
) {
  const session: ExecutionSession = {
    ...input,
    id: randomBytes(24).toString("base64url"),
    kind: "execution",
    steps: input.steps.map((title, i) => ({ index: i + 1, title, status: "waiting", revisits: 0 })),
    decisions: [],
    reviews: [],
    createdAt: Date.now(),
  };
  sessions.set(session.id, session);
  return session;
}

export function getExecutionSession(id: string) {
  const s = sessions.get(id);
  // Sessions created by an older version (per-step commits) are dropped; the UI offers to restart Claude.
  if (s && !Array.isArray((s as Partial<ExecutionSession>).reviews)) {
    sessions.delete(id);
    return undefined;
  }
  return s;
}
/** Live sessions; ones whose worktree was removed (e.g. deleted by hand) are dropped. */
export function listExecutionSessions() {
  for (const [id, s] of sessions) {
    if (!Array.isArray(s.reviews) || !existsSync(s.worktreePath)) sessions.delete(id);
  }
  return [...sessions.values()];
}

export const deleteExecutionSession = (id: string) => sessions.delete(id);

export const currentReview = (s: ExecutionSession) => s.reviews[s.reviews.length - 1];

export function reportStep(s: ExecutionSession, step: number, status: "running" | "done", note?: string) {
  const st = s.steps.find((x) => x.index === step);
  if (!st) return false;
  if (status === "running" && st.status === "done") st.revisits += 1; // going back to a finished step
  st.status = status;
  st.note = note;
  return true;
}

export function addDecision(s: ExecutionSession, step: number, question: string, options: string[]) {
  const d: ExecDecision = { id: `K${s.decisions.length + 1}`, step, question, options };
  s.decisions.push(d);
  return d;
}

export function answerDecision(s: ExecutionSession, id: string, answer: string) {
  const d = s.decisions.find((x) => x.id === id);
  if (!d || d.answer !== undefined) return false;
  d.answer = answer;
  return true;
}

export function addReview(s: ExecutionSession, summary: string, message: string) {
  const r: ReviewRound = { id: `R${s.reviews.length + 1}`, summary, message, status: "pending" };
  s.reviews.push(r);
  return r;
}

/** What the developer said about decision K… or review R…; null while still pending. */
function developerReply(s: ExecutionSession, id: string): string | null | undefined {
  const d = s.decisions.find((x) => x.id === id);
  if (d) return d.answer === undefined ? null : `Geliştiricinin kararı: ${d.answer}`;
  const r = s.reviews.find((x) => x.id === id);
  if (!r) return undefined;
  if (r.status === "approved")
    return "Değişiklikler onaylandı. Görev tamam; commit'i geliştirici uygulamadan atacak. Başka bir şey yapma, kısa bir kapanış mesajıyla bitir.";
  if (r.status === "changes-requested")
    return (
      `Geliştirici değişiklik istedi: ${r.feedback ?? "(açıklama yok)"}\n` +
      "Gerekirse ilgili (önceki) adımlara dön — report_step(step, \"running\") — düzelt, sonra request_review ile yeniden incelemeye gönder."
    );
  return null;
}

/** Waits (up to `ms`) for the developer, so Claude can block without busy-looping. */
export async function waitForDeveloper(s: ExecutionSession, id: string, ms: number) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const reply = developerReply(s, id);
    if (reply !== null) return reply; // answer, or undefined for an unknown id
    await new Promise((r) => setTimeout(r, 1000));
  }
  return null; // still pending
}

export function executionBrief(s: ExecutionSession) {
  return [
    `Issue: ${s.issueKey} — ${s.issueSummary}`,
    `Branch: ${s.branch.name} (from ${s.branch.base}). You are in its git worktree: ${s.worktreePath}`,
    `Developer's request (prompt P1):\n${s.prompt}`,
    `Approved steps:\n${s.steps.map((st) => `${st.index}. ${st.title}`).join("\n")}`,
    [
      "How to work:",
      "- Work through the steps. The developer follows your progress in the Agent Workbench graph.",
      '- When you start (or return to) a step call report_step(step, "running", note); when it is complete call report_step(step, "done", note). Keep notes short.',
      "- You may go back to an earlier step whenever later work shows it needs changing: report it as running again, fix it, mark it done again.",
      "- NEVER commit or push (both are blocked). Leave all changes uncommitted in the worktree.",
      "- When a choice really needs the developer (two reasonable approaches, a dependency to add, unclear requirement), call ask_decision(step, question, options) with 2–4 options, then call wait_for_developer(decision_id) until it returns, and follow the answer.",
      "- When ALL steps are done, call request_review(summary, commit_message): the developer reviews all changes at once.",
      "  Then call wait_for_developer(review_id) until it returns. If changes are requested, make them (revisiting steps as needed) and call request_review again.",
    ].join("\n"),
  ].join("\n\n");
}
