export type ReviewStatus = "pending" | "changes-requested" | "approved" | "uncommitted" | "committed" | "pr-opened";

export interface ReviewItem {
  issueKey: string;
  /** Live items come from a running task (sample items have none of these). */
  status?: ReviewStatus;
  sessionId?: string;
  worktreePath?: string;
  pr?: { number: number; url: string };
  title: string;
  stepsDone: number;
  stepsTotal: number;
  additions: number;
  deletions: number;
  promptCount: number;
  files: { status: string; path: string; added?: number; deleted?: number }[];
  branch: string;
  base: string;
}

export interface OpenedPr {
  issueKey: string;
  title: string;
  number: number;
  state: "Review'da" | "Merge edildi";
  url: string;
}

/** An open pull request of the selected GitHub repo (via the user's gh login). */
export interface GithubPr {
  number: number;
  title: string;
  url: string;
  isDraft: boolean;
  author: string;
  head: string;
  base: string;
  updatedAt: string;
  reviewDecision?: "APPROVED" | "CHANGES_REQUESTED" | "REVIEW_REQUIRED" | string;
}
