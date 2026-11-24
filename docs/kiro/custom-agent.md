# Custom agent: checked-facts-reviewer

## What it does

This agent is the outer QA loop for the repository. It checks the work and reports on it. It never changes code. When you say "run your review", it runs six tasks in order:

- Task A: record the current commit and whether the working tree is clean.
- Task B: run `npm run verify` at the repo root and record the exit code and every test summary line.
- Task C: run the hook tests with `node --test .kiro/scripts/hook-lib.test.mjs` and record the pass and fail counts.
- Task D: ask the checked-facts server to list the calculators, validate each calculator data set and the drills data set, and record every status and issue.
- Task E: check the release items from the repository itself (MIT license, `.kiro` kept in git, both app folders present).
- Task F: write `docs/kiro/qa-report.md` with a PASS or FAIL verdict and each problem found.

The only file it may write is `docs/kiro/qa-report.md`.

## How it is built

The agent is one JSON file: `.kiro/agents/checked-facts-reviewer.json`. Field reference: https://kiro.dev/docs/custom-agents/configuration-reference/

| Field | Value | Why |
| --- | --- | --- |
| `tools` | `read`, `write`, `shell`, `@checked-facts` | It needs to read files, write the report, run the checks, and call the checked-facts server. `@checked-facts` selects every tool of that one server. |
| `includeMcpJson` | `true` | Loads the servers from the workspace `.kiro/settings/mcp.json`, so the `checked-facts` server is available without a second setup. |
| `resources` | six `file://` paths to `.kiro/steering/` | Custom agents do not load steering on their own. The six files (`nec-rules.md`, `product.md`, `structure.md`, `tech.md`, `kiro-workflow.md`, `release-checklist.md`) give the agent the same rules as the main workflow. |
| `prompt` | the system prompt | States the role, the limits, and the exact tasks A to F, so each review runs the same way every time. |

The file also sets `name`, `description`, `welcomeMessage`, and `permissions`.

## Permissions

The agent runs with least privilege: it gets only the access a reviewer needs. Rules are described at https://kiro.dev/docs/permissions/. When rules overlap, deny wins over ask, and ask wins over allow. Anything no rule covers asks for approval.

| # | Capability | Match | Exclude | Effect |
| --- | --- | --- | --- | --- |
| 1 | `fs_read` | (whole capability) | none | allow |
| 2 | `fs_write` | `docs/kiro/qa-report.md` | none | allow |
| 3 | `fs_write` | `**` | `docs/kiro/qa-report.md` | deny |
| 4 | `shell` | `git commit*`, `git push*`, `git reset*`, `git checkout*`, `git rebase*`, `rm *` | none | deny |
| 5 | `shell` | `npm run verify`, `node --test .kiro/scripts/hook-lib.test.mjs`, `git rev-parse *`, `git status *`, `date *` | none | allow |
| 6 | `mcp` | `checked-facts/*` | none | allow |

Why each rule:

1. Reading is how a reviewer works, and it changes nothing, so it is allowed everywhere.
2. The report file is the one thing the agent has to write, so that one path is allowed.
3. This rule matches every path except the report file (through `exclude`). Because deny wins over allow, every other write is a hard deny, not a prompt. The agent cannot be talked into editing code, and no one can approve it by accident.
4. These git commands and `rm` would change history, the branch, or files. They are denied outright.
5. These are the only commands the review needs. The patterns that take arguments end in `*` so they cover those arguments. A bare command such as `npm run verify` matches only as written.
6. The pattern `checked-facts/*` covers every tool of that one server and no other server.

The first live run wrote the report with a shell heredoc, so the `fs_write` rule was never exercised. The agent is now told to write the report only with its write tool, and its shell deny list adds `cat *` and `tee *` as a second guard. The next live run will show which tool wrote the report.

## How to run it

1. Start Kiro CLI from the repo root.
2. Open the `/agent` picker and choose `checked-facts-reviewer`.
3. Say "run your review".

Workspace agents load only when the workspace is trusted. Kiro Web can use project agents only as sub-agents. Only Kiro CLI can pick one as the main agent.

## Proof run

Date: 2026-11-23. Surface: Kiro CLI V3 (kiro-cli 3.4.0) on the founder's Chromebook, branch `kiro-custom-agent` at commit 89660ea.

- The `/agent` picker listed `checked-facts-reviewer`. Selecting it showed the agent's own welcome message ("Checked-facts reviewer ready").
- On "run your review" the agent made its own tool calls, including the checked-facts MCP server, and wrote `docs/kiro/qa-report.md`. The CLI reported about 1.02 credits and 14m 42s for that turn. `docs/kiro/qa-report.md` is the agent's report, committed unedited.
- After the run, `git status` showed only the one new file: the agent changed zero tracked files. The agent wrote `docs/kiro/qa-report.md` with a shell command (a heredoc), not with its write tool, so this run did not exercise the `fs_write` rule (allow only `docs/kiro/qa-report.md`, deny everything else). A shell command that no allow or deny rule covers goes to a permission prompt for the founder instead of running on its own (deny beats ask beats allow; anything no rule covers asks). Making the agent write its report only through its write tool, so the `fs_write` rule is what gets exercised, is on the fix list for the re-run.
- Verdict: FAIL, for two reasons the agent recorded in the report:
  1. On this machine `npm run verify` exited 1 twice, with 16 tests failing by timeout (one in checked-facts-mcp, "MCP error -32001: Request timed out", and 15 in midnight-code-hunt, "Test timed out in 5000ms"), not by wrong results.
  2. The checked-facts server's `validate_data_set` reported one issue for box-fill: entry `trails.index.legs[0][1]`, a step-mode pick with no wrong option. That issue is already known and tracked in `dead-circuit-check/test/data/shipped.test.ts`. It waits on a founder-checked extra option.
- Founder-supplied context: the same commit 89660ea passed `npm run verify` (exit 0) in its Kiro Web build session, so finding 1 is a slow-machine timeout, not a code failure.

This is the outer QA loop working as designed: a separate, least-privilege agent that reports problems it can prove and changes nothing.

A re-run after the fixes will be recorded below.
