import type { BranchInfo } from "../../../lib/types";
import ContextBox from "../../shared/ContextBox";
import { FieldHint } from "../../shared/Field";

/** Wizard step: final summary before saving. */
export default function PlanReview({ prompt, steps, branch }: { prompt: string; steps: string[]; branch: BranchInfo }) {
  return (
    <div className="stack-lg">
      <ContextBox title="Prompt">{prompt}</ContextBox>
      <ContextBox title={`Onaylanan adımlar · ${steps.length}`}>
        <ol>
          {steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      </ContextBox>
      <ContextBox title="Branch">
        <span className="mono">
          {branch.base} → {branch.name}
        </span>
      </ContextBox>
      <FieldHint>Kaydettiğinde iş akışı graph olarak görünür ve “Çalıştır”ı bekler.</FieldHint>
    </div>
  );
}
