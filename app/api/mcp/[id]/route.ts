// Minimal MCP server (Streamable HTTP transport, JSON responses) for the user's Claude Code session.
// The URL itself carries the planning session id, which only the terminal command knows.

import { isLocalRequest } from "../../../../lib/server/connections";
import {
  addDecision,
  addReview,
  currentReview,
  executionBrief,
  getExecutionSession,
  reportStep,
  waitForDeveloper,
  type ExecutionSession,
} from "../../../../lib/server/executionSessions";
import { getPlanningSession, MAX_PLAN_STEPS, submitPlan, taskBrief } from "../../../../lib/server/planningSessions";

export const runtime = "nodejs";

type JsonRpcId = string | number | null;
interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: JsonRpcId;
  method: string;
  params?: Record<string, unknown>;
}

const PLANNING_TOOLS = [
  {
    name: "get_task",
    description: "Returns the Agent Workbench task to plan: the issue, the developer's request and how to answer.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "submit_plan",
    description:
      "Sends the ordered step list to Agent Workbench, where the developer approves it. Call exactly once, after get_task.",
    inputSchema: {
      type: "object",
      properties: {
        steps: {
          type: "array",
          items: { type: "string" },
          minItems: 1,
          maxItems: MAX_PLAN_STEPS,
          description: "Short imperative step titles, in order, in the request's language.",
        },
        summary: { type: "string", description: "One or two sentences on the approach (optional)." },
        branch_name: { type: "string", description: "Suggested git branch name (optional)." },
      },
      required: ["steps"],
      additionalProperties: false,
    },
  },
];

const EXECUTION_TOOLS = [
  {
    name: "get_task",
    description: "Returns the task to carry out: issue, request, approved steps and the working rules. Call first.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "report_step",
    description: "Reports progress on a step so the developer sees it in the graph.",
    inputSchema: {
      type: "object",
      properties: {
        step: { type: "integer", minimum: 1 },
        status: { type: "string", enum: ["running", "done"], description: "running also when you return to an earlier step." },
        note: { type: "string", description: "Very short: what you are doing / did." },
      },
      required: ["step", "status"],
      additionalProperties: false,
    },
  },
  {
    name: "request_review",
    description:
      "Call when ALL steps are done. The developer reviews all uncommitted changes at once. Then call wait_for_developer with the returned id.",
    inputSchema: {
      type: "object",
      properties: {
        summary: { type: "string", description: "What changed and why, per step if useful (a few sentences)." },
        commit_message: { type: "string", description: "Suggested commit message for all changes." },
      },
      required: ["summary", "commit_message"],
      additionalProperties: false,
    },
  },
  {
    name: "ask_decision",
    description: "Asks the developer to choose between options. Then call wait_for_developer with the returned id.",
    inputSchema: {
      type: "object",
      properties: {
        step: { type: "integer", minimum: 1 },
        question: { type: "string" },
        options: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 4 },
      },
      required: ["step", "question", "options"],
      additionalProperties: false,
    },
  },
  {
    name: "wait_for_developer",
    description:
      "Waits for the developer's answer to a decision (K…) or the review (R…). Returns 'pending' after ~50s — then call it again.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
      additionalProperties: false,
    },
  }
];

const text = (t: string, isError = false) => ({ content: [{ type: "text", text: t }], ...(isError ? { isError } : {}) });

async function callExecutionTool(s: ExecutionSession, name: unknown, args: Record<string, unknown>) {
  const step = typeof args.step === "number" ? args.step : Number(args.step);
  const validStep = Number.isInteger(step) && s.steps.some((x) => x.index === step);
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  switch (name) {
    case "get_task":
      return text(executionBrief(s));
    case "report_step": {
      if (!validStep) return text(`Geçersiz adım: ${args.step}`, true);
      reportStep(s, step, args.status === "done" ? "done" : "running", str(args.note, 200) || undefined);
      return text("Tamam.");
    }
    case "request_review": {
      const open = s.steps.filter((x) => x.status !== "done").map((x) => x.index);
      if (open.length) return text(`Önce tüm adımları bitir (açık: ${open.join(", ")}), sonra incelemeye gönder.`, true);
      if (currentReview(s)?.status === "pending") return text(`Zaten bekleyen bir inceleme var: ${currentReview(s)!.id}.`, true);
      const r = addReview(s, str(args.summary, 3000), str(args.commit_message, 2000) || `${s.issueKey}: ${s.issueSummary}`);
      return text(`İncelemeye gönderildi: ${r.id}. Şimdi wait_for_developer("${r.id}") çağır ve cevabı bekle.`);
    }
    case "ask_decision": {
      if (!validStep) return text(`Geçersiz adım: ${args.step}`, true);
      const options = Array.isArray(args.options) ? args.options.filter((o): o is string => typeof o === "string" && o.trim() !== "") : [];
      const question = str(args.question, 500);
      if (!question || options.length < 2) return text("question ve en az 2 seçenek gerekli.", true);
      const d = addDecision(s, step, question, options.slice(0, 4).map((o) => o.trim().slice(0, 500)));
      return text(`Karar soruldu: ${d.id}. Şimdi wait_for_developer("${d.id}") çağır.`);
    }
    case "wait_for_developer": {
      const reply = await waitForDeveloper(s, str(args.id, 10), 50_000);
      if (reply === undefined) return text(`Bilinmeyen id: ${args.id}`, true);
      return text(reply ?? "pending — geliştirici henüz cevap vermedi. wait_for_developer'ı aynı id ile tekrar çağır.");
    }
    default:
      return text(`Bilinmeyen araç: ${String(name)}`, true);
  }
}

async function handle(sessionId: string, msg: JsonRpcRequest) {
  const exec = getExecutionSession(sessionId);
  if (exec) {
    switch (msg.method) {
      case "initialize":
        return {
          protocolVersion: typeof msg.params?.protocolVersion === "string" ? msg.params.protocolVersion : "2025-06-18",
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: "agent-workbench", version: "0.1.0" },
          instructions: "Agent Workbench task execution: call get_task first and follow its rules. Never commit; ask for one review at the end.",
        };
      case "ping":
        return {};
      case "tools/list":
        return { tools: EXECUTION_TOOLS };
      case "tools/call":
        return callExecutionTool(exec, msg.params?.name, (msg.params?.arguments ?? {}) as Record<string, unknown>);
      default:
        return undefined;
    }
  }

  const session = getPlanningSession(sessionId);
  switch (msg.method) {
    case "initialize":
      return {
        protocolVersion: typeof msg.params?.protocolVersion === "string" ? msg.params.protocolVersion : "2025-06-18",
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "agent-workbench", version: "0.1.0" },
        instructions: "Agent Workbench planning: call get_task, then submit_plan once.",
      };
    case "ping":
      return {};
    case "tools/list":
      return { tools: PLANNING_TOOLS };
    case "tools/call": {
      if (!session) return text("Bu planlama oturumu bulunamadı veya süresi doldu. Uygulamadan yeniden başlat.", true);
      const name = msg.params?.name;
      const args = (msg.params?.arguments ?? {}) as Record<string, unknown>;
      if (name === "get_task") return text(taskBrief(session));
      if (name === "submit_plan") {
        const steps = Array.isArray(args.steps)
          ? args.steps.filter((s): s is string => typeof s === "string").map((s) => s.trim()).filter(Boolean)
          : [];
        if (steps.length === 0) return text("steps boş olamaz.", true);
        if (steps.length > MAX_PLAN_STEPS) return text(`En fazla ${MAX_PLAN_STEPS} adım gönder.`, true);
        const summary = typeof args.summary === "string" ? args.summary.trim().slice(0, 500) : undefined;
        const branch = typeof args.branch_name === "string" ? args.branch_name.trim().slice(0, 100) : undefined;
        submitPlan(sessionId, steps.map((s) => s.slice(0, 200)), summary, branch);
        return text(
          `Plan Agent Workbench'e iletildi (${steps.length} adım). Geliştirici adımları uygulamada onaylayacak. ` +
            "Bu oturumda başka bir işlem yapma; kısa bir onay mesajıyla bitir.",
        );
      }
      return text(`Bilinmeyen araç: ${String(name)}`, true);
    }
    default:
      return undefined; // method not found
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isLocalRequest(req)) return new Response("forbidden", { status: 403 });
  const { id } = await params;
  if (!getPlanningSession(id) && !getExecutionSession(id)) return new Response("unknown session", { status: 404 });

  const body = (await req.json().catch(() => null)) as JsonRpcRequest | JsonRpcRequest[] | null;
  if (!body) {
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400 });
  }

  const messages = Array.isArray(body) ? body : [body];
  const responses = await Promise.all(
    messages
      .filter((m) => m.id !== undefined && m.id !== null) // notifications get no response
      .map(async (m) => {
        const result = await handle(id, m);
        return result === undefined
          ? { jsonrpc: "2.0", id: m.id, error: { code: -32601, message: `Method not found: ${m.method}` } }
          : { jsonrpc: "2.0", id: m.id, result };
      }),
  );

  if (responses.length === 0) return new Response(null, { status: 202 });
  return Response.json(Array.isArray(body) ? responses : responses[0]);
}

// No server-initiated stream and no session teardown needed.
export function GET() {
  return new Response("Method Not Allowed", { status: 405, headers: { Allow: "POST" } });
}
export function DELETE() {
  return new Response(null, { status: 200 });
}
