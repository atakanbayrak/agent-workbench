// State of a running task (shared by the server session and the client poller).

export type ExecStepStatus = "waiting" | "running" | "done";

export interface ExecStep {
  index: number; // 1-based
  title: string;
  status: ExecStepStatus;
  /** Latest progress note from Claude ("Offcanvas.module.css yazılıyor"). */
  note?: string;
  /** How many times Claude came back to this step after finishing it. */
  revisits: number;
}

export interface ExecDecision {
  id: string; // "K1", "K2", …
  step: number;
  question: string;
  options: string[];
  answer?: string;
}

/**
 * The single review at the end of the task (R1, R2, … per round).
 * pending → (changes-requested → Claude revises → new round) → approved → committed | left uncommitted
 */
export interface ReviewRound {
  id: string; // "R1", "R2", …
  summary: string;
  /** Claude's suggested commit message; the developer can edit it before committing. */
  message: string;
  status: "pending" | "changes-requested" | "approved";
  feedback?: string;
}

/** A changed file in the worktree vs. the task's base. */
export interface ChangedFile {
  status: string; // "M", "A", "D", "R", "??"
  path: string;
  added?: number;
  deleted?: number;
}

export interface ExecCommit {
  sha: string; // short
  subject: string;
  step?: number; // from a single "Step:" trailer
}

export interface ExecutionState {
  id: string;
  issueKey: string;
  steps: ExecStep[];
  decisions: ExecDecision[];
  reviews: ReviewRound[];
  commits: ExecCommit[];
  /** Uncommitted changes in the worktree (shown while reviewing / before committing). */
  changes: ChangedFile[];
  /** After approval: "committed" (sha) or "uncommitted" (the developer chose not to commit yet). */
  outcome?: { kind: "committed"; sha: string } | { kind: "uncommitted" };
  /** Pull request opened from the app. */
  pr?: { number: number; url: string };
}
