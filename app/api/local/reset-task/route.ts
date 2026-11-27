import { deleteExecutionSession } from "../../../../lib/server/executionSessions";
import { rejectForeign } from "../../../../lib/server/guard";
import { isAppWorktree, resetPreview, resetTaskWorkspace } from "../../../../lib/server/local/git";
import { normalizeLocalPath } from "../../../../lib/server/local/paths";

export const runtime = "nodejs";

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/**
 * POST { worktreePath, base, branch, sessionId?, action: "preview" | "reset" }
 * preview → what would be lost; reset → drop the run (session, worktree, unpushed branch).
 */
export async function POST(req: Request) {
  const denied = rejectForeign(req);
  if (denied) return denied;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const worktree = normalizeLocalPath(str(body.worktreePath));
  const branch = str(body.branch);
  const base = str(body.base);
  if (!worktree || !branch || !base) return Response.json({ error: "Eksik bilgi." }, { status: 400 });
  if (!isAppWorktree(worktree)) return Response.json({ error: "Bu klasör uygulamanın açtığı bir worktree değil." }, { status: 403 });

  try {
    if (body.action === "reset") {
      if (typeof body.sessionId === "string") deleteExecutionSession(body.sessionId);
      return Response.json(await resetTaskWorkspace(worktree, branch));
    }
    return Response.json(await resetPreview(worktree, base, branch));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
