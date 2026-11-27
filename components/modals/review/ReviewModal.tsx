"use client";

import { useState } from "react";
import { Button, Modal } from "@motif-ui/react";
import type { ExecutionState } from "../../../lib/types";
import ContextBox from "../../shared/ContextBox";
import { Field, FieldHint } from "../../shared/Field";
import MotifTextarea from "../../shared/MotifTextarea";
import styles from "./Review.module.css";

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
        <Button key="skip" label="Şimdilik commit'leme" shape="outline" variant="secondary" disabled={busy} onClick={() => act(() => onCommit(null))} />,
        <Button key="commit" label={busy ? "Commit'leniyor…" : "Commit'le"} variant="success" disabled={busy || !message.trim()} onClick={() => act(() => onCommit(message.trim()))} />,
      ]
    : mode === "changes"
      ? [
          <Button key="back" label="Geri" shape="outline" variant="secondary" onClick={() => setMode("review")} />,
          <Button key="send" label="Claude'a gönder" disabled={busy || !feedback.trim()} onClick={() => act(() => onRequestChanges(feedback.trim()))} />,
        ]
      : [
          <Button key="ide" label="IDE'de incele" icon="open_in_new" shape="outline" variant="secondary" onClick={onOpenIde} />,
          <Button key="changes" label="Değişiklik iste…" shape="outline" variant="secondary" onClick={() => setMode("changes")} />,
          <Button key="approve" label="Değişiklikleri onayla" variant="success" disabled={busy} onClick={() => act(onApprove)} />,
        ];

  return (
    <Modal
      open={open}
      title={approved ? "Commit" : `Değişiklik onayı · ${review.id}`}
      subtitle={`${execution.issueKey} · ${execution.changes.length} dosya · +${totals.a} −${totals.d}`}
      size="lg"
      onClose={onClose}
      buttons={buttons}
    >
      <div className="stack-lg">
        {!approved && <ContextBox title="Claude'un özeti">{review.summary || "—"}</ContextBox>}

        <div className={styles.files}>
          {execution.changes.length === 0 && <span className="muted small">Commit'lenmemiş değişiklik yok.</span>}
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
                <span className="muted small">yeni</span>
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
          <Field label="Ne değişmeli?">
            <MotifTextarea
              rows={5}
              onChange={setFeedback}
              placeholder="Örn. 1. adımdaki loading tipini Size5 yap, testleri de buna göre güncelle."
            />
          </Field>
        )}

        {approved && (
          <>
            <Field label="Commit mesajı">
              <MotifTextarea rows={4} defaultValue={message} onChange={setMessage} />
            </Field>
            <FieldHint>
              Tüm değişiklikler tek commit olarak atılır (<code>Prompt-Id: P1</code>, <code>Steps</code> trailer&apos;larıyla). Push edilmez.
            </FieldHint>
          </>
        )}
        {!approved && mode === "review" && (
          <FieldHint>Kodu IDE&apos;de inceleyebilirsin. Değişiklik istersen Claude gerekirse önceki adımlara dönüp düzeltir ve yeniden onaya getirir.</FieldHint>
        )}
        {error && <p className={styles.error}>{error}</p>}
      </div>
    </Modal>
  );
}
