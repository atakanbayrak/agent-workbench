import { InputText, Select } from "@motif-ui/react";
import type { Option } from "../../../lib/options";
import { selectValue, textValue } from "../../../lib/motif";
import type { BranchInfo } from "../../../lib/types";
import { Field, FieldHint, FieldRow } from "../../shared/Field";
import styles from "./PromptWizard.module.css";

interface Props {
  /** The project's branches (or sample ones when no project is selected). */
  baseOptions: Option<string>[];
  fromProject: boolean;
  branch: BranchInfo;
  error: string | null;
  onChange: (branch: BranchInfo) => void;
}

/** Wizard step: which branch to start from and the new branch's name. */
export default function BranchStep({ baseOptions, fromProject, branch, error, onChange }: Props) {
  return (
    <div className="stack-lg">
      <FieldRow>
        <Field label="Hangi branch'ten alınacak?">
          <Select
            size="sm"
            data={baseOptions}
            filterable={baseOptions.length > 8}
            value={branch.base}
            onChange={(v) => onChange({ ...branch, base: selectValue(v) ?? branch.base })}
          />
        </Field>
        <Field label="Yeni branch adı" error={error}>
          <InputText
            size="sm"
            value={branch.name}
            onChange={(v) => onChange({ ...branch, name: textValue(v) })}
            placeholder="feature/mot-123-kisa-aciklama"
            error={Boolean(error)}
          />
        </Field>
      </FieldRow>
      <div className={styles.branchFlow}>
        <span className="mono">{branch.base}</span>
        <span className="muted">→</span>
        <span className="mono accent">{branch.name || "…"}</span>
      </div>
      <FieldHint>
        Çalıştırıldığında bu iş için <code>{branch.base}</code>&apos;den ayrı bir git worktree ve branch açılır; paralel işler
        birbirini etkilemez.{" "}
        {fromProject ? "Branch listesi proje repo'sundan okunuyor." : "Proje klasörü seçilmediği için örnek branch'ler gösteriliyor."}
      </FieldHint>
    </div>
  );
}
