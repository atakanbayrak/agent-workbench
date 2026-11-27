"use client";

import { useEffect, useState } from "react";
import { Button, Checkbox, InputText, Modal } from "@motif-ui/react";
import { textValue } from "../../../lib/motif";
import { Field, FieldHint } from "../../shared/Field";
import MotifTextarea from "../../shared/MotifTextarea";
import styles from "./Pr.module.css";

export interface PrTarget {
  issueKey: string;
  issueSummary: string;
  worktreePath: string;
  base: string;
  branch: string;
  sessionId?: string;
}

interface Checks {
  ghInstalled: boolean;
  ghLoggedIn: boolean;
  uncommitted: number;
  commits: number;
  existing: { number: number; url: string } | null;
}

interface Props {
  open: boolean;
  target: PrTarget;
  jiraConnected: boolean;
  onClose: () => void;
  onRunInTerminal: (command: string) => void;
  onOpened: (pr: { number: number; url: string; jira?: string }) => void;
}

const post = (body: object) =>
  fetch("/api/github/pr", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    .then(async (r) => ({ ok: r.ok, data: await r.json().catch(() => ({})) }))
    .catch(() => ({ ok: false, data: { error: "Sunucuya ulaşılamadı." } }));

/** Title + description (prefilled from the task), then push + `gh pr create`. */
export default function PrModal({ open, target, jiraConnected, onClose, onRunInTerminal, onOpened }: Props) {
  const [loaded, setLoaded] = useState(false);
  const [checks, setChecks] = useState<Checks | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [draft, setDraft] = useState(false);
  const [jiraComment, setJiraComment] = useState(jiraConnected);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const { ok, data } = await post({ action: "draft", ...target });
    if (!ok) setError(data.error ?? "PR bilgisi hazırlanamadı.");
    else {
      setChecks(data.checks);
      setTitle((t) => t || data.title);
      setBody((b) => b || data.body);
    }
    setLoaded(true);
  };
  useEffect(() => {
    void load();
    // re-check when the user comes back from the terminal / browser (gh install / login)
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = async () => {
    setBusy(true);
    setError(null);
    const { ok, data } = await post({ action: "create", ...target, title, body, draft, jiraComment });
    setBusy(false);
    if (!ok) return setError(data.error ?? "PR açılamadı.");
    onOpened({ number: data.number, url: data.url, jira: data.jira });
  };

  const blocker = !checks
    ? null
    : !checks.ghInstalled
      ? { text: "GitHub CLI (gh) yüklü değil.", action: "Terminalde kur", command: "brew install gh" }
      : !checks.ghLoggedIn
        ? { text: "GitHub'a giriş yapılmamış.", action: "Terminalde giriş yap", command: "gh auth login --hostname github.com --web --git-protocol ssh" }
        : checks.uncommitted > 0
          ? { text: `${checks.uncommitted} commit'lenmemiş değişiklik var — önce değişiklik onayından commit'le.` }
          : checks.commits === 0
            ? { text: `Branch'te ${target.base}'e göre commit yok.` }
            : null;

  const existing = checks?.existing;
  return (
    <Modal
      open={open}
      title={existing ? `PR #${existing.number} zaten açık` : "Pull request aç"}
      subtitle={`${target.issueKey} · ${target.base} ← ${target.branch}`}
      size="lg"
      onClose={onClose}
      buttons={
        existing
          ? [
              <Button key="close" label="Kapat" shape="outline" variant="secondary" onClick={onClose} />,
              <Button key="use" label="Bu PR'ı kaydet" onClick={() => onOpened(existing)} />,
            ]
          : [
              <Button key="cancel" label="Vazgeç" shape="outline" variant="secondary" onClick={onClose} />,
              <Button
                key="open"
                label={busy ? "Push + PR açılıyor…" : draft ? "Draft PR aç" : "PR aç"}
                disabled={busy || !loaded || Boolean(blocker) || !title.trim()}
                onClick={submit}
              />,
            ]
      }
    >
      <div className="stack-lg">
        {!loaded && <p className="muted small">Hazırlanıyor…</p>}
        {blocker && (
          <div className={styles.notice}>
            <span>{blocker.text}</span>
            {"command" in blocker && blocker.command && (
              <Button size="sm" icon="terminal" label={blocker.action} onClick={() => onRunInTerminal(blocker.command!)} />
            )}
          </div>
        )}
        {existing ? (
          <p className="small">
            Bu branch için açık bir PR var:{" "}
            <a href={existing.url} target="_blank" rel="noreferrer">
              {existing.url}
            </a>
          </p>
        ) : (
          loaded && (
            <>
              <Field label="Başlık">
                <InputText value={title} onChange={(v) => setTitle(textValue(v))} maxLength={300} />
              </Field>
              <Field label="Açıklama (Markdown)">
                <MotifTextarea key={loaded ? "ready" : "loading"} defaultValue={body} onChange={setBody} rows={12} />
              </Field>
              <Checkbox size="sm" label="Draft PR olarak aç" checked={draft} onChange={(v) => setDraft(Boolean(v))} />
              {jiraConnected && (
                <Checkbox
                  size="sm"
                  label={`Jira'da ${target.issueKey} issue'suna PR linkini yorum olarak ekle`}
                  checked={jiraComment}
                  onChange={(v) => setJiraComment(Boolean(v))}
                />
              )}
              <FieldHint>
                Branch <code>origin</code>&apos;a push edilir, PR senin GitHub hesabınla (<code>gh</code>) açılır. Kurulum/giriş
                sonrası bu pencereye dönünce durum kendiliğinden yenilenir.
              </FieldHint>
            </>
          )
        )}
        {error && <p className={styles.error}>{error}</p>}
      </div>
    </Modal>
  );
}
