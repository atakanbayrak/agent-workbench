# lib/server/local

Everything that has to run **on the user's own machine**: file system browsing, git (worktrees,
branches), opening the IDE, the terminal (node-pty) and the Claude Code login status.

Today the Next.js server runs on that machine, so API routes call these modules directly. When the
web app moves to a central server, this folder becomes the local companion (the Electron app in the
backlog); keep it free of UI and DB concerns so it can move as a unit.
