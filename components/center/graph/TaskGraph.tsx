import type { Task } from "../../../lib/types";
import Lane from "./Lane";
import PrNode from "./PrNode";
import ReviewNode from "./ReviewNode";
import styles from "./Graph.module.css";
import { useT } from "../../providers/I18nProvider";

/**
 * Root prompt + one lane per step.
 * Static HTML for now; replaced by React Flow in development step 4.
 */
export default function TaskGraph({ task, started }: { task: Task; started: boolean }) {
  const t = useT();
  return (
    <>
      <div className={styles.rootRow}>
        <div className={styles.root}>
          <span className={`mono ${styles.rootMeta}`}>
            {task.rootPrompt.id} · {t("graph.mainPrompt")} · {task.rootPrompt.createdAt}
          </span>
          <span className={styles.rootText}>{task.rootPrompt.text}</span>
          {task.branch && (
            <span className={`mono ${styles.rootBranch}`}>
              {task.branch.base} → {task.branch.name}
            </span>
          )}
        </div>
        <span className={`muted small ${styles.rootNote}`}>
          {t("graph.splitInto", { n: task.steps.length })}{started ? "" : t("graph.waitingToRun")}
        </span>
      </div>
      <div className={styles.lanes}>
        {task.steps.map((step) => (
          <Lane key={step.index} step={step} />
        ))}
      </div>
      {task.branch && (
        <div className={styles.finishRow}>
          <span className={styles.finishEdge} />
          <div className={styles.finish}>
            <ReviewNode review={task.review} />
            <span className={`${styles.edge} ${task.review?.sha ? styles.edgeDone : styles.edgeWaiting}`} />
            {task.review?.sha ? (
              <span className={`${styles.chip} ${styles.chipCommit} mono`}>{task.review.sha} · commit</span>
            ) : (
              <span className={styles.finishStep}>{t("graph.commit")}</span>
            )}
            <span className={`${styles.edge} ${styles.edgeWaiting}`} />
            <PrNode task={task} />
          </div>
        </div>
      )}
    </>
  );
}
