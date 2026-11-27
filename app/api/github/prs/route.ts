import { rejectForeign } from "../../../../lib/server/guard";
import { getGithubStatus, isRepoName, listOpenPrs } from "../../../../lib/server/local/github";

export const runtime = "nodejs";

/** GET ?repo=owner/name&mine=1 → { prs } open pull requests of the repo. */
export async function GET(req: Request) {
  const denied = rejectForeign(req);
  if (denied) return denied;
  const params = new URL(req.url).searchParams;
  const repo = params.get("repo") ?? "";
  if (!isRepoName(repo)) return Response.json({ error: "Geçersiz repo adı." }, { status: 400 });
  const gh = await getGithubStatus();
  if (!gh.loggedIn) return Response.json({ error: "GitHub bağlı değil.", notConnected: true }, { status: 409 });
  try {
    return Response.json({ prs: await listOpenPrs(repo, params.get("mine") === "1") }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: `PR'lar alınamadı: ${(e as Error).message}` }, { status: 502 });
  }
}
