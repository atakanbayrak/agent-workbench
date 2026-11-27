// Git operations on the user's repo. Server-side only. Always execFile (no shell), never user text in a shell.
import { execFile } from "node:child_process";
import { mkdir, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

/** Runs git; output is trimmed unless `raw` (porcelain formats are column-based — keep leading spaces). */
function git(cwd: string, args: string[], { timeout = 30_000, raw = false } = {}): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile("git", ["-C", cwd, ...args], { timeout, maxBuffer: 4 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) reject(new Error((stderr || error.message).trim()));
      else resolve(raw ? stdout : stdout.trim());
    });
  });
}

export interface ProjectInfo {
  path: string;
  name: string;
  isGitRepo: boolean;
  currentBranch?: string;
  /** Local branches first, then remote-only ones (e.g. "origin/develop" → "develop"). */
  branches: string[];
  defaultBranch?: string;
}

export async function getProjectInfo(repo: string): Promise<ProjectInfo> {
  const name = path.basename(repo);
  const inside = await git(repo, ["rev-parse", "--is-inside-work-tree"]).catch(() => "false");
  if (inside !== "true") return { path: repo, name, isGitRepo: false, branches: [] };

  const currentBranch = await git(repo, ["rev-parse", "--abbrev-ref", "HEAD"]).catch(() => undefined);
  const local = (await git(repo, ["for-each-ref", "--format=%(refname:short)", "refs/heads"]).catch(() => ""))
    .split("\n")
    .filter(Boolean);
  const remote = (await git(repo, ["for-each-ref", "--format=%(refname:short)", "refs/remotes"]).catch(() => ""))
    .split("\n")
    .filter((r) => r && !r.endsWith("/HEAD"))
    .map((r) => r.replace(/^[^/]+\//, ""));
  const branches = [...new Set([...local, ...remote])];
  const originHead = await git(repo, ["symbolic-ref", "--short", "refs/remotes/origin/HEAD"]).catch(() => "");
  const defaultBranch =
    originHead.replace(/^origin\//, "") || ["main", "master", "development", "develop"].find((b) => branches.includes(b));

  return { path: repo, name, isGitRepo: true, currentBranch, branches, defaultBranch };
}

/** Where the app creates task worktrees. Destructive operations are only allowed inside it. */
export const WORKTREES_ROOT = path.join(os.homedir(), ".agent-workbench", "worktrees");

/** ~/.agent-workbench/worktrees/<repo>/<branch with "/" → "__"> */
export function worktreePathFor(repo: string, branch: string) {
  return path.join(WORKTREES_ROOT, path.basename(repo), branch.replace(/\//g, "__"));
}

export function isAppWorktree(p: string) {
  const rel = path.relative(WORKTREES_ROOT, p);
  return Boolean(rel) && !rel.startsWith("..") && !path.isAbsolute(rel) && rel.split(path.sep).length === 2;
}

const exists = (p: string) => stat(p).then(() => true).catch(() => false);

async function refExists(repo: string, ref: string) {
  return git(repo, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]).then(() => true).catch(() => false);
}

/**
 * Creates (or reuses) the task's worktree: branch `name` from `base`.
 * Uses the local base branch, or origin/<base> when only the remote one exists. Does not fetch.
 */
export async function ensureWorktree(repo: string, base: string, name: string): Promise<{ path: string; created: boolean }> {
  const wt = worktreePathFor(repo, name);
  if (await exists(path.join(wt, ".git"))) return { path: wt, created: false };

  await git(repo, ["check-ref-format", "--branch", name]).catch(() => {
    throw new Error(`Geçersiz branch adı: ${name}`);
  });
  await mkdir(path.dirname(wt), { recursive: true });

  if (await refExists(repo, `refs/heads/${name}`)) {
    await git(repo, ["worktree", "add", wt, name]); // branch already exists (e.g. re-run)
  } else {
    const start = (await refExists(repo, `refs/heads/${base}`))
      ? base
      : (await refExists(repo, `refs/remotes/origin/${base}`))
        ? `origin/${base}`
        : null;
    if (!start) throw new Error(`Başlangıç branch'i bulunamadı: ${base}. Repo'da bu branch yok (git fetch gerekebilir).`);
    await git(repo, ["worktree", "add", "--no-track", "-b", name, wt, start]);
  }
  return { path: wt, created: true };
}

/** Commits on the task branch since it left `base`, with their "Step:" trailer. */
export async function taskCommits(worktree: string, base: string) {
  const baseRef = (await refExists(worktree, `refs/heads/${base}`)) ? base : `origin/${base}`;
  const out = await git(worktree, ["log", "--reverse", "--format=%h%x1f%s%x1f%(trailers:key=Step,valueonly,separator=%x2c)%x1e", `${baseRef}..HEAD`]).catch(() => "");
  return out
    .split("\x1e")
    .map((r) => r.trim())
    .filter(Boolean)
    .map((r) => {
      const [sha, subject, step] = r.split("\x1f");
      const n = Number.parseInt((step ?? "").trim(), 10);
      return { sha, subject, step: Number.isFinite(n) ? n : undefined };
    });
}

/** Uncommitted changes in the worktree (tracked + untracked), with line counts for tracked files. */
export async function workingChanges(worktree: string) {
  const status = await git(worktree, ["status", "--porcelain=v1", "--untracked-files=all"], { raw: true }).catch(() => "");
  const numstat = await git(worktree, ["diff", "HEAD", "--numstat"]).catch(() => "");
  const counts = new Map<string, { added?: number; deleted?: number }>();
  for (const line of numstat.split("\n").filter(Boolean)) {
    const [a, d, file] = line.split("\t");
    counts.set(file, { added: Number(a) || 0, deleted: Number(d) || 0 });
  }
  return status
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const path = line.slice(3).replace(/^.* -> /, "");
      return { status: line.slice(0, 2).trim() || "M", path, ...counts.get(path) };
    });
}

/** Stages everything and commits with the given trailers. Returns the short sha. */
export async function commitAll(worktree: string, message: string, trailers: Record<string, string>) {
  await git(worktree, ["add", "-A"]);
  const staged = await git(worktree, ["diff", "--cached", "--name-only"]);
  if (!staged) throw new Error("Commit'lenecek değişiklik yok.");
  const args = ["commit", "-m", message];
  for (const [k, v] of Object.entries(trailers)) args.push("--trailer", `${k}: ${v}`);
  await git(worktree, args);
  return git(worktree, ["rev-parse", "--short", "HEAD"]);
}

/** Throws away uncommitted work in an app worktree (tracked changes + untracked files). Commits stay. */
export async function discardChanges(worktree: string) {
  if (!isAppWorktree(worktree)) throw new Error("Yalnızca uygulamanın açtığı worktree'ler sıfırlanabilir.");
  await git(worktree, ["reset", "--hard", "HEAD"]);
  await git(worktree, ["clean", "-fd"]);
}

/** Everything the task branch changed vs. its base — committed + uncommitted + new files. */
export async function branchChanges(worktree: string, base: string) {
  const baseRef = (await refExists(worktree, `refs/heads/${base}`)) ? base : `origin/${base}`;
  const numstat = await git(worktree, ["diff", "--numstat", baseRef]).catch(() => "");
  const files: { status: string; path: string; added?: number; deleted?: number }[] = numstat
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [a, d, file] = line.split("\t");
      return { status: "M", path: file, added: Number(a) || 0, deleted: Number(d) || 0 };
    });
  const untracked = await git(worktree, ["ls-files", "--others", "--exclude-standard"]).catch(() => "");
  for (const file of untracked.split("\n").filter(Boolean)) files.push({ status: "A", path: file });
  return files;
}

/** The main repository a worktree belongs to. */
async function mainRepoOf(worktree: string) {
  const common = await git(worktree, ["rev-parse", "--path-format=absolute", "--git-common-dir"]);
  return path.dirname(common);
}

export interface ResetPreview {
  worktreeExists: boolean;
  uncommitted: number;
  /** Commits on the task branch since it left the base. */
  commits: number;
  branchExists: boolean;
  branchOnRemote: boolean;
}

/** What "reset task" would remove. */
export async function resetPreview(worktree: string, base: string, branch: string): Promise<ResetPreview> {
  const worktreeExists = await exists(path.join(worktree, ".git"));
  if (!worktreeExists) return { worktreeExists, uncommitted: 0, commits: 0, branchExists: false, branchOnRemote: false };
  const repo = await mainRepoOf(worktree);
  const uncommitted = (await workingChanges(worktree)).length;
  const commits = (await taskCommits(worktree, base)).length;
  return {
    worktreeExists,
    uncommitted,
    commits,
    branchExists: await refExists(repo, `refs/heads/${branch}`),
    branchOnRemote: await refExists(repo, `refs/remotes/origin/${branch}`),
  };
}

/**
 * Back to "plan approved, not run": removes the app worktree and deletes the task branch
 * (only when it was never pushed). Returns whether the branch was deleted.
 */
export async function resetTaskWorkspace(worktree: string, branch: string) {
  if (!isAppWorktree(worktree)) throw new Error("Yalnızca uygulamanın açtığı worktree'ler sıfırlanabilir.");
  if (!(await exists(path.join(worktree, ".git")))) return { removedWorktree: false, deletedBranch: false, branchOnRemote: false };
  const repo = await mainRepoOf(worktree);
  await git(repo, ["worktree", "remove", "--force", worktree]);
  await git(repo, ["worktree", "prune"]).catch(() => "");
  const branchOnRemote = await refExists(repo, `refs/remotes/origin/${branch}`);
  let deletedBranch = false;
  if (!branchOnRemote && (await refExists(repo, `refs/heads/${branch}`))) {
    await git(repo, ["branch", "-D", branch]);
    deletedBranch = true;
  }
  return { removedWorktree: true, deletedBranch, branchOnRemote };
}
