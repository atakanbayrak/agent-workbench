import { currentReview, getExecutionSession } from "../../../../../lib/server/executionSessions";
import { rejectForeign } from "../../../../../lib/server/guard";
import { commitAll } from "../../../../../lib/server/local/git";

export const runtime = "nodejs";

/**
 * POST { commit: true, message } → the app commits all changes (Prompt-Id / Steps trailers)
 * POST { commit: false }          → leave the changes uncommitted for now
 * Only after the review was approved.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = rejectForeign(req);
  if (denied) return denied;
  const s = getExecutionSession((await params).id);
  if (!s) return Response.json({ error: "Çalıştırma oturumu bulunamadı." }, { status: 404 });
  if (currentReview(s)?.status !== "approved") return Response.json({ error: "Önce değişiklikleri onayla." }, { status: 409 });
  if (s.outcome?.kind === "committed") return Response.json({ error: "Zaten commit'lendi." }, { status: 409 });

  const body = (await req.json().catch(() => ({}))) as { commit?: unknown; message?: unknown };
  if (body.commit !== true) {
    s.outcome = { kind: "uncommitted" };
    return Response.json({ ok: true });
  }
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 4000) : "";
  if (!message) return Response.json({ error: "Commit mesajı boş olamaz." }, { status: 400 });
  try {
    const sha = await commitAll(s.worktreePath, message, {
      "Prompt-Id": "P1",
      Steps: s.steps.map((x) => x.index).join(","),
    });
    s.outcome = { kind: "committed", sha };
    return Response.json({ sha });
  } catch (e) {
    return Response.json({ error: `Commit atılamadı: ${(e as Error).message}` }, { status: 400 });
  }
}
