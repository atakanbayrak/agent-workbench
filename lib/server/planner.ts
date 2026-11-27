// Breaks a developer's prompt into ordered steps with Claude. Server-side only.

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { Issue } from "../types";

const MODEL = "claude-opus-5-5";
const MAX_STEPS = 8;

const PlanSchema = z.object({
  steps: z.array(z.string()),
});

const SYSTEM = `You plan software tasks for a coding agent that works in a git repository.

Break the developer's request into a short, ordered list of steps (usually 3–6, at most ${MAX_STEPS}).
Each step becomes one lane in a progress graph and is carried out by the agent, usually ending in one or more commits.

Write each step as a short imperative phrase (at most ~70 characters) in the same language as the request.
Make steps concrete to this request; follow any order or constraints the developer gives.
Leave out steps the app handles itself: opening a pull request, code review, and moving the issue in Jira.
Add a testing step only when the change warrants one.`;

export class PlannerError extends Error {
  readonly status: number;
  readonly code?: "not_connected";

  constructor(message: string, status: number, code?: "not_connected") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function planSteps(issue: Pick<Issue, "key" | "type" | "summary" | "description">, prompt: string) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new PlannerError("Claude bağlı değil.", 409, "not_connected");

  const context = [
    `Issue: ${issue.key} (${issue.type}) — ${issue.summary}`,
    issue.description ? `Issue description:\n${issue.description}` : null,
    `Request:\n${prompt}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const client = new Anthropic({ apiKey, maxRetries: 2, timeout: 120_000 });
  let response;
  try {
    response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      system: SYSTEM,
      output_config: { effort: "medium", format: betaZodOutputFormat(PlanSchema) },
      // On a safety decline, the API retries on a fallback model in the same call.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      messages: [{ role: "user", content: context }],
    });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      throw new PlannerError("Claude anahtarı geçersiz veya iptal edilmiş. Bağlantıyı yenile.", 401, "not_connected");
    }
    if (error instanceof Anthropic.RateLimitError) throw new PlannerError("Rate limit'e takıldı, biraz sonra tekrar dene.", 429);
    if (error instanceof Anthropic.APIConnectionError) throw new PlannerError("Anthropic API'ye ulaşılamadı.", 502);
    if (error instanceof Anthropic.APIError) throw new PlannerError(`Anthropic API hatası (${error.status}).`, 502);
    throw error;
  }

  if (response.stop_reason === "refusal") {
    throw new PlannerError("Claude bu isteği planlamayı reddetti. Prompt'u değiştirip tekrar dene.", 422);
  }
  if (response.stop_reason === "max_tokens" || !response.parsed_output) {
    throw new PlannerError("Claude geçerli bir adım listesi döndürmedi. Tekrar dene.", 502);
  }

  const steps = response.parsed_output.steps.map((s) => s.trim()).filter(Boolean).slice(0, MAX_STEPS);
  if (steps.length === 0) throw new PlannerError("Claude adım çıkaramadı. Prompt'u biraz daha açık yaz.", 422);
  return steps;
}
