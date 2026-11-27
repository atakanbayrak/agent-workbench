import { stat } from "node:fs/promises";
import path from "node:path";
import { isLocalRequest } from "../../../lib/server/connections";
import { createPlanningSession } from "../../../lib/server/planningSessions";
import type { IssueType } from "../../../lib/types";

export const runtime = "nodejs";

/** Single-quotes a value for a POSIX shell. */
const shq = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/**
 * POST { issue, prompt, repoPath } → { id, command }
 * Creates a planning session and returns the `claude` command the client types into the terminal.
 * The command contains no user text: Claude reads the task through the `get_task` MCP tool.
 */
export async function POST(req: Request) {
  const origin = req.headers.get("origin") ?? "";
  if (!isLocalRequest(req) || origin !== `http://${req.headers.get("host")}`) {
    return Response.json({ error: "Yalnızca bu uygulamadan, localhost üzerinden kullanılabilir." }, { status: 403 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    issue?: Record<string, unknown>;
    prompt?: unknown;
    repoPath?: unknown;
  };
  const prompt = str(body.prompt);
  if (!prompt) return Response.json({ error: "Prompt boş olamaz." }, { status: 400 });
  if (prompt.length > 20_000) return Response.json({ error: "Prompt çok uzun." }, { status: 400 });

  const repoPath = str(body.repoPath);
  if (repoPath) {
    const ok = path.isAbsolute(repoPath) && (await stat(repoPath).then((s) => s.isDirectory()).catch(() => false));
    if (!ok) return Response.json({ error: `Proje klasörü bulunamadı: ${repoPath}` }, { status: 400 });
  }

  const issue = body.issue ?? {};
  const session = createPlanningSession(
    {
      key: str(issue.key),
      type: (str(issue.type) || "Task") as IssueType,
      summary: str(issue.summary),
      description: str(issue.description) || undefined,
    },
    prompt,
  );

  const mcpConfig = JSON.stringify({
    mcpServers: { workbench: { type: "http", url: `http://${req.headers.get("host")}/api/mcp/${session.id}` } },
  });
  const claude = [
    "claude",
    "--permission-mode plan",
    `--mcp-config ${shq(mcpConfig)}`,
    `--allowedTools ${shq("mcp__workbench__get_task mcp__workbench__submit_plan")}`,
    `-n ${shq(`Plan · ${session.issue.key}`)}`,
    shq("Agent Workbench planlama görevi: get_task aracıyla görevi al, talimatlara uy ve adımları submit_plan ile gönder."),
  ].join(" ");
  const command = repoPath ? `cd ${shq(repoPath)} && ${claude}` : claude;

  return Response.json({ id: session.id, command });
}
