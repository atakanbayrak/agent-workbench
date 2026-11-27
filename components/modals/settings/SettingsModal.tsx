"use client";

import { useEffect, useState } from "react";
import { Button, Modal, Radio, RadioGroup, Select } from "@motif-ui/react";
import { selectOption, selectValue } from "../../../lib/motif";
import { PROMPT_PLACEMENT_OPTIONS } from "../../../lib/settings";
import type { AppSettings } from "../../../lib/types";
import styles from "./Settings.module.css";

interface Props {
  open: boolean;
  settings: AppSettings;
  onChange: (patch: Partial<AppSettings>) => void;
  onPickFolder: () => void;
  onClose: () => void;
  jiraConnected: boolean;
}

/** Projects the user can browse in Jira, for the project picker. */
function useJiraProjects(enabled: boolean) {
  const [projects, setProjects] = useState<{ key: string; name: string }[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) return;
    fetch("/api/jira/projects", { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (r.ok) setProjects(d.projects);
        else setError(d.error ?? "Projeler alınamadı.");
      })
      .catch(() => setError("Sunucuya ulaşılamadı."));
  }, [enabled]);
  return { projects, error };
}

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <h3>{title}</h3>
        <p className="muted small">{description}</p>
      </div>
      {children}
    </section>
  );
}

/** User preferences. Changes apply immediately. */
export default function SettingsModal({ open, settings, onChange, onPickFolder, onClose, jiraConnected }: Props) {
  const jira = useJiraProjects(jiraConnected);
  const projectOptions = (jira.projects ?? []).map((p) => ({ label: `${p.key} — ${p.name}`, value: p.key }));
  const placement = PROMPT_PLACEMENT_OPTIONS.find((o) => o.value === settings.promptButtonPlacement);

  return (
    <Modal
      open={open}
      title="Ayarlar"
      subtitle="Değişiklikler hemen uygulanır ve bu tarayıcıda saklanır."
      size="md"
      onClose={onClose}
      buttons={[<Button key="close" label="Kapat" onClick={onClose} />]}
    >
      <div className="stack-lg">
        <Section
          title="Proje klasörü"
          description="Claude Code'un çalışacağı repo'nun tam yolu. Planlama burada yapılır; ileride her iş için buradan worktree açılacak."
        >
          <div className="row between gap">
            {settings.repoPath ? <code>{settings.repoPath}</code> : <span className="warn small">Seçilmedi</span>}
            <Button size="sm" shape="outline" variant="secondary" label={settings.repoPath ? "Değiştir" : "Seç"} onClick={onPickFolder} />
          </div>
        </Section>
        <Section
          title="Jira projesi"
          description="Bu projede sana atanmış, bitmemiş (To Do + In Progress) işler sol panele gelir."
        >
          {jiraConnected ? (
            <>
              <Select
                size="sm"
                filterable
                loading={!jira.projects && !jira.error}
                placeholder="Proje seç"
                data={projectOptions}
                value={settings.jiraProject}
                onChange={(v) => {
                  const key = selectValue(v);
                  if (key) onChange({ jiraProject: key });
                }}
              />
              {jira.error && <p className="bad small">{jira.error}</p>}
            </>
          ) : (
            <p className="muted small">Proje seçmek için önce Jira&apos;yı bağla.</p>
          )}
        </Section>
        <Section
          title="Prompt oluşturma"
          description="Plan olmayan bir iş seçildiğinde “Prompt oluştur” butonu nerede görünsün? İkisi de aynı görev planı penceresini açar."
        >
          <RadioGroup
            name="promptButtonPlacement"
            orientation="vertical"
            size="sm"
            value={settings.promptButtonPlacement}
            onChange={(v) => {
              const next = selectOption(v, PROMPT_PLACEMENT_OPTIONS);
              if (next) onChange({ promptButtonPlacement: next });
            }}
          >
            {PROMPT_PLACEMENT_OPTIONS.map((o) => (
              <Radio key={o.value} value={o.value} label={o.label} />
            ))}
          </RadioGroup>
          {placement && <p className={styles.hint}>{placement.description}</p>}
        </Section>
      </div>
    </Modal>
  );
}
