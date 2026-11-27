export type IssueType = "Story" | "Bug" | "Task";
export type Priority = "Yüksek" | "Orta" | "Düşük";

export type IssueSource = "jira" | "custom";
/** Which issues the left sidebar shows. Persisted per user. */
export type SourceFilter = "all" | IssueSource;

export interface Issue {
  key: string;
  source: IssueSource;
  type: IssueType;
  priority: Priority;
  summary: string;
  description?: string;
  /** Jira only: workflow status name and the issue's web link. */
  status?: string;
  url?: string;
  /** Set when an agent task is already running for this issue. */
  running?: boolean;
}
