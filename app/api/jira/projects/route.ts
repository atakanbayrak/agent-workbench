import { rejectForeign } from "../../../../lib/server/guard";
import { JiraError, jiraCredentialsFromEnv, listProjects } from "../../../../lib/server/jira";

export const runtime = "nodejs";

/** GET → { projects: [{ key, name }] } the connected user can browse. */
export async function GET(req: Request) {
  const denied = rejectForeign(req);
  if (denied) return denied;
  const creds = jiraCredentialsFromEnv();
  if (!creds) return Response.json({ error: "Jira bağlı değil.", notConnected: true }, { status: 409 });
  try {
    return Response.json({ projects: await listProjects(creds) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: e instanceof JiraError ? 502 : 500 });
  }
}
