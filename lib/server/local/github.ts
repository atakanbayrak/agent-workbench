// GitHub through the user's own `gh` CLI login (no token stored by the app). Server-side only.
// Always execFile with argument arrays — titles/bodies never pass through a shell.

import { execFile } from "node:child_process";
import { existsSync } from "node:fs";

const CANDIDATES = ["/opt/homebrew/bin/gh", "/usr/local/bin/gh"];

/** `gh` on PATH, or Homebrew's locations (the server's PATH may not include them). */
function ghBinary() {
  return CANDIDATES.find((p) => existsSync(p)) ?? "gh";
}

function run(cmd: string, args: string[], cwd?: string, timeout = 60_000): Promise<string> {
  return new Promise((resolve, reject) =>
    execFile(cmd, args, { cwd, timeout, maxBuffer: 4 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) {
        const e = new Error((stderr || error.message).trim()) as Error & { code?: string };
        e.code = (error as NodeJS.ErrnoException).code;
        reject(e);
      } else resolve(stdout.trim());
    }),
  );
}

export interface GithubStatus {
  installed: boolean;
  loggedIn: boolean;
  login?: string;
}

let cache: { at: number; value: Promise<GithubStatus> } | null = null;

export function getGithubStatus(): Promise<GithubStatus> {
  if (cache && Date.now() - cache.at < 5_000) return cache.value;
  const value = (async (): Promise<GithubStatus> => {
    try {
      await run(ghBinary(), ["auth", "status", "--hostname", "github.com"], undefined, 10_000);
    } catch (e) {
      if ((e as { code?: string }).code === "ENOENT") return { installed: false, loggedIn: false };
      return { installed: true, loggedIn: false };
    }
    const login = await run(ghBinary(), ["api", "user", "--jq", ".login"], undefined, 10_000).catch(() => undefined);
    return { installed: true, loggedIn: true, login };
  })();
  cache = { at: Date.now(), value };
  return value;
}

/** Pushes the task branch to origin (uses the user's git credentials, e.g. SSH keys). */
export async function pushBranch(worktree: string, branch: string) {
  await run("git", ["-C", worktree, "push", "-u", "origin", branch], undefined, 120_000);
}

export interface PullRequest {
  number: number;
  url: string;
  state: string;
  isDraft?: boolean;
}

/** The open PR for this branch, if one exists already. */
export async function findPr(worktree: string, branch: string): Promise<PullRequest | null> {
  const out = await run(ghBinary(), ["pr", "view", branch, "--json", "number,url,state,isDraft"], worktree).catch(() => "");
  return out ? (JSON.parse(out) as PullRequest) : null;
}

export async function createPr(
  worktree: string,
  opts: { base: string; head: string; title: string; body: string; draft: boolean },
): Promise<PullRequest> {
  const args = ["pr", "create", "--base", opts.base, "--head", opts.head, "--title", opts.title, "--body", opts.body];
  if (opts.draft) args.push("--draft");
  await run(ghBinary(), args, worktree, 120_000);
  const pr = await findPr(worktree, opts.head);
  if (!pr) throw new Error("PR açıldı ama bilgisi okunamadı.");
  return pr;
}

const REPO = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
export const isRepoName = (r: string) => REPO.test(r);

export interface RepoSummary {
  fullName: string; // owner/name
  private: boolean;
  pushedAt?: string;
}

/** Repos the user can access: own, collaborator and organization member (most recently pushed first). */
export async function listRepos(): Promise<RepoSummary[]> {
  const out = await run(
    ghBinary(),
    [
      "api",
      "--paginate",
      "user/repos?affiliation=owner,collaborator,organization_member&sort=pushed&per_page=100",
      "--jq",
      ".[] | {fullName: .full_name, private: .private, pushedAt: .pushed_at}",
    ],
    undefined,
    60_000,
  );
  return out
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as RepoSummary);
}

export interface RepoPr {
  number: number;
  title: string;
  url: string;
  isDraft: boolean;
  author: string;
  head: string;
  base: string;
  updatedAt: string;
  reviewDecision?: string; // APPROVED | CHANGES_REQUESTED | REVIEW_REQUIRED
}

/** Open PRs of a repo (optionally only the user's). */
export async function listOpenPrs(repo: string, mine: boolean): Promise<RepoPr[]> {
  if (!isRepoName(repo)) throw new Error("Geçersiz repo adı.");
  const args = [
    "pr", "list", "--repo", repo, "--state", "open", "--limit", "100",
    "--json", "number,title,url,isDraft,author,headRefName,baseRefName,updatedAt,reviewDecision",
  ];
  if (mine) args.push("--author", "@me");
  const raw = JSON.parse(await run(ghBinary(), args, undefined, 60_000)) as {
    number: number; title: string; url: string; isDraft: boolean; author?: { login: string };
    headRefName: string; baseRefName: string; updatedAt: string; reviewDecision?: string;
  }[];
  return raw.map((p) => ({
    number: p.number,
    title: p.title,
    url: p.url,
    isDraft: p.isDraft,
    author: p.author?.login ?? "",
    head: p.headRefName,
    base: p.baseRefName,
    updatedAt: p.updatedAt,
    reviewDecision: p.reviewDecision || undefined,
  }));
}

/** "owner/name" of a local repo's origin (git@github.com:o/n.git or https://github.com/o/n). */
export async function originRepo(repoPath: string): Promise<string | null> {
  const url = await run("git", ["-C", repoPath, "remote", "get-url", "origin"]).catch(() => "");
  const m = /github\.com[:/]([^/]+)\/([^/]+?)(\.git)?$/.exec(url);
  return m ? `${m[1]}/${m[2]}` : null;
}
