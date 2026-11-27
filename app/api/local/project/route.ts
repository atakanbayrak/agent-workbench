import { rejectForeign } from "../../../../lib/server/guard";
import { getProjectInfo } from "../../../../lib/server/local/git";
import { isDirectory, normalizeLocalPath } from "../../../../lib/server/local/paths";

export const runtime = "nodejs";

/** GET ?path= → { name, isGitRepo, currentBranch, branches, defaultBranch } of the project folder. */
export async function GET(req: Request) {
  const denied = rejectForeign(req);
  if (denied) return denied;
  const p = normalizeLocalPath(new URL(req.url).searchParams.get("path") ?? "");
  if (!p || !(await isDirectory(p))) return Response.json({ error: "Proje klasörü bulunamadı." }, { status: 404 });
  return Response.json(await getProjectInfo(p), { headers: { "Cache-Control": "no-store" } });
}
