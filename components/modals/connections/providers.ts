import type { AiProvider } from "../../../lib/types";

export interface ProviderInfo {
  id: AiProvider;
  name: string;
  vendor: string;
  /** Only providers with a working integration can be selected. */
  enabled: boolean;
  mark: string;
}

export const AI_PROVIDERS: ProviderInfo[] = [
  { id: "claude", name: "Claude", vendor: "Anthropic", enabled: true, mark: "C" },
  { id: "chatgpt", name: "ChatGPT", vendor: "OpenAI", enabled: false, mark: "CG" },
  { id: "gemini", name: "Gemini", vendor: "Google", enabled: false, mark: "Ge" },
];

export const providerName = (id: AiProvider | null) => AI_PROVIDERS.find((p) => p.id === id)?.name ?? "";
