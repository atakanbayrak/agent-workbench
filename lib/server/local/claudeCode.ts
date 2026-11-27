// Reads the user's Claude Code login via `claude auth status --json`. Server-side only.
// Read-only: the app never reads or uses Claude Code's credentials, it only reports the status.

import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { ClaudeCodeStatus } from "../../types";

const CACHE_MS = 5_000;
let cache: { at: number; value: Promise<ClaudeCodeStatus> } | null = null;

/** `claude` on PATH, or the native installer's default location. */
function claudeBinary(): string {
  const local = path.join(os.homedir(), ".local", "bin", "claude");
  return existsSync(local) ? local : "claude";
}

function run(): Promise<ClaudeCodeStatus> {
  // Without the app's own key in the env, so the status reflects the user's login.
  const env = { ...process.env };
  delete env.ANTHROPIC_API_KEY;
  delete env.ANTHROPIC_AUTH_TOKEN;

  return new Promise((resolve) => {
    execFile(claudeBinary(), ["auth", "status", "--json"], { env, timeout: 8_000 }, (error, stdout) => {
      if (error && (error as NodeJS.ErrnoException).code === "ENOENT") return resolve({ installed: false, loggedIn: false });
      try {
        const d = JSON.parse(stdout) as Record<string, unknown>;
        const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);
        resolve({
          installed: true,
          loggedIn: d.loggedIn === true,
          authMethod: str(d.authMethod),
          plan: str(d.subscriptionType) ?? str(d.planTier),
          email: str(d.email),
          orgName: str(d.orgName),
        });
      } catch {
        // Installed but the output was not JSON (old version, or not logged in printing text).
        resolve({ installed: true, loggedIn: false });
      }
    });
  });
}

export function getClaudeCodeStatus(): Promise<ClaudeCodeStatus> {
  const now = Date.now();
  if (!cache || now - cache.at > CACHE_MS) cache = { at: now, value: run() };
  return cache.value;
}
