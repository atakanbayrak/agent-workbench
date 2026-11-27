// Defaults, option lists and validation for user settings (no React).
import type { Option } from "./options";
import type { AppSettings, PromptButtonPlacement } from "./types";

export const DEFAULT_SETTINGS: AppSettings = {
  promptButtonPlacement: "center",
  repoPath: "",
  jiraProject: "MTF",
  githubRepo: "",
  githubMine: false,
  version: 2,
};

export const PROMPT_PLACEMENT_OPTIONS: (Option<PromptButtonPlacement> & { description: string })[] = [
  {
    value: "center",
    label: "Ekranın ortasında",
    description: "Plan yokken orta alanda büyük bir “Prompt oluştur” kartı görünür.",
  },
  {
    value: "sidebar",
    label: "Sol panelin altında",
    description: "Buton sol panelin altında durur; orta alan yalnızca bilgi gösterir.",
  },
];

/**
 * Merges stored settings over the defaults, dropping unknown or invalid values,
 * so old/corrupt storage and newly added settings both work.
 */
export function normalizeSettings(stored: unknown): AppSettings {
  const s = (stored && typeof stored === "object" ? stored : {}) as Partial<Record<keyof AppSettings, unknown>>;
  const placement = PROMPT_PLACEMENT_OPTIONS.find((o) => o.value === s.promptButtonPlacement)?.value;
  return {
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

