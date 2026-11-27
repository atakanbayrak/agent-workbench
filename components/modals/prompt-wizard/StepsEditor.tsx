import { Button, Checkbox, IconButton, InputText } from "@motif-ui/react";
import { textValue } from "../../../lib/motif";
import type { DraftStepsState } from "./useDraftSteps";
import styles from "./PromptWizard.module.css";
import { useT } from "../../providers/I18nProvider";

interface Props {
  steps: DraftStepsState;
  onRegenerate: () => void;
}

/** Wizard step 2: approve, edit, reorder, delete and add steps. */
export default function StepsEditor({ steps, onRegenerate }: Props) {
  const t = useT();
  const { items } = steps;
  return (
    <div className="stack-lg">
      <div className="row between">
        <span className="muted small">
          {t("wizard.itemsHint")}
        </span>
        <div className="row gap-sm">
          <Button
            size="xs"
            shape="textonly"
            label={steps.allApproved ? t("wizard.unapproveAll") : t("wizard.approveAll")}
            onClick={steps.toggleAll}
          />
          <Button
            size="xs"
            shape="textonly"
            label={steps.generating ? t("wizard.generating") : t("wizard.askAgain")}
            icon="autorenew"
            disabled={steps.generating}
            onClick={onRegenerate}
          />
        </div>
      </div>
      {steps.error && <p className={styles.error}>{steps.error.message}</p>}
      <ol className={`${styles.list} ${steps.generating ? styles.busy : ""}`}>
        {items.map((item, idx) => (
          <li key={item.id} className={`${styles.item} ${item.approved ? styles.approved : ""}`}>
            <Checkbox checked={item.approved} onChange={(v) => steps.update(item.id, { approved: Boolean(v) })} size="sm" />
            <span className={styles.num}>{idx + 1}.</span>
            <div className="grow">
              <InputText
                size="sm"
                value={item.text}
                onChange={(v) => steps.update(item.id, { text: textValue(v) })}
                placeholder={t("wizard.stepPlaceholder")}
              />
            </div>
            <IconButton
              name="keyboard_arrow_down"
              size="sm"
              className={styles.flip}
              disabled={idx === 0}
              onClick={() => steps.move(item.id, -1)}
            />
            <IconButton
              name="keyboard_arrow_down"
              size="sm"
              disabled={idx === items.length - 1}
              onClick={() => steps.move(item.id, 1)}
            />
            <IconButton name="delete" size="sm" variant="danger" onClick={() => steps.remove(item.id)} />
          </li>
        ))}
      </ol>
      <div>
        <Button size="sm" shape="textonly" icon="add" label={t("wizard.addStep")} onClick={steps.add} />
      </div>
    </div>
  );
}
