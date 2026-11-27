"use client";

import { useEffect, useState } from "react";
import { Button, Modal } from "@motif-ui/react";
import type { BranchInfo } from "../../../lib/types";
import { FieldHint } from "../../shared/Field";
import styles from "./ResetTask.module.css";
import { useT } from "../../providers/I18nProvider";

interface Preview {
  worktreeExists: boolean;
  uncommitted: number;
  commits: number;
  branchExists: boolean;
  branchOnRemote: boolean;
}

interface Props {
  open: boolean;
  issueKey: string;
  branch: BranchInfo;
  loadPreview: () => Promise<Preview | string>;
  onClose: () => void;
  onReset: () => Promise<void>;
}

/** Confirms resetting a task to "plan approved, not run yet", showing what will be lost. */
export default function ResetTaskModal({ open, issueKey, branch, loadPreview, onClose, onReset }: Props) {
  const t = useT();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void loadPreview().then((p) => (typeof p === "string" ? setError(p) : setPreview(p)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Modal
      open={open}
      title={t("reset.title", { key: issueKey })}
      subtitle={t("reset.subtitle")}
      size="md"
      onClose={onClose}
      buttons={[
        <Button key="cancel" label={t("common.cancel")} shape="outline" variant="secondary" onClick={onClose} />,
        <Button
          key="reset"
          label={busy ? t("reset.resetting") : t("reset.reset")}
          variant="danger"
          disabled={busy || !preview}
          onClick={async () => {
            setBusy(true);
            await onReset();
            setBusy(false);
          }}
        />,
      ]}
    >
      <div className="stack">
        {error && <p className={styles.error}>{error}</p>}
        {!preview && !error && <p className="muted small">{t("reset.checking")}</p>}
        {preview && (
          <ul className={styles.list}>
            <li>{t("reset.session")}</li>
            {preview.worktreeExists ? (
              <li>{t("reset.worktree", { n: preview.uncommitted })}</li>
            ) : (
              <li className="muted">{t("reset.noWorktree")}</li>
            )}
            {preview.branchExists &&
              (preview.branchOnRemote ? (
                <li className="warn">{t("reset.branchKept", { branch: branch.name, n: preview.commits })}</li>
              ) : (
                <li>{t("reset.branchDeleted", { branch: branch.name, n: preview.commits })}</li>
              ))}
          </ul>
        )}
        <FieldHint>{t("reset.hint")}</FieldHint>
      </div>
    </Modal>
  );
}
