// Reads and updates keys in the project's .env.local.
// Secrets live only there (never committed, see CLAUDE.md). Server-side only.

import { promises as fs } from "node:fs";
import path from "node:path";

const ENV_PATH = path.join(process.cwd(), ".env.local");
const KEY_RE = /^[A-Z][A-Z0-9_]*$/;

async function readLines(): Promise<string[]> {
  try {
    return (await fs.readFile(ENV_PATH, "utf8")).split(/\r?\n/);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw e;
  }
}

function lineKey(line: string): string | undefined {
  const m = /^\s*(?:export\s+)?([A-Z][A-Z0-9_]*)\s*=/.exec(line);
  return m?.[1];
}

/** Sets (or, with `undefined`, removes) keys in .env.local and in process.env. Other lines are kept as-is. */
export async function updateEnvFile(updates: Record<string, string | undefined>) {
  for (const [key, value] of Object.entries(updates)) {
    if (!KEY_RE.test(key)) throw new Error(`Invalid env key: ${key}`);
    if (value !== undefined && /[\r\n]/.test(value)) throw new Error(`Invalid value for ${key}`);
  }

  const lines = await readLines();
  const pending = new Map(Object.entries(updates));
  const out: string[] = [];

  for (const line of lines) {
    const key = lineKey(line);
    if (key && pending.has(key)) {
      const value = pending.get(key);
      pending.delete(key);
      if (value !== undefined) out.push(`${key}=${value}`);
      continue; // removed
    }
    out.push(line);
  }
  while (out.length && out[out.length - 1].trim() === "") out.pop();
  for (const [key, value] of pending) if (value !== undefined) out.push(`${key}=${value}`);

  await fs.writeFile(ENV_PATH, out.join("\n") + "\n", { encoding: "utf8", mode: 0o600 });
  await fs.chmod(ENV_PATH, 0o600); // owner-only, also when the file already existed

  // Apply immediately; Next.js also reloads .env.local on its own in dev.
  for (const [key, value] of Object.entries(updates)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

/** Names of the keys defined in the project's env files (used to keep them out of child processes). */
export async function readEnvFileKeys(): Promise<Set<string>> {
  const keys = new Set<string>();
  for (const name of [".env", ".env.local", ".env.development", ".env.development.local"]) {
    try {
      // Reads project-local env files at runtime; not a build-time dependency.
      const text = await fs.readFile(path.join(/*turbopackIgnore: true*/ process.cwd(), name), "utf8");
      for (const line of text.split(/\r?\n/)) {
        const key = lineKey(line);
        if (key) keys.add(key);
      }
    } catch {
      // file does not exist
    }
  }
  return keys;
}
