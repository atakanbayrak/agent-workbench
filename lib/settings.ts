// Defaults, option lists and validation for user settings (no React).
import { DEFAULT_LOCALE, isLocale, type Locale, type TKey } from "./i18n";

import type { AppSettings, PromptButtonPlacement } from "./types";

export const DEFAULT_SETTINGS: AppSettings = {
  language: DEFAULT_LOCALE,
  promptButtonPlacement: "center",
  repoPath: "",
  jiraProject: "MTF",
  githubRepo: "",
  githubMine: false,
  version: 2,
};

/** Labels are translation keys. */
export const PROMPT_PLACEMENT_OPTIONS: { value: PromptButtonPlacement; label: TKey; description: TKey }[] = [
  { value: "center", label: "settings.placementCenter", description: "settings.placementCenterHint" },
  { value: "sidebar", label: "settings.placementSidebar", description: "settings.placementSidebarHint" },
];

/**
 * Merges stored settings over the defaults, dropping unknown or invalid values,
 * so old/corrupt storage and newly added settings both work.
 */
export function normalizeSettings(stored: unknown, fallbackLanguage: Locale = DEFAULT_LOCALE): AppSettings {
  const s = (stored && typeof stored === "object" ? stored : {}) as Partial<Record<keyof AppSettings, unknown>>;
  const placement = PROMPT_PLACEMENT_OPTIONS.find((o) => o.value === s.promptButtonPlacement)?.value;
  return {
    language: isLocale(s.language) ? s.language : fallbackLanguage,
    promptButtonPlacement: placement ?? DEFAULT_SETTINGS.promptButtonPlacement,
    repoPath: typeof s.repoPath === "string" ? s.repoPath.trim() : DEFAULT_SETTINGS.repoPath,
    // v1 stored "all projects" by default; from v2 on the team's MTF board is the default.
    jiraProject:
      s.version !== 2
        ? DEFAULT_SETTINGS.jiraProject
        : typeof s.jiraProject === "string" && /^[A-Z][A-Z0-9_]{0,19}$/.test(s.jiraProject)
          ? s.jiraProject
          : DEFAULT_SETTINGS.jiraProject,
    githubRepo: typeof s.githubRepo === "string" && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(s.githubRepo) ? s.githubRepo : "",
    githubMine: s.githubMine === true,
    version: 2,
  };
}

