"use client";

import { useState } from "react";
import { taskProgress } from "../../lib/tasks";
import type { Issue, PromptButtonPlacement, Task } from "../../lib/types";
import CenterHeader, { type CenterTab, type ExecControls } from "./CenterHeader";
import DecisionLog from "./DecisionLog";
import EmptyState from "./EmptyState";
import TaskGraph from "./graph/TaskGraph";
import TerminalDock from "./terminal/TerminalDock";
import styles from "./CenterPanel.module.css";
import { useT } from "../providers/I18nProvider";

interface Props {
  task?: Task;
  issue?: Issue;
  hasPlan: boolean;
  promptButtonPlacement: PromptButtonPlacement;
  onCreatePlan: () => void;
  onShowDefinition: () => void;
  exec: ExecControls;
}

export default function CenterPanel(props: Props) {
  const { task, issue, hasPlan, promptButtonPlacement, onCreatePlan, onShowDefinition, exec } = props;
  const [tab, setTab] = useState<CenterTab>("graph");

  return (
    <main className={styles.panel}>
      {issue && task ? (
        <TaskView
          task={task}
          hasPlan={hasPlan}
          tab={tab}
          onTabChange={setTab}
          onShowDefinition={onShowDefinition}
          exec={exec}
        />
      ) : (
        <EmptyState issue={issue} showCreateButton={promptButtonPlacement === "center"} onCreatePlan={onCreatePlan} />
      )}
      {/* Rendered outside the branches above so the shell session survives switching issues. */}
      <TerminalDock />
    </main>
  );
}

interface TaskViewProps {
  task: Task;
  hasPlan: boolean;
  tab: CenterTab;
  onTabChange: (tab: CenterTab) => void;
  onShowDefinition: () => void;
  exec: ExecControls;
}

function TaskView({ task, hasPlan, tab, onTabChange, onShowDefinition, exec }: TaskViewProps) {
  const t = useT();
  const progress = taskProgress(task);
  return (
    <>
      <CenterHeader
        task={task}
        progress={progress}
        hasPlan={hasPlan}
        onTabChange={onTabChange}
        onShowDefinition={onShowDefinition}
        exec={exec}
      />
      <div className={styles.canvas}>
        {tab === "graph" ? (
          <>
            <TaskGraph task={task} started={progress.started} />
            <DecisionLog decisions={task.decisions} />
          </>
        ) : (
          <p className="muted">{t("center.comingSoon", { view: tab === "timeline" ? t("center.tabTimeline") : t("center.tabContext") })}</p>
        )}
      </div>
    </>
  );
}
