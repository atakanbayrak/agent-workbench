import { isLocalRequest } from "../../../../lib/server/connections";
import { getPlanningSession } from "../../../../lib/server/planningSessions";

export const runtime = "nodejs";

/** GET → { status, steps?, summary?, branchSuggestion? } — polled by the wizard. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isLocalRequest(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  const session = getPlanningSession((await params).id);
  if (!session) return Response.json({ error: "Planlama oturumu bulunamadı veya süresi doldu." }, { status: 404 });
  const { status, steps, summary, branchSuggestion } = session;
  return Response.json({ status, steps, summary, branchSuggestion }, { headers: { "Cache-Control": "no-store" } });
}
