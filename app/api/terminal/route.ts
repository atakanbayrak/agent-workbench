import { isLocalRequest } from "../../../lib/server/connections";
import { issueTerminalUrl } from "../../../lib/server/local/terminal";

export const runtime = "nodejs";

/** POST → { url } : a single-use WebSocket URL for a new terminal session. */
export async function POST(req: Request) {
  const origin = req.headers.get("origin") ?? "";
  const host = req.headers.get("host") ?? "";
  // Only the app's own page may open a terminal (localhost host, same-origin request).
  if (!isLocalRequest(req) || origin !== `http://${host}`) {
    return Response.json({ error: "Terminal yalnızca bu uygulamadan, localhost üzerinden açılabilir." }, { status: 403 });
  }
  try {
    return Response.json({ url: await issueTerminalUrl(origin) });
  } catch (e) {
    return Response.json({ error: `Terminal sunucusu başlatılamadı: ${(e as Error).message}` }, { status: 500 });
  }
}
