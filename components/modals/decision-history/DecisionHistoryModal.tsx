"use client";

import { Button, Modal } from "@motif-ui/react";
import type { DecisionRecord } from "../../../lib/types";
import styles from "./DecisionHistory.module.css";

interface Props {
  open: boolean;
  decisions: DecisionRecord[];
  onClose: () => void;
}

/** Every decision of the task with its question, answer, step and prompt. */
export default function DecisionHistoryModal({ open, decisions, onClose }: Props) {
  return (
    <Modal
      open={open}
      title="Karar geçmişi"
      subtitle={`${decisions.length} karar`}
      size="lg"
      onClose={onClose}
      buttons={[<Button key="close" label="Kapat" onClick={onClose} />]}
    >
      <ol className={styles.list}>
        {decisions.map((d) => (
          <li key={d.id} className={styles.item}>
            <div className={styles.head}>
              <span className={`mono ${d.status === "answered" ? "ok" : "warn"}`}>
                {d.id} {d.status === "answered" ? "✓" : "…"}
              </span>
              <span className="muted small">
                Adım {d.step}
                {d.promptId ? ` · ${d.promptId}` : ""}
              </span>
            </div>
            <p className={styles.question}>{d.question ?? d.text}</p>
            {d.status === "answered" ? (
              d.answer && (
                <p className={styles.answer}>
                  <span className="eyebrow">Cevap</span>
                  {d.answer}
                </p>
              )
            ) : (
              <p className={`warn small`}>Cevap bekleniyor — graph&apos;taki “Kararı incele”den cevaplayabilirsin.</p>
            )}
          </li>
        ))}
      </ol>
    </Modal>
  );
}
