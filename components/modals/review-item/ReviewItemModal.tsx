"use client";

import { Button, Modal } from "@motif-ui/react";
import type { ReviewItem } from "../../../lib/types";
import ContextBox from "../../shared/ContextBox";
import styles from "./ReviewItem.module.css";
import { useT } from "../../providers/I18nProvider";

interface Props {
  open: boolean;
  item: ReviewItem;
  onClose: () => void;
  /** Live items only: select the task in the graph. */
  onGoToTask?: () => void;
  onOpenIde?: () => void;
  /** Live items that are committed (or already have a PR). */
  onOpenPr?: () => void;
}

/** Details of a task waiting for review: steps, branch, changed files with line counts. */
export default function ReviewItemModal({ open, item, onClose, onGoToTask, onOpenIde, onOpenPr }: Props) {
  const t = useT();
  const buttons = [
    ...(onOpenIde ? [<Button key="ide" label={t("common.openInIde")} icon="open_in_new" shape="outline" variant="secondary" onClick={onOpenIde} />] : []),
    item.pr ? (
      <Button key="pr" label={`PR #${item.pr.number}`} icon="open_in_new" shape="outline" variant="secondary" onClick={() => window.open(item.pr!.url, "_blank", "noopener")} />
    ) : (
      <Button
        key="pr"
        label={t("reviewItem.openPr")}
        icon="call_merge"
        shape="outline"
        variant="secondary"
        disabled={!onOpenPr || item.status !== "committed"}
        onClick={onOpenPr}
      />
    ),
    ...(onGoToTask ? [<Button key="go" label={t("reviewItem.goToTask")} onClick={onGoToTask} />] : [<Button key="close" label={t("common.close")} onClick={onClose} />]),
  ];
  return (
    <Modal open={open} title={`${item.issueKey} · ${item.title}`} subtitle={t("reviewItem.subtitle", { done: item.stepsDone, total: item.stepsTotal, files: item.files.length, added: item.additions, deleted: item.deletions })} size="lg" onClose={onClose} buttons={buttons}>
      <div className="stack-lg">
        <ContextBox title={t("common.branch")}>
          <span className="mono">
            {item.base} ← {item.branch}
          </span>
        </ContextBox>
        <div className={styles.files}>
          {item.files.length === 0 && <span className="muted small">{t("reviewItem.noChanges")}</span>}
          {item.files.map((f) => (
            <div key={f.path} className={styles.file}>
              <span className={`mono ${styles.status}`}>{f.status}</span>
              <span className={`mono ${styles.path}`} title={f.path}>
                {f.path}
              </span>
              {f.added !== undefined ? (
                <span className="mono small">
                  <span className="ok">+{f.added}</span> <span className="bad">−{f.deleted ?? 0}</span>
                </span>
              ) : (
                <span className="muted small">{t("review.newFile")}</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}
