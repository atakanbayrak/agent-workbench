"use client";

import { Button, IconButton, InputText, Select } from "@motif-ui/react";
import { selectOption, textValue } from "../../lib/motif";
import { SOURCE_OPTIONS } from "../../lib/options";
import type { SourceFilter } from "../../lib/types";
import styles from "./LeftSidebar.module.css";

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
  const showJira = sourceFilter !== "custom";
  return (
    <div className={styles.head}>
      <div className="row between">
        <h2>Açık İşler</h2>
        <span className="row gap-sm muted small">
          {jira.connected && jira.project ? `${jira.project} ${counts.jira}` : `Jira ${counts.jira}`} · Özel {counts.custom}
          {jira.connected && (
            <span title="Jira'dan yenile">
              <IconButton name="refresh" size="xs" variant="secondary" disabled={jira.loading} onClick={onRefreshJira} />
            </span>
          )}
        </span>
      </div>
      <div className="row gap-sm">
        <div className="grow">
          <Select
            size="sm"
            data={SOURCE_OPTIONS}
            value={sourceFilter}
            onChange={(v) => {
              const f = selectOption(v, SOURCE_OPTIONS);
              if (f) onSourceFilterChange(f);
            }}
          />
        </div>
        <Button size="sm" icon="add" label="Yeni iş" onClick={onNewIssue} />
      </div>
      <InputText
        size="sm"
        iconLeft="search"
        clearable
        placeholder="Ara veya issue anahtarı (ör. WEB-12)"
        value={query}
        onChange={(v) => onQueryChange(textValue(v))}
      />
      {showJira && !jira.connected && (
        <p className={`${styles.note} row between gap-sm`}>
          <span>Jira bağlı değil — Jira işleri örnek veri.</span>
          <Button size="xs" shape="textonly" label="Bağla" onClick={onConnectJira} />
        </p>
      )}
      {showJira && jira.connected && jira.error && <p className={styles.note}>Jira: {jira.error}</p>}
      {showJira && jira.connected && jira.loading && counts.jira === 0 && <p className="muted small">Jira işleri yükleniyor…</p>}
    </div>
  );
}
