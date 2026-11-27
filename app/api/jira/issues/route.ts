import { rejectForeign } from "../../../../lib/server/guard";
import { isProjectKey, JiraError, jiraCredentialsFromEnv, searchMyIssues } from "../../../../lib/server/jira";

export const runtime = "nodejs";

/** GET ?project=KEY → { issues } assigned to the connected user and not done (To Do + In Progress). */
export async function GET(req: Request) {
  const denied = rejectForeign(req);
  if (denied) return denied;
  const creds = jiraCredentialsFromEnv();
  if (!creds) return Response.json({ error: "Jira bağlı değil.", notConnected: true }, { status: 409 });
  const params = new URL(req.url).searchParams;
  const project = (params.get("project") ?? "").toUpperCase();
  if (project && !isProjectKey(project)) return Response.json({ error: "Geçersiz proje anahtarı." }, { status: 400 });
  try {
    return Response.json({ issues: await searchMyIssues(creds, project || undefined) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: e instanceof JiraError ? 502 : 500 });
  }
}
