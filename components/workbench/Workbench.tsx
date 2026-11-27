"use client";

import { useEffect, useRef, useState } from "react";
import { Toast } from "@motif-ui/react";
import { useConnections } from "../../hooks/useConnections";
import { useExecution } from "../../hooks/useExecution";
import { useGithubPrs, useGithubRepos } from "../../hooks/useGithub";
import { useIssues } from "../../hooks/useIssues";
import { useJiraIssues } from "../../hooks/useJiraIssues";
import { usePlanDrafts } from "../../hooks/usePlanDrafts";
import { useModal } from "../../hooks/useModal";
import { usePlans } from "../../hooks/usePlans";
import { useProject } from "../../hooks/useProject";
import { useReviewQueue } from "../../hooks/useReviewQueue";
import { useSettings } from "../../hooks/useSettings";
import { baseBranchOptions } from "../../lib/branches";
import { nextCustomKey } from "../../lib/issues";
import { taskFromExecution, taskFromPlan, taskProgress } from "../../lib/tasks";
import { restartTerminal, runInTerminal, showTerminal } from "../../lib/terminalBus";
import type { ChangedFile, Connections, Issue, OpenedPr, PendingDecision, ReviewItem, Task, TaskPlan, WorkspaceInfo } from "../../lib/types";
import CenterPanel from "../center/CenterPanel";
import { GraphActionsContext, type GraphActions } from "../center/graph/GraphActions";
import LeftSidebar from "../left-sidebar/LeftSidebar";
import ConnectionsModal, { type ConnectionsView } from "../modals/connections/ConnectionsModal";
import DecisionModal from "../modals/decision/DecisionModal";
import ResetTaskModal from "../modals/reset-task/ResetTaskModal";
import RestartModal from "../modals/restart/RestartModal";
import ReviewModal from "../modals/review/ReviewModal";
import ReviewItemModal from "../modals/review-item/ReviewItemModal";
import PrModal, { type PrTarget } from "../modals/pull-request/PrModal";
import NewIssueModal from "../modals/new-issue/NewIssueModal";
import ProjectFolderModal from "../modals/project-folder/ProjectFolderModal";
import PromptWizardModal from "../modals/prompt-wizard/PromptWizardModal";
import SettingsModal from "../modals/settings/SettingsModal";
import TaskDefinitionModal from "../modals/task-definition/TaskDefinitionModal";
import Navbar from "../navbar/Navbar";
import GithubPrPanel from "../right-sidebar/GithubPrPanel";
import RightSidebar from "../right-sidebar/RightSidebar";
import styles from "./Workbench.module.css";

interface Props {
  workspace: WorkspaceInfo;
  connections: Connections;
  jiraIssues: Issue[];
  seedPlans: Record<string, TaskPlan>;
  /** Live task data. Static for now; comes from the agent + DB from step 3. */
  tasks: Record<string, Task>;
  reviewItems: ReviewItem[];
  openedPrs: OpenedPr[];
}

const TOAST = { position: "bottomRight" } as const;

/** App shell: navbar + three columns, plus the modals. State lives in hooks/. */
export default function Workbench(props: Props) {
  const { workspace, seedPlans, tasks, reviewItems, openedPrs } = props;
  const toast = Toast();

  const { plans, savePlan } = usePlans(seedPlans);
  const { settings, updateSettings } = useSettings();
  const { connections, setConnections, refresh: refreshConnections } = useConnections(props.connections);
  // Real Jira issues once connected; the sample issues otherwise.
  const { jiraIssues: liveJira, jiraError, jiraLoading, refreshJira } = useJiraIssues(connections.jira.connected, settings.jiraProject);
  const jiraIssues = connections.jira.connected ? (liveJira ?? []) : props.jiraIssues;
  const { issues, customIssues, sourceFilter, setSourceFilter, selectedIssue, select, addCustomIssue } =
    useIssues(jiraIssues);
  const { project, projectError, refreshProject } = useProject(settings.repoPath);

  const newIssueModal = useModal("new-issue");
  const wizardModal = useModal("wizard");
  const connectionsModal = useModal<ConnectionsView>("connections");
  const settingsModal = useModal("settings");
  const definitionModal = useModal("definition");
  const folderModal = useModal("folder");
  const decisionModal = useModal<PendingDecision>("decision");
  const reviewModal = useModal("review");
  const reviewItemModal = useModal<ReviewItem>("review-item");
  const prModal = useModal<PrTarget>("pull-request");
  const liveReviews = useReviewQueue();
  // Live tasks first; sample items only for issues that have no live entry. Tasks with a PR move to the PR tab.
  const reviewQueue = [
    ...liveReviews.filter((r) => r.status !== "pr-opened"),
    ...reviewItems.filter((r) => !liveReviews.some((l) => l.issueKey === r.issueKey)),
  ];
  const livePrs: OpenedPr[] = Object.values(plans)
    .filter((p) => p.pr)
    .map((p) => ({
      issueKey: p.issueKey,
      title: issues.find((i) => i.key === p.issueKey)?.summary ?? p.issueKey,
      number: p.pr!.number,
      state: "Review'da",
      url: p.pr!.url,
    }));
  const prList = [...livePrs, ...openedPrs.filter((pr) => !livePrs.some((l) => l.issueKey === pr.issueKey))];

  // "PR açıldı" tab with GitHub connected: the selected repo's open PRs (default: the project's origin repo).
  const githubConnected = connections.github.connected;
  const { repos, suggested, reposError } = useGithubRepos(githubConnected, settings.repoPath);
  const githubRepo = settings.githubRepo || suggested || "";
  const { prs, prsError, prsLoading, refreshPrs } = useGithubPrs(githubConnected, githubRepo, settings.githubMine);

  /** Stores an opened PR on its plan (and tells the user). */
  const onPrOpened = (issueKey: string, pr: { number: number; url: string; jira?: string }) => {
    const p = plans[issueKey];
    if (p) savePlan({ ...p, pr: { number: pr.number, url: pr.url } });
    prModal.close();
    reviewItemModal.close();
    toast.success(`PR #${pr.number} açıldı.`, { ...TOAST, title: "GitHub" });
    void refreshPrs();
    if (pr.jira === "commented") toast.success(`${issueKey} issue'suna PR linki eklendi.`, { ...TOAST, title: "Jira" });
    else if (pr.jira && pr.jira !== "skipped") toast.warning(`Jira yorumu eklenemedi: ${pr.jira}`, TOAST);
    void refreshExecution();
  };
  const resetModal = useModal("reset-task");
  const restartModal = useModal<{ plan: TaskPlan; changes: ChangedFile[] }>("restart");

  const plan = selectedIssue ? plans[selectedIssue.key] : undefined;
  const sessionId = plan?.execution?.sessionId;
  const { execution, executionLost, refreshExecution } = useExecution(sessionId);
  const task =
    selectedIssue &&
    (tasks[selectedIssue.key] ??
      (plan ? (execution ? taskFromExecution(selectedIssue, plan, execution) : taskFromPlan(selectedIssue, plan)) : undefined));

  // Execute, part 1: the task's git worktree + branch, opened in the IDE.
  const [executing, setExecuting] = useState(false);
  const post = (url: string, body: object) =>
    fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(async (r) => ({ ok: r.ok, data: await r.json().catch(() => ({})) }))
      .catch(() => ({ ok: false, data: { error: "Sunucuya ulaşılamadı." } }));

  /** Execute: worktree + IDE (once), then the user's Claude Code session in the worktree. */
  const run = async () => {
    if (!plan || !selectedIssue) return;
    if (!settings.repoPath) {
      toast.info("Önce proje klasörünü seç.", TOAST);
      return folderModal.open();
    }
    if (!connections.claudeCode.loggedIn) {
      toast.info("Önce terminalde Claude Code'a giriş yap.", TOAST);
      return connectionsModal.open("list");
    }
    setExecuting(true);
    let worktreePath = plan.execution?.worktreePath;
    if (!worktreePath) {
      const { ok, data } = await post("/api/local/execute", {
        repoPath: settings.repoPath,
        base: plan.branch.base,
        branch: plan.branch.name,
      });
      if (!ok) {
        setExecuting(false);
        return toast.danger(data.error ?? "Çalıştırılamadı.", { ...TOAST, title: "Çalıştırılamadı" });
      }
      worktreePath = data.worktreePath as string;
      if (data.ideError) toast.warning(`Worktree hazır, ama IDE açılamadı: ${data.ideError}`, TOAST);
    }
    await startOrConfirm({ ...plan, execution: { worktreePath, preparedAt: new Date().toISOString() } });
    setExecuting(false);
  };

  /** Leftovers from an earlier run? Ask whether to revert them before starting Claude again. */
  const startOrConfirm = async (p: TaskPlan) => {
    if (!p.execution) return;
    const { ok, data } = await post("/api/local/worktree", { path: p.execution.worktreePath, action: "status" });
    const changes = (ok ? data.changes : []) as ChangedFile[];
    if (changes.length > 0) {
      savePlan(p);
      return restartModal.open({ plan: p, changes });
    }
    await startClaude(p);
  };

  /** Starts Claude Code in the plan's worktree (typed into the terminal) and remembers the session. */
  const startClaude = async (p: typeof plan & {}) => {
    if (!selectedIssue || !p.execution) return;
    const { ok, data } = await post("/api/execution", {
      issue: { key: selectedIssue.key, summary: selectedIssue.summary },
      plan: { prompt: p.prompt, steps: p.steps, branch: p.branch },
      worktreePath: p.execution.worktreePath,
    });
    if (!ok) {
      savePlan(p); // keep the worktree, the user can retry "Claude'u başlat"
      return toast.danger(data.error ?? "Claude başlatılamadı.", TOAST);
    }
    savePlan({ ...p, execution: { ...p.execution, sessionId: data.id as string } });
    runInTerminal(data.command as string, { fresh: true }); // a new shell ends any earlier Claude run
    toast.info("Claude Code terminalde başlıyor. İlk açılışta klasöre güven ve MCP sorularını onayla.", TOAST);
  };

  const openIde = async () => {
    if (!plan?.execution) return;
    const { ok, data } = await post("/api/local/open-ide", { path: plan.execution.worktreePath });
    if (!ok) toast.danger(data.error ?? "IDE açılamadı.", TOAST);
  };

  const graphActions: GraphActions = {
    openDecision: (d) => decisionModal.open(d),
    openReview: () => reviewModal.open(),
    openIde: () => void openIde(),
    openPr: () => {
      if (!plan?.execution || !selectedIssue) return;
      prModal.open({
        issueKey: selectedIssue.key,
        issueSummary: selectedIssue.summary,
        worktreePath: plan.execution.worktreePath,
        base: plan.branch.base,
        branch: plan.branch.name,
        sessionId,
      });
    },
  };

  /** POSTs to a running task's endpoint; returns an error message or null, then refreshes the graph. */
  const execPost = async (path: string, body: object, fallback: string) => {
    const { ok, data } = await post(`/api/execution/${sessionId}/${path}`, body);
    await refreshExecution();
    return ok ? null : ((data.error as string) ?? fallback);
  };

  // Notify when Claude needs the developer (a decision, or the final review).
  const seenAsks = useRef(new Set<string>());
  useEffect(() => {
    if (!execution) return;
    const ask = (id: string, fn: () => void) => {
      const key = `${execution.id}:${id}`;
      if (!seenAsks.current.has(key)) {
        seenAsks.current.add(key);
        fn();
      }
    };
    for (const d of execution.decisions) {
      if (d.answer === undefined) ask(d.id, () => toast.warning(`Karar bekleniyor (adım ${d.step}). Graph'ta “Kararı incele”.`, TOAST));
    }
    const r = execution.reviews[execution.reviews.length - 1];
    if (r?.status === "pending") ask(r.id, () => toast.info("Tüm adımlar bitti — değişiklikler onayını bekliyor.", { ...TOAST, title: "Review" }));
  }, [execution, toast]);

  const execState = !plan?.execution
    ? "none"
    : !sessionId || executionLost
      ? "prepared"
      : execution?.outcome?.kind === "committed"
        ? "finished"
        : "running";

  // Claude Code planning: steps arrive while the wizard is closed → reopen it on that issue.
  const { getDraft, updateDraft, clearDraft, startClaudeCodePlanning } = usePlanDrafts((issueKey) => {
    toast.success(`${issueKey} için adımlar hazır. Onayını bekliyor.`, TOAST);
    select(issueKey);
    wizardModal.open();
  }, project?.defaultBranch);
  const planMethod = connections.claudeCode.loggedIn ? "claude-code" : connections.ai.connected ? "api" : "none";

  /** Closes the wizard (its draft is kept) and runs something else. */
  const leaveWizard = (then: () => void) => {
    wizardModal.close();
    then();
  };

  // Toast when a terminal login/logout is detected by polling.
  const prevClaudeCode = useRef(connections.claudeCode.loggedIn);
  useEffect(() => {
    const now = connections.claudeCode.loggedIn;
    if (now !== prevClaudeCode.current) {
      if (now) toast.success("Claude Code girişi algılandı.", TOAST);
      else toast.info("Claude Code oturumu kapandı.", TOAST);
      prevClaudeCode.current = now;
    }
  }, [connections.claudeCode.loggedIn, toast]);

  const onConnectionsChange = (next: Connections) => {
    if (next.jira.connected && !connections.jira.connected) toast.success("Jira bağlandı; işlerin yükleniyor.", TOAST);
    if (next.ai.connected && !connections.ai.connected) toast.success("Claude bağlandı.", TOAST);
    if (!next.ai.connected && connections.ai.connected) toast.info("Claude bağlantısı kaldırıldı.", TOAST);
    setConnections(next);
  };

  return (
    <div className={styles.app}>
      <Navbar
        workspace={workspace}
        connections={connections}
        onOpenConnections={connectionsModal.open}
        onOpenSettings={() => settingsModal.open()}
        project={project}
        projectError={projectError}
        onPickProject={() => folderModal.open()}
      />
      <div className={styles.columns}>
        <LeftSidebar
          issues={issues}
          sourceFilter={sourceFilter}
          onSourceFilterChange={setSourceFilter}
          jira={{ connected: connections.jira.connected, loading: jiraLoading, error: jiraError, project: settings.jiraProject }}
          onRefreshJira={() => void refreshJira()}
          onConnectJira={() => connectionsModal.open("jira")}
          selectedIssue={selectedIssue}
          onSelect={select}
          plan={plan}
          promptButtonPlacement={settings.promptButtonPlacement}
          onNewIssue={() => newIssueModal.open()}
          onCreatePlan={() => wizardModal.open()}
        />
        <GraphActionsContext.Provider value={sessionId ? graphActions : null}>
        <CenterPanel
          task={task}
          issue={selectedIssue}
          hasPlan={Boolean(plan)}
          promptButtonPlacement={settings.promptButtonPlacement}
          onCreatePlan={() => wizardModal.open()}
          onShowDefinition={() => definitionModal.open()}
          exec={{
            state: execState,
            busy: executing,
            onRun: run,
            onStartClaude: async () => {
              if (!plan) return;
              setExecuting(true);
              await startOrConfirm(plan);
              setExecuting(false);
            },
            onOpenIde: openIde,
            onShowTerminal: showTerminal,
            onReset: () => resetModal.open(),
          }}
        />
        </GraphActionsContext.Provider>
        <RightSidebar
          reviewItems={reviewQueue}
          openedPrs={prList}
          onOpenReviewItem={(item) => reviewItemModal.open(item)}
          prCount={githubConnected ? (prs?.length ?? 0) : undefined}
          githubPanel={
            githubConnected ? (
              <GithubPrPanel
                repos={repos}
                reposError={reposError}
                repo={githubRepo}
                onRepoChange={(r) => updateSettings({ githubRepo: r })}
                mine={settings.githubMine}
                onMineChange={(m) => updateSettings({ githubMine: m })}
                prs={prs}
                prsError={prsError}
                loading={prsLoading}
                onRefresh={() => void refreshPrs()}
                workbenchPrUrls={new Set(livePrs.map((p) => p.url))}
              />
            ) : undefined
          }
        />
      </div>

      <NewIssueModal
        key={newIssueModal.key}
        open={newIssueModal.isOpen}
        nextKey={nextCustomKey(customIssues)}
        onClose={newIssueModal.close}
        onCreate={(issue) => {
          addCustomIssue(issue);
          newIssueModal.close();
          toast.success(`${issue.key} oluşturuldu.`, TOAST);
        }}
      />

      {selectedIssue && (
        <PromptWizardModal
          key={wizardModal.key}
          open={wizardModal.isOpen}
          issue={selectedIssue}
          existing={plan}
          draft={getDraft(selectedIssue, plan?.prompt)}
          onDraftChange={(patch) => updateDraft(selectedIssue, patch)}
          method={planMethod}
          repoPath={settings.repoPath}
          baseBranchOptions={baseBranchOptions(project?.branches ?? [], project?.defaultBranch)}
          branchesFromProject={Boolean(project?.branches.length)}
          onStartClaudeCodePlanning={async (prompt) => {
            const error = await startClaudeCodePlanning(selectedIssue, prompt, settings.repoPath);
            if (!error) {
              wizardModal.close();
              toast.info("Claude Code terminalde adımları çıkarıyor. Hazır olunca plan penceresi açılacak.", TOAST);
            }
            return error;
          }}
          onLoginClaudeCode={() => leaveWizard(() => runInTerminal("claude auth login --sso"))}
          onPickFolder={() => leaveWizard(() => folderModal.open())}
          onShowTerminal={() => leaveWizard(showTerminal)}
          onClose={wizardModal.close}
          onSave={(p) => {
            savePlan(p);
            clearDraft(p.issueKey);
          }}
        />
      )}

      {selectedIssue && plan && (
        <TaskDefinitionModal
          key={definitionModal.key}
          open={definitionModal.isOpen}
          issue={selectedIssue}
          plan={plan}
          started={Boolean(task && taskProgress(task).started)}
          onEditPlan={() => {
            definitionModal.close();
            wizardModal.open();
          }}
          onClose={definitionModal.close}
        />
      )}

      <ConnectionsModal
        key={connectionsModal.key}
        open={connectionsModal.isOpen}
        initialView={connectionsModal.data}
        connections={connections}
        onClose={connectionsModal.close}
        onChange={onConnectionsChange}
        onRefresh={refreshConnections}
        onRunInTerminal={(command) => {
          connectionsModal.close();
          runInTerminal(command);
        }}
      />

      {execution && decisionModal.data && (
        <DecisionModal
          key={decisionModal.key}
          open={decisionModal.isOpen}
          decision={decisionModal.data}
          step={execution.steps.find((st) => execution.decisions.find((d) => d.id === decisionModal.data?.id)?.step === st.index)}
          onClose={decisionModal.close}
          onAnswer={async (answer) => {
            const error = await execPost("decide", { decisionId: decisionModal.data!.id, answer }, "Karar gönderilemedi.");
            if (!error) {
              decisionModal.close();
              toast.success("Karar Claude'a iletildi.", TOAST);
            }
            return error;
          }}
        />
      )}

      {execution && execution.reviews.length > 0 && (
        <ReviewModal
          key={reviewModal.key}
          open={reviewModal.isOpen}
          execution={execution}
          onClose={reviewModal.close}
          onOpenIde={() => void openIde()}
          onApprove={async () => {
            const r = execution.reviews[execution.reviews.length - 1];
            return execPost("review", { reviewId: r.id, action: "approve" }, "Onaylanamadı.");
          }}
          onRequestChanges={async (feedback) => {
            const r = execution.reviews[execution.reviews.length - 1];
            const error = await execPost("review", { reviewId: r.id, action: "changes", feedback }, "Gönderilemedi.");
            if (!error) {
              reviewModal.close();
              toast.info("İstek Claude'a iletildi; revize edip yeniden onaya getirecek.", TOAST);
            }
            return error;
          }}
          onCommit={async (message) => {
            const error = await execPost("commit", message ? { commit: true, message } : { commit: false }, "Commit atılamadı.");
            if (!error) {
              reviewModal.close();
              toast.success(message ? "Commit atıldı." : "Değişiklikler commit'lenmeden bırakıldı.", TOAST);
            }
            return error;
          }}
        />
      )}

      {restartModal.data && (
        <RestartModal
          key={restartModal.key}
          open={restartModal.isOpen}
          changes={restartModal.data.changes}
          onClose={restartModal.close}
          onStart={async (mode) => {
            const p = restartModal.data!.plan;
            if (mode === "discard") {
              const { ok, data } = await post("/api/local/worktree", { path: p.execution!.worktreePath, action: "discard" });
              if (!ok) return void toast.danger(data.error ?? "Değişiklikler geri alınamadı.", TOAST);
              toast.info("Worktree temizlendi.", TOAST);
            }
            restartModal.close();
            await startClaude(p);
          }}
        />
      )}

      {selectedIssue && plan?.execution && (
        <ResetTaskModal
          key={resetModal.key}
          open={resetModal.isOpen}
          issueKey={selectedIssue.key}
          branch={plan.branch}
          loadPreview={async () => {
            const { ok, data } = await post("/api/local/reset-task", {
              action: "preview",
              worktreePath: plan.execution!.worktreePath,
              base: plan.branch.base,
              branch: plan.branch.name,
            });
            return ok ? data : ((data.error as string) ?? "Kontrol edilemedi.");
          }}
          onClose={resetModal.close}
          onReset={async () => {
            const { ok, data } = await post("/api/local/reset-task", {
              action: "reset",
              worktreePath: plan.execution!.worktreePath,
              base: plan.branch.base,
              branch: plan.branch.name,
              sessionId: plan.execution!.sessionId,
            });
            if (!ok) return void toast.danger(data.error ?? "Sıfırlanamadı.", TOAST);
            restartTerminal(); // ends the Claude session of this run, if it is still open
            const { execution: _dropped, ...rest } = plan;
            savePlan(rest);
            resetModal.close();
            toast.success(
              data.branchOnRemote
                ? `${selectedIssue.key} sıfırlandı. Branch push edilmiş olduğu için korundu.`
                : `${selectedIssue.key} sıfırlandı; graph çalıştırılmayı bekliyor.`,
              TOAST,
            );
          }}
        />
      )}

      {reviewItemModal.data && (
        <ReviewItemModal
          key={reviewItemModal.key}
          open={reviewItemModal.isOpen}
          item={reviewItemModal.data}
          onClose={reviewItemModal.close}
          onGoToTask={
            reviewItemModal.data.sessionId
              ? () => {
                  select(reviewItemModal.data!.issueKey);
                  reviewItemModal.close();
                }
              : undefined
          }
          onOpenIde={
            reviewItemModal.data.worktreePath
              ? () => void post("/api/local/open-ide", { path: reviewItemModal.data!.worktreePath })
              : undefined
          }
          onOpenPr={
            reviewItemModal.data.worktreePath
              ? () => {
                  const item = reviewItemModal.data!;
                  prModal.open({
                    issueKey: item.issueKey,
                    issueSummary: item.title,
                    worktreePath: item.worktreePath!,
                    base: item.base,
                    branch: item.branch,
                    sessionId: item.sessionId,
                  });
                }
              : undefined
          }
        />
      )}

      {prModal.data && (
        <PrModal
          key={prModal.key}
          open={prModal.isOpen}
          target={prModal.data}
          jiraConnected={connections.jira.connected}
          onClose={prModal.close}
          onRunInTerminal={(command) => {
            prModal.close();
            runInTerminal(command);
          }}
          onOpened={(pr) => onPrOpened(prModal.data!.issueKey, pr)}
        />
      )}

      <SettingsModal
        key={settingsModal.key}
        open={settingsModal.isOpen}
        settings={settings}
        onChange={updateSettings}
        jiraConnected={connections.jira.connected}
        onPickFolder={() => {
          settingsModal.close();
          folderModal.open();
        }}
        onClose={settingsModal.close}
      />

      <ProjectFolderModal
        key={folderModal.key}
        open={folderModal.isOpen}
        current={settings.repoPath}
        onClose={folderModal.close}
        onSelect={(path) => {
          updateSettings({ repoPath: path });
          folderModal.close();
          toast.success(`Proje klasörü: ${path}`, TOAST);
          void refreshProject();
        }}
      />

      {toast.toasts}
    </div>
  );
}
