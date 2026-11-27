import { InputText, Select } from "@motif-ui/react";
import type { Option } from "../../../lib/options";
import { selectValue, textValue } from "../../../lib/motif";
import type { BranchInfo } from "../../../lib/types";
import { Field, FieldHint, FieldRow } from "../../shared/Field";
import styles from "./PromptWizard.module.css";
import { useT } from "../../providers/I18nProvider";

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
  const t = useT();
  return (
    <div className="stack-lg">
      <FieldRow>
        <Field label={t("wizard.baseBranch")}>
          <Select
            size="sm"
            data={baseOptions}
            filterable={baseOptions.length > 8}
            value={branch.base}
            onChange={(v) => onChange({ ...branch, base: selectValue(v) ?? branch.base })}
          />
        </Field>
        <Field label={t("wizard.newBranch")} error={error}>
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
        {t("wizard.branchHint", { base: branch.base })}{" "}
        {fromProject ? t("wizard.branchesFromRepo") : t("wizard.branchesSample")}
      </FieldHint>
    </div>
  );
}
