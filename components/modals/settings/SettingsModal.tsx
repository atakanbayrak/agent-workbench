"use client";

import { useEffect, useState } from "react";
import { Button, Modal, Radio, RadioGroup, Select } from "@motif-ui/react";
import { selectOption, selectValue } from "../../../lib/motif";
import { PROMPT_PLACEMENT_OPTIONS } from "../../../lib/settings";
import type { AppSettings } from "../../../lib/types";
import styles from "./Settings.module.css";
import { useT } from "../../providers/I18nProvider";
import { isLocale, LOCALE_NAMES, LOCALES, t as tStatic } from "../../../lib/i18n";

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
        else setError(d.error ?? tStatic("settings.projectsError"));
      })
      .catch(() => setError(tStatic("common.serverUnreachable")));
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
  const t = useT();
  const jira = useJiraProjects(jiraConnected);
  const projectOptions = (jira.projects ?? []).map((p) => ({ label: `${p.key} — ${p.name}`, value: p.key }));
  const placement = PROMPT_PLACEMENT_OPTIONS.find((o) => o.value === settings.promptButtonPlacement);

  return (
    <Modal
      open={open}
      title={t("settings.title")}
      subtitle={t("settings.subtitle")}
      size="md"
      onClose={onClose}
      buttons={[<Button key="close" label={t("common.close")} onClick={onClose} />]}
    >
      <div className="stack-lg">
        <Section title={t("settings.language")} description={t("settings.languageDescription")}>
          <RadioGroup
            name="language"
            orientation="horizontal"
            size="sm"
            value={settings.language}
            onChange={(v) => {
              const next = selectValue(v);
              if (isLocale(next)) onChange({ language: next });
            }}
          >
            {LOCALES.map((l) => (
              <Radio key={l} value={l} label={LOCALE_NAMES[l]} />
            ))}
          </RadioGroup>
        </Section>
        <Section
          title={t("settings.folder")}
          description={t("settings.folderDescription")}
        >
          <div className="row between gap">
            {settings.repoPath ? <code>{settings.repoPath}</code> : <span className="warn small">{t("settings.notSelected")}</span>}
            <Button size="sm" shape="outline" variant="secondary" label={settings.repoPath ? t("common.change") : t("common.select")} onClick={onPickFolder} />
          </div>
        </Section>
        <Section
          title={t("settings.jiraProject")}
          description={t("settings.jiraProjectDescription")}
        >
          {jiraConnected ? (
            <>
              <Select
                size="sm"
                filterable
                loading={!jira.projects && !jira.error}
                placeholder={t("settings.pickProject")}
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
            <p className="muted small">{t("settings.connectJiraFirst")}</p>
          )}
        </Section>
        <Section
          title={t("settings.placement")}
          description={t("settings.placementDescription")}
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
              <Radio key={o.value} value={o.value} label={t(o.label)} />
            ))}
          </RadioGroup>
          {placement && <p className={styles.hint}>{t(placement.description)}</p>}
        </Section>
      </div>
    </Modal>
  );
}
