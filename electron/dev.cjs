// `npm run app:dev`: reuse a running `next dev` for this project, or start one, then open Electron on it.
const { spawn } = require("node:child_process");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const CANDIDATE_PORTS = [3001, 3000, 3002];
const START_PORT = 3000;

/** Is this project's dev server answering on that port? (/api/connections has a `claudeCode` field.) */
async function isOurServer(port) {
  try {
    const res = await fetch(`http://localhost:${port}/api/connections`, { signal: AbortSignal.timeout(1500) });
    return res.ok && "claudeCode" in (await res.json());
  } catch {
    return false;
  }
}

async function waitFor(port, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await isOurServer(port)) return true;
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

(async () => {
  let port = null;
  for (const p of CANDIDATE_PORTS) if (!port && (await isOurServer(p))) port = p;

  let nextProc = null;
  if (port) {
    console.log(`[app:dev] Çalışan geliştirme sunucusu kullanılıyor: http://localhost:${port}`);
  } else {
    console.log(`[app:dev] next dev başlatılıyor (port ${START_PORT})…`);
    nextProc = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "dev", "-p", String(START_PORT)], {
      cwd: ROOT,
      stdio: "inherit",
    });
    if (!(await waitFor(START_PORT, 120_000))) {
      console.error("[app:dev] Sunucu açılmadı.");
      nextProc.kill();
      process.exit(1);
    }
    port = START_PORT;
  }

  const electron = spawn(require("electron"), [ROOT], {
    cwd: ROOT,
    stdio: "inherit",
    env: { ...process.env, AW_DEV_URL: `http://localhost:${port}` },
  });
  electron.on("exit", (code) => {
    if (nextProc) nextProc.kill();
    process.exit(code ?? 0);
  });
})();
