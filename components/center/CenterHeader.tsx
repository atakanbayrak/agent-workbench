"use client";

import { Button, ProgressBar, Tab } from "@motif-ui/react";
import type { TaskProgress } from "../../lib/tasks";
import type { Task } from "../../lib/types";
import styles from "./CenterPanel.module.css";

export type CenterTab = "graph" | "timeline" | "context";

const TABS: { id: CenterTab; title: string }[] = [
  { id: "graph", title: "Graph" },
  { id: "timeline", title: "Zaman çizelgesi" },
  { id: "context", title: "Context" },
];

/** Execute controls: none → (worktree + IDE) prepared → (Claude Code started) running → finished. */
export interface ExecControls {
  state: "none" | "prepared" | "running" | "finished";
  busy: boolean;
  onRun: () => void;
  onStartClaude: () => void;
  onOpenIde: () => void;
  onShowTerminal: () => void;
  onReset: () => void;
}

interface Props {
  task: Task;
  progress: TaskProgress;
  hasPlan: boolean;
  exec: ExecControls;
  onTabChange: (tab: CenterTab) => void;
  onShowDefinition: () => void;
}

/** Task title, counters, progress, view tabs, task definition and Execute / Stop. */
export default function CenterHeader(props: Props) {
  const { task, progress, hasPlan, exec, onTabChange, onShowDefinition } = props;
  return (
    <div className={styles.header}>
      <div className="stack-xs">
        <div className={styles.title}>
          <span className="mono accent">{task.issueKey}</span> · {task.title}
        </div>
        <div className="row gap muted small">
          <span>
            {task.promptCount} prompt · {task.commitCount} commit · {task.decisions.length} karar
          </span>
          <div className={styles.progress}>
            <ProgressBar progress={progress.percent} size="xs" />
          </div>
          <span>
            {progress.done}/{progress.total} adım tamam
          </span>
        </div>
      </div>
      <div className="spacer" />
      <Tab type="solid" tabs={TABS} defaultTabId="graph" onTabChange={(id) => onTabChange(id as CenterTab)} />
      <div className="row gap-sm">
        {hasPlan && (
          <Button size="sm" shape="outline" variant="secondary" icon="description" label="Görev tanımı" onClick={onShowDefinition} />
        )}
        {exec.state !== "none" && (
          <>
            <Button size="sm" shape="outline" variant="danger" icon="restart_alt" label="Sıfırla" onClick={exec.onReset} />
            <Button size="sm" shape="outline" variant="secondary" icon="open_in_new" label="IDE'de aç" onClick={exec.onOpenIde} />
          </>
        )}
        {exec.state === "none" && progress.started ? (
          <Button size="sm" shape="outline" variant="danger" label="Durdur" />
        ) : exec.state === "none" ? (
          <Button size="sm" icon="play_arrow" label={exec.busy ? "Hazırlanıyor…" : "Çalıştır"} disabled={exec.busy} onClick={exec.onRun} />
        ) : exec.state === "prepared" ? (
          <Button size="sm" icon="play_arrow" label={exec.busy ? "Başlatılıyor…" : "Claude'u başlat"} disabled={exec.busy} onClick={exec.onStartClaude} />
        ) : exec.state === "running" ? (
          <Button size="sm" icon="terminal" label="Terminali göster" onClick={exec.onShowTerminal} />
        ) : (
          <Button size="sm" variant="success" icon="check" label="Tamamlandı" disabled />
        )}
      </div>
    </div>
  );
}
