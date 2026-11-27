import { Button } from "@motif-ui/react";
import type { PlanningState } from "../../../hooks/usePlanDrafts";
import type { Issue } from "../../../lib/types";
import ContextBox from "../../shared/ContextBox";
import { Field } from "../../shared/Field";
import MotifTextarea from "../../shared/MotifTextarea";
import StatusDot from "../../shared/StatusDot";
import type { PlanError } from "./useDraftSteps";
import styles from "./PromptWizard.module.css";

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
  const { issue, prompt, onPromptChange, method, repoPath, planning, generating, apiError } = props;
  return (
    <div className="stack-lg">
      {issue.description && <ContextBox title="İş açıklaması">{issue.description}</ContextBox>}
      <Field label="Agent'a ne yaptırmak istiyorsun?">
        <MotifTextarea
          defaultValue={prompt}
          onChange={onPromptChange}
          rows={6}
          placeholder="Örn. Drawer'ı temel alarak erişilebilir bir Offcanvas bileşeni yaz. useModalOverlay hook'unu kullan."
        />
      </Field>

      {method === "claude-code" && (
        <div className={styles.method}>
          <span className={styles.methodHead}>
            <StatusDot ok /> Adımları Claude Code çıkaracak
          </span>
          <span>
            “İleri” dediğinde alttaki terminalde kendi Claude Code oturumun <strong>plan modunda</strong> açılır: kodu okur,
            hiçbir dosyayı değiştirmez ve adımları buraya gönderir. Adımlar gelince bu pencere kendiliğinden açılır.
          </span>
          <div className={styles.methodRow}>
            {repoPath ? (
              <span className="muted">
                Proje klasörü: <code>{repoPath}</code>
              </span>
            ) : (
              <span className={styles.warnText}>Proje klasörü seçilmedi — Claude kodu görmeden planlar.</span>
            )}
            <Button size="xs" shape="textonly" label={repoPath ? "Değiştir" : "Proje klasörü seç"} onClick={props.onPickFolder} />
          </div>
        </div>
      )}

      {method === "api" && (
        <div className={styles.method}>
          <span className={styles.methodHead}>
            <StatusDot ok /> Adımları Claude API çıkaracak
          </span>
          {generating ? (
            <span className={styles.working}>
              <span className={styles.spinner} aria-hidden="true" /> Claude prompt&apos;u adımlara bölüyor…
            </span>
          ) : (
            <span>“İleri” dediğinde Claude prompt&apos;u adımlara böler; sonraki ekranda onaylarsın.</span>
          )}
        </div>
      )}

      {method === "none" && (
        <div className={styles.notice}>
          <span>Adımları Claude çıkarır. Önce terminalde Claude Code&apos;a giriş yap (şirket hesabınla, SSO).</span>
          <Button size="sm" icon="terminal" label="Terminalde giriş yap" onClick={props.onLoginClaudeCode} />
        </div>
      )}

      {planning?.status === "waiting" && (
        <div className={styles.notice}>
          <span className={styles.working}>
            <span className={styles.spinner} aria-hidden="true" /> Claude Code terminalde adımları çıkarıyor…
          </span>
          <Button size="sm" shape="outline" variant="secondary" label="Terminali göster" onClick={props.onShowTerminal} />
        </div>
      )}
      {planning?.status === "error" && <p className={styles.error}>{planning.error}</p>}
      {apiError && <p className={styles.error}>{apiError.message}</p>}
    </div>
  );
}
