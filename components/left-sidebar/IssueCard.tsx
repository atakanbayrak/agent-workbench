import { Chip } from "@motif-ui/react";
import { ISSUE_TYPE_VARIANT } from "../../lib/options";
import type { Issue } from "../../lib/types";
import styles from "./LeftSidebar.module.css";
import { useT } from "../providers/I18nProvider";

interface Props {
  issue: Issue;
  selected: boolean;
  onSelect: (key: string) => void;
}

export default function IssueCard({ issue, selected, onSelect }: Props) {
  const t = useT();
  return (
    <button
      className={`${styles.card} ${selected ? styles.selected : ""}`}
      onClick={() => onSelect(issue.key)}
      aria-pressed={selected}
    >
      <span className={styles.meta}>
        <span className={`mono ${styles.key}`}>{issue.key}</span>
        <Chip label={issue.type} variant={ISSUE_TYPE_VARIANT[issue.type]} size="xs" />
        {issue.source === "custom" && <Chip label={t("sidebar.custom")} variant="secondary" shape="outline" size="xs" />}
        <span className={`${styles.right} ${issue.running ? "accent" : ""}`}>
          {issue.running ? t("sidebar.running") : issue.status ?? t(`priority.${issue.priority}`)}
        </span>
      </span>
      <span className={styles.title}>{issue.summary}</span>
    </button>
  );
}
