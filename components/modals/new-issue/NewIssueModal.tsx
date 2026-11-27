"use client";

import { useState } from "react";
import { InputText, Modal, Select } from "@motif-ui/react";
import { selectOption, textValue } from "../../../lib/motif";
import { ISSUE_TYPE_OPTIONS, PRIORITY_OPTIONS } from "../../../lib/options";
import type { Issue, IssueType, Priority } from "../../../lib/types";
import { Field, FieldRow } from "../../shared/Field";
import MotifTextarea from "../../shared/MotifTextarea";

interface Props {
  open: boolean;
  nextKey: string;
  onClose: () => void;
  onCreate: (issue: Issue) => void;
}

/** Create a local (non-Jira) issue. Render with a fresh `key` per opening (useModal). */
export default function NewIssueModal({ open, nextKey, onClose, onCreate }: Props) {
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
      title="Yeni iş oluştur"
      subtitle={`Jira'ya bağlı olmayan yerel bir iş · ${nextKey}`}
      size="md"
      onClose={onClose}
      actionButton={{ text: "Oluştur", onClick: submit }}
      alternateButton={{ text: "Vazgeç", onClick: onClose }}
    >
      <div className="stack-lg">
        <Field label="Başlık *" error={summaryMissing && "Başlık gerekli."}>
          <InputText
            value={summary}
            onChange={(v) => setSummary(textValue(v))}
            placeholder="Örn. Offcanvas bileşeni oluştur"
            error={summaryMissing}
            maxLength={200}
          />
        </Field>
        <FieldRow>
          <Field label="Tür">
            <Select
              size="sm"
              data={ISSUE_TYPE_OPTIONS}
              value={type}
              onChange={(v) => setType(selectOption(v, ISSUE_TYPE_OPTIONS) ?? type)}
            />
          </Field>
          <Field label="Öncelik">
            <Select
              size="sm"
              data={PRIORITY_OPTIONS}
              value={priority}
              onChange={(v) => setPriority(selectOption(v, PRIORITY_OPTIONS) ?? priority)}
            />
          </Field>
        </FieldRow>
        <Field label="Açıklama">
          <MotifTextarea
            onChange={setDescription}
            rows={5}
            placeholder="İşin bağlamı, kabul kriterleri, ilgili dosyalar…"
          />
        </Field>
      </div>
    </Modal>
  );
}
