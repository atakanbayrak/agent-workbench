import { currentReview, getExecutionSession } from "../../../../../lib/server/executionSessions";
import { rejectForeign } from "../../../../../lib/server/guard";

export const runtime = "nodejs";

/**
 * POST { reviewId, action: "approve" | "changes", feedback? }
 * approve → the work is accepted (the commit question comes next, see ../commit);
 * changes → the feedback goes back to Claude, which revises (revisiting steps) and asks again.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = rejectForeign(req);
  if (denied) return denied;
  const s = getExecutionSession((await params).id);
  if (!s) return Response.json({ error: "Çalıştırma oturumu bulunamadı." }, { status: 404 });

  const body = (await req.json().catch(() => ({}))) as { reviewId?: unknown; action?: unknown; feedback?: unknown };
  const review = currentReview(s);
  if (!review || review.id !== body.reviewId || review.status !== "pending") {
    return Response.json({ error: "Bekleyen bir inceleme yok." }, { status: 409 });
  }
  if (body.action === "approve") {
    review.status = "approved";
    return Response.json({ ok: true });
  }
  const feedback = typeof body.feedback === "string" ? body.feedback.trim().slice(0, 4000) : "";
  if (!feedback) return Response.json({ error: "Ne değişmesi gerektiğini yaz." }, { status: 400 });
  review.status = "changes-requested";
  review.feedback = feedback;
  return Response.json({ ok: true });
}
