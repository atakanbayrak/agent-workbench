// Opens a folder in the user's IDE (IntelliJ IDEA). Server-side only.
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const APP_CANDIDATES = [
  "/Applications/IntelliJ IDEA.app",
  "/Applications/IntelliJ IDEA Ultimate.app",
  "/Applications/IntelliJ IDEA CE.app",
  path.join(os.homedir(), "Applications", "IntelliJ IDEA.app"),
  path.join(os.homedir(), "Applications", "IntelliJ IDEA Ultimate.app"),
  path.join(os.homedir(), "Applications", "IntelliJ IDEA CE.app"),
];

function run(cmd: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) =>
    execFile(cmd, args, { timeout: 15_000 }, (error, _out, stderr) => (error ? reject(new Error((stderr || error.message).trim())) : resolve())),
  );
}

/** `idea <path>` when the command-line launcher exists, otherwise the macOS app bundle. */
export async function openInIde(folder: string): Promise<{ via: string }> {
  try {
    await run("idea", [folder]);
    return { via: "idea" };
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT" && !/ENOENT|not found/i.test((e as Error).message)) throw e;
  }
  if (process.platform === "darwin") {
    const app = APP_CANDIDATES.find((p) => existsSync(p));
    if (app) {
      // -n + --args hands the folder to IntelliJ (it reuses a running instance).
      await run("open", ["-na", app, "--args", folder]);
      return { via: path.basename(app, ".app") };
    }
  }
  throw new Error("IntelliJ IDEA bulunamadı. Kurulu değilse yükle ya da 'idea' komut satırı aracını etkinleştir.");
}
