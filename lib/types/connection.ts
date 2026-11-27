export type AiProvider = "claude" | "chatgpt" | "gemini";

export interface ConnectionStatus {
  connected: boolean;
  /** Non-secret detail, e.g. the Jira site or a masked key. */
  detail?: string;
}

/** The user's own Claude Code login in the terminal (`claude auth status`). Shown for information. */
export interface ClaudeCodeStatus {
  installed: boolean;
  loggedIn: boolean;
  /** "claude.ai" (subscription seat) or "console" (API billing), as reported by Claude Code. */
  authMethod?: string;
  /** Subscription plan, e.g. "pro", "team", "enterprise". */
  plan?: string;
  email?: string;
  orgName?: string;
}

export interface Connections {
  jira: ConnectionStatus;
  /** Through the user's `gh` CLI login (`detail` = GitHub login). */
  github: ConnectionStatus & { installed?: boolean };
  /** Claude API access for the app itself (API key). Optional. */
  ai: ConnectionStatus & { provider: AiProvider | null };
  claudeCode: ClaudeCodeStatus;
}
