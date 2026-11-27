import { rejectForeign } from "../../../../lib/server/guard";
import { getGithubStatus, listRepos, originRepo } from "../../../../lib/server/local/github";
import { isDirectory, normalizeLocalPath } from "../../../../lib/server/local/paths";

export const runtime = "nodejs";

/** GET ?project=<local repo path> → { repos, suggested } (suggested = the project's origin repo). */
export async function GET(req: Request) {
  const denied = rejectForeign(req);
  if (denied) return denied;
  const gh = await getGithubStatus();
  if (!gh.loggedIn) return Response.json({ error: "GitHub bağlı değil.", notConnected: true }, { status: 409 });

  const projectPath = normalizeLocalPath(new URL(req.url).searchParams.get("project") ?? "");
  const suggested = projectPath && (await isDirectory(projectPath)) ? await originRepo(projectPath) : null;
  try {
    return Response.json({ repos: await listRepos(), suggested }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: `Repo'lar alınamadı: ${(e as Error).message}` }, { status: 502 });
  }
}
