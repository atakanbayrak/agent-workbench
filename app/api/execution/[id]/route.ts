import { currentReview, getExecutionSession } from "../../../../lib/server/executionSessions";
import { rejectForeign } from "../../../../lib/server/guard";
import { taskCommits, workingChanges } from "../../../../lib/server/local/git";
import type { ExecutionState } from "../../../../lib/types";

export const runtime = "nodejs";

/** GET → ExecutionState (steps, decisions, commit reviews, commits from git, uncommitted changes). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = rejectForeign(req);
  if (denied) return denied;
  const s = getExecutionSession((await params).id);
  if (!s) return Response.json({ error: "Çalıştırma oturumu bulunamadı (uygulama yeniden başlatılmış olabilir)." }, { status: 404 });

  // The file list is only needed while reviewing / deciding about the commit.
  const review = currentReview(s);
  const needsChanges = review && (review.status === "pending" || (review.status === "approved" && s.outcome?.kind !== "committed"));
  const state: ExecutionState = {
    id: s.id,
    issueKey: s.issueKey,
    steps: s.steps,
    decisions: s.decisions,
    reviews: s.reviews,
    commits: await taskCommits(s.worktreePath, s.branch.base),
    changes: needsChanges ? await workingChanges(s.worktreePath) : [],
    outcome: s.outcome,
    pr: s.pr,
  };
  return Response.json(state, { headers: { "Cache-Control": "no-store" } });
}
