"use client";

import { Button } from "@motif-ui/react";
import type { TaskReview } from "../../../lib/types";
import { useGraphActions } from "./GraphActions";
import styles from "./Graph.module.css";

/** End-of-task review: waiting → (pending | revising) → approved → committed / left uncommitted. */
export default function ReviewNode({ review }: { review?: TaskReview }) {
  const actions = useGraphActions();
  if (!review) return <span className={styles.finishStep}>Değişiklik onayı</span>;

  if (review.status === "pending" || review.status === "approved" || review.status === "uncommitted") {
    const approved = review.status !== "pending";
    return (
      <div className={styles.review}>
        <span className={styles.reviewHead}>
          <span className="material-symbols-outlined" aria-hidden="true">
            rate_review
          </span>
          {review.status === "uncommitted" ? "ONAYLANDI · COMMIT'LENMEDİ" : approved ? "ONAYLANDI · COMMIT BEKLİYOR" : "DEĞİŞİKLİK ONAYI BEKLİYOR"} · {review.id}
        </span>
        <span className={styles.reviewSummary}>{review.fileCount} dosya değişti.</span>
        <div className={styles.decisionActions}>
          <Button size="sm" label={approved ? "Commit…" : "Değişiklikleri incele"} disabled={!actions} onClick={() => actions?.openReview()} />
          <Button size="sm" shape="outline" variant="secondary" icon="open_in_new" label="IDE" onClick={() => actions?.openIde()} />
        </div>
      </div>
    );
  }
  const label =
    review.status === "changes-requested"
      ? `${review.id} · revize ediliyor`
      : "Onaylandı";
  return <span className={`${styles.finishStep} ${review.status === "changes-requested" ? styles.finishActive : styles.finishDone}`}>{label}</span>;
}
