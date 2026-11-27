import { answerDecision, getExecutionSession } from "../../../../../lib/server/executionSessions";
import { rejectForeign } from "../../../../../lib/server/guard";

export const runtime = "nodejs";

/** POST { decisionId, answer } — the developer's choice on a decision card; Claude receives it. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = rejectForeign(req);
  if (denied) return denied;
  const s = getExecutionSession((await params).id);
  if (!s) return Response.json({ error: "Çalıştırma oturumu bulunamadı." }, { status: 404 });
  const body = (await req.json().catch(() => ({}))) as { decisionId?: unknown; answer?: unknown };
  const answer = typeof body.answer === "string" ? body.answer.trim().slice(0, 500) : "";
  if (!answer || typeof body.decisionId !== "string" || !answerDecision(s, body.decisionId, answer)) {
    return Response.json({ error: "Karar kaydedilemedi." }, { status: 409 });
  }
  return Response.json({ ok: true });
}
