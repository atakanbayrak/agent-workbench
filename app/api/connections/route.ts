import { getConnections, isLocalRequest } from "../../../lib/server/connections";

export const runtime = "nodejs";

/** GET → every connection's status (polled by the client to notice terminal logins). */
export async function GET(req: Request) {
  if (!isLocalRequest(req)) return Response.json({ error: "Yalnızca localhost üzerinden erişilebilir." }, { status: 403 });
  return Response.json(await getConnections(), { headers: { "Cache-Control": "no-store" } });
}
