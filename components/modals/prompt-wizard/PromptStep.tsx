import { Button } from "@motif-ui/react";
import type { PlanningState } from "../../../hooks/usePlanDrafts";
import type { Issue } from "../../../lib/types";
import ContextBox from "../../shared/ContextBox";
import { Field } from "../../shared/Field";
import MotifTextarea from "../../shared/MotifTextarea";
import StatusDot from "../../shared/StatusDot";
import type { PlanError } from "./useDraftSteps";
import styles from "./PromptWizard.module.css";
import { useT } from "../../providers/I18nProvider";

/** How the steps get generated: the user's Claude Code session, the Claude API, or not possible yet. */
export type PlanMethod = "claude-code" | "api" | "none";

interface Props {
  issue: Issue;
  prompt: string;
  onPromptChange: (prompt: string) => void;
  method: PlanMethod;
  repoPath: string;
  planning?: PlanningState;
  /** API method only. */
  generating: boolean;
  apiError: PlanError | null;
  onLoginClaudeCode: () => void;
  onPickFolder: () => void;
  onShowTerminal: () => void;
}

/** Wizard step 1: write the prompt (pre-filled from the issue description). */
export default function PromptStep(props: Props) {
  const t = useT();
  const { issue, prompt, onPromptChange, method, repoPath, planning, generating, apiError } = props;
  return (
    <div className="stack-lg">
      {issue.description && <ContextBox title={t("wizard.issueDescription")}>{issue.description}</ContextBox>}
      <Field label={t("wizard.promptLabel")}>
        <MotifTextarea
          defaultValue={prompt}
          onChange={onPromptChange}
          rows={6}
          placeholder={t("wizard.promptPlaceholder")}
        />
      </Field>

      {method === "claude-code" && (
        <div className={styles.method}>
          <span className={styles.methodHead}>
            <StatusDot ok /> {t("wizard.ccMethod")}
          </span>
          <span>{t("wizard.ccExplain")}</span>
          <div className={styles.methodRow}>
            {repoPath ? (
              <span className="muted">
                {t("wizard.projectFolder")} <code>{repoPath}</code>
              </span>
            ) : (
              <span className={styles.warnText}>{t("wizard.noFolder")}</span>
            )}
            <Button size="xs" shape="textonly" label={repoPath ? t("common.change") : t("wizard.pickFolder")} onClick={props.onPickFolder} />
          </div>
        </div>
      )}

      {method === "api" && (
        <div className={styles.method}>
          <span className={styles.methodHead}>
            <StatusDot ok /> {t("wizard.apiMethod")}
          </span>
          {generating ? (
            <span className={styles.working}>
              <span className={styles.spinner} aria-hidden="true" /> {t("wizard.apiWorking")}
            </span>
          ) : (
            <span>{t("wizard.apiExplain")}</span>
          )}
        </div>
      )}

      {method === "none" && (
        <div className={styles.notice}>
          <span>{t("wizard.needLogin")}</span>
          <Button size="sm" icon="terminal" label={t("common.loginInTerminal")} onClick={props.onLoginClaudeCode} />
        </div>
      )}

      {planning?.status === "waiting" && (
        <div className={styles.notice}>
          <span className={styles.working}>
            <span className={styles.spinner} aria-hidden="true" /> {t("wizard.ccWorking")}
          </span>
          <Button size="sm" shape="outline" variant="secondary" label={t("center.showTerminal")} onClick={props.onShowTerminal} />
        </div>
      )}
      {planning?.status === "error" && <p className={styles.error}>{planning.error}</p>}
      {apiError && <p className={styles.error}>{apiError.message}</p>}
    </div>
  );
}
