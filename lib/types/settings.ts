/** Where the "Prompt oluştur" button is shown when the selected issue has no plan yet. */
export type PromptButtonPlacement = "sidebar" | "center";

/** User preferences, edited in the Settings modal. Persisted per browser. */
import type { Locale } from "../i18n";

export interface AppSettings {
  /** UI language (also Motif's locale and the server messages). */
  language: Locale;
  promptButtonPlacement: PromptButtonPlacement;
  /** Absolute path of the project repo Claude Code works in (planning now, worktrees later). Empty = not set. */
  repoPath: string;
  /** Jira project key to list issues from (default "MTF", the team's board). Always one project. */
  jiraProject: string;
  /** GitHub repo ("owner/name") whose open PRs the "PR açıldı" tab lists; empty = the project's origin repo. */
  githubRepo: string;
  /** Only PRs authored by the user. */
  githubMine: boolean;
  /** Schema version of the stored settings (for migrations). */
  version: number;
}
