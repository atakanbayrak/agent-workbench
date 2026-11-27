"use client";

import { Button, IconButton, InputText, Select } from "@motif-ui/react";
import { selectOption, textValue } from "../../lib/motif";
import { SOURCE_OPTIONS } from "../../lib/options";
import type { SourceFilter } from "../../lib/types";
import styles from "./LeftSidebar.module.css";
import { useT } from "../providers/I18nProvider";

interface Props {
  counts: { jira: number; custom: number };
  sourceFilter: SourceFilter;
  onSourceFilterChange: (f: SourceFilter) => void;
  query: string;
  onQueryChange: (q: string) => void;
  jira: { connected: boolean; loading: boolean; error: string | null; project: string };
  onRefreshJira: () => void;
  onConnectJira: () => void;
  onNewIssue: () => void;
}

/** Sidebar header: title, source dropdown, "new issue" and search. */
export default function IssueFilters({
  counts,
  sourceFilter,
  onSourceFilterChange,
  query,
  onQueryChange,
  jira,
  onRefreshJira,
  onConnectJira,
  onNewIssue,
}: Props) {
  const t = useT();
  const showJira = sourceFilter !== "custom";
  return (
    <div className={styles.head}>
      <div className="row between">
        <h2>{t("sidebar.title")}</h2>
        <span className="row gap-sm muted small">
          {jira.connected && jira.project ? `${jira.project} ${counts.jira}` : `Jira ${counts.jira}`} · {t("sidebar.custom")} {counts.custom}
          {jira.connected && (
            <span title={t("sidebar.refreshJira")}>
              <IconButton name="refresh" size="xs" variant="secondary" disabled={jira.loading} onClick={onRefreshJira} />
            </span>
          )}
        </span>
      </div>
      <div className="row gap-sm">
        <div className="grow">
          <Select
            size="sm"
            data={SOURCE_OPTIONS.map((o) => ({ ...o, label: t(o.label) }))}
            value={sourceFilter}
            onChange={(v) => {
              const f = selectOption(v, SOURCE_OPTIONS);
              if (f) onSourceFilterChange(f);
            }}
          />
        </div>
        <Button size="sm" icon="add" label={t("sidebar.newIssue")} onClick={onNewIssue} />
      </div>
      <InputText
        size="sm"
        iconLeft="search"
        clearable
        placeholder={t("sidebar.search")}
        value={query}
        onChange={(v) => onQueryChange(textValue(v))}
      />
      {showJira && !jira.connected && (
        <p className={`${styles.note} row between gap-sm`}>
          <span>{t("sidebar.jiraSample")}</span>
          <Button size="xs" shape="textonly" label={t("common.connect")} onClick={onConnectJira} />
        </p>
      )}
      {showJira && jira.connected && jira.error && <p className={styles.note}>{t("sidebar.jiraError", { message: jira.error })}</p>}
      {showJira && jira.connected && jira.loading && counts.jira === 0 && <p className="muted small">{t("sidebar.jiraLoading")}</p>}
    </div>
  );
}
