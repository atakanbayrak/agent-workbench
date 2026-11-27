import { Button } from "@motif-ui/react";
import styles from "./LeftSidebar.module.css";
import { useT } from "../providers/I18nProvider";

/**
 * Bottom of the sidebar, shown only for an issue without a plan when
 * Settings → "Prompt oluştur" placement is the sidebar.
 */
export default function CreatePlanCard({ issueKey, onCreatePlan }: { issueKey: string; onCreatePlan: () => void }) {
  const t = useT();
  return (
    <div className={styles.taskDef}>
      <div className="eyebrow">{t("sidebar.taskDefinition", { key: issueKey })}</div>
      <p className="muted small">{t("sidebar.noPlan")}</p>
      <Button fluid icon="add" label={t("sidebar.createPrompt")} onClick={onCreatePlan} />
    </div>
  );
}
