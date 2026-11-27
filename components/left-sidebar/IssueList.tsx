import { Button } from "@motif-ui/react";
import type { Issue } from "../../lib/types";
import IssueCard from "./IssueCard";
import styles from "./LeftSidebar.module.css";
import { useT } from "../providers/I18nProvider";

interface Props {
  issues: Issue[];
  selectedKey: string;
  onSelect: (key: string) => void;
  /** Show the "no custom issues yet" empty state (custom filter, no search). */
  emptyCustom: boolean;
  onNewIssue: () => void;
}

export default function IssueList({ issues, selectedKey, onSelect, emptyCustom, onNewIssue }: Props) {
  const t = useT();
  return (
    <div className={styles.list}>
      {issues.map((issue) => (
        <IssueCard key={issue.key} issue={issue} selected={issue.key === selectedKey} onSelect={onSelect} />
      ))}
      {issues.length === 0 && (
        <div className={styles.empty}>
          <p className="muted small">{emptyCustom ? t("sidebar.noCustom") : t("sidebar.noMatch")}</p>
          {emptyCustom && <Button size="sm" shape="outline" icon="add" label={t("sidebar.firstIssue")} onClick={onNewIssue} />}
        </div>
      )}
    </div>
  );
}
