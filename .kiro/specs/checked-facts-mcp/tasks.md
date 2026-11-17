# Implementation Plan: checked-facts-mcp

## Overview

**All tasks in this plan are required, including every test task.** No task is optional and none may be skipped. A test task is finished only when its test exists and passes.

This plan builds the local stdio MCP server in `packages/checked-facts-mcp/` in TypeScript, following `design.md`. Work goes in this order: the reading-level change, package scaffolding, launcher and loading libraries, the seven tool handlers, server wiring and `mcp.json`, tests through a real client, the Source_Scan with its Rules_File, the App_Bundle check, documentation and verify integration, the steering and spec edits, a fresh-clone confirmation, and a build readout.

Conventions used in this plan:

- **Founder approval.** The founder has approved tasks 1.1, 12.1, and 12.2. These tasks edit files outside `packages/checked-facts-mcp/` and no longer wait for approval. The build may run them, but only within the exact scope each task states. Nothing else outside the new package may be edited, except the file created by task 5.2.
- No task states an NEC number, heading, table value, or Index word. Every such value is read from the Source_Data_Files at run time.
- No test file, and no other file in the package except the Rules_File, holds a banned word, a gendered pronoun, or a number-before-step phrase as a literal. Tests that need such text read it at run time (see task 9.5).
- Test files read expected values and "not in the data" inputs from the real data at run time. Property tests call tools through the real MCP client, run at least 100 cases, and print the fast-check seed and shrunk counterexample on failure.
- Property sub-tasks carry the design's property number and tag comment `Feature: checked-facts-mcp, Property <n>: <title>`.
- Nothing under `packages/skeleton-core/` is edited by any task. Application source files of both apps are not edited by any task. The only app files touched are the four named in task 1.1.
- Commands run in single-run mode only. No task starts a watcher or a dev server.

## Tasks

- [x] 1. Shared reading-level limits
  - [x] 1.1 Export `READING_LIMITS` from the helpers and import it in the content tests (founder-approved)
    - **Approved by the founder.** The build may run this task. Approval covers exactly four files and no other file:
      1. `dead-circuit-check/test/support/readingLevel.ts`
      2. `midnight-code-hunt/test/support/readingLevel.ts`
      3. `dead-circuit-check/test/content/readingLevel.test.ts`
      4. `midnight-code-hunt/test/content/readingLevel.test.ts`
    - In both helper copies add an exported constant `READING_LIMITS` with the fields `maxAverageSentenceLength` and `maxGrade`, holding the values now written as literals in the content tests. Change no limit value. Keep the two helper copies byte-identical.
    - In both content tests replace each literal limit with an import of `READING_LIMITS`.
    - Run each app's Vitest suite in single-run mode and confirm every test that passed before still passes.
    - After editing, run `git diff --name-only` and confirm that exactly these four files (and no fifth file) differ under the two app folders.
    - _Requirements: 12.3, 1.9_

  - [x] 1.2 Write the helper-copy test (T-readcopy)
    - In the new package, assert the two `readingLevel.ts` copies are byte-identical, and that both content tests import `READING_LIMITS`. The test reads the files and never edits them.
    - _Requirements: 12.3, 1.9_

- [x] 2. Package scaffolding
  - [x] 2.1 Create the workspace package and install dependencies
    - Create `packages/checked-facts-mcp/package.json` per the design: name `@sentinel/checked-facts-mcp`, `private`, `type` module, `engines.node` set to `>=20.6`, scripts `start`, `typecheck`, `test` (`vitest --run`), `check:source`, `check:bundle`, and `verify` that runs type check, tests, Source_Scan, then App_Bundle check, each once, in that order.
    - Build with the MCP SDK **major version 1**. Put `@modelcontextprotocol/sdk` in `dependencies` with a version that stays on major 1 and excludes major 2. Put `tsx` and `zod` in `dependencies` too. Put `@types/node`, `fast-check`, `typescript`, and `vitest` in `devDependencies` at the versions the design lists.
    - Create `tsconfig.json` (apps' compiler options, `paths` for `@sentinel/skeleton-core` to the core `src/index.ts`, `include` of `src`, `test`, and `vitest.config.ts`) and `vitest.config.ts` (node environment, alias built from `import.meta.url`, include globs, 30 second timeout).
    - Run `npm install` at the repository root so the lock file and workspace links update. Confirm `npm ls --workspaces` lists the package and that the SDK appears in no other `package.json`, including the root.
    - Do not edit the root `package.json`. The `packages/*` glob already includes the new package.
    - _Requirements: 1.1, 1.2, 1.4, 1.10, 16.1, 16.3_

  - [x] 2.2 Create contracts, encoding, errors, logging, and paths modules
    - `src/paths.ts`: repository root and file URLs derived from `import.meta.url` only, using `fileURLToPath` and `pathToFileURL`.
    - `src/contracts/names.ts`: the seven tool names, `MCP_ENTRY_KEY`, the fixed `status` constants, and the other Fixed_Vocabulary members (`"passes"`, `"does not pass"`, `"keyword"`, `"not recorded"`, `"not applicable"`), exported so tests read them from here. It imports nothing from the SDK.
    - `src/contracts/inputs.ts`: zod input shapes for all seven tools with the input bounds: a `name` of at most 200 code points, a fields object of at most 50 keys, field key names of at most 64 characters, string values of at most 200 characters, a `calcId` of at most 64 characters, a `key` of at most 200 characters. A `key` that is missing or not a string is an input error naming `key`. An empty `key` is allowed (it returns the not-in-checked-data result). An empty `calcId` and a blank `name` are input errors. `check_name` takes an optional `edition` that accepts only the numbers read from the two names files at startup (a string or null is an input error, no coercion). `validate_data_set` takes optional `calcId` and optional target `"drills"` (any other target is an input error).
    - `src/contracts/outputs.ts`: output types, `LEVEL_ORDER`, `KIND_ORDER`, the `notInData(input)` builder (the only place the not-in-data status is written), and zod output schemas used as a drift guard.
    - `src/io/encode.ts` (compact JSON text in fixed key order, one text content item), `src/io/errors.ts` (`InputError`, `AmbiguousMatchError`, fixed-template error results with no data values; two invalid fields are both named), `src/io/log.ts` (stderr-only logger).
    - Import the two Lookup_Method labels from `METHOD_LABELS` in the existing method model of `midnight-code-hunt`. **Never type a method label** anywhere in the package. Do not write any data string in these files.
    - _Requirements: 5.5, 5.6, 5.9, 6.5, 6.9, 8.3, 8.4, 9.7, 10.13, 10.14, 13.1, 13.2, 13.6, 3.2_

- [x] 3. Launcher, source loading, and test support
  - [x] 3.1 Create the plain-JavaScript launcher
    - `bin/bootstrap.mjs`: check the Node version and write a clear stderr message when too old; capture the real stdout writer; redirect `process.stdout.write` and the console methods to stderr; register `tsx` through `tsx/esm/api` and catch a missing module with a message that says to run `npm install` at the repository root; then register `bin/alias-hooks.mjs` so the bare specifier `@sentinel/skeleton-core` maps to the core `src/index.ts` file URL. Registration order is `tsx` first, then the hook. Return a writable that writes to the saved real stdout.
    - `bin/alias-hooks.mjs`: the resolve hook, with the target computed from `import.meta.url`.
    - `bin/start.mjs`: install the guard, then dynamically import `src/server.ts` by file URL and call `main` with the protocol writable. Install handlers for uncaught exceptions and unhandled rejections that write to stderr, drain pending writes (one second cap), and exit 1.
    - `bin/run-check.mjs`: launcher with subcommands `scan` and `bundle` that load the same bootstrap and then import `src/scan/cli.ts` or `src/bundle/cli.ts` (created by tasks 9.1 and 10.1).
    - Every path comes from `import.meta.url`. Nothing reads the working folder and no path is built by joining strings with a slash. Linux and macOS are supported. Windows is out of scope.
    - _Requirements: 1.2, 1.5, 1.7, 2.3, 2.4, 2.6, 2.9, 3.1, 3.3, 3.4, 3.6_

  - [x] 3.2 Implement source loading, gate, and key lookup libraries
    - `src/sources.ts`: table of the six Source_Data_Files by URL and export name, each loaded with its own dynamic `import()` in its own `try`/`catch`. A failure writes `checked-facts-mcp: cannot load <path>: <cause>` to stderr and exits 1 before any stdout byte. Build each calculator once with the existing builders. The `registryKey` is the export identifier, never a data value.
    - `src/gate.ts`: wrap the existing `isDraft` in a per-data-set `try`/`catch` returning `passes`, `refused`, or `error`, computed once after all files load. A gate error after startup refuses that data set only. No second implementation of the draft rule. The gate serves value lookups and `list_calculators` only.
    - `src/lookup.ts`: split the dotted key on each `.`, resolve each segment with an own-property check (no trimming, case folding, or pattern matching), and return a value only when the resolved node is one of the data set's `checkedItems`.
    - _Requirements: 2.5, 4.1, 4.2, 6.1, 6.2, 6.7, 6.8, 6.10, 8.1, 8.2, 8.3_

  - [x] 3.3 Create the test support modules
    - `test/support/mcpClient.ts`: spawn the real server with `StdioClientTransport` (`process.execPath` and the absolute path of `bin/start.mjs`), capture every stdout line and all stderr, fail any initialize or call with no answer in 10 seconds (report exit code and stderr, kill the child), always close the client and kill the child, and treat both a thrown protocol error and `isError: true` as an error result. Measure the time from spawn to the initialize response with `process.hrtime.bigint()` and print one line, `initialize time: <n> ms (soft target 2000 ms)`, adding the word `exceeded` when the time is over 2000 ms. Fail only at 10 seconds or more.
    - `test/support/settings.ts`: `numRuns` of at least 100 and an `fc.assert` wrapper that prints the seed and the shrunk counterexample on failure.
    - `test/support/mirror.ts`: build a temporary copy of the needed source tree (package `bin`, `src`, `package.json`; core `src` and `package.json`; each app's `src`, `package.json`, and `test/support/readingLevel.ts`; no `dist`, no test files), link `node_modules`, then change exactly one flag in one copied data file with a non-true replacement (false, string, number, null, or removal). Record which occurrence changed. Add a helper that duplicates one names-file entry (same name, same key, or same name with a different key) for the ambiguity tests.
    - `test/support/oracle.ts`: independent brute-force name and value oracles built from the imported real data, with no precomputed index. The name oracle applies the three Name_Source groups and their flags. It also builds the permitted-content set for Property 15: the strings and numbers of the Source_Data_Files, the Fixed_Vocabulary (the two method labels read from the apps' `METHOD_LABELS`, the other members read from `contracts`), and the echoed input.
    - `test/support/arbitraries.ts`: fast-check generators built from the data at run time (calculator ids, key paths, field ranges and choices, stored names, absent strings).
    - No NEC value, heading, Index word, or number appears as a literal in any of these files. No banned word, pronoun, or number-before-step phrase appears in them either.
    - _Requirements: 14.1, 14.8, 14.9, 14.10, 15.4, 15.5, 15.6, 15.7, 18.6_

- [x] 4. Tool handlers
  - [x] 4.1 Implement `list_calculators`
    - `src/tools/listCalculators.ts`: no input; one entry per data set with exactly `calcId`, label, `founder_checked` as a boolean, and gate result "passes" or "does not pass"; sorted by `calcId` in code-unit order. A data set that cannot be read, or whose gate state is `error`, after startup becomes the safe placeholder (registry key, null label, `founder_checked` false, "does not pass") with nothing copied from the data. A file that fails to load at startup exits under Requirement 2.5 and is not this case. An empty registry returns an empty list.
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 6.8_

  - [x] 4.2 Implement `get_checked_value`
    - `src/tools/getCheckedValue.ts`: return the value, `source`, and `nfpa_checked` exactly as stored for a gate-passing data set and a checked item. Unknown `calcId`, unknown or empty key, a refused data set, or a node that is not a checked item returns `notInData(input)`. A missing or wrong-typed `calcId`, and a missing or non-string key, are input errors that name the field. An empty-string key is not an input error: it returns `notInData(input)`.
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 6.1, 6.2, 6.4, 6.5, 6.6, 6.9, 13.4, 13.5_

  - [x] 4.3 Implement `run_calculator`
    - `src/tools/runCalculator.ts`: find the data set by `calcId`, check the gate, call the plugin built at startup with the supplied fields, and return the app result unchanged (valid or invalid, with message and field identical). Unknown or refused data sets return `notInData(input)` and run nothing. After the gate passes, also check that every sourced item (`checkedItems`) has `nfpa_checked` equal to the boolean true. If any does not, **refuse the whole call** with `notInData(input)`, run no calculation, and return no partial result (stricter and simpler than checking only the values a calculation reads; note it as a judgment call in the readout). Do not round or reformat numbers. Reject a missing or wrong-typed `calcId` or fields value, more than 50 field keys, a key over 64 characters, or a string value over 200 characters, as an input error before any calculation.
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 6.9, 4.2_

  - [x] 4.4 Implement the name index and `check_name`
    - `src/nameIndex.ts`: build once at startup from exactly **three source groups** and nothing else, each with its own flag test (`=== true`, so a string, number, null, or missing field excludes the source):
      1. Drills: for each drill with `founder_checked` true, the trail `keyword` and every step value of each Table of Contents trail. Trails whose first step has level `"index"` are included only when the drill also has `index_checked` true.
      2. Calculator data sets: for each data set with `founder_checked` true, the `keyword` and every step value of `trails.toc` and, when present, `trails.index`. The production gate is never used here.
      3. Names files: for each entry with `checked` true, the entry's `shortDescription` as the name. The hit has level `"not recorded"` and lookup method `"not applicable"`. Neither is read from the entry `key`, which serves only as the hit identifier. `printed` is added only when the entry stores it.
    - A name equal to a trail `keyword` is recorded at the fixed level `"keyword"`. Other trail steps use their own `level`. When a name is the `keyword` of a trail and also a step value on that same trail, record two hits for that trail, one at level `"keyword"` and one at the step's level, so `matches` has two elements (the dedup key includes the level, so neither is dropped). Drill and calculator hits carry the edition marker `"not recorded"`. A names-file hit carries its file's edition. Never read option trees, `movedFrom`, `tableValues`, answers, or citations.
    - Deduplicate hits by name, level, source kind, id, lookup method, and edition. Process each record in its own `try`/`catch`, log the cause to stderr, and skip it. This covers errors raised after startup only. A file that fails to load at startup exits under Requirement 2.5.
    - Record ambiguity: two `checked` entries in one names file with the same `shortDescription` and different keys. Two identical entries with the same key give one hit.
    - `src/tools/checkName.ts`: trim the supplied name (Unicode white space at both ends only), then do an exact `Map` lookup with no case folding or partial match. The `edition` argument is optional. When supplied (2023 or 2026, values read from the names files), keep only hits whose edition equals it and drop every hit marked `"not recorded"`. When omitted, search every source not excluded by its flag and label every hit with its edition marker, never assuming one. Return one `matches` element per distinct level, ordered by `LEVEL_ORDER`, and a name found at several levels is not an error. Order hits within an element by source kind, then id in code-unit order, then lookup method (Index Keyword Lookup, Table of Contents Lookup, not applicable).
    - **Ambiguity** applies only when the names file that holds the duplicate is in scope (`edition` omitted, or equal to that file's edition). In that case return the ambiguous-match error and **no hit from any source**, including drills and calculators. When the supplied edition differs from that file's edition, do not raise it.
    - A name found in no in-scope source returns `notInData(input)`, identical in every field except the echoed name and edition to the result for an absent name. The `edition` is number-only: an `edition` that is a string (such as a quoted year) or null, or any number other than a supported edition, is an input error that names `edition`, with no lookup. A missing, non-string, over-200-code-point, or blank `name` is an input error that names `name` (both fields when both are invalid). An omitted `edition` is not an error.
    - Do not import `gate.ts` or `isDraft` in `nameIndex.ts`.
    - _Requirements: 6.3, 6.11, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 10.9, 10.10, 10.11, 10.12, 10.13, 10.14, 10.15, 10.16, 10.17, 10.18, 10.19, 10.20, 10.21, 10.22_

  - [x] 4.5 Implement `validate_code_trail` and `validate_data_set`
    - `src/tools/validateCodeTrail.ts`: loose shape check only (trail or drill definition) plus a cap of 20000 characters on `JSON.stringify(trail).length` (UTF-16 units; a value that cannot be serialized is also an input error). A missing, non-object, wrong-shape, or over-cap input is an input error naming `trail`, and `validateCodeTrail` is not called. Otherwise call the existing `validateCodeTrail` and return its failures in order. A throwing validator becomes a `tool failed` result.
    - `src/tools/validateDataSet.ts`: with `calcId`, call the existing `validateDataSet` with the data set and all three data sets; with target `"drills"`, call the existing `validateDrillData` with the drill library and both names files. Return issues unaltered and in order, with an explicit empty list when none. Unknown `calcId` returns `notInData(input)`. Neither `calcId` nor target is an input error, and so is a `calcId` that is not a string. **A target other than `"drills"` is an input error** naming `target`, and no validator is called. **Both `calcId` and target together is an input error** (reason `use exactly one of calcId or target`), and no validator is called. The gate is not applied. Handlers never write into imported data.
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 11.8, 11.9, 11.10, 4.3_

  - [x] 4.6 Implement `check_reading_level`
    - `src/tools/checkReadingLevel.ts`: import `analyzeText` and `READING_LIMITS` from the `dead-circuit-check` helper (available after task 1.1). Return sentence, word, and syllable counts, average sentence length, and grade, each limit verdict as measured, limit, and pass or fail (`measured <= limit`). Zero measures for text with no sentence or word, both verdicts "pass". Distinct input errors, naming the `text` field, for missing, non-string, empty, whitespace-only, and over 20000 characters.
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6_

- [x] 5. Server wiring, registration, and protocol tests
  - [x] 5.1 Register all seven tools and write `main`
    - `src/tools/index.ts`: one table registering the seven tools with `registerTool`, each with a one-to-three-sentence description of what it returns, and a sentence about the not-in-checked-data result on lookup tools. Parse each payload with its output schema before returning. A handler throw becomes a `tool failed` error result with details on stderr only.
    - `src/server.ts`: `main(protocolOut)` loads sources, builds the gate map and name index, registers tools, connects `StdioServerTransport(process.stdin, protocolOut)`, and writes nothing to stdout before the initialize response.
    - No tool name, description, or schema contains an NEC number, heading, table value, Index word, or a number placed before the word for a step.
    - Run the type check and fix any error. Confirm against the pinned SDK 1.x version how it reports an input-validation failure, and note it for the build readout (task 15.1).
    - _Requirements: 1.2, 1.3, 3.5, 5.1, 5.2, 5.3, 5.4, 5.5, 5.7, 5.8, 13.1_

  - [x] 5.2 Create `.kiro/settings/mcp.json`
    - `.kiro/settings/mcp.json` does not exist, and neither does the `.kiro/settings/` folder. Check first, then create the folder and the file with exactly one `mcpServers` entry.
    - If the file exists when the task runs, **never overwrite it**. Parse it and add only the entry keyed by `MCP_ENTRY_KEY` (replace only that entry if it is already there), leaving every other server and setting as they are. If it does not parse as JSON, stop and report instead of writing.
    - Entry shape: command `node`, args with the single repository-root-relative path `packages/checked-facts-mcp/bin/start.mjs`, empty `env`, `disabled` false, **no `autoApprove`**. No absolute path, user name, home reference, or secret.
    - _Requirements: 2.1, 2.2, 2.7, 2.8_

  - [x] 5.3 Write protocol, tool-call, and metadata tests (T-protocol, T-tools, T-meta)
    - Tool list equals exactly the seven registered names. Initialize returns server name, version, and tools capability. The first stdout line is the initialize response.
    - Every tool is called once with valid input (non-error) and once with invalid input (error).
    - Names at most 64 characters; descriptions of one to three sentences; lookup tool descriptions state the not-in-data behavior; every tool has an input schema; the number-before-step pattern (imported from the Rules_File, never typed) matches nothing in names, descriptions, or schemas; no data string in names, descriptions, or schemas.
    - _Requirements: 1.2, 1.3, 3.6, 5.1, 5.2, 5.3, 5.4, 5.5, 5.7, 5.8, 14.2, 14.3_

  - [x] 5.4 Write working-folder and `mcp.json` tests (T-cwd, T-mcpjson)
    - Initialize from the repository root, a subfolder, and a temporary folder outside the repository; server name and protocol version identical across folders.
    - Run the test **from the repository root** (set the working folder explicitly). Read the entry by `MCP_ENTRY_KEY`; check no absolute path, user name, home reference, secret, or `autoApprove`; launch exactly the declared command, arguments, and environment from the repository root; initialize. A missing entry fails naming the entry and launches nothing. A command that cannot launch fails naming the command.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.7, 14.4, 14.6, 14.7_

  - [x] 5.5 Write startup-failure and channel tests (T-startfail, T-stdout-import, T-async-throw, T-nodist, T-alias)
    - Using mirror copies: each of the six data files removed or unparsable, `tsx` removed, and a Node-version failure each exit non-zero with the cause on stderr and zero bytes on stdout.
    - A data file that logs at import and an asynchronous throw leave stdout clean, with every stdout line parsing as JSON-RPC.
    - The server starts in a copy with no `dist/` anywhere.
    - The alias target equals the `paths` target in both apps' `tsconfig.json`, and a core symbol imports through the hook.
    - _Requirements: 1.5, 1.7, 2.5, 2.6, 3.3, 3.4_

  - [x] 5.6 Write property test for protocol-only stdout
    - **Property 16: Standard output carries only protocol messages**
    - **Validates: Requirements 1.5, 3.1, 3.6, 14.5**

  - [x] 5.7 Record the measured initialize time (T-timing)
    - Write `test/timing.test.ts`. It runs one initialize exchange through the real client and records the measured time using the helper from task 3.3. The test prints `initialize time: <n> ms (soft target 2000 ms)`, marks it `exceeded` over 2000 ms, and fails only at 10 seconds or more. A time over 2000 ms and under 10 seconds does not fail.
    - The time is printed to test output only. It is not written to a file inside the package.
    - The printed line is copied into the build readout (task 15.1).
    - _Requirements: 1.3, 2.3, 14.10_

- [ ] 6. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. Tool behavior tests through the real client
  - [x] 7.1 Write property test for absent subjects
    - **Property 1: Absent subjects return the fixed result**
    - Include near-miss inputs (case change, truncation, padding, one-character edit of a stored name). An empty key returns the not-in-checked-data result.
    - **Validates: Requirements 6.4, 6.6, 8.3, 9.4, 10.11, 11.6, 13.5, 15.1**

  - [x] 7.2 Write property test for refused value lookups
    - **Property 2: Refused value lookups equal absent ones**
    - Uses one-flag-changed mirror fixtures. A data set with a non-true `nfpa_checked` flag refuses the whole `run_calculator` call. Covers `get_checked_value` and `run_calculator` only. `validate_data_set` is excluded because Requirement 11.8 still validates a gate-failing data set.
    - **Validates: Requirements 6.1, 6.2, 6.5, 9.4, 9.8, 15.8**

  - [x] 7.3 Write property test for the gate matching `isDraft`
    - **Property 3: The gate matches isDraft**
    - **Validates: Requirements 6.8, 7.1, 7.2, 7.4, 7.5, 7.6**

  - [x] 7.4 Write property test for exact value round trip
    - **Property 4: Checked values round-trip exactly**
    - **Validates: Requirements 8.1, 8.2, 8.3, 13.4**

  - [x] 7.5 Write property test for calculator pass-through
    - **Property 5: Calculator results equal the app's own**
    - Compare against `JSON.parse(JSON.stringify(direct))`. Generate valid fields from each data set's own ranges and choices, and invalid fields (out of range, wrong type, unknown key).
    - **Validates: Requirements 4.2, 9.1, 9.2, 9.3, 9.5, 15.2**

  - [x] 7.6 Write property test for `check_name` against an independent scan
    - **Property 6: check_name agrees with an independent scan**
    - The oracle walks the three source groups by brute force. Cover: hits equal the independent scan exactly (per-source flags, matches per level); a name that appears only in a wrong option, moved option, `movedFrom` trail, `tableValues` entry, answer, or citation is not found; a names-file hit has level `not recorded`, method `not applicable`, and its name is the `shortDescription`, never the `key`; a name equal to a trail `keyword` appears at level `keyword`; drill and calculator hits carry edition `not recorded`; `printed` appears exactly when stored.
    - **Validates: Requirements 10.1, 10.3, 10.4, 10.6, 10.7, 10.16, 10.17, 10.20, 10.21, 15.10**

  - [x] 7.7 Write property test for ordering and deduplication
    - **Property 7: check_name results are ordered and deduplicated**
    - A name at several levels returns one element per level and no error.
    - Include a call with a name that is both the `keyword` of a trail and a step value on that same trail: two hits in two `matches` elements.
    - **Validates: Requirements 10.2, 10.3, 10.6, 10.7, 10.22**

  - [x] 7.8 Write property test for exact matching after trimming
    - **Property 8: Name matching is exact after trimming**
    - **Validates: Requirements 10.5**

  - [x] 7.9 Write property test for the edition argument
    - **Property 9: The edition argument filters and never assumes**
    - The edition argument is optional. Omitted: every source is searched and every hit shows its marker. Supplied: only hits with that edition, never a `not recorded` hit.
    - **Validates: Requirements 10.8, 10.9, 10.10**

  - [x] 7.10 Write property test for failed governing flags
    - **Property 10: A failed governing flag removes exactly that source**
    - Uses one-flag-changed mirror fixtures for each Name_Source group (drill `founder_checked`, drill `index_checked`, calculator `founder_checked`, names-file `checked`). A calculator with `founder_checked` true and a failing `nfpa_checked` still contributes its trail names.
    - **Validates: Requirements 6.3, 6.11, 10.12, 15.9**

  - [x] 7.11 Write property test for validator pass-through
    - **Property 11: Validator tools return the validators' own issues**
    - Follows Requirement 11.8: a gate-failing data set is still validated.
    - **Validates: Requirements 4.3, 11.1, 11.3, 11.4, 11.5, 11.8**

  - [x] 7.12 Write property test for reading-level measures
    - **Property 12: Reading-level measures equal the shared rule**
    - **Validates: Requirements 12.1, 12.2, 12.3, 12.4**

  - [x] 7.13 Write property test for invalid input
    - **Property 13: Invalid input is rejected naming the field**
    - Cover the input bounds (a `name` over 200 code points, over 50 field keys, a key name over 64 characters, a string value over 200 characters), an unsupported `edition`, an empty `calcId`, a blank `name`, and `validate_data_set` with both `calcId` and `target` (and with neither). An empty `key` is not an invalid input, but a missing or non-string `key` is. An `edition` that is a string or null is invalid; an omitted `edition` is not. A `validate_data_set` target other than `"drills"` is invalid. A `validate_code_trail` input whose serialized form is over 20000 characters is invalid. Two invalid fields are both named. The next valid call returns the same result as before the invalid call.
    - **Validates: Requirements 5.6, 5.9, 6.9, 8.3, 8.4, 9.6, 9.7, 10.13, 10.14, 11.2, 11.7, 11.10, 12.5**

  - [x] 7.14 Write property test for determinism
    - **Property 14: Results are deterministic**
    - Compare two calls on one server and a call on a fresh server process, byte for byte.
    - **Validates: Requirements 7.2, 8.5, 10.19, 12.6, 13.6**

  - [ ] 7.15 Write property test for repository-only content
    - **Property 15: Results hold only repository content**
    - Covers `get_checked_value`, `check_name`, and `list_calculators` only. The permitted set is the strings and numbers of the Source_Data_Files, the Fixed_Vocabulary, and the echoed input. The two method labels are read from the apps' `METHOD_LABELS` and the other Fixed_Vocabulary members from `contracts`, so no label is typed in the test. Each returned `source` equals its entry's `source`. Every content item of every tool is text.
    - **Validates: Requirements 13.1, 13.2, 13.3, 15.3**

  - [ ] 7.16 Write unit tests for edge cases
    - Empty registry returns an empty list; a throwing accessor yields the placeholder entry; the index builder skips a throwing record and logs the cause; deep-frozen imported data survives every handler; no registry key equals any data string; shipped calculators return no non-finite number.
    - _Requirements: 7.7, 7.8, 8.5, 10.18, 11.9_

  - [ ] 7.17 Write the ambiguity test (T-ambig)
    - Using a mirror fixture with two `checked` entries in one names file that share a stored name and have different keys: a call with the edition omitted, and a call with that file's edition, each return the ambiguous-match error and no hit from any source, including drills and calculators. A call with the other edition does not raise the error. Two entries with the same name and the same key give one hit.
    - _Requirements: 10.15, 10.16_

- [ ] 8. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 9. Source_Scan and Rules_File
  - [x] 9.1 Implement the Source_Scan and the Rules_File
    - `src/scan/rulesFile.ts` is the **Rules_File**, the one file inside the package that holds `PRONOUN_WORDS` (the eight pronouns: he, him, his, himself, she, her, hers, herself) and `STEP_PHRASE_SAMPLES` (sample phrases that pair a number with the step word, in several separators and letter cases). Both are plain literal lists, and each entry is one contiguous literal, not assembled from fragments. Only that exact file is exempt, and only from the number-before-step rule (18.2) and the pronoun check (18.4). It stays subject to the data-match rules and the banned-word rule.
    - `src/scan/packageFiles.ts`: the **Package_File** definition and nothing more. A Package_File is a text file at any depth under `packages/checked-facts-mcp/` that is not under `node_modules`, not ignored by version control (ask `git check-ignore` with the package root as working folder; outside a git work tree nothing is ignored), and not binary (a NUL byte in the first 8000 bytes). The module reads no list of its own. The scan's own source files are in the set.
    - `src/scan/sourceScan.ts`: `scanPackage(options)` taking the package root, the data modules, the steering file path, and the Rules_File path, and returning violations of `{ file, line, rule, token }`. It compares the exempt path with each scanned file by exact resolved path, never by file name, so the exempt set has exactly one member.
    - `src/scan/tokens.ts`: build the value list from the six data files at run time with **no typed values**. Three classes:
      1. **Plain strings**: every string leaf of 12 or more characters. Strings of 11 or fewer are never matched. The 12-character floor applies to plain strings only.
      2. **Citation_Shaped_Tokens** (section-number shape; table word plus section-number shape): no length floor. A token is matched whole only, and only when that whole token is in the data.
      3. **Decimal_Value_Numbers**: numbers with a decimal point in sourced `value` fields only (found with `checkedItems`). No `ranges`. No whole numbers. Whole tokens only, so a number inside a longer numeric token is not a match.
    - The scan and the package build **no number or token at run time** (for example by joining fragments) to avoid a match.
    - `src/scan/contentRules.ts`: the scan-checked content rules are **2, 3, and 4 only**. Rule 2 (number before step word) and rule 4 (the eight pronouns as whole words, any letter case) build their patterns from the Rules_File lists and from number-word alternations that never sit next to the step word, so `contentRules.ts` is not exempt. Rule 3 (banned entries) is applied to every Package_File including the Rules_File. **Requirement 18.1 (no quoted NEC text) and exam-promise wording are writing rules only.** Do not write a nine-word overlap check, a blockquote check, or any promise pattern.
    - `src/scan/banned.ts`: read the banned entries from `.kiro/steering/nec-rules.md` at run time and **extract them from the file with no fixed list and no entry count**. If the file is unreadable or yields no entry, report that the banned-word list is unavailable, still run the rule 2 and rule 4 checks and the data matches, and exit non-zero.
    - `src/scan/cli.ts`: print one stderr line per violation (`<path>:<line>: <rule>: <token>`), and when any rule 2, 3, or 4 violation is reported and the list was read, also print each extracted banned entry. Exit 1 on any violation or unreadable input, while still running the other checks.
    - **No allow-list, exclusion list, ignore file, or inline exemption marker.**
    - **Rename on collision.** When a match collides with legitimate package text, rename the package text (usually by importing the value or label from the app) so the match no longer occurs. Record every collision, with the file, the token, and the rename, for the build readout (task 15.1). **If an unavoidable collision cannot be solved by importing the value, do not work around it: report it in the build readout and do not suppress the match.**
    - _Requirements: 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 4.11, 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 18.2, 18.3, 18.4, 18.5, 18.7, 18.8_

  - [x] 9.2 Write property test for planted violations
    - **Property 17: Source_Scan reports every planted violation**
    - Run `scanPackage` on temporary copies. Every planted token is built at run time (see task 9.5). Cover: a data string of 12 or more characters; a data string of 11 or fewer (not reported); a citation-shaped token that is in the data, of any length (reported whole); a citation-shaped token not in the data (not reported); a decimal number from a sourced `value` field (reported); a whole number, a number from `ranges`, and a decimal number inside a longer numeric token (not reported); a step phrase; an extracted banned entry (also reported inside the Rules_File); a pronoun as a whole word in any letter case, and a pronoun inside a longer word (not reported). A text file at any depth is scanned. A file under `node_modules` and a binary file are skipped, and in a copy inside a git work tree an ignored file is skipped. A copy with no planted token reports none. Removing a data file or the steering file makes the scan fail naming it while the other checks still run. The report prints file, line, rule, and token, and lists the banned entries.
    - **Validates: Requirements 4.4, 4.5, 4.6, 4.7, 4.10, 4.11, 4.12, 4.14, 4.15, 4.16, 4.17, 18.2, 18.3, 18.4, 18.6, 18.7, 18.8**

  - [ ] 9.3 Write whole-package scan and import-guard tests (T-scan-real, T-no-gate)
    - The real package passes the scan. The scan's own source, the Rules_File, and every test file are in the scanned set, and the Rules_File passes the scan. `nameIndex.ts` does not import `gate.ts` or `isDraft`.
    - Runs after every file in the package, including the README and the test files of tasks 9.4 and 9.5, exists.
    - _Requirements: 4.1, 4.8, 4.9, 6.11, 15.5, 18.5, 19.4, 19.5_

  - [x] 9.4 Write the exemption test and Property 19
    - **Property 19: The scan exemption covers exactly the Rules_File**
    - Test of exactly one exempt file. Take step phrases and pronouns at run time from the Rules_File lists, write them into a temporary folder, and run the scan. The scan reports no step or pronoun violation in the Rules_File path, and reports it with file and line in any other file: a test file, a file with the same name in another folder, a copy of the Rules_File content under another name, and a file at any depth in the package. The set of exempt paths the scan reports using has exactly one member. The Rules_File is still reported for a planted data string, citation-shaped token, decimal number, and banned entry.
    - **Validates: Requirements 18.2, 18.4, 18.5, 18.6**

  - [x] 9.5 Write the run-time violating-text support and the extractor test (T-extract)
    - `test/support/violations.ts`: helpers that read pronouns and step phrases from the Rules_File lists, banned entries from the steering file through the extractor, and data strings, citation-shaped tokens, and decimal numbers from the imported data, and write the text into a temporary folder for scanning. Tests that build violating text do so at run time and name a rule by its identifier, never by its wording.
    - T-extract: the extractor returns at least one entry, every returned entry appears in the steering file text read at run time, and it returns at least as many entries as an independent count of the matching heading lines. No entry and no entry count is typed in the test.
    - A test that reads every test file and asserts that none contains a pronoun, step phrase, or extracted banned entry as a literal, using patterns and entries read at run time.
    - _Requirements: 18.3, 18.6, 18.7_

- [ ] 10. App_Bundle check
  - [x] 10.1 Implement the App_Bundle check
    - `src/bundle/checkBundles.ts` with `checkBundles(options)` and `src/bundle/cli.ts`. For each app: build with the app's `build` script when `dist/` is absent (using `npm_execpath` with a fallback to `npm`), never build when `dist/` is present; report "build failed" naming the app; report "no files found to scan" for an empty `dist/`; scan every file as bytes for each marker and print app, file, and marker on a hit. The CLI exits 1 on any finding.
    - The only markers are the two Marker_Strings, read at run time from this package's `package.json`: the package name, and the `@modelcontextprotocol/` key in `dependencies`. **`zod` is not a marker**, and neither are `tsx`, the folder name, the tool names, or the scope segment. Type no marker string.
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5, 17.6, 17.9_

  - [x] 10.2 Write property test for planted bundle markers
    - **Property 18: Bundle check reports every planted marker**
    - Include a folder whose files mention `zod`, which reports no finding.
    - **Validates: Requirements 17.1, 17.2, 17.3, 17.6, 17.9**

  - [ ] 10.3 Write build-on-absent-dist tests (T-bundle-build)
    - A temporary app with a fake build script and no `dist/` is built before the scan. A failing build reports "build failed" naming the app. An existing `dist/` is not rebuilt.
    - _Requirements: 17.4, 17.5_

- [ ] 11. Documentation and verify integration
  - [ ] 11.1 Write `packages/checked-facts-mcp/README.md`
    - One-sentence purpose; all seven tools by exact registered name; the exact single-run test command and the exact command for each check; setup naming the `mcp.json` entry and the start command; a statement that any request whose subject is absent or refused returns the not-in-checked-data result; troubleshooting for the working-folder and `node`-on-path failures; a line that the server is a local developer tool with no CI, and that the fresh-clone check is run by hand.
    - No NEC numbers, table values, headings, or Index words. Follows the content rules for this package (no quoted NEC text, no number before a step word, no banned names, no gendered terms, no testimonials).
    - _Requirements: 19.1, 19.2, 19.3, 19.4, 19.5, 18.1, 18.2, 18.3, 18.4_

  - [ ] 11.2 Write package, README, and app-isolation tests (T-pkg, T-readme, T-apps)
    - T-pkg: package name unique across workspaces; SDK declared only in this package with a range that stays on major 1 and excludes major 2; `tsx`, `zod`, and the SDK in `dependencies`; `engines.node` equals `>=20.6`; `verify` order and each script once.
    - T-readme: README lists the seven names from the registry, the single-run test command, each check command, the `mcp.json` entry, and the not-in-data statement.
    - T-apps: neither app's `package.json` lists this package or the SDK in any dependency field; neither app's source imports resolve to this package or the SDK.
    - _Requirements: 1.1, 1.4, 1.10, 16.1, 16.3, 17.7, 17.8, 19.1, 19.2, 19.3_

  - [ ] 11.3 Write root-verify behavior test (T-rootverify)
    - Modelled on the apps' existing root-verify tests. In a temporary workspace using the unchanged root script string, a failing package gives a non-zero exit code, the next package still runs, and the failing package is named on stderr.
    - _Requirements: 16.5, 16.6, 16.7_

- [x] 12. Steering and spec edits (founder-approved)
  - [x] 12.1 Add the new package to the steering files (founder-approved)
    - **Approved by the founder.** The build may run this task. Edit only `.kiro/steering/structure.md` and `.kiro/steering/tech.md`. Preserve the existing front matter and every existing line that is not changed.
    - structure.md: add `packages/checked-facts-mcp/` to the tree. The entry must make clear at once that the repository is still **one shared core, two separate apps in two separate folders (`midnight-code-hunt` and `dead-circuit-check`), and one local developer tool that is not an app**. State that the tool imports app data and logic and holds none.
    - tech.md and structure.md: each gets the line that the server is a **local, offline developer tool and not part of the deploys**.
    - tech.md: add the package to the workspace package list.
    - Do not word any addition as an NEC statement.
    - _Requirements: 1.1, 1.6, 16.8, 17.1, 17.2_

  - [x] 12.2 Amend the dead-circuit-check spec item C7 (founder-approved)
    - **Approved by the founder.** The build may run this task. In `.kiro/specs/dead-circuit-check/requirements.md`, item C7 says no cross-app import and no fourth workspace package. Amend C7 to name `packages/checked-facts-mcp` as a deliberate exception. **Change no other item.**
    - If `design.md` or `tasks.md` in that spec, or any other file, repeat the C7 wording, **do not edit them**. Report each repeat (file and line) to the founder in the build readout.
    - _Requirements: 4.1, 1.1_

- [ ] 13. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 14. Final fresh-clone confirmation (manual, no CI)
  - [ ] 14.1 Write the fresh-clone check script
    - Add `packages/checked-facts-mcp/bin/fresh-clone-check.mjs` and a `check:fresh-clone` script in `package.json`. The script is not part of the package `verify` chain, which avoids recursion. There is no CI, so this check is a manual run.
    - Takes a base commit (the commit before this work) and the commit to test. It clones the repository to a temporary directory, runs `npm install`, then `npm run verify` at the root, and requires exit code 0. It prints the temporary path and always removes it.
    - It then confirms, against the base commit: `git diff` over `packages/skeleton-core/` is empty; `git diff` over both apps' `src/` folders, their `package.json` files, and their config files is empty; the only app files that differ are the four files of task 1.1; and the `dist/` output of each app built in the fresh clone is byte-identical to the `dist/` output built from the base commit (compare file lists and content hashes).
    - Also run both apps' Vitest suites in single-run mode in the fresh clone and require that every test that passed at the base commit still passes.
    - The script uses only committed content. It reports a clear error when the working tree has uncommitted changes under the paths it checks.
    - The new file must itself pass the Source_Scan (no literal banned word, pronoun, or number-before-step phrase). Run `npm run check:source` after writing it.
    - _Requirements: 1.8, 1.9, 2.3, 16.2, 16.4, 16.6, 17.1, 17.2_

  - [ ] 14.2 Run the fresh-clone check and confirm root `npm run verify` exits 0
    - Precondition: all work is committed (an uncommitted tree is not cloned). Do not commit on the founder's behalf. Ask the founder to commit, or for the commit to test.
    - Run `npm run check:fresh-clone` from `packages/checked-facts-mcp/` with the base and test commits. Confirm: the fresh-clone root `npm run verify` exits 0; `packages/skeleton-core` is unchanged; both apps' behavior (their tests) and bundles are unchanged. Report the result and the temporary path used.
    - If any step fails, report the failing package or check by name and stop. Do not weaken a check to make it pass.
    - _Requirements: 1.8, 1.9, 2.3, 16.2, 16.4, 16.6, 17.1, 17.2_

- [ ] 15. Build readout
  - [ ] 15.1 Report the build readout to the founder
    - Give the readout as the **final message of the build**. Do not write it to a file inside the package, because every file there is in the Source_Scan set.
    - The readout lists:
      1. **Collisions renamed** by the Source_Scan rule (task 9.1): each file, the matched token, and the rename. State "none" when there were none. Also list every **unavoidable collision** that could not be solved by importing the value, reported and not worked around.
      2. **Measured initialize time**, copied from the line printed by task 5.7, with the 2000 ms soft target and whether it was exceeded. The hard limit is 10 seconds.
      3. **Every judgment call**, including each item of the design's "Judgment calls for the build readout" list (Fixed_Vocabulary; Citation_Shaped_Token patterns; Package_File definition and binary test; Rules_File lists; exam-promise wording and quoted NEC text as writing rules only; numeric collisions; the `run_calculator` whole-call second check over every sourced item; post-startup error paths; serialized-size cap; character counts; number-only `edition`; bundle markers; `mcp.json` handling; collisions with the Rules_File lists), and also: how the pinned SDK 1.x reports an input-validation failure (task 5.1), any `mcp.json` found already present (task 5.2), every repeat of the C7 wording found (task 12.2), and any other place where requirements and design left a choice open and the stricter, simpler option was taken.
      4. The result of the fresh-clone check (task 14.2), or that it is waiting on a founder commit.
    - Remind the founder to run `/mcp` once in Kiro CLI to confirm the start folder.
    - _Requirements: 4.13, 14.10, 1.3, 2.3_

## Notes

- All tasks are required, including every test task. There is no optional task and nothing may be skipped.
- Founder approval is recorded for tasks 1.1, 12.1, and 12.2. They are in the normal build order and carry exact scope limits in their own text.
- Resolved founder decisions (see `design.md`, RESOLVED DECISIONS) shape these tasks: the gate governs value lookups only and `check_name` reads per-source flags; `validate_data_set` is outside Requirement 15.8; Requirement 15.3 covers the lookup, name, and list tools; the numeric rule reads decimal-point numbers in sourced `value` fields only; the Rules_File holds `PRONOUN_WORDS` and `STEP_PHRASE_SAMPLES` as plain contiguous literals and is the only exempt file; the scan checks content rules 2, 3, and 4 only (quoted NEC text and exam-promise wording are writing rules); the Fixed_Vocabulary is permitted in outputs; the soft 2000 ms initialize target; no `autoApprove`; `zod` is not a bundle marker.
- Small choices left open by the requirements take the stricter, simpler option and are listed in the build readout (task 15.1).
- The fresh-clone check cannot run inside the Vitest suite without recursion, so it is a separate script (14.1) and a separate manual run (14.2). No CI exists.
- Each task references specific requirements for traceability. Checkpoints ensure incremental validation. Property tests validate universal correctness properties. Unit tests validate specific examples and edge cases.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "2.1"] },
    { "id": 1, "tasks": ["1.2", "2.2"] },
    { "id": 2, "tasks": ["3.1", "3.2", "3.3"] },
    { "id": 3, "tasks": ["4.1", "4.2", "4.3", "4.4", "4.5", "4.6", "9.1", "10.1"] },
    { "id": 4, "tasks": ["5.1", "9.5"] },
    { "id": 5, "tasks": ["5.2", "5.3", "5.5", "5.6", "5.7", "7.1", "7.2", "7.3", "7.4", "7.5", "7.6", "7.7", "7.8", "7.9", "7.10", "7.11", "7.12", "7.13", "7.14", "7.15", "7.16", "7.17", "9.2", "9.4", "10.2", "10.3", "11.1", "12.1", "12.2"] },
    { "id": 6, "tasks": ["5.4", "11.2", "11.3"] },
    { "id": 7, "tasks": ["9.3"] },
    { "id": 8, "tasks": ["14.1"] },
    { "id": 9, "tasks": ["14.2"] },
    { "id": 10, "tasks": ["15.1"] }
  ]
}
```
