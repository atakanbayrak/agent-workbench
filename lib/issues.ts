// Pure helpers for issues (no React).
import type { Issue, SourceFilter } from "./types";

export const SOURCE_FILTERS: readonly SourceFilter[] = ["all", "jira", "custom"];

export function isSourceFilter(v: unknown): v is SourceFilter {
  return typeof v === "string" && (SOURCE_FILTERS as readonly string[]).includes(v);
}

/** Next free key for a locally created issue: LOCAL-1, LOCAL-2, … */
export function nextCustomKey(existing: Issue[]) {
  const max = existing.reduce((m, i) => {
    const n = Number(/^LOCAL-(\d+)$/.exec(i.key)?.[1] ?? 0);
    return Math.max(m, n);
  }, 0);
  return `LOCAL-${max + 1}`;
}

export function filterIssues(issues: Issue[], source: SourceFilter, query: string) {
  const q = query.trim().toLocaleLowerCase("tr");
  return issues.filter(
    (i) =>
      (source === "all" || i.source === source) &&
      (!q || i.key.toLocaleLowerCase("tr").includes(q) || i.summary.toLocaleLowerCase("tr").includes(q)),
  );
}

export function countBySource(issues: Issue[]) {
  const jira = issues.filter((i) => i.source === "jira").length;
  return { jira, custom: issues.length - jira };
}
