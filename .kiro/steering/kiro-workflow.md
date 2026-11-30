---
inclusion: auto
name: kiro-workflow
description: How this repo's hooks, hook scripts, and checked-facts MCP server work. Use when running, changing, or debugging a hook, a commit, or a check.
---

# Kiro workflow in this repo

- .kiro/hooks/commit-gate.json: before any git commit or git push, runs .kiro/scripts/commit-gate.mjs (copy-rule and data checks). A failure blocks the command. Fix the cause. Never bypass the gate.
- .kiro/hooks/turn-check.json: when a turn ends, runs .kiro/scripts/turn-check.mjs on the changed files. A failure comes back to the agent. Fix it before reporting the work as done.
- .kiro/hooks/skeleton-core-tests-on-save.json, .kiro/hooks/trail-rung-tests-on-save.json, .kiro/hooks/book-map-tests-on-save.json, and .kiro/hooks/ghost-voltage-tests-on-save.json: run the shared package checks when a file in that package is saved.
- The checked-facts MCP server (.kiro/settings/mcp.json) is the only source for NEC numbers, Index entries, headings, and table values.
- "Done" means "npm run verify" exits 0 from the repo root.
