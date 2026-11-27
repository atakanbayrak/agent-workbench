import { rejectForeign } from "../../../../lib/server/guard";
import { openInIde } from "../../../../lib/server/local/ide";
import { isDirectory, normalizeLocalPath } from "../../../../lib/server/local/paths";

export const runtime = "nodejs";

/** POST { path } → opens an existing folder (a task worktree) in the IDE again. */
export async function POST(req: Request) {
  const denied = rejectForeign(req);
  if (denied) return denied;
  const body = (await req.json().catch(() => ({}))) as { path?: unknown };
  const p = normalizeLocalPath(typeof body.path === "string" ? body.path : "");
  if (!p || !(await isDirectory(p))) return Response.json({ error: "Klasör bulunamadı." }, { status: 404 });
  try {
    return Response.json({ ide: (await openInIde(p)).via });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
