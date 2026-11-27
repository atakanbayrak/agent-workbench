# Agent Workbench

A local **desktop app** (Electron + Next.js) that each developer installs and runs on their own machine — there is no central server. It pulls open Jira issues, runs a Claude coding agent on one of them with a prompt and a list of steps, and shows the work live as a graph. Each prompt is linked to the commits it produced, and decisions are recorded so context is not lost. When the agent is done, the task moves to review: the developer opens it in the IDE, reviews it, and opens a GitHub PR with one click.

The design mockup is in `design/Main.dc.html`. It is a static mockup in Design Component format; read the markup only as a layout and color reference.

## Screens (3 columns, IntelliJ New UI dark theme)

1. **Left – Open issues:** Jira issues as stacked cards (key, type, priority). Below the selected issue: a prompt textarea, an editable step list, "+ Add step", and a **Run** button.
2. **Center – Graph (dot-grid background):**
   - Root node = the main prompt (P1).
   - Each step branches off as one lane.
   - Within a lane, a chain like git history: `prompt → commit → commit → (running…)`.
   - Status colors: green = done, blue = running, gray = waiting, orange = decision needed.
   - A decision node shows its options as buttons on the graph. Each answer is written to the "Decision history" list together with the prompt and step it came from.
   - Tabs: Graph / Timeline / Context. A "Stop" button.
3. **Right – Awaiting review:** finished tasks with changed files, +/− line counts, and **Open in IDE** and **Open PR** buttons. Below that, tasks whose PR has been opened.

## Architecture (first version)

- **App:** Electron shell (`electron/main.cjs`) around a Next.js app (App Router, TypeScript). In development `npm run app:dev` opens Electron on `next dev` (HMR); otherwise Electron starts the built Next.js server inside itself on 127.0.0.1 with a random port. Everything (git, IDE, terminal, Claude Code) runs on the user's machine.
- **Agent:** `@anthropic-ai/claude-agent-sdk` (TypeScript). Run one `query()` session per task.
  - Message and tool-call events go to the DB and to the UI (SSE).
  - Decision points: route the `AskUserQuestion` tool and `canUseTool` to the UI, and resume the agent with the answer.
- **Jira:** REST API v3 with an API token.
  - JQL: `assignee = currentUser() AND statusCategory != Done`.
- **Git:** a separate `git worktree` and branch for each task, so tasks running in parallel do not conflict.
  - Every commit gets a `Prompt-Id: P2` and `Step: 2` trailer. The prompt ↔ commit mapping then lives in git itself; the graph reads from these trailers.
- **Graph:** `@xyflow/react` (React Flow), using `<Background variant="dots" />`.
- **DB:** SQLite (better-sqlite3 + Drizzle).
  - Tables: `tasks`, `steps`, `prompts`, `commits`, `decisions`, `events`.
- **IDE:** `idea <worktree-path>` (IntelliJ command-line launcher).
- **PR:** through the user's own `gh` CLI login (`gh auth login --web`; the app stores no GitHub token). `lib/server/local/github.ts` + `POST /api/github/pr` (`draft` → title from the last commit, body from review summary / steps / decisions + checks; `create` → `git push -u origin <branch>` + `gh pr create`). After the PR is opened, add a comment with the PR link to the Jira issue (Jira step).

## Development order

1. Next.js skeleton + 3-column layout (static data, matching the mockup)
2. Jira integration → real issues in the left column
3. Worktree + Agent SDK session, event stream → simple log in the center column
4. Commit trailers + React Flow graph
5. Decision flow (AskUserQuestion ↔ UI)
6. Review column, "Open in IDE", "Open PR"

## Code structure

- `electron/` — Electron main process (CommonJS, no build step). `lib/server/local/` — everything that touches the user's machine (fs browse, git, IDE, terminal, Claude Code status).
- `components/<region>/` — one folder per screen region: `navbar/`, `left-sidebar/`, `center/` (graph parts in `center/graph/`), `right-sidebar/`. `workbench/Workbench.tsx` only composes regions and modals.
- `components/modals/<name>/` — one folder per modal; split multi-view modals into one component per view, with their logic in a local `use*.ts` hook.
- `components/shared/` — UI pieces used by more than one region (`Field`, `ContextBox`, `StatusDot`, `MotifTextarea`).
- `hooks/` — reusable React state (`usePersistentState`, `useModal`, `useIssues`, `usePlans`, `useSettings`). Hooks used by a single component stay next to it.
- `lib/` — no React: domain types in `lib/types/` (import from `lib/types`), pure helpers (`issues.ts`, `tasks.ts`), option lists (`options.ts`), Motif value adapters (`motif.ts`), server-only code in `lib/server/`.
- Styles: each component folder has its own `*.module.css`. Global CSS is limited to `app/styles/` (`tokens.css` variables, `base.css` element defaults + utility classes, `motif-dark.css` Motif theme).
- User preferences live in `AppSettings` (`lib/types/settings.ts`, defaults + validation in `lib/settings.ts`) and are edited in `modals/settings/`. Add new preferences there.
- Modals that need fresh state on each opening use `useModal` and are rendered with `key={modal.key}`.
- Planning (wizard: Prompt → Adımlar → Branch → Onay): with a Claude Code login, `POST /api/planning` creates a planning session and returns a `claude --permission-mode plan --mcp-config …` command that `hooks/usePlanDrafts` types into the terminal. The user's Claude Code session reads the task with the `get_task` MCP tool and returns steps with `submit_plan` (`app/api/mcp/[id]` — minimal MCP over HTTP, the session id is the secret). The wizard closes meanwhile and reopens when steps arrive. Without Claude Code but with an API key, `POST /api/plan` is used instead. The command never contains user text.
- Plans carry `branch: { base, name }` (`lib/branches.ts`: base branch options — later read from the repo —, name suggestion, validation). `taskFromPlan` builds the pre-run graph preview (planned commits + Review → IDE → PR).
- Terminal: `center/terminal/` (xterm.js) ↔ `lib/server/terminal.ts` (node-pty over a WebSocket on 127.0.0.1). Every connection needs a single-use ticket from `POST /api/terminal` and the app's Origin — keep both checks. The shell gets the user's env minus `.env*` keys, so app secrets never reach it.
- Claude Code login: `lib/server/claudeCode.ts` reads `claude auth status --json` (status only); `hooks/useConnections` polls `GET /api/connections` so terminal logins show up live. `lib/terminalBus.runInTerminal()` opens the terminal panel and types a command.
- Reset a task (header "Sıfırla" → `modals/reset-task`): `POST /api/local/reset-task` (`preview` shows uncommitted files + branch commits; `reset` deletes the execution session, removes the app worktree and deletes the task branch unless it exists on origin), then the terminal gets a fresh shell and `plan.execution` is cleared → back to the approved graph waiting for "Çalıştır".
- Jira: `lib/server/jira.ts` (REST v3, Basic email:API token from `.env.local`; `POST /rest/api/3/search/jql`, falls back to `/search`; ADF descriptions → plain text). Connect in the connections modal (`POST /api/connections/jira` verifies with `/myself`). `GET /api/jira/issues?project=KEY` — always assigned to me + not done (To Do + In Progress), always one project: default **MTF** (the team's board; other projects such as the old TRY board must not show up), changeable in Settings from `GET /api/jira/projects` feeds the left sidebar via `hooks/useJiraIssues`; the sample issues only show while Jira is not connected. Opening a PR can comment the PR link on the issue (checkbox in the PR modal, best effort).
- GitHub/PR: connection row offers `brew install gh` / `gh auth login` in the terminal; the graph's last node becomes "PR aç" once the work is committed (`modals/pull-request/PrModal`, also from the review-item popup). The PR is saved on the plan (`plan.pr`) and the task moves to the "PR açıldı" tab.
- "PR açıldı" tab with GitHub connected: `components/right-sidebar/GithubPrPanel` — repo picker (`GET /api/github/repos`, repos the user can access via `gh api user/repos`; default = the project folder's `origin` repo, choice stored in settings `githubRepo`) + the repo's open PRs (`GET /api/github/prs?repo=owner/name&mine=1`, `gh pr list`), refreshed every minute; PRs opened from the app are marked "Workbench". Without GitHub the sample list shows.
- Right sidebar: Motif `Tab` (Review bekliyor / PR açıldı) over compact cards; a card opens `modals/review-item` (branch, files with +/−). Live entries come from `GET /api/execution` (`hooks/useReviewQueue`, tasks that reached the review; changes are computed vs. the base branch, so committed and uncommitted work both show). Sessions whose worktree no longer exists are dropped.
- All Motif modals are `closable` (outside click / Escape / ×) via `componentDefaults` in `components/providers/AppProviders.tsx`.
- Motif quirks: Select `onChange` returns `{label, value}` → use `selectOption`; Textarea drops characters when controlled → use `shared/MotifTextarea`.

## Electron roadmap

Done (part 1):
- [x] Electron shell: `electron/main.cjs` (secure BrowserWindow: contextIsolation, sandbox, no nodeIntegration; external links → system browser; single instance), `electron/dev.cjs` (`npm run app:dev` reuses a running `next dev` or starts one), `npm run app:start` (build + run packaged mode).
- [x] Project folder picker (navbar) via `/api/local/dirs`; project info + real branches via `/api/local/project`; wizard base-branch list comes from the repo.
- [x] Execute, part 1: `/api/local/execute` → git worktree (`~/.agent-workbench/worktrees/<repo>/<branch>`) + open IntelliJ (`idea` CLI, else `open -na "IntelliJ IDEA.app"`); header then shows "IDE'de aç".

- [x] Execute, part 2: `POST /api/execution` → `claude --ide` in the worktree (typed into the terminal), wired via MCP (`app/api/mcp/[id]`, execution tools: `get_task`, `report_step`, `ask_decision`, `request_review`, `wait_for_developer`). **Claude never commits** (`--disallowedTools "Bash(git commit:*) Bash(git push:*)"`) and is not gated per step: it may go back to earlier steps (`report_step(n, "running")` again → `revisits`, shown as ↺ on the step). When all steps are done it calls `request_review`; the developer reviews all changes in `modals/review/ReviewModal` (files + line counts) → "Değişiklik iste" (feedback back to Claude, new round R2…) or approve → then the commit question (edit message → the app commits with `Prompt-Id: P1` + `Steps: 1,2,…`, or leave uncommitted). Decisions open in `modals/decision/DecisionModal` (full text, or a custom answer). The client polls `GET /api/execution/:id` (`hooks/useExecution`) and builds the live graph with `taskFromExecution`. Sessions are in memory: restarting the app drops them (the header falls back to "Claude'u başlat"). Restarting Claude on a worktree with leftovers opens `modals/restart/RestartModal` (revert via `POST /api/local/worktree` — `reset --hard` + `clean -fd`, allowed only inside `~/.agent-workbench/worktrees`, or keep); the run starts in a fresh terminal shell (`runInTerminal(cmd, { fresh: true })`), which ends the previous Claude process. Lanes don't repeat "P1" — prompt chips only show follow-up prompts (P2, P3…). The decision history is a one-line summary + `modals/decision-history` popup.

Next (part 2, in this order):
1. Native folder dialog through a preload + IPC (`dialog.showOpenDialog`), keeping `/api/local/dirs` as the browser fallback.
2. node-pty for Electron's ABI (`@electron/rebuild`, postinstall) — the terminal does not work in packaged mode until then.
3. Terminal over Electron IPC instead of the localhost WebSocket (no open port).
4. Move user data (settings, plans, custom issues — now localStorage — and the future SQLite DB) to `app.getPath("userData")`.
5. Packaging with electron-builder (.dmg), app icon, `asar` + unpacked native modules.
6. Native notifications for "decision needed" / "task done".

## Rules

- The team has no Claude Platform (API) account: everyone uses a claude.ai seat (email / SSO) in Claude Code. The app must **not** use those subscription credentials itself (no reading Claude Code's tokens, no Agent SDK on the seat) — Anthropic does not allow third-party apps to use claude.ai login without approval. Claude runs as the user's own Claude Code session; the app only reads its login status. App-side Claude calls (`/api/plan`) work only with an optional API key.

- Secrets (Jira token, GitHub token, Anthropic key) only go in `.env.local`, which is never committed.
- No import alias (`@/*`); use relative imports.
