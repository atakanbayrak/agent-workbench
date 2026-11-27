// Path validation for user-supplied local paths. Server-side only.
import { stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

/** Expands "~", requires an absolute path, normalizes it. Returns null when unusable. */
export function normalizeLocalPath(input: string): string | null {
  let p = input.trim();
  if (!p) return null;
  if (p === "~" || p.startsWith("~/")) p = path.join(os.homedir(), p.slice(1));
  if (!path.isAbsolute(p) || p.includes("\0")) return null;
  return path.normalize(p);
}

export async function isDirectory(p: string) {
  return stat(p).then((s) => s.isDirectory()).catch(() => false);
}
