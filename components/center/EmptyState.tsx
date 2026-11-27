import { Button } from "@motif-ui/react";
import type { Issue } from "../../lib/types";
import styles from "./CenterPanel.module.css";
import { useT } from "../providers/I18nProvider";

/** No issue selected, or the selected issue has no plan yet. */
interface Props {
  issue?: Issue;
  /** Show the "Prompt oluştur" button here (Settings → prompt button placement). */
  showCreateButton: boolean;
  onCreatePlan: () => void;
}

export default function EmptyState({ issue, showCreateButton, onCreatePlan }: Props) {
  const t = useT();
  if (!issue) {
    return (
      <div className={`${styles.canvas} ${styles.centered}`}>
        <p className="muted">{t("center.pickIssue")}</p>
      </div>
    );
  }
  return (
    <>
      <div className={styles.header}>
        <div className={styles.title}>
          <span className="mono accent">{issue.key}</span> · {issue.summary}
        </div>
      </div>
      <div className={`${styles.canvas} ${styles.centered}`}>
        <div className={styles.emptyCard}>
          <strong>{t("center.noPlanTitle")}</strong>
          <p className="muted small">
            {showCreateButton
              ? t("center.noPlanCenter")
              : t("center.noPlanSidebar")}
          </p>
          {showCreateButton && <Button icon="add" label={t("sidebar.createPrompt")} onClick={onCreatePlan} />}
        </div>
      </div>
    </>
  );
}
