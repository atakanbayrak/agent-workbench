// Lets any component run a command in the embedded terminal (components/center/terminal).
// Client-side only. The TerminalDock opens itself, starts a session if needed and types the command.

const EVENT = "aw:terminal-run";

interface RunRequest {
  command: string;
  /** Start a fresh shell first — ends whatever ran before (e.g. a previous Claude session). */
  fresh?: boolean;
}

export function runInTerminal(command: string, options: { fresh?: boolean } = {}) {
  window.dispatchEvent(new CustomEvent<RunRequest>(EVENT, { detail: { command, fresh: options.fresh } }));
}

/** Replaces the terminal's shell with a new one (ends e.g. a running Claude session) without running anything. */
export function restartTerminal() {
  window.dispatchEvent(new CustomEvent<RunRequest>(EVENT, { detail: { command: "", fresh: true } }));
}

/** Opens the terminal panel without typing anything. */
export function showTerminal() {
  window.dispatchEvent(new CustomEvent<RunRequest>(EVENT, { detail: { command: "" } }));
}

export function onTerminalRun(handler: (request: RunRequest) => void) {
  const listener = (e: Event) => handler((e as CustomEvent<RunRequest>).detail);
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}
