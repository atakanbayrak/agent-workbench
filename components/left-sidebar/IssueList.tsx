import { Button } from "@motif-ui/react";
import type { Issue } from "../../lib/types";
import IssueCard from "./IssueCard";
import styles from "./LeftSidebar.module.css";

interface Props {
  issues: Issue[];
  selectedKey: string;
  onSelect: (key: string) => void;
  /** Show the "no custom issues yet" empty state (custom filter, no search). */
  emptyCustom: boolean;
  onNewIssue: () => void;
}

export default function IssueList({ issues, selectedKey, onSelect, emptyCustom, onNewIssue }: Props) {
  return (
    <div className={styles.list}>
      {issues.map((issue) => (
        <IssueCard key={issue.key} issue={issue} selected={issue.key === selectedKey} onSelect={onSelect} />
      ))}
      {issues.length === 0 && (
        <div className={styles.empty}>
          <p className="muted small">{emptyCustom ? "Henüz özel iş yok." : "Eşleşen iş yok."}</p>
          {emptyCustom && <Button size="sm" shape="outline" icon="add" label="İlk işini oluştur" onClick={onNewIssue} />}
        </div>
      )}
    </div>
  );
}
