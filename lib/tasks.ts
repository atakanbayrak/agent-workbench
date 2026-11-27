// Pure helpers for tasks and plans (no React).
import type { ExecutionState, Issue, Step, Task, TaskPlan } from "./types";

/** An approved plan that has not run yet: root prompt + waiting lanes. */
export function taskFromPlan(issue: Issue, plan: TaskPlan): Task {
  const time = new Date(plan.approvedAt).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  return {
    issueKey: issue.key,
    title: issue.summary,
    branch: plan.branch,
    pr: plan.pr,
    rootPrompt: { id: "P1", text: plan.prompt, createdAt: time },
    promptCount: 1,
    commitCount: 0,
    decisions: [],
    // Lanes of a single-prompt plan don't repeat "P1"; follow-up prompts (P2, P3…) appear as chips.
    steps: plan.steps.map((title, i) => ({
      index: i + 1,
      title,
      status: "waiting",
      chain: [{ kind: "planned", label: "bekliyor" }],
    })),
  };
}

export function taskProgress(task: Task) {
  const done = task.steps.filter((s) => s.status === "done").length;
  const total = task.steps.length;
  return {
    done,
    total,
    percent: total ? Math.round((done / total) * 100) : 0,
    started: task.steps.some((s) => s.status !== "waiting"),
  };
}

export type TaskProgress = ReturnType<typeof taskProgress>;

/** The live graph of a running task: plan + what Claude reported + commits read from git. */
export function taskFromExecution(issue: Issue, plan: TaskPlan, exec: ExecutionState): Task {
  const base = taskFromPlan(issue, plan);
  const steps: Step[] = exec.steps.map((st) => {
    const decision = exec.decisions.find((d) => d.step === st.index && d.answer === undefined);
    const chain: Step["chain"] = [];
    exec.commits.filter((c) => c.step === st.index).forEach((c) => chain.push({ kind: "commit", sha: c.sha, label: c.subject }));
    if (st.status === "running" && !decision) chain.push({ kind: "running", label: st.note ? `Çalışıyor… ${st.note}` : "Çalışıyor…" });
    if (st.status === "done" && st.note) chain.push({ kind: "planned", label: st.note });
    if (st.status === "waiting") chain.push({ kind: "planned", label: "bekliyor" });
    return {
      index: st.index,
      title: st.title,
      status: decision ? "decision" : st.status,
      chain,
      decision: decision && { id: decision.id, question: decision.question, options: decision.options },
      revisits: st.revisits,
    };
  });

  const last = exec.reviews[exec.reviews.length - 1];
  const review: Task["review"] = !last
    ? undefined
    : {
        id: last.id,
        status: exec.outcome?.kind === "committed" ? "committed" : exec.outcome ? "uncommitted" : last.status,
        fileCount: exec.changes.length,
        sha: exec.outcome?.kind === "committed" ? exec.outcome.sha : undefined,
      };

  return {
    ...base,
    steps,
    review,
    pr: exec.pr ?? plan.pr,
    commitCount: exec.commits.length,
    decisions: exec.decisions.map((d) => ({
      id: d.id,
      status: d.answer === undefined ? "pending" : "answered",
      text: d.question,
      question: d.question,
      answer: d.answer,
      promptId: "P1",
      step: d.step,
    })),
  };
}
