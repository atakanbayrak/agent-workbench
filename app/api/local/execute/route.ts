import { rejectForeign } from "../../../../lib/server/guard";
import { ensureWorktree } from "../../../../lib/server/local/git";
import { openInIde } from "../../../../lib/server/local/ide";
import { isDirectory, normalizeLocalPath } from "../../../../lib/server/local/paths";

export const runtime = "nodejs";

/**
 * POST { repoPath, base, branch } → { worktreePath, created, ide }
 * Execute, part 1: the task's own git worktree + branch, opened in the IDE.
 * (Starting Claude Code in the worktree is the next step.)
 */
export async function POST(req: Request) {
  const denied = rejectForeign(req);
  if (denied) return denied;
  const body = (await req.json().catch(() => ({}))) as { repoPath?: unknown; base?: unknown; branch?: unknown };
  const repo = normalizeLocalPath(typeof body.repoPath === "string" ? body.repoPath : "");
  const base = typeof body.base === "string" ? body.base.trim() : "";
  const branch = typeof body.branch === "string" ? body.branch.trim() : "";
  if (!repo || !(await isDirectory(repo))) return Response.json({ error: "Önce proje klasörünü seç." }, { status: 400 });
  if (!base || !branch) return Response.json({ error: "Planda branch bilgisi eksik." }, { status: 400 });

  let worktree;
  try {
    worktree = await ensureWorktree(repo, base, branch);
  } catch (e) {
    return Response.json({ error: `Worktree açılamadı: ${(e as Error).message}` }, { status: 400 });
  }
  try {
    const ide = await openInIde(worktree.path);
    return Response.json({ worktreePath: worktree.path, created: worktree.created, ide: ide.via });
  } catch (e) {
    // The worktree is ready even if the IDE could not be opened.
    return Response.json({ worktreePath: worktree.path, created: worktree.created, ideError: (e as Error).message });
  }
}
