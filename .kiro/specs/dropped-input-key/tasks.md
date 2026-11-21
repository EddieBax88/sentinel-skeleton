# Implementation Plan: dropped-input-key

## Overview

This plan builds the fix of `bugfix.md` as `design.md` describes it, in seven stages: tests first, a gate that proves the new tests fail on the unfixed code, the fix, the generator edit, the two requirement edits, the final verification, and delivery. The build is started with the "Run all tasks" button and takes no prompt, so this file holds everything the build needs. `bugfix.md` and `design.md` are in the same folder. Item numbers such as 2.6 are the items of `bugfix.md`. Section numbers such as 6.3 are the sections of `design.md`. Both founder rulings of November 20, 2026 are already recorded in them.

Names used in every task:

- `R` is the repository root. Find it with `git rev-parse --show-toplevel`.
- `P` is `R/packages/checked-facts-mcp`. Every `npx vitest`, `npm run`, and `npx tsc` command of this plan runs in `P`, except `npm run verify` at the root, which runs in `R`.
- `S` is the scratch folder `R/../dik-scratch`, the folder `dik-scratch` next to the repository folder. It is outside the repository, so nothing in it can be committed by mistake. It holds the helper scripts, the JSON results of test runs, the recorder output, and the log of the root verify.
- `verification.md` is `R/.kiro/specs/dropped-input-key/verification.md`. It is a record, in plain ASCII.
- `dik.py`, `apply.py`, and `recorder.mjs` are three helper scripts. Their full text is in Appendix A, B, and C of this file. Task 1.1 writes them into `S` exactly as shown.

Each command call may start a new shell, so every command call that uses these names starts with this line: `R=$(git rev-parse --show-toplevel); P="$R/packages/checked-facts-mcp"; S="$R/../dik-scratch"`.

Every command that takes more than two minutes needs the command timeout set to 1800000 ms. Single test files need 300000 ms. No command starts a watcher or a dev server. Every vitest command uses `--run`.

Founder-side check of this plan. On November 20, 2026 the three scripts of Appendices A to C were taken from commit `cdb8c2b` and run on a separate copy. The recorder printed `recorded 69 + 6 cases`, and its two tables were identical on the unfixed code and on the fixed code. `apply.py` gave the numstat values the tasks name (`1 1` for Edit B, `1 1` and then `2 2` for A1 and A2), refused a second run, and produced the code that was checked on the founder side earlier, apart from one trailing comma. The type check and the source scan passed on the result. `dik.py v4` printed OK for the unfixed code and for the fixed code, and `dik.py v3` and `status` printed OK. The source scan accepted a test file holding both recorded tables. A test file that fails to load appears in the JSON report as the gate expects.

## Rules for every task

- Follow `bugfix.md` and `design.md` as written. Change neither one.
- When a test or a check rejects something, do not weaken it, skip it, or work around it. Stop the build and report the task, the check, and the output.
- When the build stops early in Stage 1 to 6, commit the work so far with a message that starts with "wip:", push it to the branch `fix-dropped-input-key`, open no pull request, and report. A stop in Stage 7 follows the rule written in Stage 7.
- No assertion in an existing test changes. The only edit to existing test code is Gated Edit B, one line.
- No timeout of an existing test is raised.
- The only files that change or are added are the files of design section 2.1, plus the checkboxes in `tasks.md`.
- No task touches `dead-circuit-check/`, `midnight-code-hunt/`, `packages/skeleton-core/`, any data file, any `package.json`, or the lock file. No dependency is added or changed.
- No test file holds a data value as a literal. Each fast-check property declares at least 100 runs.
- Tasks run one at a time, in the listed order. No task starts before the one above it is finished, even where the runner can run tasks in parallel.
- Every task is required. None is optional.
- Each task is checked off in `tasks.md` when it is finished (change `[ ]` to `[x]` on its line, and change nothing else in the file).

Rules of the build that follow from the rules above:

- Stage a commit with `git add -- <path> <path> ...`, naming each file. Never use `git add -A` or `git add .`. Never force a push. Never commit to `main`.
- A "wip:" commit holds only files of design section 2.1, `tasks.md`, and `verification.md`. Check them first with `python3 "$S/dik.py" status "$R"`.
- Every child process that a test or a task starts (the server, a child vitest run) must be gone when the test or task ends (Requirement 14 criterion 9 of the `checked-facts-mcp` spec).
- A test file must hold no banned word, no gendered pronoun, and no number placed before the word for a step, as a literal (the package source scan reads test files). A trail step may be called "leg step" or "step". `npm run check:source` finds any such text.
- The title of every new test is its ID (T01 to T30), a space, and the text of Appendix D. Where one planned test is written as several test calls, each call starts with that ID. The gate of Stage 2 reads the ID at the start of each title.
- "Stop and report" means: write the task number, the check, and the output as the final message of the build, after the "wip:" commit and push where the rule above asks for them.

## Tasks

- [ ] 1. Stage 1. Tests first (`src/` and `test/support/arbitraries.ts` stay untouched)
  - Serves: every item of `bugfix.md` 2.1 to 2.12 and 3.1 to 3.16 except 3.8, through tests T01 to T30 (design section 6.8).

  - [ ] 1.1 Prepare the scratch folder and the helper scripts
    - Files: none in the repository. Creates `S` and writes `S/dik.py`, `S/apply.py`, and `S/recorder.mjs`.
    - Tests: none.
    - Steps:
      - From `R`, confirm that the branch is `fix-dropped-input-key`, that `git status --short` prints nothing, and that `git cat-file -t 53ccc98` prints `commit`. If the last one does not print `commit`, run `git fetch origin main` once (and `git fetch --unshallow origin` when `git rev-parse --is-shallow-repository` prints `true`), then check again. Stop only if the commit is still missing (check V3 needs that commit).
      - If `R/node_modules` is missing, run `npm ci` in `R` and nothing else. Confirm afterwards that `git status --short` still prints nothing.
      - Create `S`. Write Appendix A to `S/dik.py`, Appendix B to `S/apply.py`, and Appendix C to `S/recorder.mjs`, each exactly as shown, with no change.
      - Run `python3 -m py_compile "$S/dik.py" "$S/apply.py"` and `node --check "$S/recorder.mjs"`. All must pass.

  - [ ] 1.2 Add the three test helpers
    - Files: `P/test/support/rawSession.ts`, `P/test/support/inputErrors.ts`, `P/test/support/validArgs.ts` (new).
    - Tests: none (helpers).
    - Implement design section 6.1 with exactly the exported names and signatures given there. Notes:
      - `rawSession.ts` imports `START_PATH` and `HARD_LIMIT_MS` from `./mcpClient`. It starts the server with `child_process.spawn(process.execPath, [START_PATH])`, sends `initialize` (protocol version `2025-06-18`), then the `notifications/initialized` line, and matches responses by `id`. `callText(toolName, argumentsJson)` writes `{"jsonrpc":"2.0","id":<n>,"method":"tools/call","params":{"name":<JSON.stringify(toolName)>,"arguments":<argumentsJson as given>}}` followed by a newline. `callParams(paramsJson)` writes the same envelope with `paramsJson` as the whole `params`. `toolsListText()` returns `JSON.stringify` of `result.tools` of a `tools/list` response. An RPC error response gives `{ kind: "rpc-error", isError: true, text: <error.message> }`. A result gives `{ kind: "result", isError: result.isError === true, text: <joined text content> }`. Every wait is limited by `HARD_LIMIT_MS`. `close()` ends and kills the child, and is safe to call twice. A `process.once("exit")` hook kills any child still running.
      - `inputErrors.ts` reads `REASONS` from `../../src/io/errors` and never types a reason again. The SDK text is `MCP error -32602: Input validation error: Invalid arguments for tool <tool>: ` followed by the lines `<reason> at <parameter>` joined by a newline. The package text is `input error: ` followed by `field <parameter>: <reason>` clauses joined by `; `. `parseInputError` returns `null` for any other text.
      - `validArgs.ts` builds the valid arguments of all eight tools from the data at run time (design section 6.1). It holds no data string as a literal.
    - Serves: items 2.1 to 2.12, 3.6, 3.9, 3.10 (through the tests that use it).

  - [ ] 1.3 Write `protoKeyFields.property.test.ts` (T01 to T03)
    - Files: `P/test/properties/protoKeyFields.property.test.ts` (new).
    - Tests: T01, T02, T03.
    - Implement design sections 6.2 (titles), 6.3 (generators and assertions for T01, T02, T03), and the common rules of 6.2. Use `useSessionCleanup()`, a server started once in `beforeAll` with `startServer({ reportTiming: false })`, and `assertProperty` from `../support/settings` for the property (T01: 150 runs).
    - Serves: `bugfix.md` items 2.1, 2.2, 2.7, 2.8, 3.1, 3.2.

  - [ ] 1.4 Write `protoKeyDepth.property.test.ts` (T04 to T10)
    - Files: `P/test/properties/protoKeyDepth.property.test.ts` (new).
    - Tests: T04, T05, T06, T07, T08, T09, T10.
    - Implement design sections 6.3 and 6.5. Properties: T04 (150 runs), T05, T06, T08, T09 (100 runs each). T07 uses `rawSession.ts` and writes the escaped spelling as the JSON text `\u005f\u005fproto\u005f\u005f` (in a TypeScript string, `"\\u005f\\u005fproto\\u005f\\u005f"`). T05 first asserts that the parameters of its table equal the properties of each tool's `inputSchema` from `listTools()`.
    - Serves: items 2.1, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 3.6, 3.10.

  - [ ] 1.5 Write `keyNameErrors.property.test.ts` (T11 to T15)
    - Files: `P/test/properties/keyNameErrors.property.test.ts` (new).
    - Tests: T11, T12, T13, T14, T15.
    - Implement design section 6.3. Properties: T11 (150), T12 (100), T14 (150), T15 (100). Expected texts are built with `expectedSdkText`, never typed. The key generator for T11 uses `fc.string` with a `unit` of `fc.constantFrom(...)` and a length of 65 to 3000, as design section 6.3 says.
    - Serves: items 2.9, 2.10, 2.11, 2.12, 3.2, 3.3, 3.16.

  - [ ] 1.6 Write `knownSeeds.test.ts` (T16 to T20)
    - Files: `P/test/regression/knownSeeds.test.ts` (new; the folder `test/regression` is new and matches the include glob `test/**/*.test.ts` of `vitest.config.ts`).
    - Tests: T16, T17, T18, T19, T20.
    - Implement design sections 6.4 and amendment 7: T16, T17, and T18 each start a child `vitest --run` on the existing file named in 6.4, with the seed named there, and `CHECKED_FACTS_SEED` set to it. The child environment is a copy of `process.env` without any variable that starts with `VITEST`. The child's working folder is `P`. Each of the three tests sets its own test timeout of 120000 ms (the third argument of `it`). Each child run has a hard limit of 90000 ms: use `spawn` from `node:child_process` (never `spawnSync`), collect stdout and stderr, start a timer of 90000 ms that kills the child with `SIGKILL` and makes the test fail, and clear the timer when the child exits. Reason: a blocking child run of 70 seconds was measured on the founder side on November 20, 2026 in a vitest test of this package. Both tests passed, but vitest ended with exit code 1 and the unhandled error `[vitest-worker]: Timeout calling "onTaskUpdate"`, because a blocked worker cannot answer the runner. Print the captured output with `console.error` when the exit code is not 0 or the child was killed. Each asserts exit code 0. The existing test files are used as they are. T19 and T20 use `fc.asyncProperty` and `await fc.check`, as `calculatorPassThrough.property.test.ts` does, with the same composition of `arbCalcId` chained to `arbInvalidFields` over `realData()`. T19 uses the two seeds with 100 runs each, T20 uses random seeds with 200 runs.
    - Serves: items 2.1, 2.2, 2.9, 2.10, 3.2.

  - [ ] 1.7 Record the expected texts of T21 and T25 from the unfixed code
    - Files: none in the repository. Uses `S/recorder.mjs`, and writes `S/table.txt`.
    - Tests: none (it prepares the tables of T21 and T25).
    - Steps: from `P`, with `src/` untouched, run `node "$S/recorder.mjs" "$S/table.txt"`. It must print `recorded 69 + 6 cases`. Keep `S/table.txt` for task 1.8. After task 1.8 has pasted the tables, delete `S/recorder.mjs` and `S/table.txt` (task 1.8 does this as its last step). Never run the recorder after any change under `src/`.
    - Serves: items 3.4, 3.6, 3.9, 3.13, 3.14, 3.15.

  - [ ] 1.8 Write `preservation.test.ts` (T21 to T27)
    - Files: `P/test/preservation.test.ts` (new).
    - Tests: T21, T22, T23, T24, T25, T26, T27.
    - Implement design sections 6.2 and 6.7. Paste the two tables of `S/table.txt` into the file as typed arrays of objects. T21 expands the tokens `$CALC` (a calculator id taken from the data at run time, by position) and `$REP:<char>:<n>$` (that character repeated n times) in each `args` text, parses it with `JSON.parse`, calls the tool through the real client, and asserts that the text equals `expected`. T25 uses `rawSession.ts` and `callParams`, and asserts `kind`, `isError`, and `expected`. T22 uses the raw tool list text and asserts SHA-256 `947a0f804f834bf7dd1a6a0d92a899c2835f0060389ca4232e2a44836cca9b07` (node `crypto`). T23 reads `../package.json` and asserts the pinned maps of design section 6.7 (dependencies `@modelcontextprotocol/sdk` 1.32.2, `tsx` 4.23.15, `zod` 4.6.7; dev dependencies `@types/node` 20.19.43, `fast-check` 4.10.2, `typescript` 5.9.3, `vitest` 3.2.7). T26 and T27 follow design section 6.7. When it is finished, delete `S/recorder.mjs` and `S/table.txt`.
    - Serves: items 3.3, 3.4, 3.5, 3.6, 3.7, 3.9, 3.11, 3.12, 3.13, 3.14, 3.15.

  - [ ] 1.9 Write `keyGuards.test.ts` (T28 to T30)
    - Files: `P/test/keyGuards.test.ts` (new).
    - Tests: T28, T29, T30.
    - Implement design section 6.2 (titles) and design section 2.2 (the three functions). T28 builds the 200000-level value iteratively (a loop, not recursion) and a cycle. The file imports `../src/contracts/keyGuards`, which does not exist yet, so on the unfixed code it fails to load. That is expected.
    - Serves: items 2.1, 2.9, 2.10, 2.11.

  - [ ] 1.10 Stage 1 check
    - Files: none.
    - Steps: in `P`, run `npm run check:source`. It must pass; if it flags one of the new test files, fix that new file (never an existing one) and run it again. Then run `npx tsc -p tsconfig.json --noEmit` in `P`. It is expected to fail, only because `test/keyGuards.test.ts` imports a module that Stage 3 adds. Every output line that holds `error TS` must start with `test/keyGuards.test.ts`. If another new file has a type error, fix that new file (never an existing one) and run this step again. Reason: `tsconfig.json` includes the test folder, so a type error in a new test would otherwise first show in task 3.3, after the gate. Run `python3 "$S/dik.py" ascii` on the nine new files. Confirm with `git status --short --untracked-files=all` that the only changes are the nine new files of tasks 1.2 to 1.6, 1.8, and 1.9 (three helpers and six test files) and `tasks.md`, and that `P/src/` and `P/test/support/arbitraries.ts` are untouched.
    - Serves: the rules of this plan.

- [ ] 2. Stage 2. Gate: the new tests fail on the unfixed code
  - Serves: the proof that T01 to T30 test the defects (design section 6.6).

  - [ ] 2.1 Run each new test file alone on the unfixed code
    - Files: none in the repository. Writes JSON results into `S`.
    - Steps: in `P`, for each of the six new test files, run `env -u CHECKED_FACTS_SEED npx vitest --run <file> --reporter=json --outputFile="$S/unfixed-<name>.json" > "$S/unfixed-<name>.out" 2>&1`, where `<name>` is the file name without its folder or its `.ts` ending, and note each exit code. A non-zero exit code is expected for most of them. `src/` and `test/support/arbitraries.ts` must still be untouched (`git status --short`).
    - Serves: design section 6.6.

  - [ ] 2.2 Write the fail-before-fix record into `verification.md`
    - Files: `R/.kiro/specs/dropped-input-key/verification.md` (new).
    - Steps: create the file with the first heading `# Verification record: dropped-input-key` and a section `## A. Fail-before-fix record (design section 6.6)`. Under it write the output of `python3 "$S/dik.py" summary unfixed "$S"/unfixed-*.json`. Keep to plain ASCII. The sections of the file are appended in the order the work happens, and the letters A to E only name them. For a failing test the record holds only the test ID, the test title, the first line of the failure message, and the seed if the message prints one (the helper prints exactly that).
    - Serves: design section 6.6.

  - [ ] 2.3 Compare the record with the table of design section 6.6
    - Files: none (the result goes into `verification.md`).
    - Steps: run `python3 "$S/dik.py" gate unfixed "$S"/unfixed-*.json`. Append its output under the section of task 2.2. Its exit code must be 0. When it is 1 (a test of the "Fail" rows passed, a test of the "Pass" row failed, a test has no ID at the start of its title, or a file failed to load that should have loaded), stop the build there and report. Changing a new test so that the gate passes is allowed only when the gate shows the test itself is wrong (for example a missing ID in a title). After such a fix, run tasks 2.1 to 2.3 again, and say so in `verification.md`.
    - Serves: design section 6.6.

  - [ ] 2.4 Run the unfixed-code half of check V4
    - Files: none (the result goes into `verification.md`).
    - Steps: run `python3 "$S/dik.py" v4 unfixed "$P" "$R/.kiro/specs/dropped-input-key/bugfix.md"` (with the real paths). Append its output to `verification.md` under `## D. V3 and V4 (design section 7 items 3 and 4)`, in a subsection `### V4, unfixed code`. Its exit code must be 0. No file has to be reverted later, because nothing under `src/` has changed. No change under `src/` and no gated edit may start before the records of tasks 2.2 to 2.4 are written.
    - Serves: items 1.1, 1.7 to 1.10 (the defects are shown), and the reproduction of `bugfix.md`.

- [ ] 3. Stage 3. The fix
  - Serves: items 2.1 to 2.12, 3.5, 3.6, 3.11, 3.12 (design sections 2.2 to 2.6).

  - [ ] 3.1 Add `src/contracts/keyGuards.ts`
    - Files: `P/src/contracts/keyGuards.ts` (new).
    - Steps: run `python3 "$S/apply.py" keyguards "$R"`. It takes the code from design section 2.2 and refuses to run if the file exists.
    - Serves: items 2.1 to 2.3, 2.9 to 2.11.

  - [ ] 3.2 Change `src/contracts/inputs.ts`
    - Files: `P/src/contracts/inputs.ts`.
    - Steps: run `python3 "$S/apply.py" inputs "$R"`. It changes the import line, adds `refuseKeys`, and wraps the `fields` schema and the `trail` schema, exactly as design section 2.2 says. Then run `git diff --stat -- packages/checked-facts-mcp/src` and check that only `inputs.ts` (changed) and `keyGuards.ts` (new) appear.
    - Serves: items 2.1 to 2.3, 2.9 to 2.11, 3.5.

  - [ ] 3.3 Check the fix alone
    - Files: none (the result goes into `verification.md`).
    - Steps: in `P`, run `npm run typecheck` and `npm run check:source`, and note both exit codes (both must be 0, with the one exception in the next sentence). If `npm run typecheck` fails and every error is in `test/keyGuards.test.ts`, fix the types in that one file without changing what any test asserts, run the type check and that test file again, and say so in `verification.md`. Any other type error: stop and report. Run each of the six new test files alone with `--reporter=json --outputFile="$S/fix-<name>.json"`. Do not run the full suite at this stage. Run `python3 "$S/dik.py" gate fix "$S"/fix-*.json`. Expected: T16, T17, and T19 still fail, because the generator still sends the key; T20 can fail for the same reason; every other new test passes. Write the section `## A2. Results after the fix alone (Stage 3)` in `verification.md`: the two exit codes, the output of `summary`, and the output of `gate`. When the gate exit code is 1, stop the build and report.
    - Serves: design section 6.6.

- [ ] 4. Stage 4. Gated Edit B
  - Serves: items 3.2 (the generator no longer masks the key) and the founder approval of Edit B.

  - [ ] 4.1 Task G-B: the one line in `test/support/arbitraries.ts`
    - Files: `P/test/support/arbitraries.ts` (line 171 only).
    - Steps: run `python3 "$S/apply.py" gb "$R"`. It replaces the current text of design section 8, Task G-B, with the new text of that section, exactly. Check with `git diff --numstat -- packages/checked-facts-mcp/test/support/arbitraries.ts` that it prints `1 1`. No assertion in an existing test changes.
    - Serves: items 3.2.

  - [ ] 4.2 Run the six new test files again
    - Files: none (the result goes into `verification.md`).
    - Steps: run each of the six new test files alone with `--reporter=json --outputFile="$S/edit-b-<name>.json"`, then `python3 "$S/dik.py" gate final "$S"/edit-b-*.json`. Expected: all pass. Write the section `## A3. Results after Edit B (Stage 4)` in `verification.md` with the output of `summary` and of `gate`. When the gate exit code is 1, stop the build and report.
    - Serves: design section 6.6.

- [ ] 5. Stage 5. Gated Edits A1 and A2
  - Serves: the requirement text of `bugfix.md` (Gated Edits A1 and A2).

  - [ ] 5.1 Task G-A1: Requirement 9 criterion 7
    - Files: `R/.kiro/specs/checked-facts-mcp/requirements.md` (line 211 only).
    - Steps: run `python3 "$S/apply.py" ga1 "$R"`. It adds the sentence of design section 8, Task G-A1, at the end of that criterion, exactly. Check with `git diff --numstat -- .kiro/specs/checked-facts-mcp/requirements.md` that it prints `1 1`. Nothing else in the file and no other file changes.
    - Serves: items 2.2, 3.4.

  - [ ] 5.2 Task G-A2: Requirement 5 criterion 6
    - Files: `R/.kiro/specs/checked-facts-mcp/requirements.md` (line 144 only).
    - Steps: run `python3 "$S/apply.py" ga2 "$R"`. It adds the text of design section 8, Task G-A2, at the end of that criterion, exactly. Check with `git diff --numstat -- .kiro/specs/checked-facts-mcp/requirements.md` that it prints `2 2` (both criteria are now changed, one line each). Nothing else in the file and no other file changes.
    - Serves: items 2.1, 2.6, 3.10, 3.12.

- [ ] 6. Stage 6. Final verification (design section 7, items 1 to 5, in this order)
  - Serves: items 3.1 to 3.16 (the whole suite, the repository checks, and the scope).
  - Every result is written into `verification.md`. If a full run fails, write the failing test and its seed into `verification.md`, replay that seed once and write that result too, then stop the build and report. Do not repeat a run until it passes, and do not change a test or the fix to make it pass. The log file of the root `npm run verify` is not left in the repository.

  - [ ] 6.1 Design section 7 item 1: the full suite, five runs in a row
    - Files: none (the results go into `verification.md`).
    - Steps: in `P`, five times, one command each: `env -u CHECKED_FACTS_SEED npx vitest --run --reporter=json --outputFile="$S/full-<n>.json" > "$S/full-<n>.out" 2>&1; echo "exit code: $?"`. After each run, append to `verification.md` (section `## B. Full runs of the package suite (design section 7 item 1)`) a heading `### Run <n>`, the exit code, and the output of `python3 "$S/dik.py" summary "run <n>" "$S/full-<n>.json"` (it prints the file, test, and pass counts and every failing test with its seed). Expected: each run has no failing test and no failing file. The counts are recorded, not predicted (the 214 tests of the existing suite plus the new tests). When a run fails: append `python3 "$S/dik.py" failures "$S/full-<n>.json"` to the console only, replay the seed once with `CHECKED_FACTS_SEED=<seed> npx vitest --run <the failing file>`, write the replay result into `verification.md`, then stop and report.
    - Serves: items 3.1 to 3.16 (all existing tests keep passing).

  - [ ] 6.2 Design section 7 item 2: the root `npm run verify`
    - Files: none (the result goes into `verification.md`).
    - Steps: in `R`, run `npm run verify > "$S/verify.log" 2>&1; code=$?; echo "exit code: $code"` (timeout 1800000 ms). Read the exit code, not the tail of the output. Write into `verification.md` (section `## C. Root npm run verify (design section 7 item 2)`) the exit code and the output of `python3 "$S/dik.py" verify-log "$S/verify.log"` (the verify line of each package and its test counts). Expected exit code: 0. When it is not 0, write which package and which check failed (and the seed if one is printed), then stop and report. Afterwards confirm with `git status --short` that the run created no tracked change and no untracked file in the repository.
    - Serves: items 3.1 to 3.16.

  - [ ] 6.3 Design section 7 item 3: check V3, the scope check
    - Files: none (the result goes into `verification.md`).
    - Steps: in `R`, run `python3 "$S/dik.py" v3 53ccc98 "$R"`. It runs `git diff --name-only 53ccc98` and `git diff --numstat 53ccc98 -- dead-circuit-check midnight-code-hunt packages/skeleton-core package.json package-lock.json packages/checked-facts-mcp/package.json`, and its exit code must be 0 (only the files of design section 2.1 and this spec's folder are listed, and the second command prints nothing). Append its output to `verification.md` under `## D. V3 and V4 (design section 7 items 3 and 4)`, in a subsection `### V3`. When the exit code is 1, stop and report.
    - Serves: items 3.7, 3.8.

  - [ ] 6.4 Design section 7 item 4: the fixed-code half of check V4
    - Files: none (the result goes into `verification.md`).
    - Steps: run `python3 "$S/dik.py" v4 fixed "$P" "$R/.kiro/specs/dropped-input-key/bugfix.md"`. Its exit code must be 0: the seed commands pass, the first snippet gives an input error and no calculated result, the app-direct snippet still gives its own answer, and the Defect 2 snippet gives `too long at fields` and `empty at fields` with no key text. Append its output under `### V4, fixed code` in section D. When the exit code is 1, stop and report.
    - Serves: items 2.1, 2.2, 2.9, 2.10.

  - [ ] 6.5 Design section 7 item 5: type check, source scan, and bundle check
    - Files: none (the result goes into `verification.md`).
    - Steps: in `P`, run `npm run typecheck`, `npm run check:source`, and `npm run check:bundle` (timeout 1800000 ms), each on its own, and note each exit code. Write them into `verification.md` under `## E. Type check, source scan, and bundle check (design section 7 item 5)`. All three must be 0. When one is not, write its output (first 20 lines) and stop and report. Afterwards run `python3 "$S/dik.py" ascii "$R/.kiro/specs/dropped-input-key/verification.md"`. It must report 0 non-ASCII bytes.
    - Serves: items 3.5, 3.7.

- [ ] 7. Stage 7. Delivery
  - A stop in Stage 7 means: commit nothing, push nothing, and report which check failed and its output.

  - [ ] 7.1 Check off the tasks and confirm the tree
    - Files: `R/.kiro/specs/dropped-input-key/tasks.md` (checkboxes only).
    - Steps: check off every task and every sub-task in `tasks.md`, this one included, as the last edit before the commit (see Conflict K7). Change `[ ]` to `[x]` on each task line, and change nothing else in the file. Then confirm all of these, in this order. If one does not hold, do not force it: stop as the Stage 7 rule says.
      - `grep -cE "^ *- \[ \]" tasks.md` prints 0. (The older command `grep -c "\[ \]"` can never print 0, because two prose lines of this file hold the box as text.)
      - `python3 "$S/dik.py" status "$R"` prints `STATUS: OK`: `git status --short --untracked-files=all` shows only the files of design section 2.1 and `tasks.md` (and nothing else, so no probe, recorder, or log file is left).
      - `python3 "$S/dik.py" ascii` reports 0 non-ASCII bytes for `verification.md`, `tasks.md`, and every file in the status list.
      - Delete the scratch folder: `rm -rf "$S"` (after this task's last use of it), then confirm that `S` no longer exists and that `git status --short` is unchanged.
    - Serves: the rules of this plan.

  - [ ] 7.2 Commit and push
    - Files: the files listed by `git status --short`.
    - Steps: stage each file by name with `git add -- <path> ...`. Commit with exactly this message: `fix(checked-facts-mcp): refuse a dropped input key and keep key names out of input errors`. Push to the branch `fix-dropped-input-key` with `git push origin fix-dropped-input-key`. Never commit to `main` and never merge. When the push fails, say plainly what happened and print the error.
    - Serves: delivery.

  - [ ] 7.3 Open the pull request
    - Files: none.
    - Steps: first list the existing pull requests of the branch with `gh api "repos/EddieBax88/sentinel-skeleton/pulls?state=all&per_page=10"` (do not use `gh pr create`; the pull request subcommands do not work here). When none is open for the branch, create one with `gh api repos/EddieBax88/sentinel-skeleton/pulls -f title="Fix the dropped input key and key names in input errors" -f head="fix-dropped-input-key" -f base="main" -f body="<a short summary: the two defects, the fix, the result of the final verification, and a pointer to verification.md>"`. Keep the number and `html_url` from the answer. If a pull request cannot be opened, the pushed branch is enough: say why, and give the branch URL `https://github.com/EddieBax88/sentinel-skeleton/tree/fix-dropped-input-key`.
    - Serves: delivery.

  - [ ] 7.4 The final report of the build
    - Files: none.
    - Steps: give the final report as the last message of the build. It lists: the result of each stage; the fail-before-fix record; each full run with its test counts; the exit code of the root `npm run verify` and the test count of each package; the outputs of V3 and V4; the output of `git diff --numstat 53ccc98`; the clean `git status`; the commit hash and the pull request number; and every conflict or judgment call found during the build, or "none".
    - Serves: delivery.

## Conflicts

These are conflicts between the founder's note for this task list and `bugfix.md`, `design.md`, or an older spec. None is resolved silently. Each says what this plan does.

K1. **Check V4 counts.** Design section 7 item 4 says "the two seedless commands and the two seed commands" of the `bugfix.md` Reproduction. `bugfix.md` Reproduction holds three seed commands (`112279053`, `-1831620152`, `-527119254`) and three seedless commands (the server call, the app called directly, and the Defect 2 call). This plan follows `bugfix.md`: V4 has six parts, three seed runs and three snippets (Appendix A, subcommand `v4`). Founder ruling needed on whether `design.md` item 4 should say "three" and "three". Founder status (November 20, 2026): decided. `bugfix.md` is right, and the plan stays as it is. `design.md` section 7 item 4 is corrected to read "the three seed commands and the three seedless commands", and nothing else in `design.md` changes.

K2. **Files of the spec folder.** The note limits the work to `design.md` and `tasks.md`. Five of the six older specs in `.kiro/specs/` also hold `.config.kiro` and `tasks.meta.json` (`spanish-book-terms` holds neither). This spec has neither. If the "Run all tasks" button needs them, they must be added by the founder or by the tool. This plan does not create them. Founder status (November 20, 2026): decided. Nothing is added. The `spanish-book-terms` spec folder holds neither file, and it was built with the "Run all tasks" button. Create neither file.

K3. **Where the records go.** Design section 7 names four kinds of record (a to d) for `verification.md`. The note asks for results after the fix alone (Stage 3), after Edit B (Stage 4), and for the type check, source scan, and bundle check (design section 7 item 5), and does not name a place for them. This plan adds the sections A2, A3, and E to `verification.md`. The sections A to D are the ones design section 7 names. Founder status (November 20, 2026): accepted. The output of check V4 may keep the seed, counterexample, and reason lines, because `bugfix.md` already documents them.

K4. **Stage 2 gate and the rows of design section 6.6.** The note speaks of the "Fail" rows and the "Pass" row. Design section 6.6 has four rows: Fail; Fail at import (T28 to T30); Pass; and "Pass almost always" (T20). This plan reads "Fail rows" as the first two rows, treats T20 as free (it may pass or fail on the unfixed code and with the fix alone), and requires T20 to pass after Edit B (Stage 4). Founder status (November 20, 2026): accepted as read.

K5. **Older spec rule about edits outside the package.** The older `checked-facts-mcp` `tasks.md` (line 11) says nothing else outside the new package may be edited. Gated Edits A1 and A2 edit `.kiro/specs/checked-facts-mcp/requirements.md`, which is outside it. `bugfix.md` already records this, and the founder approved both edits in writing on November 20, 2026. No new conflict. It is listed so it is not silent. Founder status (November 20, 2026): settled by the earlier approval.

K6. **Commit hygiene of a "wip:" commit.** The note asks for a "wip:" commit and push when the build stops early. Such a commit can hold new tests that fail on purpose (Stage 2) or a half-applied stage. That is allowed by the note, and the pull request is not opened, so nothing is merged. Founder status (November 20, 2026): accepted.

K7. **Checkboxes of tasks 7.2 to 7.4.** The note says to check off every task, this one included, in Stage 7, and the commit holds `tasks.md`. So tasks 7.2 (commit and push), 7.3 (pull request), and 7.4 (report) are checked before they have run. If one of them then fails, the file in the branch is already checked. This plan follows the note. A later correction of the boxes would need a second commit, which the plan does not make. Founder status (November 20, 2026): accepted.

K8. **Two corrections let a check fail without stopping the build.** The rules at the top say that when a test or a check rejects something, the build stops. Task 1.10 now expects `npx tsc -p tsconfig.json --noEmit` to fail, only with errors in `test/keyGuards.test.ts`, and task 3.3 lets the build fix the types of that one file and go on. Both are written as exact exceptions inside their tasks, and every other type error stops the build. This plan follows the founder's note. Founder status (November 20, 2026): accepted. The two exceptions stand as written in tasks 1.10 and 3.3.

## Appendix A. `S/dik.py`

Write this to `S/dik.py` exactly as shown. It checks results and prints plain ASCII.

```python
#!/usr/bin/env python3
"""Helper for the dropped-input-key build. It lives in the scratch folder, outside the repository.
Every line it prints is plain ASCII, so the output can be appended to verification.md as it is.

Usage:
  python3 dik.py summary <label> <vitest.json> [...]   failing tests of the given vitest JSON files, and the counts
  python3 dik.py gate <unfixed|fix|final> <vitest.json> [...]   compare with design section 6.6; exit code 1 means STOP
  python3 dik.py v3 <base-commit> <repo-root>          the scope check V3
  python3 dik.py v4 list|unfixed|fixed <package-dir> <bugfix.md>   the reproduction check V4
  python3 dik.py ascii <file> [...]                    count the non-ASCII bytes of each file
  python3 dik.py failures <vitest.json> [...]           console only: the file of each failing test (never copy this into verification.md)
  python3 dik.py verify-log <log>                       the workspace script lines and the test counts of a root verify log
  python3 dik.py status <repo-root>                     the final git status check of Stage 7
"""
import json
import re
import subprocess
import sys

FENCE = "`" * 3
ALL_IDS = ["T%02d" % i for i in range(1, 31)]
FAIL_UNFIXED = "T01 T02 T04 T05 T07 T08 T09 T10 T11 T12 T13 T14 T16 T17 T18 T19".split()
IMPORT_UNFIXED = "T28 T29 T30".split()
FREE = ["T20"]
FAIL_FIX = "T16 T17 T19".split()

ALLOWED_PATHS = """
packages/checked-facts-mcp/src/contracts/inputs.ts
packages/checked-facts-mcp/src/contracts/keyGuards.ts
packages/checked-facts-mcp/test/support/arbitraries.ts
packages/checked-facts-mcp/test/support/rawSession.ts
packages/checked-facts-mcp/test/support/inputErrors.ts
packages/checked-facts-mcp/test/support/validArgs.ts
packages/checked-facts-mcp/test/properties/protoKeyFields.property.test.ts
packages/checked-facts-mcp/test/properties/protoKeyDepth.property.test.ts
packages/checked-facts-mcp/test/properties/keyNameErrors.property.test.ts
packages/checked-facts-mcp/test/regression/knownSeeds.test.ts
packages/checked-facts-mcp/test/preservation.test.ts
packages/checked-facts-mcp/test/keyGuards.test.ts
.kiro/specs/checked-facts-mcp/requirements.md
.kiro/specs/dropped-input-key/bugfix.md
.kiro/specs/dropped-input-key/design.md
.kiro/specs/dropped-input-key/tasks.md
.kiro/specs/dropped-input-key/verification.md
""".split()

PROTECTED_PATHS = "dead-circuit-check midnight-code-hunt packages/skeleton-core package.json package-lock.json packages/checked-facts-mcp/package.json".split()


def clean(text):
    text = re.sub(r"\x1b\[[0-9;]*[A-Za-z]", "", text)
    return text.encode("ascii", "replace").decode("ascii")


def load(paths):
    return [json.load(open(p, encoding="utf-8")) for p in paths]


def short_name(path):
    return path.split("packages/checked-facts-mcp/")[-1]


def summary(label, paths):
    for path, j in zip(paths, load(paths)):
        files = j["testResults"]
        print(clean("### %s (%s): %d files, %d tests, %d passed, %d failed" % (label, short_name(path), len(files), j["numTotalTests"], j["numPassedTests"], j["numFailedTests"])))
        for fr in files:
            name = short_name(fr["name"])
            if not fr["assertionResults"]:
                first = (fr.get("message") or "").strip().splitlines()[:1]
                print(clean("- FILE %s: %s, no test ran. %s" % (name, fr["status"], first[0] if first else "")))
                continue
            for a in fr["assertionResults"]:
                if a["status"] == "failed":
                    messages = a.get("failureMessages") or [""]
                    first = messages[0].splitlines()[0] if messages[0] else ""
                    seed = re.search(r"seed: (-?\d+)", "\n".join(messages))
                    tid = re.match(r"(T\d\d) ", a["title"])
                    print(clean("- FAIL %s | %s | %s | seed: %s" % (tid.group(1) if tid else "no test ID", a["title"], first, seed.group(1) if seed else "none")))
                elif a["status"] not in ("passed",):
                    print(clean("- NOT RUN (%s) | %s" % (a["status"], a["title"])))


def by_id(paths):
    ids, load_failed, odd = {}, [], []
    for j in load(paths):
        for fr in j["testResults"]:
            if not fr["assertionResults"] and fr["status"] == "failed":
                load_failed.append(short_name(fr["name"]))
            for a in fr["assertionResults"]:
                m = re.match(r"(T\d\d) ", a["title"])
                if not m:
                    odd.append(a["title"])
                    continue
                entry = ids.setdefault(m.group(1), {"passed": 0, "failed": 0, "other": 0})
                entry["passed" if a["status"] == "passed" else "failed" if a["status"] == "failed" else "other"] += 1
    return ids, load_failed, odd


def gate(mode, paths):
    ids, load_failed, odd = by_id(paths)
    problems = []
    rows = []
    for t in ALL_IDS:
        e = ids.get(t, {"passed": 0, "failed": 0, "other": 0})
        calls = e["passed"] + e["failed"] + e["other"]
        if mode == "unfixed":
            if t in FAIL_UNFIXED:
                want, ok = "fail", e["failed"] >= 1
            elif t in IMPORT_UNFIXED:
                want, ok = "fail at import", calls == 0 and any(f.endswith("keyGuards.test.ts") for f in load_failed)
            elif t in FREE:
                want, ok = "free", True
            else:
                want, ok = "pass", calls >= 1 and e["failed"] == 0
        elif mode == "fix":
            if t in FAIL_FIX:
                want, ok = "fail", e["failed"] >= 1
            elif t in FREE:
                want, ok = "free", True
            else:
                want, ok = "pass", calls >= 1 and e["failed"] == 0
        else:
            want, ok = "pass", calls >= 1 and e["failed"] == 0
        if e["other"]:
            ok = False
        rows.append("%s | calls %d | passed %d | failed %d | expected %s | %s" % (t, calls, e["passed"], e["failed"], want, "ok" if ok else "PROBLEM"))
        if not ok:
            problems.append(t)
    if odd:
        problems.append("tests without an ID prefix: %d" % len(odd))
    unexpected_load = [f for f in load_failed if not (mode == "unfixed" and f.endswith("keyGuards.test.ts"))]
    if unexpected_load:
        problems.append("files that failed to load: " + ", ".join(unexpected_load))
    print(clean("\n".join(rows)))
    print(clean("GATE (%s): %s" % (mode, "OK" if not problems else "STOP, problems: " + "; ".join(problems))))
    return 0 if not problems else 1


def git(args, cwd):
    r = subprocess.run(["git"] + args, cwd=cwd, capture_output=True, text=True)
    return r.stdout.strip(), r.returncode


def v3(base, root):
    changed, _ = git(["diff", "--name-only", base], root)
    untracked, _ = git(["ls-files", "--others", "--exclude-standard"], root)
    numstat, _ = git(["diff", "--numstat", base, "--"] + PROTECTED_PATHS, root)
    files = sorted(set(x for x in (changed + "\n" + untracked).split("\n") if x))
    extra = [f for f in files if f not in ALLOWED_PATHS]
    print("$ git diff --name-only %s\n%s\n" % (base, changed))
    print("$ git ls-files --others --exclude-standard\n%s\n" % untracked)
    print("$ git diff --numstat %s -- %s\n%s\n" % (base, " ".join(PROTECTED_PATHS), numstat))
    problems = []
    if extra:
        problems.append("files outside the allowed list: " + ", ".join(extra))
    if numstat:
        problems.append("the protected paths changed")
    print(clean("V3: %s" % ("OK" if not problems else "STOP, " + "; ".join(problems))))
    return 0 if not problems else 1


def run_shell(command, cwd, timeout=600):
    r = subprocess.run(["bash", "-c", command], cwd=cwd, capture_output=True, text=True, timeout=timeout)
    return r.returncode, r.stdout, r.stderr


def v4(mode, pkg, bugfix):
    text = open(bugfix, encoding="ascii").read()
    section = text.split("## Reproduction")[1].split("## Root cause")[0]
    blocks = re.findall(FENCE + r"\n(.*?)\n" + FENCE, section, re.S)
    steps, last_file = [], None
    for i, block in enumerate(blocks):
        if block.startswith("node --input-type=module") or block.startswith("npx tsx"):
            steps.append(("snippet", block, blocks[i + 1] if i + 1 < len(blocks) else ""))
        elif "CHECKED_FACTS_SEED=" in block and ("npx vitest --run" in block or "(same command)" in block):
            seed = re.search(r"CHECKED_FACTS_SEED=(-?\d+)", block).group(1)
            m = re.search(r"npx vitest --run (\S+)", block)
            last_file = m.group(1) if m else last_file
            steps.append(("seed", "CHECKED_FACTS_SEED=%s npx vitest --run %s" % (seed, last_file), seed))
    if mode == "list":
        for n, (kind, cmd, extra) in enumerate(steps, 1):
            print(clean("%d. %s | %s" % (n, kind, cmd.splitlines()[0][:110])))
            if kind == "snippet":
                code, _, err = run_shell("bash -n <<'DIKEOF'\n%s\nDIKEOF" % cmd, pkg)
                print("   shell syntax check exit code: %d %s" % (code, err.strip()[:100]))
        return 0
    problems = []
    for n, (kind, cmd, extra) in enumerate(steps, 1):
        code, out, err = run_shell(cmd, pkg)
        if kind == "snippet":
            got, want = out.strip(), extra.strip()
            if mode == "unfixed":
                ok = got == want
            elif cmd.startswith("npx tsx"):
                ok = got == want
            elif "calculated" in want and "Choose a value" in want:
                ok = "not a supported value at fields" in got and "calculated" not in got
            else:
                ok = ('too long at fields"' in got and 'empty at fields"' in got and "bbbbbbbbbbbbbbbbbbbb" not in got)
            print(clean("### V4 step %d (%s code), snippet: %s\n%s\n(expected on %s code: %s)" % (n, mode, "ok" if ok else "PROBLEM", got, mode, "the output documented in bugfix.md" if mode == "unfixed" or cmd.startswith("npx tsx") else "an input error with no key text")))
        else:
            keep = [l for l in (out + err).splitlines() if re.search(r"Tests |Test Files|seed:|shrunk counterexample|reason:", l)]
            if mode == "unfixed":
                ok = code != 0 and ("seed: %s" % extra) in "\n".join(keep)
            else:
                ok = code == 0 and not any(" failed" in l for l in keep)
            print(clean("### V4 step %d (%s code), %s: exit code %d, %s\n%s" % (n, mode, cmd, code, "ok" if ok else "PROBLEM", "\n".join(keep))))
        if not ok:
            problems.append(n)
    print("V4 (%s): %s" % (mode, "OK" if not problems else "STOP, steps with a problem: %s" % problems))
    return 0 if not problems else 1


def failures(paths):
    for path, j in zip(paths, load(paths)):
        for fr in j["testResults"]:
            for a in fr["assertionResults"]:
                if a["status"] == "failed":
                    messages = a.get("failureMessages") or [""]
                    seed = re.search(r"seed: (-?\d+)", "\n".join(messages))
                    print(clean("%s | %s | seed: %s" % (short_name(fr["name"]), a["title"], seed.group(1) if seed else "none")))
            if not fr["assertionResults"] and fr["status"] == "failed":
                print(clean("%s | the file did not load" % short_name(fr["name"])))


def verify_log(path):
    text = clean(open(path, encoding="utf-8", errors="replace").read())
    shown = 0
    for line in text.splitlines():
        if re.match(r"^> \S+ verify\b", line) or re.match(r"^\s*(Test Files|Tests)\s+\d+", line):
            print(line.strip()[:160])
            shown += 1
    print("lines shown: %d" % shown)


def status(root):
    out, _ = git(["status", "--short", "--untracked-files=all"], root)
    paths = [re.sub(r"^\s*\S+\s+", "", l) for l in out.split("\n") if l.strip()]
    extra = [x for x in paths if x not in ALLOWED_PATHS]
    stray = []
    found, _ = git(["ls-files", "--others", "--exclude-standard"], root)
    for x in found.split("\n"):
        if x and re.search(r"(probe|recorder|\.log$|\.tmp$|scratch)", x, re.I):
            stray.append(x)
    print("$ git status --short\n%s\n" % out)
    problems = []
    if extra:
        problems.append("paths outside the allowed list: " + ", ".join(extra))
    if stray:
        problems.append("stray files: " + ", ".join(stray))
    bad = 0
    for x in paths:
        try:
            bad += sum(1 for b in open(root + "/" + x, "rb").read() if b > 127)
        except (FileNotFoundError, IsADirectoryError):
            pass
    if bad:
        problems.append("%d non-ASCII bytes in the changed files" % bad)
    print(clean("STATUS: %s" % ("OK" if not problems else "STOP, " + "; ".join(problems))))
    return 0 if not problems else 1


def ascii_check(paths):
    bad = 0
    for p in paths:
        data = open(p, "rb").read()
        n = sum(1 for b in data if b > 127)
        bad += n
        print("%s: %d non-ASCII bytes" % (p, n))
    return 0 if bad == 0 else 1


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "summary":
        summary(sys.argv[2], sys.argv[3:])
    elif cmd == "gate":
        sys.exit(gate(sys.argv[2], sys.argv[3:]))
    elif cmd == "v3":
        sys.exit(v3(sys.argv[2], sys.argv[3]))
    elif cmd == "v4":
        sys.exit(v4(sys.argv[2], sys.argv[3], sys.argv[4]))
    elif cmd == "ascii":
        sys.exit(ascii_check(sys.argv[2:]))
    elif cmd == "failures":
        failures(sys.argv[2:])
    elif cmd == "verify-log":
        verify_log(sys.argv[2])
    elif cmd == "status":
        sys.exit(status(sys.argv[2]))
    else:
        print(__doc__)
        sys.exit(2)
```

## Appendix B. `S/apply.py`

Write this to `S/apply.py` exactly as shown. It takes the exact texts of the fix and of the gated edits out of `design.md`.

```python
#!/usr/bin/env python3
"""Applies the edits of the dropped-input-key design with the exact text taken from design.md.
Usage: python3 apply.py <step> <root>
  step: keyguards | inputs | gb | ga1 | ga2
  root: the repository root (or a scratch copy that has the same relative paths)
Every step asserts what it expects to find, changes nothing when an assertion fails, and prints what it did.
"""
import re
import sys

FENCE = "`" * 3
STEP, ROOT = sys.argv[1], sys.argv[2].rstrip("/")
DESIGN = ROOT + "/.kiro/specs/dropped-input-key/design.md"
PKG = ROOT + "/packages/checked-facts-mcp"


def blocks_after(text, heading):
    """Code blocks that follow the heading, up to the next heading of level 2 or 3."""
    start = text.index(heading) + len(heading)
    rest = text[start:]
    stop = re.search(r"\n#{2,3} ", rest)
    rest = rest[: stop.start()] if stop else rest
    return re.findall(FENCE + r"[a-z]*\n(.*?)\n" + FENCE, rest, re.S)


def read(path):
    return open(path, encoding="ascii").read()


def write(path, text):
    open(path, "w", encoding="ascii").write(text)


def rep(text, old, new):
    assert text.count(old) == 1, "expected exactly one match of: " + old[:90]
    return text.replace(old, new)


design = read(DESIGN)

if STEP == "keyguards":
    code = blocks_after(design, "New module `src/contracts/keyGuards.ts`:")[0]
    assert code.startswith('import { REASONS, type Reason } from "../io/errors";'), "unexpected block"
    path = PKG + "/src/contracts/keyGuards.ts"
    try:
        open(path)
        raise SystemExit("STOP: keyGuards.ts already exists")
    except FileNotFoundError:
        pass
    write(path, code + "\n")
    print("wrote %s (%d lines)" % (path, code.count("\n") + 1))

elif STEP == "inputs":
    path = PKG + "/src/contracts/inputs.ts"
    s = read(path)
    s = rep(s, 'import { REASONS } from "../io/errors";',
            'import { REASONS, type Reason } from "../io/errors";\nimport { fieldsKeyReasons, trailKeyReasons } from "./keyGuards";')
    s = rep(s, '''export const runCalculatorInput = {
  calcId,
  fields: z
    .record(z.string().min(1, REASONS.empty).max(BOUNDS.fieldKeyLength, REASONS.tooLong), fieldValue, typeError)
    .refine((record) => Object.keys(record).length <= BOUNDS.fieldKeys, REASONS.tooLong),
};''', '''function refuseKeys(reasonsOf: (value: unknown) => readonly Reason[]) {
  return (value: unknown, ctx: z.core.$RefinementCtx<unknown>): unknown => {
    for (const reason of reasonsOf(value)) ctx.addIssue({ code: "custom", message: reason });
    return value;
  };
}

export const runCalculatorInput = {
  calcId,
  fields: z.preprocess(
    refuseKeys((value) => fieldsKeyReasons(value, BOUNDS.fieldKeyLength)),
    z
      .record(z.string().min(1, REASONS.empty).max(BOUNDS.fieldKeyLength, REASONS.tooLong), fieldValue, typeError)
      .refine((record) => Object.keys(record).length <= BOUNDS.fieldKeys, REASONS.tooLong),
  ),
};''')
    s = rep(s, '''export const validateCodeTrailInput = {
  trail: z
    .union([trailLoose, drillLoose], {''', '''export const validateCodeTrailInput = {
  trail: z.preprocess(refuseKeys(trailKeyReasons), z
    .union([trailLoose, drillLoose], {''')
    s = rep(s, '''        ctx.addIssue({ code: "custom", message: REASONS.tooLong });
      }
    }),
};''', '''        ctx.addIssue({ code: "custom", message: REASONS.tooLong });
      }
    })),
};''')
    write(path, s)
    print("changed", path)

elif STEP == "gb":
    old, new = blocks_after(design, "### Task G-B. `test/support/arbitraries.ts`, line 171")[:2]
    path = PKG + "/test/support/arbitraries.ts"
    s = read(path)
    write(path, rep(s, old, new))
    print("changed", path, "(one line)")

elif STEP in ("ga1", "ga2"):
    heading = "### Task G-A1." if STEP == "ga1" else "### Task G-A2."
    sentence = blocks_after(design, heading)[0]
    assert sentence.startswith(" "), "the sentence must start with a space"
    prefix = "7. IF the calculator fields have more than 50 keys" if STEP == "ga1" else "6. IF a tool call supplies input that does not match that tool's declared input schema"
    path = ROOT + "/.kiro/specs/checked-facts-mcp/requirements.md"
    lines = read(path).split("\n")
    hit = [i for i, l in enumerate(lines) if l.startswith(prefix)]
    assert len(hit) == 1, "expected exactly one criterion line"
    assert lines[hit[0]].endswith("."), "criterion line does not end with a full stop"
    assert sentence.strip() not in lines[hit[0]], "the sentence is already there"
    lines[hit[0]] = lines[hit[0]] + sentence
    write(path, "\n".join(lines))
    print("changed %s, line %d" % (path, hit[0] + 1))

else:
    raise SystemExit("unknown step " + STEP)
```

## Appendix C. `S/recorder.mjs`

Write this to `S/recorder.mjs` exactly as shown. It is temporary: it is deleted in task 1.8.

```javascript
// TEMPORARY RECORDER for tests T21 and T25. It lives in the scratch folder, outside the repository, and is deleted
// as soon as its output has been pasted into test/preservation.test.ts.
// Run it on the UNFIXED code, from packages/checked-facts-mcp:   node <scratch>/recorder.mjs <scratch>/table.txt
// It starts the real server, makes every call below, and writes ready-to-paste lines for the two tables.
// Argument templates are JSON text with two tokens: $CALC (a real calculator id) and $REP:<char>:<n>$ (that char, n times).
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";

const child = spawn(process.execPath, ["bin/start.mjs"], { stdio: ["pipe", "pipe", "ignore"] });
let buffer = "";
const waiting = new Map();
child.stdout.on("data", (chunk) => {
  buffer += chunk;
  let i;
  while ((i = buffer.indexOf("\n")) >= 0) {
    const line = buffer.slice(0, i);
    buffer = buffer.slice(i + 1);
    if (!line.trim()) continue;
    const m = JSON.parse(line);
    const w = waiting.get(m.id);
    if (w) { waiting.delete(m.id); w(m); }
  }
});
let nextId = 1;
const rpc = (method, paramsText) => new Promise((resolve) => {
  const id = nextId++;
  waiting.set(id, resolve);
  child.stdin.write(`{"jsonrpc":"2.0","id":${id},"method":"${method}","params":${paramsText}}\n`);
});
await rpc("initialize", '{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"recorder","version":"0"}}');
child.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');

const listed = await rpc("tools/call", '{"name":"list_calculators","arguments":{}}');
const calcId = JSON.parse(listed.result.content[0].text).calculators[0].calcId;
const expand = (text) => text.replace(/\$CALC/g, calcId).replace(/\$REP:(.):(\d+)\$/g, (_, ch, n) => ch.repeat(Number(n)));
const many = (n) => "{" + Array.from({ length: n }, (_, i) => `"k${i}":1`).join(",") + "}";
const step = '{"level":"index","value":"v"}';
const trail = (extra = "") => `{"keyword":"k"${extra},"legs":[[${step}]]}`;
const RC = "run_calculator", GV = "get_checked_value", CN = "check_name", CT = "check_term", RL = "check_reading_level", VD = "validate_data_set", VT = "validate_code_trail";
const OBJ = '{"__proto__":1}';

// [label, tool, argument template]
const client = [
  ["run_calculator: calcId missing", RC, '{"fields":{}}'],
  ["run_calculator: calcId a number", RC, '{"calcId":5,"fields":{}}'],
  ["run_calculator: calcId empty", RC, '{"calcId":"","fields":{}}'],
  ["run_calculator: calcId 65 characters", RC, '{"calcId":"$REP:Q:65$","fields":{}}'],
  ["run_calculator: fields missing", RC, '{"calcId":"$CALC"}'],
  ["run_calculator: fields a string", RC, '{"calcId":"$CALC","fields":"text"}'],
  ["run_calculator: fields an array", RC, '{"calcId":"$CALC","fields":["x"]}'],
  ["run_calculator: fields null", RC, '{"calcId":"$CALC","fields":null}'],
  ["run_calculator: calcId and fields both wrong type", RC, '{"calcId":5,"fields":"text"}'],
  ["run_calculator: 51 ordinary keys", RC, '{"calcId":"$CALC","fields":' + many(51) + "}"],
  ["run_calculator: string of 201 characters under a valid key", RC, '{"calcId":"$CALC","fields":{"keyA":"$REP:V:201$"}}'],
  ["run_calculator: boolean under a valid key", RC, '{"calcId":"$CALC","fields":{"keyA":true}}'],
  ["run_calculator: null under a valid key", RC, '{"calcId":"$CALC","fields":{"keyA":null}}'],
  ["run_calculator: object under a valid key", RC, '{"calcId":"$CALC","fields":{"keyA":{"deep":1}}}'],
  ["run_calculator: valid key with a dot, wrong value", RC, '{"calcId":"$CALC","fields":{"a.b":true}}'],
  ["run_calculator: calcId an object", RC, `{"calcId":${OBJ},"fields":{}}`],
  ["get_checked_value: calcId missing", GV, '{"key":""}'],
  ["get_checked_value: calcId a number", GV, '{"calcId":5,"key":""}'],
  ["get_checked_value: calcId empty", GV, '{"calcId":"","key":""}'],
  ["get_checked_value: calcId 65 characters", GV, '{"calcId":"$REP:Q:65$","key":""}'],
  ["get_checked_value: key missing", GV, '{"calcId":"$CALC"}'],
  ["get_checked_value: key an object", GV, '{"calcId":"$CALC","key":{"deep":1}}'],
  ["get_checked_value: key 201 characters", GV, '{"calcId":"$CALC","key":"$REP:Y:201$"}'],
  ["get_checked_value: key an object holding the refused key", GV, `{"calcId":"$CALC","key":${OBJ}}`],
  ["check_name: name missing", CN, "{}"],
  ["check_name: name a number", CN, '{"name":5}'],
  ["check_name: name blank", CN, '{"name":"   "}'],
  ["check_name: name 201 characters", CN, '{"name":"$REP:N:201$"}'],
  ["check_name: name an object", CN, '{"name":{"deep":1}}'],
  ["check_name: name an object holding the refused key", CN, `{"name":${OBJ}}`],
  ["check_name: edition a string", CN, '{"name":"x","edition":"2023"}'],
  ["check_name: edition an unsupported number", CN, '{"name":"x","edition":1999}'],
  ["check_name: edition null", CN, '{"name":"x","edition":null}'],
  ["check_name: edition an object holding the refused key", CN, `{"name":"x","edition":${OBJ}}`],
  ["check_term: term missing", CT, "{}"],
  ["check_term: term blank", CT, '{"term":"  "}'],
  ["check_term: term 201 characters", CT, '{"term":"$REP:T:201$"}'],
  ["check_term: term a number", CT, '{"term":5}'],
  ["check_term: term an object holding the refused key", CT, `{"term":${OBJ}}`],
  ["check_reading_level: text missing", RL, "{}"],
  ["check_reading_level: text empty", RL, '{"text":""}'],
  ["check_reading_level: text blank", RL, '{"text":"   "}'],
  ["check_reading_level: text 20001 characters", RL, '{"text":"$REP:R:20001$"}'],
  ["check_reading_level: text a number", RL, '{"text":5}'],
  ["check_reading_level: text an object holding the refused key", RL, `{"text":${OBJ}}`],
  ["validate_data_set: calcId empty", VD, '{"calcId":""}'],
  ["validate_data_set: calcId a number", VD, '{"calcId":5}'],
  ["validate_data_set: calcId 65 characters", VD, '{"calcId":"$REP:Q:65$"}'],
  ["validate_data_set: target an unsupported string", VD, '{"target":"other"}'],
  ["validate_data_set: target null", VD, '{"target":null}'],
  ["validate_data_set: neither calcId nor target (package shape)", VD, "{}"],
  ["validate_data_set: both calcId and target (package shape)", VD, '{"calcId":"$CALC","target":"drills"}'],
  ["validate_data_set: calcId an object holding the refused key", VD, `{"calcId":${OBJ}}`],
  ["validate_data_set: target an object holding the refused key", VD, `{"target":${OBJ}}`],
  ["validate_code_trail: trail missing", VT, "{}"],
  ["validate_code_trail: trail a string", VT, '{"trail":"text"}'],
  ["validate_code_trail: trail a number", VT, '{"trail":5}'],
  ["validate_code_trail: trail an array", VT, '{"trail":["x"]}'],
  ["validate_code_trail: trail empty object", VT, '{"trail":{}}'],
  ["validate_code_trail: trail with an unrelated key only", VT, '{"trail":{"other":1}}'],
  ["validate_code_trail: keyword a number", VT, `{"trail":{"keyword":1,"legs":[[${step}]]}}`],
  ["validate_code_trail: legs a string", VT, '{"trail":{"keyword":"k","legs":"x"}}'],
  ["validate_code_trail: a leg entry a string", VT, '{"trail":{"keyword":"k","legs":[["x"]]}}'],
  ["validate_code_trail: a step level a number", VT, '{"trail":{"keyword":"k","legs":[[{"level":1,"value":"v"}]]}}'],
  ["validate_code_trail: drill trails a string", VT, '{"trail":{"trails":"x"}}'],
  ["validate_code_trail: drill trail entry without legs", VT, '{"trail":{"trails":[{"keyword":"k"}]}}'],
  ["validate_code_trail: drill movedFrom a string", VT, `{"trail":{"trails":[${trail()}],"movedFrom":"x"}}`],
  ["validate_code_trail: drill editionNote a number", VT, `{"trail":{"trails":[${trail()}],"editionNote":5}}`],
  ["validate_code_trail: over the size cap through an extra key", VT, `{"trail":${trail(',"other":"$REP:y:30000$"')}}`],
];
const raw = [
  ["unknown tool name", '{"name":"unknown-tool-name","arguments":{}}'],
  ["arguments a string", '{"name":"list_calculators","arguments":"text"}'],
  ["arguments an array", '{"name":"list_calculators","arguments":["x"]}'],
  ["arguments a number", '{"name":"list_calculators","arguments":7}'],
  ["name missing", '{"arguments":{}}'],
  ["name a number", '{"name":5,"arguments":{}}'],
];

const limit = Number(process.env.DIK_LIMIT || "100000");
const lines = ["// ---- T21 table: paste into test/preservation.test.ts (tokens: $CALC and $REP:<char>:<n>$)"];
for (const [label, tool, template] of client.slice(0, limit)) {
  const r = await rpc("tools/call", `{"name":"${tool}","arguments":${expand(template)}}`);
  if (!r.result) throw new Error("no result for " + label);
  lines.push(`  { label: ${JSON.stringify(label)}, tool: ${JSON.stringify(tool)}, args: ${JSON.stringify(template)}, expected: ${JSON.stringify(r.result.content.map((c) => c.text).join(""))} },`);
}
lines.push("// ---- T25 table: paste into test/preservation.test.ts (raw params text)");
for (const [label, params] of raw.slice(0, limit)) {
  const r = await rpc("tools/call", params);
  const kind = r.result ? "result" : "rpc-error";
  const text = r.result ? r.result.content.map((c) => c.text).join("") : r.error.message;
  lines.push(`  { label: ${JSON.stringify(label)}, params: ${JSON.stringify(params)}, kind: ${JSON.stringify(kind)}, isError: ${r.result ? r.result.isError === true : true}, expected: ${JSON.stringify(text)} },`);
}
writeFileSync(process.argv[2], lines.join("\n") + "\n");
child.kill();
console.log(`recorded ${Math.min(client.length, limit)} + ${Math.min(raw.length, limit)} cases to ${process.argv[2]} (calculator id used: ${calcId.length} characters)`);
```

## Appendix D. Titles of the tests

The title of every new test is its ID, a space, and the text of this table (design section 6.2, amendment 8). Where a planned test is written as several test calls, each call starts with its ID.

| ID | Title text (after the ID and a space) | File |
|---|---|---|
| T01 | P1: an own `__proto__` key in `fields` is rejected whatever its value, the other fields, and the calculator | `test/properties/protoKeyFields.property.test.ts` |
| T02 | P1: the bug-report example for each calculator is rejected, and the app called directly answers "unknown field" | `test/properties/protoKeyFields.property.test.ts` |
| T03 | P1: the same call without the key returns the app's own result | `test/properties/protoKeyFields.property.test.ts` |
| T04 | P2: an own `__proto__` key at any object position of a trail or drill is rejected, and a valid call before and after is byte-identical | `test/properties/protoKeyDepth.property.test.ts` |
| T05 | P2: an object holding the key, given to any declared parameter of any tool, is rejected, and only that parameter is named | `test/properties/protoKeyDepth.property.test.ts` |
| T06 | P2: an undeclared top-level key, including `__proto__`, is ignored by all eight tools | `test/properties/protoKeyDepth.property.test.ts` |
| T07 | P2: the JSON-escaped spelling is refused like the plain one, and ignored at the top level | `test/properties/protoKeyDepth.property.test.ts` |
| T08 | P2: the key is refused before any lookup: an unknown `calcId` plus the key gives the input error | `test/properties/protoKeyDepth.property.test.ts` |
| T09 | P2: the key is refused whatever the size and count of the other keys and values | `test/properties/protoKeyDepth.property.test.ts` |
| T10 | P2: exact texts for the five positions (`fields`, trail, leg step, drill entry, `movedFrom`) | `test/properties/protoKeyDepth.property.test.ts` |
| T11 | P6: a `fields` key over 64 characters gives exactly `too long at fields` | `test/properties/keyNameErrors.property.test.ts` |
| T12 | P6: an empty `fields` key gives exactly `empty at fields` | `test/properties/keyNameErrors.property.test.ts` |
| T13 | P6: the no-seed examples (65 letters, 5000 letters, empty, a key with a newline) give the exact texts | `test/properties/keyNameErrors.property.test.ts` |
| T14 | P6: mixtures of bad keys, bad values, and a bad `calcId` give the exact expected lines | `test/properties/keyNameErrors.property.test.ts` |
| T15 | P7: keys of 1 to 64 characters, other than `__proto__`, reach the app | `test/properties/keyNameErrors.property.test.ts` |
| T16 | P3: seed `112279053` on the pass-through property | `test/regression/knownSeeds.test.ts` |
| T17 | P3: seed `-1831620152` on the pass-through property | `test/regression/knownSeeds.test.ts` |
| T18 | P3: seed `-527119254` on the invalid-input property | `test/regression/knownSeeds.test.ts` |
| T19 | The invalid-fields generator emits no own `__proto__` key for the two seeds | `test/regression/knownSeeds.test.ts` |
| T20 | The invalid-fields generator emits no own `__proto__` key for random seeds | `test/regression/knownSeeds.test.ts` |
| T21 | P7: error texts that are right today are byte-identical (table) | `test/preservation.test.ts` |
| T22 | P4: the published tool list has the SHA-256 of item 3.5 | `test/preservation.test.ts` |
| T23 | P4: dependencies and dev dependencies keep their pinned versions | `test/preservation.test.ts` |
| T24 | P4: names near the key reach the app | `test/preservation.test.ts` |
| T25 | P7: unknown tool name and malformed `arguments` or `name` keep their texts | `test/preservation.test.ts` |
| T26 | P7: the output guard still sends the original payload | `test/preservation.test.ts` |
| T27 | P4: `src/server.ts` still creates the transport as today | `test/preservation.test.ts` |
| T28 | `holdsOwnProtoKey` finds the key at depth, in arrays, and survives cycles and 200000 levels | `test/keyGuards.test.ts` |
| T29 | `fieldsKeyReasons` returns each reason once, in the fixed order, and ignores non-objects for key rules | `test/keyGuards.test.ts` |
| T30 | `trailKeyReasons` returns only the refused-key reason | `test/keyGuards.test.ts` |
