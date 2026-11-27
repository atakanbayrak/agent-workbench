import { Button } from "@motif-ui/react";
import styles from "./LeftSidebar.module.css";

/**
 * Bottom of the sidebar, shown only for an issue without a plan when
 * Settings → "Prompt oluştur" placement is the sidebar.
 */
export default function CreatePlanCard({ issueKey, onCreatePlan }: { issueKey: string; onCreatePlan: () => void }) {
  return (
    <div className={styles.taskDef}>
      <div className="eyebrow">Görev tanımı · {issueKey}</div>
      <p className="muted small">Bu iş için henüz plan yok. Agent&apos;a ne yaptırmak istediğini yaz; adımları Claude çıkarır.</p>
      <Button fluid icon="add" label="Prompt oluştur" onClick={onCreatePlan} />
    </div>
  );
}
