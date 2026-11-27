// Request guards for local-only API routes. Server-side only.
import { isLocalRequest } from "./connections";

/**
 * Allows only requests from the app's own page on localhost:
 * - Host must be localhost (blocks DNS rebinding),
 * - POST/PUT/DELETE must carry our own Origin,
 * - GET must not be a cross-site browser request (Sec-Fetch-Site).
 * Returns an error Response, or null when allowed.
 */
export function rejectForeign(req: Request): Response | null {
  const host = req.headers.get("host") ?? "";
  const forbidden = () => Response.json({ error: "Yalnızca bu uygulamadan, localhost üzerinden kullanılabilir." }, { status: 403 });
  if (!isLocalRequest(req)) return forbidden();
  if (req.method === "GET" || req.method === "HEAD") {
    const site = req.headers.get("sec-fetch-site");
    if (site && site !== "same-origin" && site !== "none") return forbidden();
    return null;
  }
  return req.headers.get("origin") === `http://${host}` ? null : forbidden();
}
