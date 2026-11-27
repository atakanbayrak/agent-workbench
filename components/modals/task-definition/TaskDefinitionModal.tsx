"use client";

import { Button, Modal } from "@motif-ui/react";
import type { Issue, TaskPlan } from "../../../lib/types";
import ContextBox from "../../shared/ContextBox";
import { FieldHint } from "../../shared/Field";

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
  const approvedAt = new Date(plan.approvedAt).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" });
  const buttons = started
    ? [<Button key="close" label="Kapat" onClick={onClose} />]
    : [
        <Button key="close" label="Kapat" shape="outline" variant="secondary" onClick={onClose} />,
        <Button key="edit" label="Planı düzenle" icon="edit" onClick={onEditPlan} />,
      ];

  return (
    <Modal open={open} title="Görev tanımı" subtitle={`${issue.key} · ${issue.summary}`} size="md" onClose={onClose} buttons={buttons}>
      <div className="stack-lg">
        <ContextBox title="Prompt">{plan.prompt}</ContextBox>
        <ContextBox title={`Adımlar · ${plan.steps.length}`}>
          <ol>
            {plan.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </ContextBox>
        <ContextBox title="Branch">
          <span className="mono">
            {plan.branch.base} → {plan.branch.name}
          </span>
        </ContextBox>
        <FieldHint>
          {approvedAt} tarihinde onaylandı.{started ? " Agent çalıştığı için plan artık düzenlenemez." : ""}
        </FieldHint>
      </div>
    </Modal>
  );
}
