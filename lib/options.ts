// Option lists and label/variant maps shared by several components.
import type { TKey } from "./i18n";
import type { IssueType, Priority, SourceFilter } from "./types";

export interface Option<T extends string> {
  label: string;
  value: T;
}

/** `label` is a translation key. */
export const SOURCE_OPTIONS: { label: TKey; value: SourceFilter }[] = [
  { label: "source.all", value: "all" },
  { label: "source.jira", value: "jira" },
  { label: "source.custom", value: "custom" },
];

export const ISSUE_TYPE_OPTIONS: Option<IssueType>[] = [
  { label: "Story", value: "Story" },
  { label: "Task", value: "Task" },
  { label: "Bug", value: "Bug" },
];

export const PRIORITY_OPTIONS: Option<Priority>[] = [
  { label: "Yüksek", value: "Yüksek" },
  { label: "Orta", value: "Orta" },
  { label: "Düşük", value: "Düşük" },
];

/** Motif Chip variant per issue type. */
export const ISSUE_TYPE_VARIANT = { Story: "success", Bug: "danger", Task: "info" } as const;
