"use client";

import { useEffect, useState } from "react";
import { Button, Modal } from "@motif-ui/react";
import type { BranchInfo } from "../../../lib/types";
import { FieldHint } from "../../shared/Field";
import styles from "./ResetTask.module.css";

interface Preview {
  worktreeExists: boolean;
  uncommitted: number;
  commits: number;
  branchExists: boolean;
  branchOnRemote: boolean;
}

interface Props {
  open: boolean;
  issueKey: string;
  branch: BranchInfo;
  loadPreview: () => Promise<Preview | string>;
  onClose: () => void;
  onReset: () => Promise<void>;
}

/** Confirms resetting a task to "plan approved, not run yet", showing what will be lost. */
export default function ResetTaskModal({ open, issueKey, branch, loadPreview, onClose, onReset }: Props) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void loadPreview().then((p) => (typeof p === "string" ? setError(p) : setPreview(p)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Modal
      open={open}
      title={`${issueKey} işini sıfırla`}
      subtitle="Graph'ın oluştuğu ana döner: plan ve adımlar kalır, çalıştırmadan doğan her şey silinir."
      size="md"
      onClose={onClose}
      buttons={[
        <Button key="cancel" label="Vazgeç" shape="outline" variant="secondary" onClick={onClose} />,
        <Button
          key="reset"
          label={busy ? "Sıfırlanıyor…" : "Sıfırla"}
          variant="danger"
          disabled={busy || !preview}
          onClick={async () => {
            setBusy(true);
            await onReset();
            setBusy(false);
          }}
        />,
      ]}
    >
      <div className="stack">
        {error && <p className={styles.error}>{error}</p>}
        {!preview && !error && <p className="muted small">Kontrol ediliyor…</p>}
        {preview && (
          <ul className={styles.list}>
            <li>Claude oturumu, adım durumları ve karar geçmişi silinir; terminal yeni bir oturumla açılır.</li>
            {preview.worktreeExists ? (
              <li>
                Worktree silinir — <strong>{preview.uncommitted}</strong> commit&apos;lenmemiş dosya değişikliği gider.
              </li>
            ) : (
              <li className="muted">Worktree zaten yok.</li>
            )}
            {preview.branchExists &&
              (preview.branchOnRemote ? (
                <li className="warn">
                  <code>{branch.name}</code> uzak sunucuya push edilmiş; branch ve {preview.commits} commit&apos;i korunur.
                </li>
              ) : (
                <li>
                  <code>{branch.name}</code> branch&apos;i silinir — üzerindeki <strong>{preview.commits}</strong> commit gider.
                </li>
              ))}
          </ul>
        )}
        <FieldHint>Bu işlem geri alınamaz. Sonra “Çalıştır” ile işi baştan başlatabilirsin.</FieldHint>
      </div>
    </Modal>
  );
}
