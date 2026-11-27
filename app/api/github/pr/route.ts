import { currentReview, getExecutionSession } from "../../../../lib/server/executionSessions";
import { rejectForeign } from "../../../../lib/server/guard";
import { isAppWorktree, taskCommits, workingChanges } from "../../../../lib/server/local/git";
import { createPr, findPr, getGithubStatus, pushBranch } from "../../../../lib/server/local/github";
import { addLinkComment, jiraCredentialsFromEnv } from "../../../../lib/server/jira";
import { isDirectory, normalizeLocalPath } from "../../../../lib/server/local/paths";

export const runtime = "nodejs";

const str = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/**
 * POST { action: "draft" | "create", sessionId?, worktreePath, base, branch, issueKey, issueSummary, title?, body?, draft? }
 * draft  → { title, body, checks } — prefilled from the task (review summary, steps, decisions)
 * create → pushes the branch and opens the PR with the user's `gh` login → { number, url }
 */
export async function POST(req: Request) {
  const denied = rejectForeign(req);
  if (denied) return denied;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const worktree = normalizeLocalPath(str(body.worktreePath, 1000));
  const base = str(body.base, 200);
  const branch = str(body.branch, 200);
  if (!worktree || !base || !branch) return Response.json({ error: "Eksik bilgi." }, { status: 400 });
  if (!isAppWorktree(worktree) || !(await isDirectory(worktree))) {
    return Response.json({ error: "Görevin worktree'si bulunamadı." }, { status: 404 });
  }
  const session = typeof body.sessionId === "string" ? getExecutionSession(body.sessionId) : undefined;

  const [github, uncommitted, commits, existing] = await Promise.all([
    getGithubStatus(),
    workingChanges(worktree),
    taskCommits(worktree, base),
    findPr(worktree, branch).catch(() => null),
  ]);
  const checks = {
    ghInstalled: github.installed,
    ghLoggedIn: github.loggedIn,
    uncommitted: uncommitted.length,
    commits: commits.length,
    existing,
  };

  if (body.action !== "create") {
    const issueKey = str(body.issueKey, 50);
    const lastCommit = commits[commits.length - 1]?.subject;
    const title = lastCommit || `${issueKey}: ${str(body.issueSummary)}`;
    const review = session && currentReview(session);
    const sections = [
      review?.summary ? `## Özet\n${review.summary}` : null,
      session ? `## Adımlar\n${session.steps.map((s) => `${s.index}. ${s.title}`).join("\n")}` : null,
      session && session.decisions.some((d) => d.answer)
        ? `## Kararlar\n${session.decisions
            .filter((d) => d.answer)
            .map((d) => `- **${d.id}** ${d.question}\n  → ${d.answer}`)
            .join("\n")}`
        : null,
      `---\nJira: ${issueKey} · Agent Workbench ile hazırlandı (Claude Code).`,
    ];
    return Response.json({ title, body: sections.filter(Boolean).join("\n\n"), checks });
  }

  // create
  if (!github.installed) return Response.json({ error: "GitHub CLI (gh) yüklü değil.", checks }, { status: 409 });
  if (!github.loggedIn) return Response.json({ error: "GitHub'a giriş yapılmamış (gh auth login).", checks }, { status: 409 });
  if (existing) {
    if (session) session.pr = { number: existing.number, url: existing.url };
    return Response.json({ number: existing.number, url: existing.url, existed: true });
  }
  if (uncommitted.length > 0) return Response.json({ error: "Commit'lenmemiş değişiklikler var; önce commit'le.", checks }, { status: 409 });
  if (commits.length === 0) return Response.json({ error: `Branch'te ${base}'e göre commit yok.`, checks }, { status: 409 });
  const title = str(body.title, 300);
  if (!title) return Response.json({ error: "PR başlığı boş olamaz." }, { status: 400 });

  try {
    await pushBranch(worktree, branch);
  } catch (e) {
    return Response.json({ error: `Push başarısız: ${(e as Error).message}` }, { status: 400 });
  }
  try {
    const pr = await createPr(worktree, { base, head: branch, title, body: str(body.body, 60_000), draft: body.draft === true });
    if (session) session.pr = { number: pr.number, url: pr.url };

    // Best effort: link the PR on the Jira issue. A failure here never fails the PR.
    let jira: "commented" | "skipped" | string = "skipped";
    const creds = jiraCredentialsFromEnv();
    const issueKey = str(body.issueKey, 50);
    if (body.jiraComment === true && creds && /^[A-Z][A-Z0-9]+-\d+$/.test(issueKey)) {
      jira = await addLinkComment(creds, issueKey, "Pull request açıldı:", `${title} (#${pr.number})`, pr.url)
        .then(() => "commented")
        .catch((e: Error) => e.message);
    }
    return Response.json({ number: pr.number, url: pr.url, jira });
  } catch (e) {
    return Response.json({ error: `PR açılamadı: ${(e as Error).message}` }, { status: 400 });
  }
}
