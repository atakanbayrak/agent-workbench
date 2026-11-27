"use client";

import { Button, Modal } from "@motif-ui/react";
import type { Issue, TaskPlan } from "../../../lib/types";
import ContextBox from "../../shared/ContextBox";
import { FieldHint } from "../../shared/Field";
import { useLocale, useT } from "../../providers/I18nProvider";

interface Props {
  open: boolean;
  issue: Issue;
  plan: TaskPlan;
  /** Once the agent has started, the plan can no longer be edited. */
  started: boolean;
  onEditPlan: () => void;
  onClose: () => void;
}

/** Read-only view of the approved plan (prompt + steps), opened from the center header. */
export default function TaskDefinitionModal({ open, issue, plan, started, onEditPlan, onClose }: Props) {
  const t = useT();
  const locale = useLocale();
  const approvedAt = new Date(plan.approvedAt).toLocaleString(locale, { dateStyle: "short", timeStyle: "short" });
  const buttons = started
    ? [<Button key="close" label={t("common.close")} onClick={onClose} />]
    : [
        <Button key="close" label={t("common.close")} shape="outline" variant="secondary" onClick={onClose} />,
        <Button key="edit" label={t("taskDefinition.editPlan")} icon="edit" onClick={onEditPlan} />,
      ];

  return (
    <Modal open={open} title={t("taskDefinition.title")} subtitle={`${issue.key} · ${issue.summary}`} size="md" onClose={onClose} buttons={buttons}>
      <div className="stack-lg">
        <ContextBox title={t("common.prompt")}>{plan.prompt}</ContextBox>
        <ContextBox title={t("taskDefinition.steps", { n: plan.steps.length })}>
          <ol>
            {plan.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </ContextBox>
        <ContextBox title={t("common.branch")}>
          <span className="mono">
            {plan.branch.base} → {plan.branch.name}
          </span>
        </ContextBox>
        <FieldHint>
          {t("taskDefinition.approvedAt", { date: approvedAt })}
          {started ? t("taskDefinition.locked") : ""}
        </FieldHint>
      </div>
    </Modal>
  );
}
