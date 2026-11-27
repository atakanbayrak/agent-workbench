import type { BranchInfo } from "../../../lib/types";
import ContextBox from "../../shared/ContextBox";
import { FieldHint } from "../../shared/Field";
import { useT } from "../../providers/I18nProvider";

/** Wizard step: final summary before saving. */
export default function PlanReview({ prompt, steps, branch }: { prompt: string; steps: string[]; branch: BranchInfo }) {
  const t = useT();
  return (
    <div className="stack-lg">
      <ContextBox title={t("common.prompt")}>{prompt}</ContextBox>
      <ContextBox title={t("wizard.approvedSteps", { n: steps.length })}>
        <ol>
          {steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      </ContextBox>
      <ContextBox title={t("common.branch")}>
        <span className="mono">
          {branch.base} → {branch.name}
        </span>
      </ContextBox>
      <FieldHint>{t("wizard.reviewHint")}</FieldHint>
    </div>
  );
}
