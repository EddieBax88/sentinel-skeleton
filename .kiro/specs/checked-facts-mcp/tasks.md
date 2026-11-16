# Implementation Plan: checked-facts-mcp

## Overview

This plan builds the local stdio MCP server in `packages/checked-facts-mcp/` in TypeScript, following `design.md`. Work goes in this order: the gated reading-level change, package scaffolding, launcher and loading libraries, the seven tool handlers, server wiring and `mcp.json`, tests through a real client, the Source_Scan, the App_Bundle check, documentation and verify integration, the gated steering and spec edits, and a fresh-clone confirmation.

Conventions used in this plan:

- **GATED** marks a task that edits a file outside `packages/checked-facts-mcp/` and needs founder approval first. A coding agent must not run a GATED task until the founder has approved it in writing in the session. If approval is not given, leave the task unchecked and report it as blocked.
- No task states an NEC number, heading, table value, or Index word. Every such value is read from the Source_Data_Files at run time.
- Test files read expected values and "not in the data" inputs from the real data at run time. Property tests call tools through the real MCP client, run at least 100 cases, and print the fast-check seed and shrunk counterexample on failure.
- Property sub-tasks carry the design's property number and tag comment `Feature: checked-facts-mcp, Property <n>: <title>`.
- Nothing under `packages/skeleton-core/` is edited by any task. Application source files of both apps are not edited by any task. The only app files touched are the four named in task 1.1, and only after approval.

## Tasks

- [ ] 1. Shared reading-level limits (design conflict C1)
  - [ ] 1.1 GATED (founder approval required): export `READING_LIMITS` from the helpers and import it in the content tests
    - Approval needed because this edits files inside both apps, while Requirement 1.9 says the apps stay unchanged. The edit is limited to test files and changes no app behavior and no test outcome.
    - The design names four files. Two are the identical helper copies, `dead-circuit-check/test/support/readingLevel.ts` and `midnight-code-hunt/test/support/readingLevel.ts`. Two are the content tests, `dead-circuit-check/test/content/readingLevel.test.ts` and `midnight-code-hunt/test/content/readingLevel.test.ts`. Confirm with the founder that these four are the intended files before editing.
    - In both helper copies add an exported constant `READING_LIMITS` with the fields `maxAverageSentenceLength` and `maxGrade`, holding the values now written as literals in the content tests. Keep the two copies byte-identical.
    - In both content tests replace each literal limit with an import of `READING_LIMITS`.
    - Run each app's Vitest suite in single-run mode and confirm every test that passed before still passes.
    - If approval is refused, leave this task unchecked. Task 4.6 and the seventh registered tool are then blocked, because Requirement 12.3 forbids a second copy of the limits.
    - _Requirements: 12.3, 1.9_

  - [ ]* 1.2 Write the helper-copy test (T-readcopy)
    - In the new package, assert the two `readingLevel.ts` copies are byte-identical, and that both content tests import `READING_LIMITS`. The test reads the files and never edits them.
    - Runs only after 1.1 is approved and done.
    - _Requirements: 12.3_

- [ ] 2. Package scaffolding
  - [ ] 2.1 Create the workspace package and install dependencies
    - Create `packages/checked-facts-mcp/package.json` per the design: name `@sentinel/checked-facts-mcp`, `private`, `type` module, `engines.node` at least 20.6, scripts `start`, `typecheck`, `test` (`vitest --run`), `check:source`, `check:bundle`, and `verify` that runs type check, tests, Source_Scan, then App_Bundle check, each once, in that order.
    - Put `@modelcontextprotocol/sdk` (1.x), `tsx`, and `zod` in `dependencies`, pinned to exact versions resolved at install. Put `@types/node`, `fast-check`, `typescript`, and `vitest` in `devDependencies` at the versions the design lists.
    - Create `tsconfig.json` (apps' compiler options, `paths` for `@sentinel/skeleton-core` to the core `src/index.ts`, `include` of `src`, `test`, and `vitest.config.ts`) and `vitest.config.ts` (node environment, alias built from `import.meta.url`, include globs, 30 second timeout).
    - Run `npm install` at the repository root so the lock file and workspace links update. Confirm `npm ls --workspaces` lists the package and that the SDK appears in no other `package.json`.
    - Do not edit the root `package.json`. The `packages/*` glob already includes the new package.
    - _Requirements: 1.1, 1.4, 16.1, 16.3_

  - [ ] 2.2 Create contracts, encoding, errors, logging, and paths modules
    - `src/paths.ts`: repository root and file URLs derived from `import.meta.url` only, using `fileURLToPath` and `pathToFileURL`.
    - `src/contracts/names.ts`: the seven tool names, `MCP_ENTRY_KEY`, and the fixed `status` constants. It imports nothing from the SDK.
    - `src/contracts/inputs.ts`: zod input shapes for all seven tools, with the bounds in the design.
    - `src/contracts/outputs.ts`: output types, `LEVEL_ORDER`, `KIND_ORDER`, the `notInData(input)` builder (the only place the not-in-data status is written), and zod output schemas used as a drift guard.
    - `src/io/encode.ts` (compact JSON text in fixed key order, one text content item), `src/io/errors.ts` (`InputError`, `AmbiguousMatchError`, fixed-template error results with no data values), `src/io/log.ts` (stderr-only logger).
    - Import the two method labels from the existing method model of `midnight-code-hunt`. Do not retype them. Do not write any data string in these files.
    - _Requirements: 5.5, 5.6, 6.5, 13.1, 13.2, 13.6, 3.2_

- [ ] 3. Launcher, source loading, and test support
  - [ ] 3.1 Create the plain-JavaScript launcher
    - `bin/bootstrap.mjs`: check the Node version and write a clear stderr message when too old; capture the real stdout writer; redirect `process.stdout.write` and the console methods to stderr; register `tsx` through `tsx/esm/api` and catch a missing module with a message that says to run `npm install` at the repository root; then register `bin/alias-hooks.mjs` so the bare specifier `@sentinel/skeleton-core` maps to the core `src/index.ts` file URL. Registration order is `tsx` first, then the hook. Return a writable that writes to the saved real stdout.
    - `bin/alias-hooks.mjs`: the resolve hook, with the target computed from `import.meta.url`.
    - `bin/start.mjs`: install the guard, then dynamically import `src/server.ts` by file URL and call `main` with the protocol writable. Install handlers for uncaught exceptions and unhandled rejections that write to stderr, drain pending writes (one second cap), and exit 1.
    - `bin/run-check.mjs`: launcher with subcommands `scan` and `bundle` that load the same bootstrap and then import `src/scan/cli.ts` or `src/bundle/cli.ts` (created by tasks 9.1 and 10.1).
    - Every path comes from `import.meta.url`. Nothing reads the working folder and no path is built by joining strings with a slash.
    - _Requirements: 1.2, 1.5, 1.7, 2.3, 2.4, 2.6, 3.1, 3.3, 3.4, 3.6_

  - [ ] 3.2 Implement source loading, gate, and key lookup libraries
    - `src/sources.ts`: table of the six Source_Data_Files by URL and export name, each loaded with its own dynamic `import()` in its own `try`/`catch`. A failure writes `checked-facts-mcp: cannot load <path>: <cause>` to stderr and exits 1 before any stdout byte. Build each calculator once with the existing builders. The `registryKey` is the export identifier, never a data value.
    - `src/gate.ts`: wrap the existing `isDraft` in a per-data-set `try`/`catch` returning `passes`, `refused`, or `error`, computed once at startup. No second implementation of the draft rule.
    - `src/lookup.ts`: split the dotted key on each `.`, resolve each segment with an own-property check (no trimming, case folding, or pattern matching), and return a value only when the resolved node is one of the data set's `checkedItems`.
    - _Requirements: 2.5, 4.1, 4.2, 6.1, 6.2, 6.7, 6.8, 6.10, 8.1, 8.2, 8.3_

  - [ ] 3.3 Create the test support modules
    - `test/support/mcpClient.ts`: spawn the real server with `StdioClientTransport` (`process.execPath` and the absolute path of `bin/start.mjs`), capture every stdout line and all stderr, fail any initialize or call with no answer in 10 seconds (report exit code and stderr, kill the child), always close the client and kill the child, and treat both a thrown protocol error and `isError: true` as an error result.
    - `test/support/settings.ts`: `numRuns` of at least 100 and an `fc.assert` wrapper that prints the seed and the shrunk counterexample on failure.
    - `test/support/mirror.ts`: build a temporary copy of the needed source tree (package `bin`, `src`, `package.json`; core `src` and `package.json`; each app's `src`, `package.json`, and `test/support/readingLevel.ts`; no `dist`, no test files), link `node_modules`, then change exactly one flag in one copied data file with a non-true replacement (false, string, number, null, or removal). Record which occurrence changed.
    - `test/support/oracle.ts`: independent brute-force name and value oracles built from the imported real data, with no precomputed index.
    - `test/support/arbitraries.ts`: fast-check generators built from the data at run time (calculator ids, key paths, field ranges and choices, stored names, absent strings).
    - No NEC value, heading, Index word, or number appears as a literal in any of these files.
    - _Requirements: 14.1, 14.8, 14.9, 15.4, 15.5, 15.6, 15.7_

- [ ] 4. Tool handlers
  - [ ] 4.1 Implement `list_calculators`
    - `src/tools/listCalculators.ts`: no input; one entry per data set with exactly `calcId`, label, `founder_checked` as a boolean, and gate result "passes" or "does not pass"; sorted by `calcId` in code-unit order. A data set that cannot be read, or whose gate state is `error`, becomes the safe placeholder (registry key, null label, `founder_checked` false, "does not pass") with nothing copied from the data. An empty registry returns an empty list.
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 6.8_

  - [ ] 4.2 Implement `get_checked_value`
    - `src/tools/getCheckedValue.ts`: return the value, `source`, and `nfpa_checked` exactly as stored for a gate-passing data set and a checked item. Unknown `calcId`, unknown or empty key, a refused data set, or a node that is not a checked item returns `notInData(input)`. Input bounds come from the contracts.
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 6.1, 6.2, 6.4, 6.5, 6.6, 13.4, 13.5_

  - [ ] 4.3 Implement `run_calculator`
    - `src/tools/runCalculator.ts`: find the data set by `calcId`, check the gate, call the plugin built at startup with the supplied fields, and return the app result unchanged (valid or invalid, with message and field identical). Unknown or refused data sets return `notInData(input)` and run nothing. Do not round or reformat numbers.
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 4.2_

  - [ ] 4.4 Implement the name index and `check_name`
    - `src/nameIndex.ts`: build once at startup from the three Name_Source groups with the exact flag rules in the design (`=== true` on each governing flag; drill Index trails also need the drill's index flag; calculator trails use the data set's `founder_checked` and never the production gate). Read only trail keywords and trail step values, plus names-file short descriptions. Never read option trees, moved-from trails, table values, answers, or citations. Deduplicate hits by name, level, source kind, id, lookup method, and edition. Record ambiguous names (two checked entries in one file with the same stored name and different keys). Process each record in its own `try`/`catch`, log the cause to stderr, and skip it.
    - `src/tools/checkName.ts`: trim the supplied name, exact `Map` lookup, edition filter that drops every hit marked "not recorded" when an edition is supplied, group by level in `LEVEL_ORDER`, order hits by kind, id in code-unit order, then lookup method with Index Keyword Lookup first. Return `printed` only when the entry stores it. Return `AmbiguousMatchError` for an ambiguous name in the searched scope. Read supported edition values from the two names files at startup.
    - Do not import `gate.ts` or `isDraft` in `nameIndex.ts`.
    - _Requirements: 6.3, 6.11, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 10.9, 10.10, 10.11, 10.12, 10.13, 10.14, 10.15, 10.16, 10.17, 10.18, 10.19_

  - [ ] 4.5 Implement `validate_code_trail` and `validate_data_set`
    - `src/tools/validateCodeTrail.ts`: loose shape check only (trail or drill definition), then call the existing `validateCodeTrail` and return its failures in order. A throwing validator becomes a `tool failed` result.
    - `src/tools/validateDataSet.ts`: with `calcId`, call the existing `validateDataSet` with the data set and all three data sets; with target `"drills"`, call the existing `validateDrillData` with the drill library and both names files. Return issues unaltered and in order, with an explicit empty list when none. Unknown `calcId` returns `notInData(input)`. Neither or both of `calcId` and target is an input error. The gate is not applied. Handlers never write into imported data.
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 11.8, 11.9, 4.3_

  - [ ] 4.6 Implement `check_reading_level` (blocked until task 1.1 is approved and done)
    - `src/tools/checkReadingLevel.ts`: import `analyzeText` and `READING_LIMITS` from the `dead-circuit-check` helper. Return sentence, word, and syllable counts, average sentence length, and grade, each limit verdict as measured, limit, and pass or fail (`measured <= limit`). Zero measures for text with no sentence or word, both verdicts "pass". Distinct input errors, naming the `text` field, for missing, non-string, empty, whitespace-only, and over 20000 characters.
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6_

- [ ] 5. Server wiring, registration, and protocol tests
  - [ ] 5.1 Register all seven tools and write `main`
    - `src/tools/index.ts`: one table registering the seven tools with `registerTool`, each with a one-to-three-sentence description of what it returns, and a sentence about the not-in-checked-data result on lookup tools. Parse each payload with its output schema before returning. A handler throw becomes a `tool failed` error result with details on stderr only.
    - `src/server.ts`: `main(protocolOut)` loads sources, builds the gate map and name index, registers tools, connects `StdioServerTransport(process.stdin, protocolOut)`, and writes nothing to stdout before the initialize response.
    - No tool name, description, or schema contains an NEC number, heading, table value, Index word, or a number placed before the word for a step.
    - Run the type check and fix any error. Smoke-check by running the package's tests in single-run mode only.
    - _Requirements: 1.2, 1.3, 3.5, 5.1, 5.2, 5.3, 5.4, 5.5, 5.7, 5.8, 13.1_

  - [ ] 5.2 Create or merge `.kiro/settings/mcp.json`
    - The file and the `.kiro/settings/` folder may not exist (the folder was absent when the design was written). Check first.
    - If the file does not exist, create it with one `mcpServers` entry. If it exists, parse it and add or replace only the entry keyed by `MCP_ENTRY_KEY`, preserving every other server and every other top-level field and key order as far as the parser allows. Never overwrite the whole file. If the existing file does not parse as JSON, stop and report instead of rewriting it.
    - Entry shape: command `node`, args with the single repository-root-relative path `packages/checked-facts-mcp/bin/start.mjs`, empty `env`, `disabled` false, no `autoApprove` list. No absolute path, user name, home reference, or secret.
    - _Requirements: 2.1, 2.2_

  - [ ]* 5.3 Write protocol, tool-call, and metadata tests (T-protocol, T-tools, T-meta)
    - Tool list equals exactly the seven registered names. Initialize returns server name, version, and tools capability within the time limit (record the time; hard-fail only at 10 seconds). The first stdout line is the initialize response.
    - Every tool is called once with valid input (non-error) and once with invalid input (error).
    - Names at most 64 characters; descriptions of one to three sentences; lookup tool descriptions state the not-in-data behavior; every tool has an input schema; no number-before-step phrase; no data string in names, descriptions, or schemas.
    - _Requirements: 1.2, 1.3, 3.6, 5.1, 5.2, 5.3, 5.4, 5.5, 5.7, 5.8, 14.2, 14.3_

  - [ ]* 5.4 Write working-folder and `mcp.json` tests (T-cwd, T-mcpjson)
    - Initialize from the repository root, a subfolder, and a temporary folder outside the repository; server name and protocol version identical across folders.
    - Read the entry by `MCP_ENTRY_KEY`; check no absolute path, user name, home reference, or secret; launch exactly the declared command, arguments, and environment from the repository root; initialize. A missing entry fails naming the entry and launches nothing. A command that cannot launch fails naming the command.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 14.4, 14.6, 14.7_

  - [ ]* 5.5 Write startup-failure and channel tests (T-startfail, T-stdout-import, T-async-throw, T-nodist, T-alias)
    - Using mirror copies: each of the six data files removed or unparsable, `tsx` removed, and a Node-version failure each exit non-zero with the cause on stderr and zero bytes on stdout.
    - A data file that logs at import and an asynchronous throw leave stdout clean, with every stdout line parsing as JSON-RPC.
    - The server starts in a copy with no `dist/` anywhere.
    - The alias target equals the `paths` target in both apps' `tsconfig.json`, and a core symbol imports through the hook.
    - _Requirements: 1.5, 1.7, 2.5, 2.6, 3.3, 3.4_

  - [ ]* 5.6 Write property test for protocol-only stdout
    - **Property 16: Standard output carries only protocol messages**
    - **Validates: Requirements 1.5, 3.1, 3.6, 14.5**

- [ ] 6. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. Tool behavior tests through the real client
  - [ ]* 7.1 Write property test for absent subjects
    - **Property 1: Absent subjects return the fixed result**
    - Include near-miss inputs (case change, truncation, padding, one-character edit of a stored name).
    - **Validates: Requirements 6.4, 6.6, 8.3, 9.4, 10.11, 11.6, 13.5, 15.1**

  - [ ]* 7.2 Write property test for refused value lookups
    - **Property 2: Refused value lookups equal absent ones**
    - Uses one-flag-changed mirror fixtures. Covers `get_checked_value` and `run_calculator` only. `validate_data_set` is excluded here because of design conflict C7 (see Notes).
    - **Validates: Requirements 6.1, 6.2, 6.5, 9.4, 15.8**

  - [ ]* 7.3 Write property test for the gate matching `isDraft`
    - **Property 3: The gate matches isDraft**
    - **Validates: Requirements 6.8, 7.1, 7.2, 7.4, 7.5, 7.6**

  - [ ]* 7.4 Write property test for exact value round trip
    - **Property 4: Checked values round-trip exactly**
    - **Validates: Requirements 8.1, 8.2, 8.3, 13.4**

  - [ ]* 7.5 Write property test for calculator pass-through
    - **Property 5: Calculator results equal the app's own**
    - Compare against `JSON.parse(JSON.stringify(direct))`. Generate valid fields from each data set's own ranges and choices, and invalid fields (out of range, wrong type, unknown key).
    - **Validates: Requirements 4.2, 9.1, 9.2, 9.3, 9.5, 15.2**

  - [ ]* 7.6 Write property test for `check_name` against an independent scan
    - **Property 6: check_name agrees with an independent scan**
    - **Validates: Requirements 10.1, 10.3, 10.4, 10.6, 10.7, 10.16, 10.17, 15.10**

  - [ ]* 7.7 Write property test for ordering and deduplication
    - **Property 7: check_name results are ordered and deduplicated**
    - **Validates: Requirements 10.2, 10.3, 10.6, 10.7**

  - [ ]* 7.8 Write property test for exact matching after trimming
    - **Property 8: Name matching is exact after trimming**
    - **Validates: Requirements 10.5**

  - [ ]* 7.9 Write property test for the edition argument
    - **Property 9: The edition argument filters and never assumes**
    - **Validates: Requirements 10.8, 10.9, 10.10**

  - [ ]* 7.10 Write property test for failed governing flags
    - **Property 10: A failed governing flag removes exactly that source**
    - Uses one-flag-changed mirror fixtures for each Name_Source group.
    - **Validates: Requirements 6.3, 6.11, 10.12, 15.9**

  - [ ]* 7.11 Write property test for validator pass-through
    - **Property 11: Validator tools return the validators' own issues**
    - Follows Requirement 11.8: a gate-failing data set is still validated.
    - **Validates: Requirements 4.3, 11.1, 11.3, 11.4, 11.5, 11.8**

  - [ ]* 7.12 Write property test for reading-level measures
    - **Property 12: Reading-level measures equal the shared rule**
    - Runs only after task 1.1 is approved and done.
    - **Validates: Requirements 12.1, 12.2, 12.3, 12.4**

  - [ ]* 7.13 Write property test for invalid input
    - **Property 13: Invalid input is rejected naming the field**
    - Also asserts the next valid call returns the same result as before the invalid call.
    - **Validates: Requirements 5.6, 6.9, 8.4, 9.6, 10.13, 10.14, 11.2, 11.7, 12.5**

  - [ ]* 7.14 Write property test for determinism
    - **Property 14: Results are deterministic**
    - Compare two calls on one server and a call on a fresh server process, byte for byte.
    - **Validates: Requirements 7.2, 8.5, 10.19, 12.6, 13.6**

  - [ ]* 7.15 Write property test for repository-only content
    - **Property 15: Results hold only repository content**
    - Uses the widened oracle in the design (data strings, fixed vocabulary, echoed input, direct app or validator output).
    - **Validates: Requirements 13.1, 13.2, 13.3, 15.3**

  - [ ]* 7.16 Write unit tests for edge cases
    - Empty registry returns an empty list; a throwing accessor yields the placeholder entry; the index builder skips a throwing record and logs the cause; deep-frozen imported data survives every handler; no registry key equals any data string; shipped calculators return no non-finite number; a duplicated names-file entry with the same key gives one hit, with a different key gives the ambiguity error.
    - _Requirements: 7.7, 7.8, 8.5, 10.15, 10.16, 10.18, 11.9_

- [ ] 8. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 9. Source_Scan
  - [ ] 9.1 Implement the Source_Scan
    - `src/scan/sourceScan.ts` with `scanPackage(options)` taking the package root, the data modules, and the steering file path, and returning violations of `{ file, line, rule, token }`. `src/scan/tokens.ts` builds the value list from the six data files at run time (strings, citation-shaped tokens, numbers) with the computed structural exclusions and no typed values. `src/scan/contentRules.ts` implements the four content rules. `src/scan/banned.ts` reads the banned-word list from `.kiro/steering/nec-rules.md` at run time and fails loudly when the file is unreadable or yields no entries. `src/scan/cli.ts` prints one stderr line per violation (`<path>:<line>: <rule>: <token>`) and exits 1 on any violation or unreadable input, while still running its other checks.
    - Scan every file under the package except `node_modules`, including the scan's own source, `bin/`, README, `package.json`, and tests. No allow-list and no inline exemption marker.
    - Rule patterns for step counts and gendered pronouns are built from fragments at run time so the scan passes on its own source.
    - Numeric matching follows the design's proposed Option A (sourced item values and ranges, whole tokens, ignore whole numbers under three digits). This is an open founder decision (see Notes). If the founder picks another option, adjust this task before running it.
    - _Requirements: 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 18.1, 18.2, 18.3, 18.4, 18.5, 18.6, 18.7_

  - [ ]* 9.2 Write property test for planted violations
    - **Property 17: Source_Scan reports every planted violation**
    - Run `scanPackage` on temporary copies. Banned words come from the extracted list at run time. A copy with no planted token reports none. Removing a data file or the steering file makes the scan fail naming it while the other checks still run.
    - **Validates: Requirements 4.4, 4.6, 4.7, 4.10, 18.1, 18.2, 18.3, 18.4, 18.6, 18.7**

  - [ ]* 9.3 Write whole-package scan and import-guard tests (T-scan-real, T-no-gate)
    - The real package passes the scan, and the scan's own source is in its scanned set. `nameIndex.ts` does not import `gate.ts` or `isDraft`.
    - Runs after every file in the package, including the README, exists.
    - _Requirements: 4.1, 4.7, 4.9, 6.11, 15.5, 19.4, 19.5_

- [ ] 10. App_Bundle check
  - [ ] 10.1 Implement the App_Bundle check
    - `src/bundle/checkBundles.ts` with `checkBundles(options)` and `src/bundle/cli.ts`. For each app: build with the app's `build` script when `dist/` is absent (using `npm_execpath` with a fallback to `npm`), never build when `dist/` is present; report "build failed" naming the app; report "no files found to scan" for an empty `dist/`; scan every file as bytes for each marker and print app, file, and marker on a hit. The CLI exits 1 on any finding.
    - Derive markers at run time from this package's `package.json` (name, folder name, every dependency key, the scope segment of the SDK key) and the seven tool names from `contracts/names.ts`. Type no marker string.
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5, 17.6_

  - [ ]* 10.2 Write property test for planted bundle markers
    - **Property 18: Bundle check reports every planted marker**
    - **Validates: Requirements 17.1, 17.2, 17.3, 17.6**

  - [ ]* 10.3 Write build-on-absent-dist tests (T-bundle-build)
    - A temporary app with a fake build script and no `dist/` is built before the scan. A failing build reports "build failed" naming the app. An existing `dist/` is not rebuilt.
    - _Requirements: 17.4, 17.5_

- [ ] 11. Documentation and verify integration
  - [ ] 11.1 Write `packages/checked-facts-mcp/README.md`
    - One-sentence purpose; all seven tools by exact registered name; the exact single-run test command and the exact command for each check; setup naming the `mcp.json` entry and the start command; a statement that any request whose subject is absent or refused returns the not-in-checked-data result; troubleshooting for the working-folder and `node`-on-path failures.
    - No NEC numbers, table values, headings, or Index words. Follows the content rules for this package (no quoted NEC text, no number before a step word, no banned names, no gendered terms, no testimonials).
    - _Requirements: 19.1, 19.2, 19.3, 19.4, 19.5, 18.1, 18.2, 18.3, 18.4_

  - [ ]* 11.2 Write package, README, and app-isolation tests (T-pkg, T-readme, T-apps)
    - T-pkg: package name unique across workspaces; SDK declared only in this package; `tsx`, `zod`, and the SDK in `dependencies`; `engines`; `verify` order and each script once.
    - T-readme: README lists the seven names from the registry, the single-run test command, each check command, the `mcp.json` entry, and the not-in-data statement.
    - T-apps: neither app's `package.json` lists this package or the SDK in any dependency field; neither app's source imports resolve to this package or the SDK.
    - _Requirements: 1.1, 1.4, 16.1, 16.3, 17.7, 17.8, 19.1, 19.2, 19.3_

  - [ ]* 11.3 Write root-verify behavior test (T-rootverify)
    - Modelled on the apps' existing root-verify tests. In a temporary workspace using the unchanged root script string, a failing package gives a non-zero exit code, the next package still runs, and the failing package is named on stderr.
    - _Requirements: 16.5, 16.6, 16.7_

- [ ] 12. Founder-approved steering and spec edits (all GATED)
  - [ ] 12.1 GATED (founder approval required): add the new package to the steering files (C3, C4, C5)
    - Edit `.kiro/steering/structure.md` and `.kiro/steering/tech.md`. Preserve the existing front matter and every existing line that is not changed.
    - structure.md: add `packages/checked-facts-mcp/` to the tree with one line of purpose (a local developer tool, not a deployed app), and a line that it imports app data and logic and holds none (C3, C4).
    - tech.md: add the package to the workspace package list, and state that the server is local, offline, serves repository data only, and is excluded from the static deploys (C5).
    - Apply the wording the founder approves. Do not word it as an NEC statement.
    - _Requirements: 1.1, 1.6, 17.1, 17.2_

  - [ ] 12.2 GATED (founder approval required): amend the dead-circuit-check spec item C7 (C2)
    - In `.kiro/specs/dead-circuit-check/requirements.md`, item C7 says no cross-app import and no fourth workspace package. Scope C7 to the app's own code and record `packages/checked-facts-mcp` as a deliberate exception. Change no other item.
    - If `design.md` or `tasks.md` in that spec repeat the C7 wording, report them to the founder instead of editing them without approval.
    - _Requirements: 4.1, 1.1_

- [ ] 13. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 14. Final fresh-clone confirmation
  - [ ] 14.1 Write the fresh-clone check script
    - Add `packages/checked-facts-mcp/bin/fresh-clone-check.mjs` and a `check:fresh-clone` script in `package.json`. The script is not part of the package `verify` chain, which avoids recursion.
    - Takes a base commit (the commit before this work) and the commit to test. It clones the repository to a temporary directory, runs `npm install`, then `npm run verify` at the root, and requires exit code 0. It prints the temporary path and always removes it.
    - It then confirms, against the base commit: `git diff` over `packages/skeleton-core/` is empty; `git diff` over both apps' `src/` folders, their `package.json` files, and their config files is empty; the only app files that differ are the four files of task 1.1, and only when 1.1 was approved; and the `dist/` output of each app built in the fresh clone is byte-identical to the `dist/` output built from the base commit (compare file lists and content hashes).
    - Also run both apps' Vitest suites in single-run mode in the fresh clone and require that every test that passed at the base commit still passes.
    - The script uses only committed content. It reports a clear error when the working tree has uncommitted changes under the paths it checks.
    - _Requirements: 1.8, 1.9, 2.3, 16.2, 16.4, 16.6, 17.1, 17.2_

  - [ ] 14.2 Run the fresh-clone check and confirm root `npm run verify` exits 0
    - Precondition: all work, including the new package and any approved gated edits, is committed (an uncommitted tree is not cloned). Do not commit on the founder's behalf. Ask the founder to commit, or for the commit to test.
    - Run `npm run check:fresh-clone` from `packages/checked-facts-mcp/` with the base and test commits. Confirm: the fresh-clone root `npm run verify` exits 0; `packages/skeleton-core` is unchanged; both apps' behavior (their tests) and bundles are unchanged. Report the result and the temporary path used.
    - If any step fails, report the failing package or check by name and stop. Do not weaken a check to make it pass.
    - _Requirements: 1.8, 1.9, 2.3, 16.2, 16.4, 16.6, 17.1, 17.2_

## Notes

- Tasks marked with `*` are optional test sub-tasks and can be skipped for a faster MVP. The Source_Scan and App_Bundle check are required parts of `verify`, so their tests are optional but their implementations are not.
- GATED tasks (1.1, 12.1, 12.2) edit files outside the new package and must not run without founder approval. Task 4.6 and the seventh tool depend on 1.1. If 1.1 is refused, the tool count in Requirement 5.1 cannot be met without a second copy of the limits, which Requirement 12.3 forbids. The founder must decide how to resolve that.
- Design conflicts C6 to C13 have no gated task. Where the requirements and design disagree, the plan follows the design's stated assumption: C7 (validator runs on a gate-failing set, so Property 2 excludes `validate_data_set` and Property 11 follows Requirement 11.8), C8 (Property 15 uses the widened oracle), C9 (startup load failure exits, later gate errors are served as refused), C6 (empty key allowed, empty `calcId` and blank `name` rejected). Requirement wording fixes for these are not tasked and need the founder.
- Open questions in the design that change tasks if answered differently: numeric matching rule (9.1), `autoApprove` entries (5.2), ambiguity with an edition filter (4.4), input bounds (2.2), initialize time limit (5.3), `zod` as a bundle marker (10.1), minimum Node version (2.1), Windows support (no task).
- The fresh-clone check cannot run inside the Vitest suite without recursion, so it is a separate script (14.1) and a separate run (14.2).
- Each task references specific requirements for traceability. Checkpoints ensure incremental validation. Property tests validate universal correctness properties. Unit tests validate specific examples and edge cases.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "2.1"] },
    { "id": 1, "tasks": ["1.2", "2.2"] },
    { "id": 2, "tasks": ["3.1", "3.2", "3.3"] },
    { "id": 3, "tasks": ["4.1", "4.2", "4.3", "4.4", "4.5", "4.6", "9.1", "10.1"] },
    { "id": 4, "tasks": ["5.1"] },
    { "id": 5, "tasks": ["5.2", "5.3", "5.5", "5.6", "7.1", "7.2", "7.3", "7.4", "7.5", "7.6", "7.7", "7.8", "7.9", "7.10", "7.11", "7.12", "7.13", "7.14", "7.15", "7.16", "9.2", "10.2", "10.3", "11.1", "12.1", "12.2"] },
    { "id": 6, "tasks": ["5.4", "11.2", "11.3"] },
    { "id": 7, "tasks": ["9.3"] },
    { "id": 8, "tasks": ["14.1"] },
    { "id": 9, "tasks": ["14.2"] }
  ]
}
```
