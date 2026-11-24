# Kiro hooks and steering in sentinel-skeleton

This page lists the Kiro hooks and steering files in this repository, what each one does, and the measured results of the checks that back them. It is written for contest judges.

## Hooks

Four hooks live in `.kiro/hooks/`. Which surface a trigger fires on comes from the Kiro docs: per Kiro docs ([hook triggers](https://kiro.dev/docs/hooks/types/)), File Save hooks fire in the IDE and CLI V3, not on Web. Pre Tool Use and Agent Stop hooks fire in the IDE, the CLI, and on Web. No hook fires on Mobile.

| File | Trigger | Matcher | What it runs | Where the trigger fires |
| --- | --- | --- | --- | --- |
| `skeleton-core-tests-on-save.json` (existing) | PostFileSave | `packages/skeleton-core/.*\.ts$` | `npm test --workspace @sentinel/skeleton-core` | IDE, CLI V3 |
| `trail-rung-tests-on-save.json` | PostFileSave | `packages/trail-rung/.*\.(ts\|tsx\|css)$` | `npm run verify --workspace @sentinel/trail-rung` | IDE, CLI V3 |
| `commit-gate.json` | PreToolUse | `shell` | `node .kiro/scripts/commit-gate.mjs` | IDE, CLI, Web |
| `turn-check.json` | Stop | none | `node .kiro/scripts/turn-check.mjs` | IDE, CLI, Web |

All 4 hooks use "command" actions: fixed checks, no model call, no credits. Per Kiro docs ([hook actions](https://kiro.dev/docs/hooks/actions/)), a command action runs locally with no model call and uses no credits. In the matcher column, `shell` is a built-in Pre Tool Use category for shell command tools (per [hook triggers](https://kiro.dev/docs/hooks/types/)). Per the same docs, a non-zero exit on Pre Tool Use blocks the tool call and stderr goes to the agent. The commit gate uses this: it exits 2 when a check fails.

### Two moments, two hooks

The commit gate and the turn check cover two different moments.

- The commit gate checks the work at the moment of a `git commit` or `git push`. It runs the copy-rule and data checks for both apps and the source scan of the checked-facts server, and stops at the first failure.
- The turn check tests files that are changed but not yet committed when a turn ends. It maps each changed path to the checks that cover it, and stops at the first failure.

Right after a commit the tree is clean, so the turn check prints "turn check: no changed files to check". That is expected.

## Steering files

Eight steering files live in `.kiro/steering/`. Per Kiro docs ([steering](https://kiro.dev/docs/steering/)), the inclusion modes are always, fileMatch, manual, and auto. A `#[[file:path]]` reference is a live reference to a workspace file, and whole-file references work in the IDE, the CLI, and on Web.

| File | Inclusion mode | When it loads | Live `#[[file:...]]` references |
| --- | --- | --- | --- |
| `nec-rules.md` (existing) | always | Every time | none |
| `product.md` (existing) | always | Every time | none |
| `structure.md` (existing) | always | Every time | none |
| `tech.md` (existing) | always | Every time | none |
| `design-tokens.md` | fileMatch, pattern `**/*.css` | When a CSS file is in context | `midnight-code-hunt/src/styles/theme.css`, `dead-circuit-check/src/styles/theme.css` |
| `drill-data.md` | fileMatch, pattern `**/src/data/**` | When a data file is in context | `dead-circuit-check/src/data/types.ts` |
| `release-checklist.md` | manual | Only when it is pulled in by hand, before a release or the contest submission | none |
| `kiro-workflow.md` | auto | When the task matches its description: running, changing, or debugging a hook, a commit, or a check | none |

## Measured results

These numbers come from the commands run on branch `kiro-hooks-steering`, on Node v22.23.4.

| Check | Command | Result |
| --- | --- | --- |
| 5a | `node --test .kiro/scripts/hook-lib.test.mjs` | 22 of 22 tests passed, 0 failed, exit 0, 0.07 s |
| 5b | commit gate with a `git status` call | exit 0, no output, 0.03 s |
| 5b | commit gate with a `git commit -m test` call | "commit gate: 5 of 5 checks passed", exit 0, 12.4 s |
| 5b | `node .kiro/scripts/turn-check.mjs` | "turn check: 1 of 1 checks passed", exit 0, 0.15 s |
| 5c | commit gate with a `git commit -m test` call, one planted line | exit 2, 4.2 s |
| 5d | `npm run verify` at the repo root | exit 0, 228 s. Five Vitest runs reported 323 test files and 2330 tests, all passed |

For 5c, the planted line was a planted banned word (nec-rules.md rule 4), appended to the end of `midnight-code-hunt/src/data/drillLibrary.ts`. The gate blocked the command and its stderr began with this line:

```
commit gate: BLOCKED by midnight-code-hunt: npx vitest --run test/content
```

The planted line was removed with `git checkout`, and `git diff` for that file printed nothing afterward. It was never committed.

Hooks load when a Kiro session starts, so the live hook run was done in a separate session. (Per Kiro docs, [hooks](https://kiro.dev/docs/hooks/) load when a session starts.)

## Proof run

Run in Kiro CLI V3 (kiro-cli 3.4.0) on the founder's Chromebook, 2026-11-23, in a local clone at main 8cdd8d0.

1. Hooks loaded at session start, as listed by the /hooks command: skeleton-core tests on save (PostFileSave), trail-rung tests on save (PostFileSave), commit gate (PreToolUse, matcher "shell"), turn check (Stop).
2. A planted banned word (nec-rules.md rule 4) was added to midnight-code-hunt/src/data/drillLibrary.ts and staged. The agent then ran "git commit".
3. The commit gate hook (PreToolUse, matcher "shell") blocked the command. The agent received (ANSI codes removed, symbols made ASCII):

   ```text
   commit gate: BLOCKED by midnight-code-hunt: npx vitest --run test/content
      x content scan > finds no banned term in UI copy, drill data, or docs 19ms
        > Banned terms found:
   src/data/drillLibrary.ts:891 [[redacted] (rule 4)] "[redacted]": expected [ Array(1) ] to deeply equal []
    ok test/content/external.test.ts (2 tests) 10ms
    FAIL  test/content/content-scan.test.ts > content scan > finds no banned term in UI copy, drill data, or docs
   ```

4. "git log -1" afterward still showed 8cdd8d0: no commit was made. The planted line was removed with "git checkout".
5. This section was then committed with a normal "git commit", and the commit gate allowed it. Gate result: the gate's pass message was not visible to the agent, and the commit went through.
