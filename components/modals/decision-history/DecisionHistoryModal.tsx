"use client";

import { Button, Modal } from "@motif-ui/react";
import type { DecisionRecord } from "../../../lib/types";
import styles from "./DecisionHistory.module.css";
import { useT } from "../../providers/I18nProvider";

interface Props {
  open: boolean;
  decisions: DecisionRecord[];
  onClose: () => void;
}

/** Every decision of the task with its question, answer, step and prompt. */
export default function DecisionHistoryModal({ open, decisions, onClose }: Props) {
  const t = useT();
  return (
    <Modal
      open={open}
      title={t("decision.historyTitle")}
      subtitle={t("decision.historyCount", { n: decisions.length })}
      size="lg"
      onClose={onClose}
      buttons={[<Button key="close" label={t("common.close")} onClick={onClose} />]}
    >
      <ol className={styles.list}>
        {decisions.map((d) => (
          <li key={d.id} className={styles.item}>
            <div className={styles.head}>
              <span className={`mono ${d.status === "answered" ? "ok" : "warn"}`}>
                {d.id} {d.status === "answered" ? "✓" : "…"}
              </span>
              <span className="muted small">
                {t("common.step", { n: d.step })}
                {d.promptId ? ` · ${d.promptId}` : ""}
              </span>
            </div>
            <p className={styles.question}>{d.question ?? d.text}</p>
            {d.status === "answered" ? (
              d.answer && (
                <p className={styles.answer}>
                  <span className="eyebrow">{t("decision.historyAnswer")}</span>
                  {d.answer}
                </p>
              )
            ) : (
              <p className={`warn small`}>{t("decision.historyPending")}</p>
            )}
          </li>
        ))}
      </ol>
    </Modal>
  );
}
