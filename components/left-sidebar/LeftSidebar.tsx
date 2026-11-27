"use client";

import { useState } from "react";
import { countBySource, filterIssues } from "../../lib/issues";
import type { Issue, PromptButtonPlacement, SourceFilter, TaskPlan } from "../../lib/types";
import IssueFilters from "./IssueFilters";
import IssueList from "./IssueList";
import CreatePlanCard from "./CreatePlanCard";
import styles from "./LeftSidebar.module.css";

interface Props {
  issues: Issue[];
  sourceFilter: SourceFilter;
  onSourceFilterChange: (f: SourceFilter) => void;
  jira: { connected: boolean; loading: boolean; error: string | null; project: string };
  onRefreshJira: () => void;
  onConnectJira: () => void;
  selectedIssue?: Issue;
  onSelect: (key: string) => void;
  plan?: TaskPlan;
  promptButtonPlacement: PromptButtonPlacement;
  onNewIssue: () => void;
  onCreatePlan: () => void;
}

export default function LeftSidebar({
  issues,
  sourceFilter,
  onSourceFilterChange,
  jira,
  onRefreshJira,
  onConnectJira,
  selectedIssue,
  onSelect,
  plan,
  promptButtonPlacement,
  onNewIssue,
  onCreatePlan,
}: Props) {
  const [query, setQuery] = useState("");
  const counts = countBySource(issues);
  const visible = filterIssues(issues, sourceFilter, query);

  return (
    <aside className={styles.sidebar}>
      <IssueFilters
        counts={counts}
        sourceFilter={sourceFilter}
        onSourceFilterChange={onSourceFilterChange}
        query={query}
        onQueryChange={setQuery}
        jira={jira}
        onRefreshJira={onRefreshJira}
        onConnectJira={onConnectJira}
        onNewIssue={onNewIssue}
      />
      <IssueList
        issues={visible}
        selectedKey={selectedIssue?.key ?? ""}
        onSelect={onSelect}
        emptyCustom={sourceFilter === "custom" && !query.trim()}
        onNewIssue={onNewIssue}
      />
      {selectedIssue && !plan && promptButtonPlacement === "sidebar" && (
        <CreatePlanCard issueKey={selectedIssue.key} onCreatePlan={onCreatePlan} />
      )}
    </aside>
  );
}
