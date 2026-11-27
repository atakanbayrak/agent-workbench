import { createExecutionSession, currentReview, listExecutionSessions } from "../../../lib/server/executionSessions";
import { branchChanges } from "../../../lib/server/local/git";
import type { ReviewItem } from "../../../lib/types";
import { rejectForeign } from "../../../lib/server/guard";
import { isDirectory, normalizeLocalPath } from "../../../lib/server/local/paths";

export const runtime = "nodejs";

const shq = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/**
 * POST { issue: {key, summary}, plan: {prompt, steps, branch}, worktreePath } → { id, command }
 * Execute, part 2: the `claude` command (typed into the terminal) that starts the user's own Claude Code
 * session in the task worktree, wired to the app through the MCP tools in app/api/mcp/[id].
 */
export async function POST(req: Request) {
  const denied = rejectForeign(req);
  if (denied) return denied;
  const body = (await req.json().catch(() => ({}))) as {
    issue?: Record<string, unknown>;
    plan?: { prompt?: unknown; steps?: unknown; branch?: { base?: unknown; name?: unknown } };
    worktreePath?: unknown;
  };
  const worktree = normalizeLocalPath(str(body.worktreePath));
  if (!worktree || !(await isDirectory(worktree))) return Response.json({ error: "Worktree bulunamadı. Önce Çalıştır." }, { status: 400 });
  const steps = Array.isArray(body.plan?.steps) ? body.plan.steps.filter((s): s is string => typeof s === "string") : [];
  if (steps.length === 0) return Response.json({ error: "Planda adım yok." }, { status: 400 });

  const session = createExecutionSession({
    issueKey: str(body.issue?.key),
    issueSummary: str(body.issue?.summary),
    prompt: str(body.plan?.prompt),
    branch: { base: str(body.plan?.branch?.base), name: str(body.plan?.branch?.name) },
    worktreePath: worktree,
    steps,
  });

  const mcpConfig = JSON.stringify({
    mcpServers: { workbench: { type: "http", url: `http://${req.headers.get("host")}/api/mcp/${session.id}` } },
  });
  const command = [
    `cd ${shq(worktree)} &&`,
    "claude --ide",
    `--mcp-config ${shq(mcpConfig)}`,
    `--allowedTools ${shq("mcp__workbench")}`,
    // Commits happen only after the developer approves them in the app.
    `--disallowedTools ${shq("Bash(git commit:*) Bash(git push:*)")}`,
    `-n ${shq(session.issueKey || "Agent Workbench")}`,
    shq("Agent Workbench görevi: get_task aracıyla görevi al ve kurallarına uyarak adımları sırayla uygula."),
  ].join(" ");

  return Response.json({ id: session.id, command });
}

/** GET → tasks that reached the review (the right sidebar's "Review bekliyor" list). */
export async function GET(req: Request) {
  const denied = rejectForeign(req);
  if (denied) return denied;
  const items: ReviewItem[] = await Promise.all(
    listExecutionSessions()
      .filter((s) => s.reviews.length > 0)
      .map(async (s) => {
        const review = currentReview(s)!;
        const files = await branchChanges(s.worktreePath, s.branch.base);
        return {
          issueKey: s.issueKey,
          title: s.issueSummary,
          status: s.pr ? "pr-opened" : s.outcome?.kind === "committed" ? "committed" : s.outcome ? "uncommitted" : review.status,
          pr: s.pr,
          sessionId: s.id,
          worktreePath: s.worktreePath,
          stepsDone: s.steps.filter((x) => x.status === "done").length,
          stepsTotal: s.steps.length,
          additions: files.reduce((n, f) => n + (f.added ?? 0), 0),
          deletions: files.reduce((n, f) => n + (f.deleted ?? 0), 0),
          promptCount: 1,
          files,
          branch: s.branch.name,
          base: s.branch.base,
        } satisfies ReviewItem;
      }),
  );
  return Response.json(items, { headers: { "Cache-Control": "no-store" } });
}
