# Agent Workbench

A local desktop app for working through your Jira issues with **Claude Code**, while seeing what the agent does as a live graph.

You pick an issue, describe what you want, and Claude breaks it into steps. You approve the plan, and Claude works through it in an isolated git worktree that opens in your IDE. Its progress, the questions it needs answered, and the final review all show up in the app. Nothing is committed until you approve it, and the pull request opens with one click.

> The UI is in Turkish (button names below are quoted as they appear, with a translation).
>
> Everything runs on your own machine: git, your IDE, the terminal and Claude Code. There is no server. The app never uses your Claude subscription credentials itself (see [Claude and your account](#claude-and-your-account)).

---

## Features

- **Issues from Jira or your own:** issues assigned to you (To Do + In Progress) from a chosen Jira project, plus local "custom" issues you create in the app.
- **Plans made by Claude:** write what you want and your Claude Code session (in *plan mode*, read-only) splits it into steps. You approve or edit the steps, then pick the base branch and name the new branch.
- **A live graph:** each step is a lane. You see what Claude is working on, steps it goes back to (↺), decisions, the review and the PR.
- **One worktree per task:** every task gets its own `git worktree` and branch, so tasks never interfere with each other. The worktree opens in IntelliJ IDEA.
- **Decisions in the UI:** when Claude needs a choice, an orange card appears. Answer it in a popup, or write your own answer.
- **You review before anything is committed:** Claude cannot commit. When all steps are done it asks for one review of all changes. You can request changes (Claude revises, going back to earlier steps if needed) or approve. Then you choose whether to commit. The app writes the commit with `Prompt-Id` / `Steps` trailers.
- **One-click pull requests:** the PR title and description are drafted from the review summary, steps and decisions. The branch is pushed with your own credentials, and the PR link is optionally added to the Jira issue as a comment.
- **Open PRs of any repo:** a picker lists every repo you can access on GitHub and shows its open pull requests.
- **Built-in terminal:** an IntelliJ-style terminal panel running your real shell, used for `claude`, `gh`, `git` and anything else.
- **Reset a task:** go back to the approved plan. This removes the worktree and deletes the branch if it was never pushed.

## How it works

```
Jira issue ─► Prompt ─► Claude Code (plan mode) ─► approved steps + branch ─► graph
                                                                     │
                                                            "Çalıştır" (Run)
                                                                     ▼
        git worktree + branch ─► IntelliJ ─► Claude Code in the worktree (your terminal)
                                                │  report_step / ask_decision / request_review (MCP)
                                                ▼
                                   live graph · decision popups
                                                ▼
                         review all changes ─► approve ─► commit (app) ─► PR (gh) ─► Jira comment
```

The app runs a small **MCP server** that your Claude Code session connects to, so Claude can report progress, ask for decisions and request the review. Claude itself runs in the app's terminal, in your own session, where you can see it and stop it at any time.

## Requirements

| | |
|---|---|
| **macOS** | Developed and tested on macOS (Apple Silicon). Linux should mostly work; Windows is untested. |
| **Node.js** | 22 or newer (developed on 24). |
| **git** | 2.32+ (uses `git worktree` and `git commit --trailer`). |
| **Claude Code** | The `claude` CLI, signed in with your own account (`claude auth login`). |
| **GitHub CLI** | `gh`, signed in (`gh auth login`). Needed for pull requests and the PR list. |
| **IntelliJ IDEA** | Optional. Worktrees open in it (`idea` launcher or `/Applications/IntelliJ IDEA.app`). |
| **Jira Cloud** | Optional. Needs an API token; without one you can work with custom issues only. |

## Getting started

```bash
git clone <this repo>
cd task-management
npm install
```

Recent npm versions may skip dependency install scripts. If so, run these once:

```bash
node node_modules/electron/install.js   # downloads the Electron binary
```

The terminal's native helper (`node-pty`'s `spawn-helper`) is made executable automatically on first use.

### Run

```bash
npm run app:dev     # desktop app (Electron) on top of the Next.js dev server, with hot reload
npm run dev         # or just the web UI at http://localhost:3000
npm run app:start   # production build, run in Electron
```

`npm run app:dev` reuses an already running `next dev` for this folder, or starts one.

### First-time setup in the app

1. **Project folder:** choose your repository with the folder button at the top left.
2. **Connections:** click the status chips (Claude / Jira / GitHub) in the top bar:
   - **Claude Code:** *Terminalde giriş yap* runs `claude auth login --sso` in the built-in terminal.
   - **GitHub:** *Terminalde kur* (`brew install gh`), then *Terminalde giriş yap* (`gh auth login --web`).
   - **Jira:** enter your site (`your-company.atlassian.net`), your Atlassian email and an [API token](https://id.atlassian.com/manage-profile/security/api-tokens).
3. **Settings (⚙):** the Jira project to list issues from, and where the "Prompt oluştur" button appears.

The status of each connection refreshes by itself, for example when you finish a login in the terminal.

## Configuration

Secrets live only in `.env.local` (git-ignored, file mode `600`), and the app writes them for you when you connect a service. See [`.env.example`](.env.example).

| Variable | Used for |
|---|---|
| `JIRA_BASE_URL`, `JIRA_EMAIL`, `JIRA_API_TOKEN` | Jira Cloud REST API v3 (listing your issues, commenting the PR link). |
| `ANTHROPIC_API_KEY` | Optional. Plans steps through the Claude API instead of Claude Code. |

GitHub and Claude Code use **your own CLI logins** (`gh`, `claude`), so the app stores no token for them.

User preferences (project folder, Jira project, GitHub repo, UI options) and plans are stored in the app's local storage.

## Claude and your account

Agent Workbench is built for teams using **Claude seats (claude.ai Team / Enterprise, email / SSO login)**:

- Claude always runs as **your own Claude Code session** in the app's terminal. You start it and you can watch and stop it.
- The app **does not read or use** Claude Code's credentials. It only checks `claude auth status`. Anthropic does not allow third-party apps to use claude.ai logins without approval, and this design respects that.
- The connection between the app and Claude Code goes only through Claude Code's own extension points: an MCP server (`--mcp-config`) and command-line flags such as `--permission-mode plan`, `--allowedTools` and `--disallowedTools "Bash(git commit:*) Bash(git push:*)"`.

## Security

The app can run commands on your machine, so all local endpoints are locked down:

- API routes accept only requests whose `Host` is `localhost`, and state-changing requests must come from the app's own origin. This guards against DNS rebinding and cross-site requests.
- The terminal WebSocket listens on `127.0.0.1` only and needs a single-use, short-lived ticket plus the app's origin. The shell gets your environment **minus** the app's secrets.
- Destructive git operations (revert, worktree removal, branch deletion) run only inside the app's own worktree folder (`~/.agent-workbench/worktrees`). A branch that exists on `origin` is never deleted.
- Git and `gh` are always called with argument arrays, never through a shell. User text such as prompts, titles and PR bodies never reaches a shell command.
- The Electron window runs with `contextIsolation`, `sandbox` and no Node integration; external links open in your browser.

## Project structure

```
app/                     Next.js App Router: page, layout, global styles, API routes
  api/                   connections, jira, github, planning, execution, mcp, terminal, local/*
components/
  workbench/             app shell (composes the regions and modals)
  navbar/ left-sidebar/ center/ (graph/, terminal/) right-sidebar/
  modals/                one folder per modal (prompt wizard, review, decision, PR, …)
  shared/                small shared UI pieces
hooks/                   reusable React state (settings, issues, plans, connections, execution, …)
lib/
  types/                 domain types
  server/                server-only code
    local/               everything that touches your machine: git, IDE, terminal, gh, Claude Code status
electron/                Electron main process and dev launcher
design/                  original UI mockup
```

More detail on conventions is in [`CLAUDE.md`](CLAUDE.md).

## Tech stack

Next.js (App Router, TypeScript) · React 19 · Electron · [`@motif-ui/react`](https://www.npmjs.com/package/@motif-ui/react) components · xterm.js + node-pty · Claude Code (MCP) · GitHub CLI · Jira Cloud REST v3

## Scripts

| Script | |
|---|---|
| `npm run app:dev` | Electron + Next.js dev server |
| `npm run app:start` | production build in Electron |
| `npm run dev` / `build` / `start` | Next.js only |
| `npm run typecheck` | TypeScript check (no incremental cache) |

## Roadmap

- Native folder dialog and terminal over Electron IPC (no local port)
- Packaged `.dmg` (electron-builder), node-pty rebuilt for Electron
- Move local data (plans, settings) into the app data folder; SQLite history
- Native notifications for "decision needed" / "review ready"
- Timeline and Context views; follow-up prompts (P2, P3…) per step

## License

Not decided yet. Add a `LICENSE` file before publishing.
