// Git branch helpers for the plan wizard (no React).
import type { BranchInfo, Issue } from "./types";
import type { TKey } from "./i18n";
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
 * A simplified `git check-ref-format --branch`. Returns the translation key of the problem, or null when valid.
 */
export function validateBranchName(name: string, base?: string): TKey | null {
  const n = name.trim();
  if (!n) return "branchValidation.required";
  if (n.length > 100) return "branchValidation.tooLong";
  if (/\s/.test(n)) return "branchValidation.spaces";
  if (/[~^:?*[\\\x00-\x1f\x7f]/.test(n)) return "branchValidation.chars";
  if (n.includes("..") || n.includes("@{") || n.includes("//")) return "branchValidation.sequences";
  if (/^[/.-]|[/.]$/.test(n) || n.endsWith(".lock") || n.includes("/.")) return "branchValidation.edges";
  if (n === "@" || n === "HEAD") return "branchValidation.reserved";
  if (base && n === base) return "branchValidation.sameAsBase";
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
