// Mirrors the planned DB tables (tasks, steps, prompts, commits, decisions).

export type StepStatus = "done" | "running" | "waiting" | "decision";

export type ChainNode =
  | { kind: "prompt"; promptId: string; label?: string }
  | { kind: "commit"; sha: string; label: string }
  /** `note`: what Claude is doing right now (rendered as "Çalışıyor… {note}" in the UI language). */
  | { kind: "running"; note?: string }
  /** Placeholder / note in a lane; without a label it renders as "waiting" in the UI language. */
  | { kind: "planned"; label?: string };

export interface PendingDecision {
  id: string;
  question: string;
  options: string[];
}

export interface Step {
  index: number;
  title: string;
  status: StepStatus;
  chain: ChainNode[];
  decision?: PendingDecision;
  /** Times Claude went back to this step after finishing it. */
  revisits?: number;
}

/** The end-of-task review shown at the end of the graph (Review → commit → PR). */
export interface TaskReview {
  id: string;
  status: "pending" | "changes-requested" | "approved" | "committed" | "uncommitted";
  fileCount: number;
  sha?: string;
}

export interface Prompt {
  id: string;
  text: string;
  createdAt: string; // HH:mm for display
}

export interface DecisionRecord {
  id: string;
  status: "answered" | "pending";
  text: string;
  /** Live tasks keep question and answer separately (shown in the decision history popup). */
  question?: string;
  answer?: string;
  promptId?: string;
  step: number;
}

export interface BranchInfo {
  /** Branch the work starts from, e.g. "main". */
  base: string;
  /** New branch the agent works on, e.g. "feature/mot-138-scroll-lock". */
  name: string;
}

export interface Task {
  issueKey: string;
  title: string;
  branch?: BranchInfo;
  rootPrompt: Prompt;
  steps: Step[];
  promptCount: number;
  commitCount: number;
  decisions: DecisionRecord[];
  review?: TaskReview;
  pr?: { number: number; url: string };
}

/** Prompt + approved step list produced by the prompt wizard. */
export interface TaskPlan {
  issueKey: string;
  prompt: string;
  steps: string[];
  branch: BranchInfo;
  approvedAt: string; // ISO timestamp
  /** Set by Execute: the task's git worktree (opened in the IDE). */
  execution?: { worktreePath: string; preparedAt: string; sessionId?: string };
  /** Pull request opened from the app (kept here so it survives app restarts). */
  pr?: { number: number; url: string };
}
