import { isLocalRequest } from "../../../lib/server/connections";
import { PlannerError, planSteps } from "../../../lib/server/planner";
import type { IssueType } from "../../../lib/types";

export const runtime = "nodejs";

interface Body {
  issue?: { key?: unknown; type?: unknown; summary?: unknown; description?: unknown };
  prompt?: unknown;
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** POST { issue, prompt } → { steps: string[] } — Claude splits the prompt into steps. */
export async function POST(req: Request) {
  if (!isLocalRequest(req)) {
    return Response.json({ error: "Yalnızca localhost üzerinden erişilebilir." }, { status: 403 });
  }

  const body = (await req.json().catch(() => ({}))) as Body;
  const prompt = str(body.prompt);
  const issue = {
    key: str(body.issue?.key),
    type: (str(body.issue?.type) || "Task") as IssueType,
    summary: str(body.issue?.summary),
    description: str(body.issue?.description) || undefined,
  };
  if (!prompt) return Response.json({ error: "Prompt boş olamaz." }, { status: 400 });
  if (prompt.length > 20_000) return Response.json({ error: "Prompt çok uzun." }, { status: 400 });

  try {
    return Response.json({ steps: await planSteps(issue, prompt) });
  } catch (error) {
    if (error instanceof PlannerError) {
      return Response.json({ error: error.message, code: error.code }, { status: error.status });
    }
    throw error;
  }
}
