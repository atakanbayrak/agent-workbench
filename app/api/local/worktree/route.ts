import { rejectForeign } from "../../../../lib/server/guard";
import { discardChanges, isAppWorktree, workingChanges } from "../../../../lib/server/local/git";
import { isDirectory, normalizeLocalPath } from "../../../../lib/server/local/paths";

export const runtime = "nodejs";

/**
 * POST { path, action: "status" }  → { changes } uncommitted changes of a task worktree
 * POST { path, action: "discard" } → reverts them (reset --hard + clean -fd). App worktrees only.
 */
export async function POST(req: Request) {
  const denied = rejectForeign(req);
  if (denied) return denied;
  const body = (await req.json().catch(() => ({}))) as { path?: unknown; action?: unknown };
  const p = normalizeLocalPath(typeof body.path === "string" ? body.path : "");
  if (!p || !(await isDirectory(p))) return Response.json({ error: "Worktree bulunamadı." }, { status: 404 });
  if (!isAppWorktree(p)) return Response.json({ error: "Bu klasör uygulamanın açtığı bir worktree değil." }, { status: 403 });

  if (body.action === "discard") {
    try {
      await discardChanges(p);
    } catch (e) {
      return Response.json({ error: (e as Error).message }, { status: 400 });
    }
  }
  return Response.json({ changes: await workingChanges(p) });
}
