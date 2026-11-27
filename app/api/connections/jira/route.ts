import { getConnections } from "../../../../lib/server/connections";
import { updateEnvFile } from "../../../../lib/server/envFile";
import { rejectForeign } from "../../../../lib/server/guard";
import { JiraError, jiraMyself, normalizeBaseUrl } from "../../../../lib/server/jira";

export const runtime = "nodejs";

/** POST { baseUrl, email, token } → verifies with /myself, then stores the credentials in .env.local. */
export async function POST(req: Request) {
  const denied = rejectForeign(req);
  if (denied) return denied;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const token = typeof body.token === "string" ? body.token.trim() : "";
  let baseUrl: string;
  try {
    baseUrl = normalizeBaseUrl(typeof body.baseUrl === "string" ? body.baseUrl : "");
  } catch {
    return Response.json({ error: "Geçerli bir Jira adresi gir (ör. sirket.atlassian.net)." }, { status: 400 });
  }
  if (!email || !token) return Response.json({ error: "E-posta ve API token gerekli." }, { status: 400 });

  try {
    await jiraMyself({ baseUrl, email, token });
  } catch (e) {
    if (e instanceof JiraError && e.status === 404) {
      return Response.json({ error: `${baseUrl} adresinde bir Jira sitesi bulunamadı.` }, { status: 400 });
    }
    const status = e instanceof JiraError ? (e.status === 401 || e.status === 403 ? 400 : 502) : 502;
    return Response.json({ error: (e as Error).message }, { status });
  }
  await updateEnvFile({ JIRA_BASE_URL: baseUrl, JIRA_EMAIL: email, JIRA_API_TOKEN: token });
  return Response.json(await getConnections());
}

/** Disconnect: removes the Jira credentials from .env.local. */
export async function DELETE(req: Request) {
  const denied = rejectForeign(req);
  if (denied) return denied;
  await updateEnvFile({ JIRA_BASE_URL: undefined, JIRA_EMAIL: undefined, JIRA_API_TOKEN: undefined });
  return Response.json(await getConnections());
}
