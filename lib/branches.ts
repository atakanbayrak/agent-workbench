// Git branch helpers for the plan wizard (no React).
import type { BranchInfo, Issue } from "./types";
import type { Option } from "./options";

/** Base branches offered in the wizard. Later: read from the project repo (`git branch -r`). */
export const BASE_BRANCH_OPTIONS: Option<string>[] = ["main", "master", "development", "feature"].map((b) => ({
  label: b,
  value: b,
}));

const TR_MAP: Record<string, string> = { ç: "c", ğ: "g", ı: "i", İ: "i", ö: "o", ş: "s", ü: "u" };

function slugify(text: string, maxLength = 40) {
  return text
    .replace(/[çğıİöşü]/gi, (c) => TR_MAP[c] ?? TR_MAP[c.toLowerCase()] ?? c)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength)
    .replace(/-+$/g, "");
}

/** "feature/mot-138-modal-overlay-scroll-kilidi" (bugs get a "fix/" prefix). */
export function suggestBranchName(issue: Pick<Issue, "key" | "type" | "summary">) {
  const prefix = issue.type === "Bug" ? "fix" : "feature";
  const slug = slugify(issue.summary);
  return `${prefix}/${slugify(issue.key, 20)}${slug ? `-${slug}` : ""}`;
}

export function defaultBranch(issue: Pick<Issue, "key" | "type" | "summary">): BranchInfo {
  return { base: "main", name: suggestBranchName(issue) };
}

/**
 * A simplified `git check-ref-format --branch`. Returns an error message, or null when valid.
 */
export function validateBranchName(name: string, base?: string): string | null {
  const n = name.trim();
  if (!n) return "Branch adı gerekli.";
  if (n.length > 100) return "Branch adı en fazla 100 karakter olabilir.";
  if (/\s/.test(n)) return "Branch adında boşluk olamaz.";
  if (/[~^:?*[\\\x00-\x1f\x7f]/.test(n)) return "Branch adında ~ ^ : ? * [ \\ karakterleri olamaz.";
  if (n.includes("..") || n.includes("@{") || n.includes("//")) return "Branch adında “..”, “@{” veya “//” olamaz.";
  if (/^[/.-]|[/.]$/.test(n) || n.endsWith(".lock") || n.includes("/.")) return "Branch adı “/”, “.” veya “-” ile başlayamaz, “/” veya “.” ile bitemez.";
  if (n === "@" || n === "HEAD") return "Bu ad kullanılamaz.";
  if (base && n === base) return "Yeni branch, başlangıç branch'iyle aynı olamaz.";
  return null;
}

/** Project branches for the base-branch dropdown: default first, then common bases, then the rest. */
export function baseBranchOptions(branches: string[], defaultBranch?: string): Option<string>[] {
  if (branches.length === 0) return BASE_BRANCH_OPTIONS;
  const first = [defaultBranch, "main", "master", "development", "develop"].filter(
    (b, i, a): b is string => Boolean(b) && branches.includes(b!) && a.indexOf(b) === i,
  );
  const rest = branches.filter((b) => !first.includes(b)).sort((a, b) => a.localeCompare(b));
  return [...first, ...rest].map((b) => ({ label: b, value: b }));
}
