"use client";

import { useState } from "react";
import { Button, Modal } from "@motif-ui/react";
import type { PendingDecision } from "../../../lib/types";
import ContextBox from "../../shared/ContextBox";
import { Field } from "../../shared/Field";
import MotifTextarea from "../../shared/MotifTextarea";
import styles from "./Decision.module.css";
import { useT } from "../../providers/I18nProvider";

interface Props {
  open: boolean;
  decision: PendingDecision;
  step?: { index: number; title: string };
  onClose: () => void;
  /** Sends the answer to Claude; resolves to an error message or null. */
  onAnswer: (answer: string) => Promise<string | null>;
}

const CUSTOM = -1;

/** Full question + options (full text), or the developer's own answer. */
export default function DecisionModal({ open, decision, step, onClose, onAnswer }: Props) {
  const t = useT();
  const [choice, setChoice] = useState<number | null>(null);
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const answer = choice === CUSTOM ? custom.trim() : choice !== null ? decision.options[choice] : "";

  const submit = async () => {
    setBusy(true);
    setError(await onAnswer(answer));
    setBusy(false);
  };

  return (
    <Modal
      open={open}
      title={t("decision.title", { id: decision.id })}
      subtitle={step ? `${t("common.step", { n: step.index })} · ${step.title}` : undefined}
      size="lg"
      onClose={onClose}
      buttons={[
        <Button key="later" label={t("common.later")} shape="outline" variant="secondary" onClick={onClose} />,
        <Button key="send" label={busy ? t("decision.sending") : t("decision.send")} disabled={!answer || busy} onClick={submit} />,
      ]}
    >
      <div className="stack-lg">
        <ContextBox title={t("decision.claudeAsks")}>{decision.question}</ContextBox>
        <div className={styles.options} role="radiogroup" aria-label={t("decision.options")}>
          {decision.options.map((opt, i) => (
            <button
              key={i}
              role="radio"
              aria-checked={choice === i}
              className={`${styles.option} ${choice === i ? styles.selected : ""}`}
              onClick={() => setChoice(i)}
            >
              <span className={styles.radio} aria-hidden="true" />
              <span className={styles.text}>{opt}</span>
            </button>
          ))}
          <button
            role="radio"
            aria-checked={choice === CUSTOM}
            className={`${styles.option} ${choice === CUSTOM ? styles.selected : ""}`}
            onClick={() => setChoice(CUSTOM)}
          >
            <span className={styles.radio} aria-hidden="true" />
            <span className={styles.text}>{t("decision.custom")}</span>
          </button>
        </div>
        {choice === CUSTOM && (
          <Field label={t("decision.answer")}>
            <MotifTextarea rows={4} onChange={setCustom} placeholder={t("decision.answerPlaceholder")} />
          </Field>
        )}
        {error && <p className={styles.error}>{error}</p>}
      </div>
    </Modal>
  );
}
