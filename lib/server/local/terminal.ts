// Local terminal: a WebSocket ↔ pty bridge running inside the Next.js server process.
// Server-side only.
//
// Security: a WebSocket that spawns shells is remote code execution if anything else can
// reach it. So the server listens on 127.0.0.1 only, accepts only the app's own Origin,
// and every connection needs a single-use ticket from the localhost-only /api/terminal route.

import { randomBytes } from "node:crypto";
import { chmodSync, existsSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import * as pty from "node-pty";
import { WebSocketServer } from "ws";
import { readEnvFileKeys } from "../envFile";

const TICKET_TTL_MS = 60_000;
const SECRET_KEYS = ["ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "GITHUB_TOKEN", "JIRA_API_TOKEN", "JIRA_EMAIL", "JIRA_BASE_URL"];

interface Ticket {
  origin: string;
  expires: number;
}

interface TerminalServer {
  port: number;
  tickets: Map<string, Ticket>;
}

// Kept on globalThis so dev hot-reloads reuse the running server instead of starting another.
const g = globalThis as typeof globalThis & { __awTerminalServer?: Promise<TerminalServer> };

/**
 * node-pty ships its macOS `spawn-helper` without the executable bit when npm skips
 * install scripts, and spawning then fails with "posix_spawnp failed". Fix it up once.
 */
function ensureSpawnHelperExecutable() {
  if (process.platform !== "darwin") return;
  const helper = path.join(process.cwd(), "node_modules", "node-pty", "prebuilds", `darwin-${process.arch}`, "spawn-helper");
  if (existsSync(helper) && (statSync(helper).mode & 0o111) === 0) chmodSync(helper, 0o755);
}

/** The user's environment minus the app's secrets and Next.js internals. */
async function shellEnv(): Promise<Record<string, string>> {
  const drop = await readEnvFileKeys();
  SECRET_KEYS.forEach((k) => drop.add(k));
  const env: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (v === undefined || drop.has(k) || k.startsWith("__NEXT") || k.startsWith("NEXT_") || k === "NODE_OPTIONS" || k === "TURBOPACK") continue;
    env[k] = v;
  }
  env.TERM = "xterm-256color";
  env.COLORTERM = "truecolor";
  env.TERM_PROGRAM = "AgentWorkbench";
  return env;
}

function clamp(n: unknown, min: number, max: number, fallback: number) {
  const v = Number(n);
  return Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : fallback;
}

function start(): Promise<TerminalServer> {
  ensureSpawnHelperExecutable();
  const tickets = new Map<string, Ticket>();

  const wss = new WebSocketServer({
    host: "127.0.0.1",
    port: 0, // any free port
    maxPayload: 1024 * 1024,
    verifyClient: ({ origin, req }, done) => {
      const url = new URL(req.url ?? "/", "http://127.0.0.1");
      const id = url.searchParams.get("ticket") ?? "";
      const ticket = tickets.get(id);
      tickets.delete(id); // single use
      const ok = Boolean(ticket && ticket.expires > Date.now() && ticket.origin === origin);
      done(ok, ok ? undefined : 403);
    },
  });

  wss.on("connection", async (ws, req) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const shell = process.env.SHELL || (process.platform === "win32" ? "powershell.exe" : "/bin/zsh");
    let term: pty.IPty;
    try {
      term = pty.spawn(shell, process.platform === "win32" ? [] : ["-l"], {
        name: "xterm-256color",
        cols: clamp(url.searchParams.get("cols"), 10, 500, 80),
        rows: clamp(url.searchParams.get("rows"), 4, 200, 24),
        cwd: os.homedir(),
        env: await shellEnv(),
      });
    } catch (e) {
      ws.send(`\r\n\x1b[31mTerminal başlatılamadı: ${(e as Error).message}\x1b[0m\r\n`);
      ws.close(1011, "spawn failed");
      return;
    }

    term.onData((data) => ws.readyState === ws.OPEN && ws.send(data));
    term.onExit(({ exitCode }) => ws.readyState === ws.OPEN && ws.close(1000, `exit ${exitCode}`));

    ws.on("message", (raw) => {
      let msg: { type?: string; data?: unknown; cols?: unknown; rows?: unknown };
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }
      if (msg.type === "input" && typeof msg.data === "string") term.write(msg.data);
      if (msg.type === "resize") term.resize(clamp(msg.cols, 10, 500, term.cols), clamp(msg.rows, 4, 200, term.rows));
    });
    ws.on("close", () => term.kill());
  });

  return new Promise((resolve, reject) => {
    wss.once("error", reject);
    wss.once("listening", () => {
      const address = wss.address();
      if (typeof address === "string" || !address) return reject(new Error("terminal server has no port"));
      resolve({ port: address.port, tickets });
    });
  });
}

/** Starts the terminal server on first use and returns a one-time WebSocket URL for `origin`. */
export async function issueTerminalUrl(origin: string): Promise<string> {
  g.__awTerminalServer ??= start().catch((e) => {
    g.__awTerminalServer = undefined; // allow a retry
    throw e;
  });
  const server = await g.__awTerminalServer;

  const now = Date.now();
  for (const [id, t] of server.tickets) if (t.expires <= now) server.tickets.delete(id);
  const id = randomBytes(24).toString("base64url");
  server.tickets.set(id, { origin, expires: now + TICKET_TTL_MS });
  return `ws://127.0.0.1:${server.port}/?ticket=${id}`;
}
