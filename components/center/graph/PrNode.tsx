"use client";

import { Button } from "@motif-ui/react";
import type { Task } from "../../../lib/types";
import { useGraphActions } from "./GraphActions";
import styles from "./Graph.module.css";

/** Last node of the flow: "PR aç" once the work is committed, then the PR link. */
export default function PrNode({ task }: { task: Task }) {
  const actions = useGraphActions();
  const branch = task.branch!;
  if (task.pr) {
    return (
      <a className={`${styles.chip} ${styles.chipCommit} ${styles.prLink}`} href={task.pr.url} target="_blank" rel="noreferrer">
        PR #{task.pr.number} · {branch.base} ← {branch.name}
      </a>
    );
  }
  if (task.review?.status === "committed" && actions) {
    return <Button size="sm" icon="call_merge" label={`PR aç · ${branch.base} ← ${branch.name}`} onClick={actions.openPr} />;
  }
  return (
    <span className={styles.finishStep}>
      PR aç · <span className="mono">{branch.base} ← {branch.name}</span>
    </span>
  );
}
