// Option lists and label/variant maps shared by several components.
import type { IssueType, Priority, SourceFilter } from "./types";

export interface Option<T extends string> {
  label: string;
  value: T;
}

export const SOURCE_OPTIONS: Option<SourceFilter>[] = [
  { label: "Hepsi", value: "all" },
  { label: "Jira işleri", value: "jira" },
  { label: "Özel işler", value: "custom" },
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
