"use client";

import { Button } from "@motif-ui/react";
import type { PendingDecision } from "../../../lib/types";
import { useGraphActions } from "./GraphActions";
import styles from "./Graph.module.css";
import { useT } from "../../providers/I18nProvider";

/** Compact "decision needed" card; the full question and options open in the decision popup. */
export default function DecisionNode({ decision }: { decision: PendingDecision }) {
  const t = useT();
  const actions = useGraphActions();
  return (
    <div className={styles.decision}>
      <span className={styles.decisionHead}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <path d="M12 3l10 18H2z" />
          <path d="M12 10v5M12 18v.5" />
        </svg>
        {t("graph.decisionHead", { id: decision.id, n: decision.options.length })}
      </span>
      <span className={styles.decisionQuestion}>{decision.question}</span>
      <div className={styles.decisionActions}>
        <Button size="sm" variant="warning" label={t("graph.inspectDecision")} disabled={!actions} onClick={() => actions?.openDecision(decision)} />
      </div>
    </div>
  );
}
