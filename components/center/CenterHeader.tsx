"use client";

import { Button, ProgressBar, Tab } from "@motif-ui/react";
import type { TaskProgress } from "../../lib/tasks";
import type { Task } from "../../lib/types";
import styles from "./CenterPanel.module.css";
import { useT } from "../providers/I18nProvider";
import type { TKey } from "../../lib/i18n";

export type CenterTab = "graph" | "timeline" | "context";

const TABS: { id: CenterTab; title: TKey }[] = [
  { id: "graph", title: "center.tabGraph" },
  { id: "timeline", title: "center.tabTimeline" },
  { id: "context", title: "center.tabContext" },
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
  const t = useT();
  return (
    <div className={styles.header}>
      <div className="stack-xs">
        <div className={styles.title}>
          <span className="mono accent">{task.issueKey}</span> · {task.title}
        </div>
        <div className="row gap muted small">
          <span>
            {t("center.counts", { prompts: task.promptCount, commits: task.commitCount, decisions: task.decisions.length })}
          </span>
          <div className={styles.progress}>
            <ProgressBar progress={progress.percent} size="xs" />
          </div>
          <span>
            {t("center.progress", { done: progress.done, total: progress.total })}
          </span>
        </div>
      </div>
      <div className="spacer" />
      <Tab type="solid" tabs={TABS.map((x) => ({ id: x.id, title: t(x.title) }))} defaultTabId="graph" onTabChange={(id) => onTabChange(id as CenterTab)} />
      <div className="row gap-sm">
        {hasPlan && (
          <Button size="sm" shape="outline" variant="secondary" icon="description" label={t("center.taskDefinition")} onClick={onShowDefinition} />
        )}
        {exec.state !== "none" && (
          <>
            <Button size="sm" shape="outline" variant="danger" icon="restart_alt" label={t("center.reset")} onClick={exec.onReset} />
            <Button size="sm" shape="outline" variant="secondary" icon="open_in_new" label={t("common.openInIde")} onClick={exec.onOpenIde} />
          </>
        )}
        {exec.state === "none" && progress.started ? (
          <Button size="sm" shape="outline" variant="danger" label={t("center.stop")} />
        ) : exec.state === "none" ? (
          <Button size="sm" icon="play_arrow" label={exec.busy ? t("center.preparing") : t("center.run")} disabled={exec.busy} onClick={exec.onRun} />
        ) : exec.state === "prepared" ? (
          <Button size="sm" icon="play_arrow" label={exec.busy ? t("center.starting") : t("center.startClaude")} disabled={exec.busy} onClick={exec.onStartClaude} />
        ) : exec.state === "running" ? (
          <Button size="sm" icon="terminal" label={t("center.showTerminal")} onClick={exec.onShowTerminal} />
        ) : (
          <Button size="sm" variant="success" icon="check" label={t("center.done")} disabled />
        )}
      </div>
    </div>
  );
}
