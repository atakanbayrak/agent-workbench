"use client";

import { Button } from "@motif-ui/react";
import type { TaskReview } from "../../../lib/types";
import { useGraphActions } from "./GraphActions";
import styles from "./Graph.module.css";
import { useT } from "../../providers/I18nProvider";

/** End-of-task review: waiting → (pending | revising) → approved → committed / left uncommitted. */
export default function ReviewNode({ review }: { review?: TaskReview }) {
  const t = useT();
  const actions = useGraphActions();
  if (!review) return <span className={styles.finishStep}>{t("graph.reviewStep")}</span>;

  if (review.status === "pending" || review.status === "approved" || review.status === "uncommitted") {
    const approved = review.status !== "pending";
    return (
      <div className={styles.review}>
        <span className={styles.reviewHead}>
          <span className="material-symbols-outlined" aria-hidden="true">
            rate_review
          </span>
          {review.status === "uncommitted" ? t("graph.reviewUncommitted") : approved ? t("graph.reviewApproved") : t("graph.reviewPending")} · {review.id}
        </span>
        <span className={styles.reviewSummary}>{t("graph.filesChanged", { n: review.fileCount })}</span>
        <div className={styles.decisionActions}>
          <Button size="sm" label={approved ? t("graph.commitButton") : t("graph.inspectChanges")} disabled={!actions} onClick={() => actions?.openReview()} />
          <Button size="sm" shape="outline" variant="secondary" icon="open_in_new" label={t("graph.ide")} onClick={() => actions?.openIde()} />
        </div>
      </div>
    );
  }
  const label =
    review.status === "changes-requested"
      ? t("graph.revising", { id: review.id })
      : t("graph.approved");
  return <span className={`${styles.finishStep} ${review.status === "changes-requested" ? styles.finishActive : styles.finishDone}`}>{label}</span>;
}
