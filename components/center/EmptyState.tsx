import { Button } from "@motif-ui/react";
import type { Issue } from "../../lib/types";
import styles from "./CenterPanel.module.css";

/** No issue selected, or the selected issue has no plan yet. */
interface Props {
  issue?: Issue;
  /** Show the "Prompt oluştur" button here (Settings → prompt button placement). */
  showCreateButton: boolean;
  onCreatePlan: () => void;
}

export default function EmptyState({ issue, showCreateButton, onCreatePlan }: Props) {
  if (!issue) {
    return (
      <div className={`${styles.canvas} ${styles.centered}`}>
        <p className="muted">Soldan bir iş seç ya da yeni bir iş oluştur.</p>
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
          <strong>Bu iş için henüz plan yok</strong>
          <p className="muted small">
            {showCreateButton
              ? "Prompt yaz, adımlara böl ve onayla. Onaylanan adımlar burada graph olarak görünür."
              : "Sol paneldeki “Prompt oluştur” ile prompt yaz ve adımları onayla. Onaylanan adımlar burada graph olarak görünür."}
          </p>
          {showCreateButton && <Button icon="add" label="Prompt oluştur" onClick={onCreatePlan} />}
        </div>
      </div>
    </>
  );
}
