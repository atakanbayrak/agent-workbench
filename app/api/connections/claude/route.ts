import Anthropic from "@anthropic-ai/sdk";
import { getConnections, isLocalRequest } from "../../../../lib/server/connections";
import { updateEnvFile } from "../../../../lib/server/envFile";

export const runtime = "nodejs";

const forbidden = () => Response.json({ error: "Yalnızca localhost üzerinden erişilebilir." }, { status: 403 });

export async function GET(req: Request) {
  if (!isLocalRequest(req)) return forbidden();
  return Response.json(await getConnections());
}

/** Validates the key against the Models API, then stores it in .env.local. */
export async function POST(req: Request) {
  if (!isLocalRequest(req)) return forbidden();

  const body = (await req.json().catch(() => ({}))) as { apiKey?: unknown };
  const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
  if (!apiKey) return Response.json({ error: "API anahtarı gerekli." }, { status: 400 });

  try {
    const client = new Anthropic({ apiKey, maxRetries: 1, timeout: 15_000 });
    await client.models.list({ limit: 1 });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      return Response.json({ error: "Anahtar geçersiz. Anthropic anahtarı reddetti." }, { status: 400 });
    }
    if (error instanceof Anthropic.PermissionDeniedError) {
      return Response.json({ error: "Bu anahtarın Models API'ye erişim izni yok." }, { status: 400 });
    }
    if (error instanceof Anthropic.RateLimitError) {
      return Response.json({ error: "Rate limit'e takıldı, biraz sonra tekrar dene." }, { status: 429 });
    }
    if (error instanceof Anthropic.APIConnectionError) {
      return Response.json({ error: "Anthropic API'ye ulaşılamadı. İnternet bağlantını kontrol et." }, { status: 502 });
    }
    if (error instanceof Anthropic.APIError) {
      return Response.json({ error: `Anthropic API hatası (${error.status}).` }, { status: 502 });
    }
    throw error;
  }

  await updateEnvFile({ ANTHROPIC_API_KEY: apiKey });
  return Response.json(await getConnections());
}

/** Disconnect: removes the key from .env.local. */
export async function DELETE(req: Request) {
  if (!isLocalRequest(req)) return forbidden();
  await updateEnvFile({ ANTHROPIC_API_KEY: undefined });
  return Response.json(await getConnections());
}
