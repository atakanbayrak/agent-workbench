import type { Step, StepStatus } from "../../../lib/types";
import styles from "./Graph.module.css";
import { useT } from "../../providers/I18nProvider";

const nodeClass: Record<StepStatus, string> = {
  done: styles.stepDone,
  running: styles.stepRunning,
  decision: styles.stepDecision,
  waiting: styles.stepWaiting,
};

function StatusIcon({ status }: { status: StepStatus }) {
  const t = useT();
  if (status === "done") {
    return (
      <span className={`${styles.icon} ${styles.iconDone}`}>
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#1e1f22" strokeWidth="3.5" aria-hidden="true">
          <path d="M5 12l5 5 9-10" />
        </svg>
      </span>
    );
  }
  if (status === "running") return <span className={`${styles.icon} ${styles.iconRunning}`} aria-label={t("graph.running")} />;
  return <span className={`${styles.icon} ${styles.iconIdle}`} />;
}

/** The step box at the start of a lane. */
export default function StepNode({ step }: { step: Step }) {
  const t = useT();
  return (
    <div className={`${styles.step} ${nodeClass[step.status]}`}>
      <StatusIcon status={step.status} />
      <span className={styles.stepTitle}>
        {step.index} · {step.title}
      </span>
      {Boolean(step.revisits) && (
        <span className={styles.revisits} title={t("graph.revisits", { n: step.revisits ?? 0 })}>
          ↺{step.revisits}
        </span>
      )}
    </div>
  );
}
