"use client";

import { useState } from "react";
import { InputText, Modal, Select } from "@motif-ui/react";
import { selectOption, textValue } from "../../../lib/motif";
import { ISSUE_TYPE_OPTIONS, PRIORITY_OPTIONS } from "../../../lib/options";
import type { Issue, IssueType, Priority } from "../../../lib/types";
import { Field, FieldRow } from "../../shared/Field";
import MotifTextarea from "../../shared/MotifTextarea";
import { useT } from "../../providers/I18nProvider";

interface Props {
  open: boolean;
  nextKey: string;
  onClose: () => void;
  onCreate: (issue: Issue) => void;
}

/** Create a local (non-Jira) issue. Render with a fresh `key` per opening (useModal). */
export default function NewIssueModal({ open, nextKey, onClose, onCreate }: Props) {
  const t = useT();
  const [summary, setSummary] = useState("");
  const [type, setType] = useState<IssueType>("Task");
  const [priority, setPriority] = useState<Priority>("Orta");
  const [description, setDescription] = useState("");
  const [touched, setTouched] = useState(false);
  const summaryMissing = touched && !summary.trim();

  const submit = () => {
    setTouched(true);
    if (!summary.trim()) return;
    onCreate({
      key: nextKey,
      source: "custom",
      type,
      priority,
      summary: summary.trim(),
      description: description.trim() || undefined,
    });
  };

  return (
    <Modal
      open={open}
      title={t("newIssue.title")}
      subtitle={t("newIssue.subtitle", { key: nextKey })}
      size="md"
      onClose={onClose}
      actionButton={{ text: t("newIssue.create"), onClick: submit }}
      alternateButton={{ text: t("common.cancel"), onClick: onClose }}
    >
      <div className="stack-lg">
        <Field label={t("newIssue.summary")} error={summaryMissing && t("newIssue.summaryRequired")}>
          <InputText
            value={summary}
            onChange={(v) => setSummary(textValue(v))}
            placeholder={t("newIssue.summaryPlaceholder")}
            error={summaryMissing}
            maxLength={200}
          />
        </Field>
        <FieldRow>
          <Field label={t("newIssue.type")}>
            <Select
              size="sm"
              data={ISSUE_TYPE_OPTIONS}
              value={type}
              onChange={(v) => setType(selectOption(v, ISSUE_TYPE_OPTIONS) ?? type)}
            />
          </Field>
          <Field label={t("newIssue.priority")}>
            <Select
              size="sm"
              data={PRIORITY_OPTIONS.map((o) => ({ ...o, label: t(`priority.${o.value}`) }))}
              value={priority}
              onChange={(v) => setPriority(selectOption(v, PRIORITY_OPTIONS) ?? priority)}
            />
          </Field>
        </FieldRow>
        <Field label={t("newIssue.description")}>
          <MotifTextarea
            onChange={setDescription}
            rows={5}
            placeholder={t("newIssue.descriptionPlaceholder")}
          />
        </Field>
      </div>
    </Modal>
  );
}
