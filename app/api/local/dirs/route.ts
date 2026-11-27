import { rejectForeign } from "../../../../lib/server/guard";
import { listDirectories } from "../../../../lib/server/local/fsBrowse";

export const runtime = "nodejs";

/** GET ?path=&hidden=1 → sub-folders of a directory (default: home), for the project folder picker. */
export async function GET(req: Request) {
  const denied = rejectForeign(req);
  if (denied) return denied;
  const url = new URL(req.url);
  try {
    return Response.json(await listDirectories(url.searchParams.get("path") ?? undefined, url.searchParams.get("hidden") === "1"));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
