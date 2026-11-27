"use client";

import { useCallback, useMemo, useState } from "react";
import { isSourceFilter } from "../lib/issues";
import type { Issue, SourceFilter } from "../lib/types";
import { usePersistentState } from "./usePersistentState";

/** Jira + locally created issues, the source filter and the current selection. */
export function useIssues(jiraIssues: Issue[]) {
  const [storedFilter, setSourceFilter] = usePersistentState<SourceFilter>("aw.sourceFilter", "all");
  const [customIssues, setCustomIssues] = usePersistentState<Issue[]>("aw.customIssues", []);
  const [selectedKey, setSelectedKey] = useState(jiraIssues[0]?.key ?? "");

  // Guard against stale/corrupt values in storage.
  const sourceFilter: SourceFilter = isSourceFilter(storedFilter) ? storedFilter : "all";
  const issues = useMemo(() => [...customIssues, ...jiraIssues], [customIssues, jiraIssues]);
  const selectedIssue = issues.find((i) => i.key === selectedKey);

  const addCustomIssue = useCallback(
    (issue: Issue) => {
      setCustomIssues((list) => [issue, ...list]);
      // Make sure the new issue is visible and selected.
      if (sourceFilter === "jira") setSourceFilter("all");
      setSelectedKey(issue.key);
    },
    [setCustomIssues, setSourceFilter, sourceFilter],
  );

  return {
    issues,
    customIssues,
    sourceFilter,
    setSourceFilter,
    selectedIssue,
    select: setSelectedKey,
    addCustomIssue,
  };
}
