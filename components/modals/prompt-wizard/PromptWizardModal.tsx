"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Modal, Stepper, useStepper } from "@motif-ui/react";
import type { PlanDraft } from "../../../hooks/usePlanDrafts";
import { validateBranchName } from "../../../lib/branches";
import type { Option } from "../../../lib/options";
import type { BranchInfo, Issue, TaskPlan } from "../../../lib/types";
import BranchStep from "./BranchStep";
import PlanReview from "./PlanReview";
import PromptStep, { type PlanMethod } from "./PromptStep";
import StepsEditor from "./StepsEditor";
import { useDraftSteps } from "./useDraftSteps";
import styles from "./PromptWizard.module.css";

interface Props {
  open: boolean;
  issue: Issue;
  existing?: TaskPlan;
  /** Unsaved input kept by the Workbench (survives closing the wizard). */
  draft: PlanDraft;
  onDraftChange: (patch: Partial<PlanDraft>) => void;
  method: PlanMethod;
  repoPath: string;
  baseBranchOptions: Option<string>[];
  branchesFromProject: boolean;
  /** Starts planning in the user's Claude Code session; returns an error message or null. The wizard closes. */
  onStartClaudeCodePlanning: (prompt: string) => Promise<string | null>;
  onLoginClaudeCode: () => void;
  onPickFolder: () => void;
  onShowTerminal: () => void;
  onClose: () => void;
  onSave: (plan: TaskPlan) => void;
}

const STEP = { prompt: 0, items: 1, branch: 2, review: 3, done: 4 } as const; // done: past the last item → all completed

/** Prompt → steps (by Claude) → branch → approve. Render with a fresh `key` per opening (useModal). */
export default function PromptWizardModal(props: Props) {
  const { open, issue, existing, draft, onDraftChange, method, onClose } = props;

  // Steps that just arrived from Claude Code: open directly on the step list.
  const stepsWaiting = draft.planning?.status === "received" && Boolean(draft.generated);
  const stepper = useStepper(stepsWaiting ? STEP.items : STEP.prompt);
  const active = stepper.activeStep;

  const [prompt, setPromptState] = useState(draft.prompt);
  const [branch, setBranchState] = useState<BranchInfo>(existing?.branch && !draft.branchTouched ? existing.branch : draft.branch);
  const [branchError, setBranchError] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const steps = useDraftSteps(issue, existing, draft.generated);

  const setPrompt = (p: string) => {
    setPromptState(p);
    onDraftChange({ prompt: p });
  };
  const setBranch = (b: BranchInfo) => {
    setBranchState(b);
    setBranchError(null);
    onDraftChange({ branch: b, branchTouched: true });
  };

  // Claude's branch suggestion (arrives with the steps) unless the user already chose one.
  useEffect(() => {
    if (!draft.branchTouched) setBranchState(draft.branch);
  }, [draft.branch, draft.branchTouched]);

  const closeTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const askClaude = async () => {
    setStartError(null);
    if (method === "api") {
      if (await steps.generate(prompt)) stepper.goToStep(STEP.items);
      return;
    }
    const error = await props.onStartClaudeCodePlanning(prompt);
    if (error) setStartError(error);
  };

  const toBranch = () => stepper.goToStep(STEP.branch);
  const toReview = () => {
    const error = validateBranchName(branch.name, branch.base);
    if (error) return setBranchError(error);
    stepper.goToStep(STEP.review);
  };

  const save = () => {
    props.onSave({
      issueKey: issue.key,
      prompt: prompt.trim(),
      steps: steps.approved.map((i) => i.text.trim()),
      branch: { base: branch.base, name: branch.name.trim() },
      approvedAt: new Date().toISOString(),
    });
    stepper.goToStep(STEP.done); // every stepper item shows as completed…
    closeTimer.current = window.setTimeout(onClose, 900); // …then the graph behind takes over
  };

  const waiting = draft.planning?.status === "waiting";
  const back = (to: number) => (
    <Button key="back" label="Geri" shape="outline" variant="secondary" onClick={() => stepper.goToStep(to)} />
  );
  const askLabel = method === "claude-code" ? "Claude Code ile adımları çıkar" : "Claude ile adımları çıkar";

  const footer =
    active === STEP.prompt
      ? [
          <Button key="cancel" label="Vazgeç" shape="textonly" variant="secondary" onClick={onClose} />,
          steps.isFresh(prompt) ? (
            <Button key="next" label="İleri" onClick={() => stepper.goToStep(STEP.items)} />
          ) : (
            <Button
              key="next"
              label={steps.generating ? "Claude çalışıyor…" : waiting ? "Yeniden başlat" : askLabel}
              disabled={!prompt.trim() || steps.generating || method === "none"}
              onClick={askClaude}
            />
          ),
        ]
      : active === STEP.items
        ? [
            back(STEP.prompt),
            <Button key="next" label={`Onayla (${steps.approved.length})`} disabled={steps.approved.length === 0} onClick={toBranch} />,
          ]
        : active === STEP.branch
          ? [back(STEP.items), <Button key="next" label="İleri" onClick={toReview} />]
          : active === STEP.review
            ? [back(STEP.branch), <Button key="save" label="Onayla ve graph'ı oluştur" variant="success" onClick={save} />]
            : [];

  return (
    <Modal open={open} title="Görev planı" subtitle={`${issue.key} · ${issue.summary}`} size="lg" onClose={onClose} buttons={footer}>
      <div className={styles.wizard}>
        <Stepper state={stepper} hideNavigation stepType="number" variant="primary">
          <Stepper.Item title="Prompt" />
          <Stepper.Item title="Adımlar" />
          <Stepper.Item title="Branch" />
          <Stepper.Item title="Onay" />
        </Stepper>
        <div className={styles.body}>
          {active === STEP.prompt && (
            <>
              <PromptStep
                issue={issue}
                prompt={prompt}
                onPromptChange={setPrompt}
                method={method}
                repoPath={props.repoPath}
                planning={draft.planning}
                generating={steps.generating}
                apiError={steps.error}
                onLoginClaudeCode={props.onLoginClaudeCode}
                onPickFolder={props.onPickFolder}
                onShowTerminal={props.onShowTerminal}
              />
              {startError && <p className={styles.error}>{startError}</p>}
            </>
          )}
          {active === STEP.items && (
            <StepsEditor
              steps={steps}
              onRegenerate={() => {
                stepper.goToStep(STEP.prompt);
                void askClaude();
              }}
            />
          )}
          {active === STEP.branch && (
            <BranchStep
              baseOptions={props.baseBranchOptions}
              fromProject={props.branchesFromProject}
              branch={branch}
              error={branchError}
              onChange={setBranch}
            />
          )}
          {active === STEP.review && (
            <PlanReview prompt={prompt.trim()} steps={steps.approved.map((i) => i.text.trim())} branch={branch} />
          )}
          {active >= STEP.done && (
            <div className={styles.done}>
              <span className={styles.doneIcon}>✓</span>
              <strong>Plan onaylandı</strong>
              <span className="muted small">İş akışı graph&apos;ı oluşturuldu; “Çalıştır”ı bekliyor.</span>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
