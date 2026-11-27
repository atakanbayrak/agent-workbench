"use client";

import { useState } from "react";
import { Button, Modal } from "@motif-ui/react";
import type { ChangedFile } from "../../../lib/types";
import { FieldHint } from "../../shared/Field";
import styles from "./Restart.module.css";

interface Props {
  open: boolean;
  changes: ChangedFile[];
  onClose: () => void;
  /** discard → revert the worktree first; keep → continue on top of the changes. */
  onStart: (mode: "discard" | "keep") => Promise<void>;
}

/** Restarting Claude on a worktree that still has uncommitted changes from an earlier run. */
export default function RestartModal({ open, changes, onClose, onStart }: Props) {
  const [busy, setBusy] = useState(false);
  const start = async (mode: "discard" | "keep") => {
    setBusy(true);
    await onStart(mode);
    setBusy(false);
  };
  return (
    <Modal
      open={open}
      title="Önceki çalışmadan kalan değişiklikler var"
      subtitle={`${changes.length} dosya commit'lenmemiş`}
      size="md"
      onClose={onClose}
      buttons={[
        <Button key="cancel" label="Vazgeç" shape="textonly" variant="secondary" onClick={onClose} />,
        <Button key="keep" label="Koruyarak başlat" shape="outline" variant="secondary" disabled={busy} onClick={() => start("keep")} />,
        <Button key="discard" label="Geri al ve baştan başlat" variant="danger" disabled={busy} onClick={() => start("discard")} />,
      ]}
    >
      <div className="stack">
        <div className={styles.files}>
          {changes.map((f) => (
            <span key={f.path} className="mono">
              <span className={styles.status}>{f.status}</span> {f.path}
            </span>
          ))}
        </div>
        <FieldHint>
          “Geri al” bu worktree&apos;deki commit&apos;lenmemiş tüm değişiklikleri ve yeni dosyaları siler; geri getirilemez.
          Daha önce onaylayıp commit&apos;lediklerin korunur. Terminal yeni bir oturumla açılır, önceki Claude oturumu kapanır.
        </FieldHint>
      </div>
    </Modal>
  );
}
