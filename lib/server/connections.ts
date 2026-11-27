// Connection status for external services (.env.local + Claude Code login). Server-side only.

import type { Connections } from "../types";
import { getClaudeCodeStatus } from "./local/claudeCode";
import { getGithubStatus } from "./local/github";

/** "sk-ant-api03-…AbCd" — enough to recognise a key without exposing it. */
export function maskKey(key: string) {
  if (key.length <= 12) return "••••";
  return `${key.slice(0, 10)}…${key.slice(-4)}`;
}

export async function getConnections(): Promise<Connections> {
  const env = process.env;
  const claudeKey = env.ANTHROPIC_API_KEY;
  return {
    jira: {
      connected: Boolean(env.JIRA_BASE_URL && env.JIRA_EMAIL && env.JIRA_API_TOKEN),
      detail: env.JIRA_BASE_URL ? new URL(env.JIRA_BASE_URL).host : undefined,
    },
    github: await getGithubStatus().then((g) => ({
      connected: g.loggedIn,
      detail: g.login,
      installed: g.installed,
    })),
    ai: claudeKey
      ? { provider: "claude", connected: true, detail: maskKey(claudeKey) }
      : { provider: null, connected: false },
    claudeCode: await getClaudeCodeStatus(),
  };
}

/** The app runs locally; refuse requests that arrive through another host (e.g. the LAN address). */
export function isLocalRequest(req: Request) {
  const host = (req.headers.get("host") ?? "").replace(/:\d+$/, "");
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
}
