// Jira Cloud REST v3 with an API token (email + token, Basic auth). Credentials only in .env.local.
// Server-side only.

import type { Issue, IssueType, Priority } from "../types";

export interface JiraCredentials {
  baseUrl: string; // https://your-domain.atlassian.net
  email: string;
  token: string;
}

export class JiraError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function jiraCredentialsFromEnv(): JiraCredentials | null {
  const { JIRA_BASE_URL, JIRA_EMAIL, JIRA_API_TOKEN } = process.env;
  return JIRA_BASE_URL && JIRA_EMAIL && JIRA_API_TOKEN
    ? { baseUrl: JIRA_BASE_URL, email: JIRA_EMAIL, token: JIRA_API_TOKEN }
    : null;
}

/** "acme.atlassian.net" / "https://acme.atlassian.net/jira/…" → "https://acme.atlassian.net" */
export function normalizeBaseUrl(input: string) {
  const raw = input.trim().startsWith("http") ? input.trim() : `https://${input.trim()}`;
  const url = new URL(raw);
  if (url.protocol !== "https:") throw new Error("Jira adresi https olmalı.");
  return url.origin;
}

async function jiraFetch<T>(c: JiraCredentials, path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${c.baseUrl}${path}`, {
      ...init,
      headers: {
        Authorization: `Basic ${Buffer.from(`${c.email}:${c.token}`).toString("base64")}`,
        Accept: "application/json",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...init.headers,
      },
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new JiraError("Jira'ya ulaşılamadı. Adresi ve bağlantını kontrol et.", 502);
  }
  if (res.status === 401) throw new JiraError("Jira e-posta/API token'ı reddetti.", 401);
  if (res.status === 403) throw new JiraError("Bu hesabın bu işlem için yetkisi yok.", 403);
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new JiraError(`Jira hatası (${res.status})${text ? `: ${text.slice(0, 200)}` : ""}`, res.status);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export async function jiraMyself(c: JiraCredentials) {
  return jiraFetch<{ accountId: string; displayName: string; emailAddress?: string }>(c, "/rest/api/3/myself");
}

// --- issues ---------------------------------------------------------------------------------

/** Plain text from Atlassian Document Format (descriptions are ADF in REST v3). */
export function adfToText(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const n = node as { type?: string; text?: string; content?: unknown[]; attrs?: Record<string, unknown> };
  if (n.type === "text") return n.text ?? "";
  if (n.type === "hardBreak") return "\n";
  if (n.type === "mention") return String(n.attrs?.text ?? "");
  const inner = (n.content ?? []).map(adfToText).join("");
  switch (n.type) {
    case "paragraph":
    case "heading":
      return `${inner}\n`;
    case "listItem":
      return `- ${inner.trim()}\n`;
    case "codeBlock":
      return `\`\`\`\n${inner}\n\`\`\`\n`;
    case "bulletList":
    case "orderedList":
    case "blockquote":
    case "panel":
      return `${inner}\n`;
    default:
      return inner;
  }
}

function mapType(name: string): IssueType {
  const n = name.toLowerCase();
  if (/bug|hata/.test(n)) return "Bug";
  if (/story|hikaye/.test(n)) return "Story";
  return "Task";
}

function mapPriority(name: string | undefined): Priority {
  const n = (name ?? "").toLowerCase();
  if (/highest|high|critical|blocker|yüksek|kritik/.test(n)) return "Yüksek";
  if (/lowest|low|düşük/.test(n)) return "Düşük";
  return "Orta";
}

interface JiraIssue {
  key: string;
  fields: {
    summary: string;
    description?: unknown;
    issuetype?: { name: string };
    priority?: { name: string };
    status?: { name: string; statusCategory?: { key: string } };
  };
}

const PROJECT_KEY = /^[A-Z][A-Z0-9_]{0,19}$/;
export const isProjectKey = (k: string) => PROJECT_KEY.test(k);

/** Assigned to me and not done (To Do + In Progress), optionally limited to one project. */
export function buildJql(project?: string) {
  const parts = [
    project && isProjectKey(project) ? `project = "${project}"` : null,
    "assignee = currentUser()",
    "statusCategory != Done",
  ].filter(Boolean);
  return `${parts.join(" AND ")} ORDER BY priority DESC, updated DESC`;
}

const FIELDS = ["summary", "description", "issuetype", "priority", "status"];

/** Issues assigned to the user (POST /rest/api/3/search/jql; falls back to the older /search). */
export async function searchMyIssues(c: JiraCredentials, project?: string): Promise<Issue[]> {
  const body = JSON.stringify({ jql: buildJql(project), fields: FIELDS, maxResults: 100 });
  let data: { issues: JiraIssue[] };
  try {
    data = await jiraFetch(c, "/rest/api/3/search/jql", { method: "POST", body });
  } catch (e) {
    if (!(e instanceof JiraError) || (e.status !== 404 && e.status !== 405)) throw e;
    data = await jiraFetch(c, "/rest/api/3/search", { method: "POST", body });
  }
  return data.issues.map((i) => ({
    key: i.key,
    source: "jira",
    type: mapType(i.fields.issuetype?.name ?? ""),
    priority: mapPriority(i.fields.priority?.name),
    summary: i.fields.summary,
    description: adfToText(i.fields.description).replace(/\n{3,}/g, "\n\n").trim() || undefined,
    status: i.fields.status?.name,
    url: `${c.baseUrl}/browse/${i.key}`,
  }));
}

/** Adds a comment with a link (used after a PR is opened). */
export async function addLinkComment(c: JiraCredentials, issueKey: string, text: string, linkText: string, href: string) {
  const body = {
    body: {
      type: "doc",
      version: 1,
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: `${text} ` },
            { type: "text", text: linkText, marks: [{ type: "link", attrs: { href } }] },
          ],
        },
      ],
    },
  };
  await jiraFetch(c, `/rest/api/3/issue/${encodeURIComponent(issueKey)}/comment`, { method: "POST", body: JSON.stringify(body) });
}

/** Projects the user can browse (for the project picker), sorted by name. */
export async function listProjects(c: JiraCredentials) {
  const out: { key: string; name: string }[] = [];
  for (let startAt = 0; startAt < 500; startAt += 50) {
    const page = await jiraFetch<{ values: { key: string; name: string }[]; isLast?: boolean }>(
      c,
      `/rest/api/3/project/search?orderBy=name&maxResults=50&startAt=${startAt}`,
    );
    out.push(...page.values.map((p) => ({ key: p.key, name: p.name })));
    if (page.isLast !== false || page.values.length < 50) break;
  }
  return out;
}
