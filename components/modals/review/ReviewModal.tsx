"use client";

import { useState } from "react";
import { Button, Modal } from "@motif-ui/react";
import type { ExecutionState } from "../../../lib/types";
import ContextBox from "../../shared/ContextBox";
import { Field, FieldHint } from "../../shared/Field";
import MotifTextarea from "../../shared/MotifTextarea";
import styles from "./Review.module.css";
import { useT } from "../../providers/I18nProvider";

interface Props {
  open: boolean;
  execution: ExecutionState;
  onClose: () => void;
  onOpenIde: () => void;
  onApprove: () => Promise<string | null>;
  onRequestChanges: (feedback: string) => Promise<string | null>;
  /** message → commit; null → leave uncommitted. */
  onCommit: (message: string | null) => Promise<string | null>;
}

/** End-of-task review of all changes, then the commit question. */
export default function ReviewModal({ open, execution, onClose, onOpenIde, onApprove, onRequestChanges, onCommit }: Props) {
  const t = useT();
  const review = execution.reviews[execution.reviews.length - 1];
  const [mode, setMode] = useState<"review" | "changes">("review");
  const [feedback, setFeedback] = useState("");
  const [message, setMessage] = useState(review?.message ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!review) return null;

  const act = async (fn: () => Promise<string | null>) => {
    setBusy(true);
    setError(await fn());
    setBusy(false);
  };
  const approved = review.status === "approved";
  const totals = execution.changes.reduce((t, f) => ({ a: t.a + (f.added ?? 0), d: t.d + (f.deleted ?? 0) }), { a: 0, d: 0 });

  const buttons = approved
    ? [
        <Button key="skip" label={t("review.skipCommit")} shape="outline" variant="secondary" disabled={busy} onClick={() => act(() => onCommit(null))} />,
        <Button key="commit" label={busy ? t("review.committing") : t("review.commit")} variant="success" disabled={busy || !message.trim()} onClick={() => act(() => onCommit(message.trim()))} />,
      ]
    : mode === "changes"
      ? [
          <Button key="back" label={t("common.back")} shape="outline" variant="secondary" onClick={() => setMode("review")} />,
          <Button key="send" label={t("review.sendToClaude")} disabled={busy || !feedback.trim()} onClick={() => act(() => onRequestChanges(feedback.trim()))} />,
        ]
      : [
          <Button key="ide" label={t("common.reviewInIde")} icon="open_in_new" shape="outline" variant="secondary" onClick={onOpenIde} />,
          <Button key="changes" label={t("review.requestChanges")} shape="outline" variant="secondary" onClick={() => setMode("changes")} />,
          <Button key="approve" label={t("review.approve")} variant="success" disabled={busy} onClick={() => act(onApprove)} />,
        ];

  return (
    <Modal
      open={open}
      title={approved ? t("review.commitTitle") : t("review.title", { id: review.id })}
      subtitle={t("review.subtitle", { key: execution.issueKey, files: execution.changes.length, added: totals.a, deleted: totals.d })}
      size="lg"
      onClose={onClose}
      buttons={buttons}
    >
      <div className="stack-lg">
        {!approved && <ContextBox title={t("review.summary")}>{review.summary || "—"}</ContextBox>}

        <div className={styles.files}>
          {execution.changes.length === 0 && <span className="muted small">{t("review.noChanges")}</span>}
          {execution.changes.map((f) => (
            <div key={f.path} className={styles.file}>
              <span className={`mono ${styles.status}`}>{f.status}</span>
              <span className={`mono ${styles.path}`} title={f.path}>
                {f.path}
              </span>
              {f.added !== undefined ? (
                <span className="mono small">
                  <span className="ok">+{f.added}</span> <span className="bad">−{f.deleted}</span>
                </span>
              ) : (
                <span className="muted small">{t("review.newFile")}</span>
              )}
            </div>
          ))}
        </div>

        {!approved && (
          <div className={styles.steps}>
            {execution.steps.map((s) => (
              <span key={s.index}>
                {s.index}. {s.title}
                {s.revisits > 0 && <span className="accent"> · ↺{s.revisits}</span>}
              </span>
            ))}
          </div>
        )}

        {mode === "changes" && !approved && (
          <Field label={t("review.whatToChange")}>
            <MotifTextarea
              rows={5}
              onChange={setFeedback}
              placeholder={t("review.changesPlaceholder")}
            />
          </Field>
        )}

        {approved && (
          <>
            <Field label={t("review.commitMessage")}>
              <MotifTextarea rows={4} defaultValue={message} onChange={setMessage} />
            </Field>
            <FieldHint>
              {t("review.commitHint")}
            </FieldHint>
          </>
        )}
        {!approved && mode === "review" && (
          <FieldHint>{t("review.hint")}</FieldHint>
        )}
        {error && <p className={styles.error}>{error}</p>}
      </div>
    </Modal>
  );
}
