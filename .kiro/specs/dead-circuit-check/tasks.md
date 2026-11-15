# Implementation Plan: dead-circuit-check

## Overview

Build `dead-circuit-check/` (App 2) as a standalone Vite + React + Tailwind + TypeScript workspace package that depends on `@sentinel/skeleton-core` without changing it, and without changing `midnight-code-hunt/`. The order is: root workspace entry and app scaffold (pinned versions identical to `midnight-code-hunt`, a single alias to the Core's public `src/index.ts`, and the `verify` pipeline scripts); then the copied shared pieces and the copy file; then the Data_Set types, the structure-only shipped data files, the validator, and the fictional fixtures; then the three Calculators, the registry, and their property tests; then the trail helpers and the Calculator_Filter; then the step engine, the minimum-answer rule, and the option builder; then the diagram, announcement, and theme logic; then styles, shell, motifs, and shared UI; then diagrams, panels, the Live calculator, Work it step by step, and the app wiring; then the data, content, contrast, and storage tests; then a repository checkpoint and a clean-clone proof.

All decisions live in pure functions under `src/logic/`; components only render and dispatch. Tests are Vitest, jsdom, Testing Library, and fast-check (devDependencies only, at least 100 runs per property).

Test files: each correctness property gets its own test file named `<module>.<topic>.property.test.ts` next to its module, so property sub-tasks never write to the same file and can run in parallel. Each carries the tag `// Feature: dead-circuit-check, Property N: <title>`.

Every sub-task carries three bookkeeping lines: `_Requirements:_`, `_Depends on:_` (sub-task ids that must finish in an earlier wave), and `_Files:_` (paths relative to the repository root; no two sub-tasks in one wave list the same file). No test sub-task shares a wave with the code it tests.

Content rules for every task: no task writes an NEC value, heading, section number, citation, or Index word. Production data files ship with structure only. Fictional fixtures live only in `test/fixtures/` and no non-test file under `src/` imports them. No task edits anything under `packages/skeleton-core/`, `midnight-code-hunt/`, or `.kiro/steering/`. Reusable App 1 pieces are copied, never imported.

## Tasks

- [x] 1. Workspace entry and app scaffold
  - [x] 1.1 Add the app to the root workspaces
    - Edit only the root `package.json`: `workspaces` becomes `["packages/*", "midnight-code-hunt", "dead-circuit-check"]`
    - Leave the root `verify` script as `npm run verify --workspaces --if-present`; add nothing else
    - _Requirements: 1.2, 2.4_
    - _Depends on: none_
    - _Files: package.json_

  - [x] 1.2 Create `dead-circuit-check/package.json` and `.env.example`
    - Name `dead-circuit-check`, `private`, `type: module`, version `0.1.0`
    - Scripts, same as `midnight-code-hunt`: `dev` (`vite`), `build` (`vite build`), `typecheck` (`tsc -p tsconfig.json --noEmit`), `check:static` (`node scripts/check-static.mjs`), `check:bundle` (`node scripts/check-bundle.mjs`), `test` (`vitest --run`), `verify` (`npm run typecheck && npm run check:static && npm run test && npm run build && npm run check:bundle`)
    - `dependencies`: `@sentinel/skeleton-core` `0.1.0`, `react` `19.3.1`, `react-dom` `19.3.1`
    - `devDependencies`, exact-pinned and identical to `midnight-code-hunt/package.json`: `@tailwindcss/vite` 4.3.5, `@testing-library/dom` 10.4.2, `@testing-library/jest-dom` 6.9.1, `@testing-library/react` 16.3.3, `@testing-library/user-event` 14.6.9, `@types/node` 20.19.43, `@types/react` 19.3.0, `@types/react-dom` 19.3.0, `@vitejs/plugin-react` 5.2.0, `fast-check` 4.10.2, `jsdom` 27.4.0, `tailwindcss` 4.3.5, `typescript` 5.9.3, `vite` 7.3.8, `vitest` 3.2.7
    - `vitest` and `fast-check` appear in `devDependencies` only
    - Write `.env.example` containing only `VITE_MIDNIGHT_CODE_HUNT_URL=`
    - If a pinned version is not on the registry at install time, pin the nearest compatible exact version and record it in the Notes
    - _Requirements: 1.1, 1.3, 2.1, 18.4_
    - _Depends on: 1.1_
    - _Files: dead-circuit-check/package.json, dead-circuit-check/.env.example_

  - [x] 1.3 Write the build, type, and test configuration
    - `vite.config.ts`, copied from `midnight-code-hunt`: React and Tailwind plugins, `resolve.alias` mapping `@sentinel/skeleton-core` to `../packages/skeleton-core/src/index.ts`, `build.modulePreload.polyfill = false`, a `test` block (`environment: "jsdom"`, `setupFiles: ["test/support/setup.ts"]`, `include` for `src/**`, `test/**`, and `scripts/**` test files)
    - `tsconfig.json`: `strict`, `moduleResolution: "Bundler"`, `jsx: "react-jsx"`, `paths` for the Core entry, `include` of `src`, `test`, `vite.config.ts`
    - `index.html`: `<html lang="en" data-theme="dark">`, viewport meta `width=device-width, initial-scale=1` with no zoom lock, a root div
    - `src/vite-env.d.ts` declaring `ImportMetaEnv.VITE_MIDNIGHT_CODE_HUNT_URL`
    - `test/support/setup.ts` registering jest-dom matchers and Testing Library `cleanup` after each test
    - Only the two config files name the Core source path; application code imports `@sentinel/skeleton-core` only
    - _Requirements: 1.4, 2.6, 16.3, 17.10, 22.1_
    - _Depends on: 1.2_
    - _Files: dead-circuit-check/vite.config.ts, dead-circuit-check/tsconfig.json, dead-circuit-check/index.html, dead-circuit-check/src/vite-env.d.ts, dead-circuit-check/test/support/setup.ts_

  - [x] 1.4 Copy the static and bundle check scripts
    - Copy `scripts/check-static.mjs` and `scripts/check-bundle.mjs` from `midnight-code-hunt` unchanged (copy only; do not edit App 1)
    - The static check flags the four network words, deep or `test-utils` Core imports, test or fixture imports from non-test files, and `fast-check` imports from non-test files; the bundle check fails if `fast-check` appears in `dist/`
    - _Requirements: 1.8, 1.9, 1.10, 2.2, 2.3_
    - _Depends on: 1.2_
    - _Files: dead-circuit-check/scripts/check-static.mjs, dead-circuit-check/scripts/check-bundle.mjs_

  - [x] 1.5 Copy the check-script tests
    - Copy `scripts/check-static.test.ts` and `scripts/check-bundle.test.ts` from `midnight-code-hunt`, adjusted for this package; they run the scripts against temporary directories
    - Cover each network word, a deep Core import, a `test-utils` import, a fixture import from a non-test file, and a `fast-check` import from a non-test file, each failing with the offending path printed
    - _Requirements: 1.8, 1.9, 1.10_
    - _Depends on: 1.4_
    - _Files: dead-circuit-check/scripts/check-static.test.ts, dead-circuit-check/scripts/check-bundle.test.ts_

  - [x] 1.6 Write property test for Property 30
    - File `scripts/check-static.property.test.ts`: call `checkStatic` from `scripts/check-static.mjs` with generated source text written to a temporary directory and assert the reported kinds match the forbidden patterns exactly
    - **Property 30: Static check flags exactly the forbidden patterns**
    - Tag the test `// Feature: dead-circuit-check, Property 30: Static check flags exactly the forbidden patterns`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 1.4, 1.9, 1.10**
    - _Requirements: 1.4, 1.9, 1.10_
    - _Depends on: 1.4_
    - _Files: dead-circuit-check/scripts/check-static.property.test.ts_

  - [x] 1.7 Write the root verify propagation test
    - File `scripts/rootVerify.test.ts`, copied from `midnight-code-hunt/scripts/rootVerify.test.ts`: build a temp workspace whose app `verify` script exits non-zero and assert the root `npm run verify --workspaces --if-present` exits non-zero; assert a passing workspace exits zero
    - Add a test that reads the root `package.json` and asserts `workspaces` contains `dead-circuit-check`, and that the root `verify` script is unchanged
    - _Requirements: 2.4, 2.5_
    - _Depends on: 1.1, 1.2, 1.3_
    - _Files: dead-circuit-check/scripts/rootVerify.test.ts_

  - [x] 1.8 Write the Core alias smoke test
    - File `src/alias.smoke.test.ts`: import `defineCalcPlugin`, `createRegistry`, `makeTableValue`, `validateCodeTrail`, and `gradeTrail` from `@sentinel/skeleton-core` and assert each is a function, so the alias works after only `npm install`
    - _Requirements: 1.4, 2.6_
    - _Depends on: 1.3_
    - _Files: dead-circuit-check/src/alias.smoke.test.ts_

- [x] 2. Copied shared pieces and the copy file
  - [x] 2.1 Copy the switcher parser and config
    - Copy `src/logic/switcher.ts` (`parseSwitcherUrl`) and `src/config.ts` from `midnight-code-hunt`, reading `VITE_MIDNIGHT_CODE_HUNT_URL` once
    - Accept a value of 1 to 2048 characters that starts with `https://`, `http://`, or `/`; return `null` for everything else
    - _Requirements: 18.1, 18.2, 18.3_
    - _Depends on: 1.3_
    - _Files: dead-circuit-check/src/logic/switcher.ts, dead-circuit-check/src/config.ts_

  - [x] 2.2 Write property test for Property 27
    - File `src/logic/switcher.property.test.ts`: test `parseSwitcherUrl` over generated strings and non-strings
    - **Property 27: Switcher URL parsing**
    - Tag the test `// Feature: dead-circuit-check, Property 27: Switcher URL parsing`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 18.2, 18.3**
    - _Requirements: 18.2, 18.3_
    - _Depends on: 2.1_
    - _Files: dead-circuit-check/src/logic/switcher.property.test.ts_

  - [x] 2.3 Copy the test-support helpers
    - Copy from `midnight-code-hunt/test/support/`: `bannedTerms.ts`, `readingLevel.ts`, `contrast.ts`, `files.ts`; add `oklch.ts` (OKLCH to sRGB conversion and relative luminance, used by the contrast test)
    - Banned terms follow rules 3, 4, 8, and 9 of the nec-rules steering file plus gendered-term, pass-guarantee, and step-count phrase lists, as in App 1
    - _Requirements: 11.11, 16.8, 20.3, 20.9, 20.10_
    - _Depends on: 1.3_
    - _Files: dead-circuit-check/test/support/bannedTerms.ts, dead-circuit-check/test/support/readingLevel.ts, dead-circuit-check/test/support/contrast.ts, dead-circuit-check/test/support/files.ts, dead-circuit-check/test/support/oklch.ts_

  - [x] 2.4 Write tests for the test-support helpers
    - Copy `bannedTerms.test.ts` and `readingLevel.test.ts` from App 1, and add `oklch.test.ts` and `contrastSupport.test.ts` (known conversions and ratio math on made-up color pairs)
    - _Requirements: 11.11, 20.3, 20.9_
    - _Depends on: 2.3_
    - _Files: dead-circuit-check/test/support/bannedTerms.test.ts, dead-circuit-check/test/support/readingLevel.test.ts, dead-circuit-check/test/support/oklch.test.ts, dead-circuit-check/test/support/contrastSupport.test.ts_

  - [x] 2.5 Write the copy file
    - File `src/copy/strings.ts`, following App 1's one-file pattern of fixed strings, prose, and announcements, so the content scan has one place to read
    - Include: `FOOTER_DISCLAIMER` word for word with U+00AE; mode labels ("Live calculator" first, "Work it step by step" second); Stage names (Find the rule, Look up the value, Do the math, Pick the size) with no ordinal; Method labels ("Index Keyword Lookup", "Table of Contents Lookup"); the Trail_Panel heading "where this rule lives in the book"; the study-aid line (at most 120 characters, no pass promise); the production empty message "Calculators are coming." (at most 120 characters); the waiting-for-founder-data message; the "Unconfirmed trail" and "Draft" labels; status words (within the limit, over the limit); the generic Pick the size helpful lines for the smallest-passing and largest-passing directions (generic app text with no NEC content); the no-size-fits message; the choose-a-preset prompt; theme labels and the "Dark theme on." and "Light theme on." announcements; the Sentinel link text
    - Plain trade language; no step count, no mode name "Guided" or "Timed", no pass promise, no gendered terms
    - _Requirements: 5.5, 5.7, 5.8, 9.10, 10.10, 13.7, 13.14, 14.1, 14.6, 19.1, 19.2, 20.3, 20.4, 20.7, 20.8, 22.4, 23.3_
    - _Depends on: 1.3_
    - _Files: dead-circuit-check/src/copy/strings.ts_

  - [x] 2.6 Write the copy-string tests
    - File `src/copy/strings.test.ts`: `FOOTER_DISCLAIMER` equals the required text character for character; mode and Method labels equal the required text and order; the empty message and study-aid line are at most 120 characters; the Pick the size lines contain the words smallest and largest respectively and no pass promise
    - _Requirements: 5.7, 10.10, 14.1, 19.3_
    - _Depends on: 2.5_
    - _Files: dead-circuit-check/src/copy/strings.test.ts_

- [x] 3. Data layer and test fixtures
  - [x] 3.1 Write the Data_Set types
    - File `src/data/types.ts` with every type in the design's Data Models section: `Checked<T>` and `makeChecked` (throws on an empty source), `Key`, `Labeled`, `TrailSet`, `Precision`, `FieldRange`, `StageBlock`, `PresetCommon`, `DataSetCommon` (with `founder_checked`), and the box, conduit, and motor Data_Set types
    - Every table value and every rule-sourced value is a Core `TableValue`; ranks, factors, thresholds, and scope ends are `TableValue` fields with a source
    - Holds types and the one helper only; no NEC value and no example content
    - _Requirements: 4.1, 4.2, 4.12, 4.13, 4.14, 4.15, 12.1_
    - _Depends on: 1.3_
    - _Files: dead-circuit-check/src/data/types.ts_

  - [x] 3.2 Write the shipped Data_Set files with structure only
    - Files `src/data/boxFill.data.ts`, `conduitFill.data.ts`, and `motor.data.ts`: each exports a typed Data_Set with `founder_checked: false`, empty entry maps, absent `rules`, and empty presets
    - Each file holds the Calculator `calcId` and `calcLabel` and nothing else the founder must supply; include a header comment stating that the founder supplies every value and that nothing here is verified
    - No NEC value, heading, section number, citation, or Index word appears in any file; the founder fills these in later outside this plan
    - _Requirements: 4.3, 4.4, 4.6, 5.8, 12.1_
    - _Depends on: 3.1_
    - _Files: dead-circuit-check/src/data/boxFill.data.ts, dead-circuit-check/src/data/conduitFill.data.ts, dead-circuit-check/src/data/motor.data.ts_

  - [x] 3.3 Write the Data_Set validator
    - File `src/data/validateDataSet.ts`: pure `validateDataSet(ds)` returning `DataIssue[]`, each naming the Data_Set and the entry
    - Report: empty `source`, non-finite value, missing `nfpa_checked`, duplicate key, preset pointing to a missing key, tied `order` within one candidate list, a breaker rating above `breakerScopeMax`, a Round_Up_Threshold outside 0 up to below 1, and any trail that fails `validateCodeTrail` (with the Calculator id and the Core failure field)
    - Imported by tests only; no production file imports it
    - _Requirements: 4.7, 4.8, 4.9, 4.14, 4.15, 9.3, 12.4_
    - _Depends on: 3.1_
    - _Files: dead-circuit-check/src/data/validateDataSet.ts_

  - [x] 3.4 Write the fictional fixtures
    - Files `test/fixtures/fictionalBoxFill.ts`, `fictionalConduit.ts`, `fictionalMotor.ts`: one Data_Set each, built with `makeTableValue` and `makeChecked`, with obviously made-up names such as "Fixture box A", made-up numbers, and made-up sources marked fictional
    - Each file starts with the line "FICTIONAL FIXTURES. Not real NEC content."; fixtures cover an Index route for box fill and motor, no Index route for conduit, a trail with no part step, and enough entries for three wrong options per pick
    - No production file imports these files
    - _Requirements: 4.10, 4.11, 21.9_
    - _Depends on: 3.1_
    - _Files: dead-circuit-check/test/fixtures/fictionalBoxFill.ts, dead-circuit-check/test/fixtures/fictionalConduit.ts, dead-circuit-check/test/fixtures/fictionalMotor.ts_

  - [x] 3.5 Write the broken-data fixtures
    - File `test/fixtures/brokenData.ts`: copies of the fictional Data_Sets, each with exactly one defect: empty source, `NaN` value, missing `nfpa_checked`, duplicate key, dangling preset key, tied orders in one candidate list, a breaker rating above `breakerScopeMax`, a round-up threshold out of range, a pick with no wrong option, and a trail that fails `validateCodeTrail`
    - Starts with the FICTIONAL FIXTURES line; exports each defect with a label
    - _Requirements: 4.7, 4.8, 4.9, 13.17_
    - _Depends on: 3.4_
    - _Files: dead-circuit-check/test/fixtures/brokenData.ts_

- [x] 4. Calculators, registry, and calculator tests
  - [x] 4.1 Write the field helpers and result types
    - Files `src/logic/fields.ts` (`Fields`, `FieldMeta`, parse helpers that reject missing, non-finite, out-of-range, and unknown-key values) and `src/logic/calc/result.ts` (`Status`, `Candidate`, `PartResult`, `CalcResult` exactly as in the design)
    - Pure; no storage, clock, or random read
    - _Requirements: 3.1, 3.9, 3.10_
    - _Depends on: 3.1_
    - _Files: dead-circuit-check/src/logic/fields.ts, dead-circuit-check/src/logic/calc/result.ts_

  - [x] 4.2 Implement the Box_Fill_Calculator builder
    - File `src/logic/calc/boxFill.ts`: `buildBoxFill(ds)` using `defineCalcPlugin`, inputs and `FieldMeta` from the Data_Set, `calculate`, `trails` (the same set for every input, checked with `validateCodeTrail`), `invariants` (every invariant listed in Requirement 6.11), and exported `toFields` and `parseFields`
    - Four category amounts and the clamp, device, and ground rules as in the design; largest conductor decided by `rank`; candidates for the box list ordered by box `rank`
    - Reads every table value and Rule_Value from the Data_Set by key; no literal; returns an invalid result (no throw) for bad input and for an empty or draft Data_Set ("Waiting for founder data")
    - _Requirements: 3.1, 3.6, 3.7, 3.8, 3.9, 3.10, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10, 6.11, 9.1, 9.13_
    - _Depends on: 4.1, 3.1, 2.5_
    - _Files: dead-circuit-check/src/logic/calc/boxFill.ts_

  - [x] 4.3 Implement the Conduit_Fill_Calculator builder
    - File `src/logic/calc/conduitFill.ts`: `buildConduitFill(ds)` with a shared `evaluateConduit(conduitKey, counts)` used for both the result and the candidate list, `trails` with Table of Contents Lookup only, the invariants of Requirement 7.10 (no "stays over" invariant), and exported `toFields` and `parseFields`
    - Printed area column chosen by total count; no percent multiplied by any area; same-size round-up only when exactly one size is counted; mixed sizes compare summed table areas
    - Total below 1 or above the Data_Set maximum is invalid; no throw
    - _Requirements: 3.1, 3.6, 3.7, 3.8, 3.9, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 7.9, 7.10, 7.13, 9.1, 9.9, 9.13_
    - _Depends on: 4.1, 3.1, 2.5_
    - _Files: dead-circuit-check/src/logic/calc/conduitFill.ts_

  - [x] 4.4 Implement the Motor_Calculator builder
    - File `src/logic/calc/motor.ts`: `buildMotor(ds)` with table current lookup, minimum conductor ampacity and maximum breaker rating from the Data_Set factors, smallest conductor by `rank`, allowed breaker from the standard list by the `betweenSizes` rule, the invariants of Requirement 8.8, and exported `toFields` and `parseFields`
    - Conductor passes when at least the minimum; breaker passes when at most the maximum; each status depends only on its own choice
    - The optional `nameplate` input is parsed but has no path to `numbers`, `parts`, or `candidates`; no output or message depends on it
    - _Requirements: 3.1, 3.6, 3.7, 3.8, 3.9, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 8.10, 8.12, 8.13, 9.1, 9.13_
    - _Depends on: 4.1, 3.1, 2.5_
    - _Files: dead-circuit-check/src/logic/calc/motor.ts_

  - [x] 4.5 Implement the registry helpers
    - File `src/logic/registry.ts`: `eraseCalc` (the only cast, no Core change), `createCalcRegistry(entries)`, `listCalculators(registry)` that skips entries that are not Calculators, and a lookup that returns the Data_Set kept beside each Calculator id
    - Screens read Calculators only through these helpers
    - _Requirements: 3.2, 3.3, 3.4, 3.5, 3.11_
    - _Depends on: 4.1_
    - _Files: dead-circuit-check/src/logic/registry.ts_

  - [x] 4.6 Write the calculator arbitraries and the invariant runner
    - Files `test/support/arbitraries.ts` (valid, boundary, and invalid fields for each Calculator built from the fixtures; random fixture Data_Sets with random `nfpa_checked` and `founder_checked`; random calculator entry lists) and `test/support/runInvariants.ts` (app-owned runner that calls each `plugin.invariants[i].check` on `plugin.calculate` output; imports only from `@sentinel/skeleton-core`)
    - Edge cases: clamps with no conductors, zero counts, ground counts at and across the threshold, total conduit count of 1, 2, and above 2, a single size versus mixed sizes, round-up decimals just below and at the threshold, nameplate absent or present
    - _Requirements: 15.1, 15.3, 15.6, 21.9_
    - _Depends on: 3.4, 4.2, 4.3, 4.4, 4.5_
    - _Files: dead-circuit-check/test/support/arbitraries.ts, dead-circuit-check/test/support/runInvariants.ts_

  - [x] 4.7 Write tests for the arbitraries and the runner
    - File `test/support/arbitraries.test.ts`: every generated valid field set is accepted, every generated invalid one is returned as invalid, the runner reports a counterexample for a deliberately broken invariant
    - _Requirements: 15.2, 15.3_
    - _Depends on: 4.6_
    - _Files: dead-circuit-check/test/support/arbitraries.test.ts_

  - [x] 4.8 Write property test for Property 1
    - File `src/logic/calc/calc.deterministic.property.test.ts`: run each calculator twice on generated valid fields and assert deep equality
    - **Property 1: Calculators are deterministic**
    - Tag the test `// Feature: dead-circuit-check, Property 1: Calculators are deterministic`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 3.7, 6.12, 7.11, 8.9**
    - _Requirements: 3.7, 6.12, 7.11, 8.9_
    - _Depends on: 4.2, 4.3, 4.4, 4.6_
    - _Files: dead-circuit-check/src/logic/calc/calc.deterministic.property.test.ts_

  - [x] 4.9 Write property test for Property 2
    - File `src/logic/calc/calc.invalid.property.test.ts`: generate fields that are missing, non-finite, out of range, unknown-key, clamps-without-conductors, total below 1, or without a table row; assert an invalid result and no throw
    - **Property 2: Invalid input returns an invalid result and never throws**
    - Tag the test `// Feature: dead-circuit-check, Property 2: Invalid input returns an invalid result and never throws`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 3.9, 6.10, 7.3, 7.12, 8.10, 15.5**
    - _Requirements: 3.9, 6.10, 7.3, 7.12, 8.10, 15.5_
    - _Depends on: 4.2, 4.3, 4.4, 4.6_
    - _Files: dead-circuit-check/src/logic/calc/calc.invalid.property.test.ts_

  - [x] 4.10 Write property test for Property 3
    - File `src/logic/calc/boxFill.categories.property.test.ts`: compare `breakdown` and `needed` with an independent reference model built from the fixture
    - **Property 3: Box category amounts match a reference model**
    - Tag the test `// Feature: dead-circuit-check, Property 3: Box category amounts match a reference model`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 6.3, 6.4, 6.5, 6.6, 6.7, 6.11, 6.13**
    - _Requirements: 6.3, 6.4, 6.5, 6.6, 6.7, 6.11, 6.13_
    - _Depends on: 4.2, 4.6_
    - _Files: dead-circuit-check/src/logic/calc/boxFill.categories.property.test.ts_

  - [x] 4.11 Write property test for Property 4
    - File `src/logic/calc/boxFill.status.property.test.ts`: check status, monotonic need, zero need for empty input, and order insensitivity
    - **Property 4: Box status, monotonic need, and order insensitivity**
    - Tag the test `// Feature: dead-circuit-check, Property 4: Box status, monotonic need, and order insensitivity`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 6.7, 6.8, 6.9, 6.11**
    - _Requirements: 6.7, 6.8, 6.9, 6.11_
    - _Depends on: 4.2, 4.6_
    - _Files: dead-circuit-check/src/logic/calc/boxFill.status.property.test.ts_

  - [x] 4.12 Write property test for Property 5
    - File `src/logic/calc/conduitFill.columns.property.test.ts`: check total count, column choice, area sum, order insensitivity, and mixed-size status
    - **Property 5: Conduit area column and mixed-size status**
    - Tag the test `// Feature: dead-circuit-check, Property 5: Conduit area column and mixed-size status`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 7.1, 7.2, 7.4, 7.6, 7.7, 7.8, 7.10**
    - _Requirements: 7.1, 7.2, 7.4, 7.6, 7.7, 7.8, 7.10_
    - _Depends on: 4.3, 4.6_
    - _Files: dead-circuit-check/src/logic/calc/conduitFill.columns.property.test.ts_

  - [x] 4.13 Write property test for Property 6
    - File `src/logic/calc/conduitFill.roundUp.property.test.ts`: check `holdCount`, the round-up threshold, and absence of `holdCount` for mixed sizes
    - **Property 6: Same-size round-up applies only to a single size**
    - Tag the test `// Feature: dead-circuit-check, Property 6: Same-size round-up applies only to a single size`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 7.5, 7.9**
    - _Requirements: 7.5, 7.9_
    - _Depends on: 4.3, 4.6_
    - _Files: dead-circuit-check/src/logic/calc/conduitFill.roundUp.property.test.ts_

  - [x] 4.14 Write property test for Property 7
    - File `src/logic/calc/motor.outputs.property.test.ts`: check table current, both factors, smallest conductor, allowed breaker membership, and no nameplate path
    - **Property 7: Motor outputs come from table current and the Data_Set**
    - Tag the test `// Feature: dead-circuit-check, Property 7: Motor outputs come from table current and the Data_Set`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 8.2, 8.3, 8.6, 8.8, 8.13**
    - _Requirements: 8.2, 8.3, 8.6, 8.8, 8.13_
    - _Depends on: 4.4, 4.6_
    - _Files: dead-circuit-check/src/logic/calc/motor.outputs.property.test.ts_

  - [x] 4.15 Write property test for Property 9
    - File `src/logic/calc/motor.directions.property.test.ts`: check both statuses and their independence
    - **Property 9: Motor conductor and breaker are checked in opposite directions, independently**
    - Tag the test `// Feature: dead-circuit-check, Property 9: Motor conductor and breaker are checked in opposite directions, independently`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 8.4, 8.5, 8.11, 8.12**
    - _Requirements: 8.4, 8.5, 8.11, 8.12_
    - _Depends on: 4.4, 4.6_
    - _Files: dead-circuit-check/src/logic/calc/motor.directions.property.test.ts_

  - [x] 4.16 Write property test for Property 28
    - File `src/logic/calc/fields.roundtrip.property.test.ts`: for each Calculator assert `parseFields(toFields(input))` equals the input and every fixture preset resolves to its typed input
    - **Property 28: Field parsing round trip**
    - Tag the test `// Feature: dead-circuit-check, Property 28: Field parsing round trip`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 6.1, 7.1, 8.1, 12.1, 12.6**
    - _Requirements: 6.1, 7.1, 8.1, 12.1, 12.6_
    - _Depends on: 4.2, 4.3, 4.4, 4.6_
    - _Files: dead-circuit-check/src/logic/calc/fields.roundtrip.property.test.ts_

  - [x] 4.17 Write the invariant coverage test
    - File `src/logic/calc/invariants.test.ts`: run every declared invariant of every Calculator through the app-owned runner with at least 100 runs on fixture-built arbitraries; fail naming the Calculator `id` and the invariant `id` when an invariant has no arbitrary; assert the conduit Calculator declares no "stays over" invariant
    - _Requirements: 15.1, 15.2, 15.3, 15.4_
    - _Depends on: 4.2, 4.3, 4.4, 4.6_
    - _Files: dead-circuit-check/src/logic/calc/invariants.test.ts_

  - [x] 4.18 Write the registry test
    - File `src/logic/registry.test.ts`: the registry holds all three Calculators; screens read through `listCalculators`; a duplicate `id` makes registration throw and the test reports the id; a non-Calculator entry is skipped without error
    - _Requirements: 3.2, 3.3, 3.4, 3.5, 21.8_
    - _Depends on: 4.5, 4.2, 4.3, 4.4, 3.4_
    - _Files: dead-circuit-check/src/logic/registry.test.ts_

  - [x] 4.19 Write Box_Fill_Calculator example tests
    - File `src/logic/calc/boxFill.test.ts` using the fixture: clamps present with no conductor count gives an invalid result; ground count at, below, and above the fixture threshold; the largest conductor decided by rank; status at equal volume is within the limit
    - _Requirements: 6.4, 6.6, 6.9, 6.10_
    - _Depends on: 4.2, 3.4_
    - _Files: dead-circuit-check/src/logic/calc/boxFill.test.ts_

  - [x] 4.20 Write Conduit_Fill_Calculator example tests
    - File `src/logic/calc/conduitFill.test.ts` using the fixture: mixed conductor sizes; a total of 1 and of 2 accepted; a total below 1 rejected; the printed column chosen by total count; the round-up note applied only when every conductor is the same size; no Index route held
    - _Requirements: 7.2, 7.3, 7.4, 7.5, 7.6, 7.13, 21.11_
    - _Depends on: 4.3, 3.4_
    - _Files: dead-circuit-check/src/logic/calc/conduitFill.test.ts_

  - [x] 4.21 Write Motor_Calculator example tests
    - File `src/logic/calc/motor.test.ts` using the fixture: a missing table row gives an invalid result; changing only the nameplate leaves the whole result unchanged; the conductor and breaker are checked in opposite directions; every breaker output is in the Data_Set list
    - _Requirements: 8.6, 8.7, 8.10, 8.12, 8.13_
    - _Depends on: 4.4, 3.4_
    - _Files: dead-circuit-check/src/logic/calc/motor.test.ts_

- [x] 5. Trail helpers and the Calculator_Filter
  - [x] 5.1 Implement the trail helpers
    - File `src/logic/trailSets.ts`: `availableMethods`, `defaultMethod`, `METHOD_LABELS` (the two exact names), a row model (keyword first, then the steps of the selected trail in order, a part row only when the trail has a part step), `gradeKeyword` (trim and lower case, in the app), and `gradingInput` to build `gradeTrail` picks
    - No `NONE` part pick is ever offered; no step count in any label
    - _Requirements: 7.13, 9.5, 9.6, 9.8, 9.9, 9.10, 9.12, 13.3_
    - _Depends on: 3.1_
    - _Files: dead-circuit-check/src/logic/trailSets.ts_

  - [x] 5.2 Write property test for Property 10
    - File `src/logic/trailSets.validate.property.test.ts`: for each Calculator and generated valid fields, assert `trails(input)` is one set for every input, passes `validateCodeTrail`, and its own picks make `gradeTrail` return `matched: true`
    - **Property 10: Every trail validates and grades itself correct**
    - Tag the test `// Feature: dead-circuit-check, Property 10: Every trail validates and grades itself correct`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 9.1, 9.2, 9.4, 9.13**
    - _Requirements: 9.1, 9.2, 9.4, 9.13_
    - _Depends on: 5.1, 4.2, 4.3, 4.4, 4.6_
    - _Files: dead-circuit-check/src/logic/trailSets.validate.property.test.ts_

  - [x] 5.3 Write property test for Property 11
    - File `src/logic/trailSets.methods.property.test.ts`: test `availableMethods`, `defaultMethod`, and the row model over generated trail sets
    - **Property 11: Trail methods and rows**
    - Tag the test `// Feature: dead-circuit-check, Property 11: Trail methods and rows`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 7.13, 9.5, 9.6, 9.8, 9.9**
    - _Requirements: 7.13, 9.5, 9.6, 9.8, 9.9_
    - _Depends on: 5.1, 4.6_
    - _Files: dead-circuit-check/src/logic/trailSets.methods.property.test.ts_

  - [x] 5.4 Write property test for Property 12
    - File `src/logic/trailSets.keyword.property.test.ts`: test `gradeKeyword` over generated trails and text, and that it never changes the `gradeTrail` result
    - **Property 12: Keyword grading is the app's own**
    - Tag the test `// Feature: dead-circuit-check, Property 12: Keyword grading is the app's own`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 9.12, 13.3**
    - _Requirements: 9.12, 13.3_
    - _Depends on: 5.1, 4.6_
    - _Files: dead-circuit-check/src/logic/trailSets.keyword.property.test.ts_

  - [x] 5.5 Implement the Calculator_Filter
    - File `src/logic/filterCalculators.ts`, adapted from `midnight-code-hunt/src/logic/filterDrills.ts`: `getBuildMode` (read once), `checkedItems(ds)` (every `TableValue`, rule-sourced value, and `Checked<T>`), `isDraft(ds)` (true when `founder_checked` is not `true`, there is no Checked_Item, or any Checked_Item has `nfpa_checked` not `true`), and `filterCalculators(entries, mode)` returning new `FilteredEntry` values without changing the input
    - Production keeps only non-Draft entries in input order; development and test keep every entry with its `draft` flag; a Draft Calculator is shown (with the Draft badge) only in development and test builds
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_
    - _Depends on: 4.1, 3.1_
    - _Files: dead-circuit-check/src/logic/filterCalculators.ts_

  - [x] 5.6 Write property test for Property 13
    - File `src/logic/filterCalculators.draft.property.test.ts`: test `isDraft` over random fixture Data_Sets
    - **Property 13: Draft predicate counts every checked item**
    - Tag the test `// Feature: dead-circuit-check, Property 13: Draft predicate counts every checked item`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 4.2, 5.2, 5.11**
    - _Requirements: 4.2, 5.2, 5.11_
    - _Depends on: 5.5, 4.6_
    - _Files: dead-circuit-check/src/logic/filterCalculators.draft.property.test.ts_

  - [x] 5.7 Write property test for Property 14
    - File `src/logic/filterCalculators.production.property.test.ts`: test the production filter over generated entry lists
    - **Property 14: Production filter**
    - Tag the test `// Feature: dead-circuit-check, Property 14: Production filter`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 5.1, 5.3, 5.6, 5.9**
    - _Requirements: 5.1, 5.3, 5.6, 5.9_
    - _Depends on: 5.5, 4.6_
    - _Files: dead-circuit-check/src/logic/filterCalculators.production.property.test.ts_

  - [x] 5.8 Write property test for Property 15
    - File `src/logic/filterCalculators.development.property.test.ts`: test the development and test filter over generated entry lists
    - **Property 15: Development and test filter**
    - Tag the test `// Feature: dead-circuit-check, Property 15: Development and test filter`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 5.4, 5.10**
    - _Requirements: 5.4, 5.10_
    - _Depends on: 5.5, 4.6_
    - _Files: dead-circuit-check/src/logic/filterCalculators.development.property.test.ts_

  - [x] 5.9 Write Calculator_Filter example tests
    - File `src/logic/filterCalculators.test.ts`: a Calculator with every value checked but `founder_checked` not `true` is hidden in production and shown with `draft: true` in development and test; an empty Data_Set is Draft; a rule-sourced value with `nfpa_checked` false makes the Calculator Draft
    - _Requirements: 5.2, 5.3, 5.4, 21.5_
    - _Depends on: 5.5, 3.4_
    - _Files: dead-circuit-check/src/logic/filterCalculators.test.ts_

  - [x] 5.10 Write trail helper example tests
    - File `src/logic/trailSets.test.ts`: the conduit set offers Table of Contents Lookup alone; box and motor offer both with Index Keyword Lookup first; a trail with no part step has no part row and no `NONE` option; the labels equal the two required names
    - _Requirements: 7.13, 9.6, 9.8, 9.9, 9.10, 21.6_
    - _Depends on: 5.1, 3.4_
    - _Files: dead-circuit-check/src/logic/trailSets.test.ts_

- [x] 6. Step engine and answer rules
  - [x] 6.1 Implement typed-number comparison
    - File `src/logic/numberCompare.ts`: `parseTypedNumber` (plain decimal text only; no exponent, no `Infinity`, no comma), `roundTo`, `sameNumber`, as in the design; no throw on any string
    - _Requirements: 13.5, 13.6, 13.8_
    - _Depends on: 1.3_
    - _Files: dead-circuit-check/src/logic/numberCompare.ts_

  - [x] 6.2 Write the stage and option arbitraries
    - File `test/support/arbitraries.stage.ts`: candidate lists with distinct and tied orders, number-text forms (leading zeros, trailing decimal zeros, missing decimal point), bad number text, step states, option pools, theme choice sequences, and generated source text for the static check
    - _Requirements: 13.19, 13.20, 13.22_
    - _Depends on: 4.6, 6.1_
    - _Files: dead-circuit-check/test/support/arbitraries.stage.ts_

  - [x] 6.3 Write tests for the stage arbitraries
    - File `test/support/arbitraries.stage.test.ts`: generated number-text forms parse to the same number; bad text is rejected; tied-order lists contain a tie; distinct-order lists do not
    - _Requirements: 13.20_
    - _Depends on: 6.2_
    - _Files: dead-circuit-check/test/support/arbitraries.stage.test.ts_

  - [x] 6.4 Write property test for Property 24
    - File `src/logic/numberCompare.forms.property.test.ts`: test equal forms across precision 0 to 6, and that values that differ after rounding are not equal
    - **Property 24: Typed number forms compare equal**
    - Tag the test `// Feature: dead-circuit-check, Property 24: Typed number forms compare equal`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 13.5, 13.6, 13.20**
    - _Requirements: 13.5, 13.6, 13.20_
    - _Depends on: 6.1, 6.2_
    - _Files: dead-circuit-check/src/logic/numberCompare.forms.property.test.ts_

  - [x] 6.5 Write property test for Property 25
    - File `src/logic/numberCompare.reject.property.test.ts`: test empty, whitespace, non-numeric, and non-finite text, and that the reducer keeps the stage
    - **Property 25: Bad number text is rejected without throwing**
    - Tag the test `// Feature: dead-circuit-check, Property 25: Bad number text is rejected without throwing`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 13.8**
    - _Requirements: 13.8_
    - _Depends on: 6.1, 6.2, 6.11_
    - _Files: dead-circuit-check/src/logic/numberCompare.reject.property.test.ts_

  - [x] 6.6 Implement the minimum-answer rule
    - File `src/logic/minimumAnswer.ts`: `minimumAnswer(cands, direction)` and `judgeSize(cands, direction, pickKey)` returning `minimum`, `fitsNotMinimum`, or `wrong`, as in the design; order comes from data; ties resolve to the first entry in Data_Set key order; no size literal
    - _Requirements: 23.1, 23.2, 23.3, 23.4, 23.5_
    - _Depends on: 4.1_
    - _Files: dead-circuit-check/src/logic/minimumAnswer.ts_

  - [x] 6.7 Implement the option builder
    - File `src/logic/options.ts`: `buildPools`, `buildOptions`, `WRONG_OPTION_CAP` (three), deterministic order from a seed hash (no random read), pools drawn only from Data_Sets and founder `extraOptions`, the Pick the size interleave of fits-but-not-minimum and over-limit entries, and a `short` flag when no wrong option exists
    - _Requirements: 13.16, 13.17, 13.22_
    - _Depends on: 4.1, 3.1, 5.1, 6.6_
    - _Files: dead-circuit-check/src/logic/options.ts_

  - [x] 6.8 Write property test for Property 26
    - File `src/logic/options.property.test.ts`: test pools, the cap, uniqueness, the correct pick appearing once, determinism, and the mixed kinds for Pick the size
    - **Property 26: Wrong options come from founder data, are capped at three, and are deterministic**
    - Tag the test `// Feature: dead-circuit-check, Property 26: Wrong options come from founder data, are capped at three, and are deterministic`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 13.16, 13.21, 13.22**
    - _Requirements: 13.16, 13.21, 13.22_
    - _Depends on: 6.7, 6.2, 4.6_
    - _Files: dead-circuit-check/src/logic/options.property.test.ts_

  - [x] 6.9 Extend the Data_Set validator with the short-pick check
    - Edit `src/data/validateDataSet.ts`: report each stage pick for which `buildOptions` returns `short: true`, naming the Calculator `id` and the Stage
    - _Requirements: 13.17_
    - _Depends on: 3.3, 6.7_
    - _Files: dead-circuit-check/src/data/validateDataSet.ts_

  - [x] 6.10 Write property test for Property 16
    - File `src/data/validateDataSet.property.test.ts`: inject one defect from `brokenData.ts` or generated at a time and assert `validateDataSet` reports it naming the Data_Set and entry; the unmodified fixture reports none
    - **Property 16: Data validator reports every injected defect**
    - Tag the test `// Feature: dead-circuit-check, Property 16: Data validator reports every injected defect`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 4.7, 4.8, 4.9, 4.14, 4.15, 9.3, 12.4, 13.17**
    - _Requirements: 4.7, 4.8, 4.9, 4.14, 4.15, 9.3, 12.4, 13.17_
    - _Depends on: 6.9, 3.4, 3.5, 4.6_
    - _Files: dead-circuit-check/src/data/validateDataSet.property.test.ts_

  - [x] 6.11 Implement the stage engine
    - File `src/logic/stageEngine.ts`: `STAGE_ORDER`, `STAGE_NAMES` (no ordinal), `StepState`, `StepEvent`, `Feedback`, `checkPick`, and `stepReducer` as in the design
    - Find the rule: keyword graded in the app, other picks with `gradeTrail`; Look up the value: pick equals the used key from `calculate`; Do the math: typed number compared at the Data_Set precision; Pick the size: `judgeSize` advances only on `minimum`, a fitting non-minimum pick keeps the Stage and sets the helpful-line feedback, a wrong pick keeps the Stage
    - No timer, clock, or storage; `leave` drops unaccepted picks; Why_Sentence is read from the Preset only when present
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.8, 13.9, 13.10, 13.11, 13.12, 13.13, 13.18, 23.2, 23.3, 23.4, 23.6_
    - _Depends on: 4.1, 5.1, 6.1, 6.6, 6.7, 2.5, 3.1_
    - _Files: dead-circuit-check/src/logic/stageEngine.ts_

  - [x] 6.12 Write property test for Property 20
    - File `src/logic/stageEngine.firstStages.property.test.ts`: test the first three stages accept the calculator's own answers and reject anything else
    - **Property 20: Stage checker accepts the calculator's answers for the first three stages**
    - Tag the test `// Feature: dead-circuit-check, Property 20: Stage checker accepts the calculator's answers for the first three stages`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 13.3, 13.4, 13.5, 13.19**
    - _Requirements: 13.3, 13.4, 13.5, 13.19_
    - _Depends on: 6.11, 6.2, 4.6_
    - _Files: dead-circuit-check/src/logic/stageEngine.firstStages.property.test.ts_

  - [x] 6.13 Write property test for Property 21
    - File `src/logic/stageEngine.pickSize.property.test.ts`: test `judgeSize` and the reducer behavior for minimum, fits-but-not-minimum, and wrong picks, for both directions
    - **Property 21: Minimum-answer rule in Pick the size**
    - Tag the test `// Feature: dead-circuit-check, Property 21: Minimum-answer rule in Pick the size`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 13.9, 13.10, 23.1, 23.2, 23.3, 23.4, 23.5, 23.8**
    - _Requirements: 13.9, 13.10, 23.1, 23.2, 23.3, 23.4, 23.5, 23.8_
    - _Depends on: 6.11, 6.6, 6.2_
    - _Files: dead-circuit-check/src/logic/stageEngine.pickSize.property.test.ts_

  - [x] 6.14 Write property test for Property 23
    - File `src/logic/stageEngine.reducer.property.test.ts`: test the reducer keeps state on wrong or rejected picks, advances on a correct final pick, and drops unaccepted picks on `leave`
    - **Property 23: Reducer keeps state on a wrong pick and advances on a correct one**
    - Tag the test `// Feature: dead-circuit-check, Property 23: Reducer keeps state on a wrong pick and advances on a correct one`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 13.2, 13.10, 13.11, 13.18**
    - _Requirements: 13.2, 13.10, 13.11, 13.18_
    - _Depends on: 6.11, 6.2, 4.6_
    - _Files: dead-circuit-check/src/logic/stageEngine.reducer.property.test.ts_

  - [x] 6.15 Implement the Live size marks
    - File `src/logic/liveView.ts`: `sizeMarks(result)` returns each candidate's own `status` from `calculate`, applying no minimum rule; the Live calculator reads sizes only through it
    - _Requirements: 23.7, 23.9_
    - _Depends on: 4.1, 6.6_
    - _Files: dead-circuit-check/src/logic/liveView.ts_

  - [x] 6.16 Write property test for Property 22
    - File `src/logic/liveView.consistency.property.test.ts`: assert the Live status of each size equals the `calculate` candidate status, whether or not that size is the minimum, and the step engine judges from the same candidate list
    - **Property 22: Live calculator marks every fitting size**
    - Tag the test `// Feature: dead-circuit-check, Property 22: Live calculator marks every fitting size`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 23.7, 23.9**
    - _Requirements: 23.7, 23.9_
    - _Depends on: 6.15, 6.11, 6.2, 4.6_
    - _Files: dead-circuit-check/src/logic/liveView.consistency.property.test.ts_

  - [x] 6.17 Write stage engine example tests
    - File `src/logic/stageEngine.test.ts` using the fixtures: a Why_Sentence is returned only when the Preset has one; no state field or output holds a time or best time; "35", "35.0", and "35.00" are accepted alike; the helpful line differs for the smallest and largest directions; at most three wrong options; the Stage names carry no number
    - _Requirements: 13.5, 13.6, 13.12, 13.13, 13.14, 13.16, 21.4, 21.12, 23.3_
    - _Depends on: 6.11, 3.4_
    - _Files: dead-circuit-check/src/logic/stageEngine.test.ts_

- [x] 7. Diagram, announcement, and theme logic
  - [x] 7.1 Implement the diagram view models
    - File `src/logic/diagramModel.ts`: `toDiagramVM(result, view)`, `fillShareOf` (capped at 1, capacity at or below 0 returns 1), and `motorNotes` that returns whether the Nameplate panel shows (only when a nameplate value is entered) and the Standing_Note and Breaker_Explanation_Line view data (always)
    - A part is `over` exactly when its `PartResult.status` is `over`; over parts carry the hatch marker and text with the word over, within parts carry the check marker; the description holds the Calculator label, key numbers, and each part's state text; the nameplate value never enters `DiagramVM`
    - _Requirements: 11.1, 11.4, 11.5, 11.6, 11.7, 11.8, 11.9, 11.10, 11.12, 11.15, 11.17, 11.18_
    - _Depends on: 4.1, 2.5, 3.1_
    - _Files: dead-circuit-check/src/logic/diagramModel.ts_

  - [x] 7.2 Write property test for Property 17
    - File `src/logic/diagramModel.state.property.test.ts`: test the red state and markers per part for all three Calculators
    - **Property 17: Diagram red state follows the status, per part**
    - Tag the test `// Feature: dead-circuit-check, Property 17: Diagram red state follows the status, per part`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 11.4, 11.5, 11.6, 11.7, 11.10, 11.15**
    - _Requirements: 11.4, 11.5, 11.6, 11.7, 11.10, 11.15_
    - _Depends on: 7.1, 4.6_
    - _Files: dead-circuit-check/src/logic/diagramModel.state.property.test.ts_

  - [x] 7.3 Write property test for Property 18
    - File `src/logic/diagramModel.share.property.test.ts`: test `fillShareOf` and the description contents
    - **Property 18: Fill share is capped and proportional, and the description is complete**
    - Tag the test `// Feature: dead-circuit-check, Property 18: Fill share is capped and proportional, and the description is complete`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 11.1, 11.12**
    - _Requirements: 11.1, 11.12_
    - _Depends on: 7.1, 4.6_
    - _Files: dead-circuit-check/src/logic/diagramModel.share.property.test.ts_

  - [x] 7.4 Write property test for Property 8
    - File `src/logic/diagramModel.nameplate.property.test.ts`: test that two nameplate values give deeply equal `CalcResult` and `DiagramVM`, that the panel shows only when a nameplate is entered, and that the notes view data is the same with or without it
    - **Property 8: Nameplate changes nothing but the nameplate panel**
    - Tag the test `// Feature: dead-circuit-check, Property 8: Nameplate changes nothing but the nameplate panel`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 8.6, 8.7, 8.8, 11.8, 11.9, 11.17, 11.18**
    - _Requirements: 8.6, 8.7, 8.8, 11.8, 11.9, 11.17, 11.18_
    - _Depends on: 7.1, 4.4, 4.6_
    - _Files: dead-circuit-check/src/logic/diagramModel.nameplate.property.test.ts_

  - [x] 7.5 Implement the announcement rule
    - File `src/logic/announce.ts`: `announcement(prev, next)` returns `null` on first render and when no part changes between within and over, otherwise one sentence naming the changed part
    - _Requirements: 11.13_
    - _Depends on: 2.5_
    - _Files: dead-circuit-check/src/logic/announce.ts_

  - [x] 7.6 Write property test for Property 19
    - File `src/logic/announce.property.test.ts`: test `announcement` over generated part-state lists
    - **Property 19: Announcements only on a state change**
    - Tag the test `// Feature: dead-circuit-check, Property 19: Announcements only on a state change`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 11.13**
    - _Requirements: 11.13_
    - _Depends on: 7.5_
    - _Files: dead-circuit-check/src/logic/announce.property.test.ts_

  - [x] 7.7 Implement the theme rule
    - File `src/logic/theme.ts`: `ThemeId`, `INITIAL_THEME` (dark), `THEME_ORDER`, `themeReducer`, `nextThemeOnArrow` (wraps), `applyTheme` (sets `data-theme`); no storage, no `matchMedia` read
    - _Requirements: 22.1, 22.2, 22.3, 22.6_
    - _Depends on: 2.5_
    - _Files: dead-circuit-check/src/logic/theme.ts_

  - [x] 7.8 Write property test for Property 29
    - File `src/logic/theme.property.test.ts`: test that the resulting theme equals the last choice (dark for an empty sequence), arrow keys wrap over two choices, and a generated app-state object holding mode, Calculator, inputs, Preset, and Stage is unchanged by every choice
    - **Property 29: Theme state**
    - Tag the test `// Feature: dead-circuit-check, Property 29: Theme state`; use `fast-check` with at least 100 runs, fixture-built arbitraries only
    - **Validates: Requirements 22.1, 22.2, 22.3, 22.5**
    - _Requirements: 22.1, 22.2, 22.3, 22.5_
    - _Depends on: 7.7, 6.2_
    - _Files: dead-circuit-check/src/logic/theme.property.test.ts_

  - [x] 7.9 Write diagram model example tests
    - File `src/logic/diagramModel.test.ts`: overflow text for an over-limit box, capacity at or below 0, the motor parts turning over independently, and the Standing_Note data present with and without a nameplate
    - _Requirements: 11.1, 11.6, 11.7, 11.8, 11.17, 11.18_
    - _Depends on: 7.1, 3.4, 4.4_
    - _Files: dead-circuit-check/src/logic/diagramModel.test.ts_

- [x] 8. Checkpoint — pure logic
  - Run `npm run typecheck` and `npm run test` in `dead-circuit-check`; ensure all tests pass, ask the user if questions arise.

- [x] 9. Theme, shell, Halloween motifs, and shared UI
  - [x] 9.1 Write the theme tokens and base styles
    - Files `src/styles/theme.css` and `src/styles/index.css`, adapted from App 1: every color value in one place as Tailwind theme tokens, dark values on `:root, [data-theme="dark"]` and light values on `[data-theme="light"]`, including a Red_Token for each theme that differs from the primary by hue, and the over-tint, ok, and motif tokens from the design's proposed table
    - Token values are proposals the founder checks against brand values; the contrast test is the authority and the tokens change if it disagrees
    - Include the `prefers-reduced-motion` block, the focus ring (at least 2 px, 3:1), the over-limit hatch classes, and no external font or image
    - _Requirements: 11.11, 11.16, 16.4, 16.5, 16.7, 16.8, 16.10, 22.7, 22.8_
    - _Depends on: 1.3_
    - _Files: dead-circuit-check/src/styles/theme.css, dead-circuit-check/src/styles/index.css_

  - [x] 9.2 Copy layout constants and the announcer provider
    - Files `src/ui/layout.ts` (44 px targets, 8 px gaps, reflow classes) and `src/ui/providers.tsx` (`AnnouncerContext`), copied from App 1
    - _Requirements: 16.1, 16.2, 17.8_
    - _Depends on: 1.3_
    - _Files: dead-circuit-check/src/ui/layout.ts, dead-circuit-check/src/ui/providers.tsx_

  - [x] 9.3 Write the Halloween motifs
    - Files `src/ui/motifs/Pumpkin.tsx`, `Bat.tsx`, `Cobweb.tsx`, `Moon.tsx`: inline SVG, `aria-hidden`, `pointer-events: none`, behind content, colors by token only, never red or the primary yellow; animation only when reduced motion is not requested
    - _Requirements: 16.5, 16.6, 16.9, 16.7_
    - _Depends on: 9.1_
    - _Files: dead-circuit-check/src/ui/motifs/Pumpkin.tsx, dead-circuit-check/src/ui/motifs/Bat.tsx, dead-circuit-check/src/ui/motifs/Cobweb.tsx, dead-circuit-check/src/ui/motifs/Moon.tsx_

  - [x] 9.4 Write the shared radio choice
    - File `src/ui/RadioChoice.tsx`, adapted from App 1's `MethodSelector.tsx`: `role="radiogroup"` with a visible label, `role="radio"` choices, `aria-checked`, roving tab stop, arrow keys move and select with wrap, Space or Enter selects, a check mark as the non-color selected state, at least 44 by 44 px per choice
    - _Requirements: 14.2, 17.1, 17.4, 22.2, 22.3_
    - _Depends on: 9.2, 2.5_
    - _Files: dead-circuit-check/src/ui/RadioChoice.tsx_

  - [x] 9.5 Write RadioChoice tests
    - File `src/ui/RadioChoice.test.tsx`: exactly one selected, arrow wrap at both ends, Space and Enter, the non-color indicator, the roving tab stop
    - _Requirements: 14.2, 17.4_
    - _Depends on: 9.4_
    - _Files: dead-circuit-check/src/ui/RadioChoice.test.tsx_

  - [x] 9.6 Write the theme provider and theme changer
    - Files `src/ui/ThemeProvider.tsx` (starts with `INITIAL_THEME`, applies the theme with `applyTheme` in a layout effect, never reads `matchMedia`, storage, or cookies) and `src/ui/ThemeChanger.tsx` (a `RadioChoice` labeled "Theme" with Dark and Light; announces "Dark theme on." or "Light theme on."; choosing the selected theme does nothing and announces nothing)
    - _Requirements: 22.1, 22.2, 22.3, 22.4, 22.5, 22.6_
    - _Depends on: 7.7, 9.4, 9.2, 2.5_
    - _Files: dead-circuit-check/src/ui/ThemeProvider.tsx, dead-circuit-check/src/ui/ThemeChanger.tsx_

  - [x] 9.7 Write Theme_Changer tests
    - File `src/ui/ThemeChanger.test.tsx`: dark on load whatever the system color setting (mock `matchMedia` both ways); `document.documentElement.dataset.theme` switches on choice; keyboard operation with wrap; the polite announcement; spies show no `Storage.prototype.setItem` call and no cookie write; calculator state held by a sibling component is unchanged after a change
    - _Requirements: 21.13, 22.1, 22.2, 22.3, 22.4, 22.5, 22.6_
    - _Depends on: 9.6_
    - _Files: dead-circuit-check/src/ui/ThemeChanger.test.tsx_

  - [x] 9.8 Copy the footer and switcher link components
    - Files `src/ui/Footer.tsx` (renders `FOOTER_DISCLAIMER`) and `src/ui/SwitcherLink.tsx` (visible text "Midnight Code Hunt", renders nothing when `parseSwitcherUrl` returns `null`), copied from App 1 and adapted
    - _Requirements: 18.2, 18.3, 19.1, 19.2_
    - _Depends on: 2.1, 2.5, 9.2_
    - _Files: dead-circuit-check/src/ui/Footer.tsx, dead-circuit-check/src/ui/SwitcherLink.tsx_

  - [x] 9.9 Write footer and switcher link tests
    - Files `src/ui/Footer.test.tsx` and `src/ui/SwitcherLink.test.tsx`, copied from App 1 and adapted: footer text character for character; switcher link set, unset, whitespace, too long, and bad scheme values
    - _Requirements: 18.2, 18.3, 19.3, 21.7_
    - _Depends on: 9.8_
    - _Files: dead-circuit-check/src/ui/Footer.test.tsx, dead-circuit-check/src/ui/SwitcherLink.test.tsx_

  - [x] 9.10 Write the shell
    - File `src/ui/Shell.tsx`, adapted from App 1: exactly one `<h1>`, header with motifs, mode area, the theme changer before the switcher link in tab order, `<main>`, footer, and exactly one polite live region rendered on first mount
    - _Requirements: 16.5, 17.2, 17.8, 17.10_
    - _Depends on: 9.3, 9.6, 9.8, 9.2_
    - _Files: dead-circuit-check/src/ui/Shell.tsx_

  - [x] 9.11 Write shell tests
    - File `src/ui/Shell.test.tsx`: one `<h1>`, one polite live region on first mount, motifs hidden from assistive technology and not intercepting taps, tab order places the theme changer before the switcher link
    - _Requirements: 16.9, 17.2, 17.8, 17.10_
    - _Depends on: 9.10_
    - _Files: dead-circuit-check/src/ui/Shell.test.tsx_

- [x] 10. Diagrams, trail panel, and motor panels
  - [x] 10.1 Write the shared hatch pattern
    - File `src/ui/diagrams/Hatch.tsx`: the SVG `<pattern>` drawn from token classes, so one markup serves both themes
    - _Requirements: 11.10, 11.14_
    - _Depends on: 9.1_
    - _Files: dead-circuit-check/src/ui/diagrams/Hatch.tsx_

  - [x] 10.2 Write the box diagram
    - File `src/ui/diagrams/BoxDiagram.tsx`: inline SVG with `role="img"`, `<title>`, `<desc>`; fill by `fillShare`; four labeled category bands; overflow shown outside the outline; over-limit state drawn with the Red_Token class, heavier dashed outline, hatch, icon, and words
    - _Requirements: 11.1, 11.4, 11.5, 11.10, 11.12, 11.14_
    - _Depends on: 7.1, 10.1_
    - _Files: dead-circuit-check/src/ui/diagrams/BoxDiagram.tsx_

  - [x] 10.3 Write the conduit diagram
    - File `src/ui/diagrams/ConduitDiagram.tsx`: a conduit cross-section with one circle per conductor sized by relative table area and a dashed ring marking the allowed fill area; same over-limit markers and accessible text
    - _Requirements: 11.2, 11.4, 11.5, 11.10, 11.12, 11.14_
    - _Depends on: 7.1, 10.1_
    - _Files: dead-circuit-check/src/ui/diagrams/ConduitDiagram.tsx_

  - [x] 10.4 Write the motor diagram
    - File `src/ui/diagrams/MotorDiagram.tsx`: three blocks (motor, conductors, breaker); the conductors and breaker blocks are each labeled as sized from table current and carry their own state, text, and markers; the nameplate value is never a prop
    - _Requirements: 11.3, 11.6, 11.7, 11.9, 11.10, 11.12, 11.14_
    - _Depends on: 7.1, 10.1_
    - _Files: dead-circuit-check/src/ui/diagrams/MotorDiagram.tsx_

  - [x] 10.5 Write BoxDiagram tests
    - File `src/ui/diagrams/BoxDiagram.test.tsx` using fixture results: red classes and text label when over, none when within, the hatch and icon present in both themes, the accessible description, no external image request
    - _Requirements: 11.1, 11.4, 11.5, 11.10, 11.12, 11.14, 21.2_
    - _Depends on: 10.2, 3.4, 4.2_
    - _Files: dead-circuit-check/src/ui/diagrams/BoxDiagram.test.tsx_

  - [x] 10.6 Write ConduitDiagram tests
    - File `src/ui/diagrams/ConduitDiagram.test.tsx` using fixture results: one circle per conductor, the fill-limit mark, red state and words when over, accessible description
    - _Requirements: 11.2, 11.4, 11.5, 11.12, 21.2_
    - _Depends on: 10.3, 3.4, 4.3_
    - _Files: dead-circuit-check/src/ui/diagrams/ConduitDiagram.test.tsx_

  - [x] 10.7 Write MotorDiagram tests
    - File `src/ui/diagrams/MotorDiagram.test.tsx` using fixture results: the conductors block and breaker block turn red independently, each with its own words, and the nameplate value never appears in the diagram
    - _Requirements: 11.3, 11.6, 11.7, 11.9, 21.2, 21.3_
    - _Depends on: 10.4, 3.4, 4.4_
    - _Files: dead-circuit-check/src/ui/diagrams/MotorDiagram.test.tsx_

  - [x] 10.8 Write the trail panel
    - File `src/ui/TrailPanel.tsx`: heading "where this rule lives in the book"; the Method choice (both Methods when an Index route exists, Index Keyword Lookup first and selected; Table of Contents Lookup alone otherwise); keyword first, then only the steps of the selected trail with level name and value; no part row without a part step; the hint and citation from the Data_Set; an "Unconfirmed trail" label for a Draft Calculator in development and test builds
    - _Requirements: 9.5, 9.6, 9.7, 9.8, 9.9, 9.10, 9.11_
    - _Depends on: 5.1, 9.4, 2.5, 3.1_
    - _Files: dead-circuit-check/src/ui/TrailPanel.tsx_

  - [x] 10.9 Write trail panel tests
    - File `src/ui/TrailPanel.test.tsx` using fixtures: both Methods with Index Keyword Lookup first and selected for box and motor; Table of Contents Lookup alone for conduit; no part row without a part step; the unconfirmed label only when Draft in a non-production build; no NEC quotation shown
    - _Requirements: 9.5, 9.6, 9.8, 9.9, 9.11, 21.6_
    - _Depends on: 10.8, 3.4_
    - _Files: dead-circuit-check/src/ui/TrailPanel.test.tsx_

  - [x] 10.10 Write the nameplate panel and motor notes
    - Files `src/ui/NameplatePanel.tsx` (table current and nameplate current side by side, no warning, no red, no status) and `src/ui/MotorNotes.tsx` (Standing_Note and Breaker_Explanation_Line with citations, from the Data_Set, always shown)
    - _Requirements: 8.7, 11.8, 11.9, 11.17, 11.18_
    - _Depends on: 7.1, 2.5_
    - _Files: dead-circuit-check/src/ui/NameplatePanel.tsx, dead-circuit-check/src/ui/MotorNotes.tsx_

  - [x] 10.11 Write nameplate panel and motor notes tests
    - File `src/ui/NameplatePanel.test.tsx` using the motor fixture: notes show with and without a nameplate; the side-by-side panel shows only when a nameplate is typed; no warning text, red class, or status role in the panel
    - _Requirements: 11.8, 11.9, 11.17, 11.18, 21.3_
    - _Depends on: 10.10, 3.4_
    - _Files: dead-circuit-check/src/ui/NameplatePanel.test.tsx_

- [x] 11. Live calculator screen
  - [x] 11.1 Write the input form and preset buttons
    - Files `src/ui/InputForm.tsx` (one control per input descriptor from `FieldMeta`, visible label, unit text, error message tied to its input with `aria-describedby`) and `src/ui/PresetButtons.tsx` (a button per Preset with a visible label, a non-color active mark that clears when any input changes, no button for a Preset that points to a missing entry)
    - _Requirements: 3.10, 10.3, 10.7, 12.2, 12.3, 12.4, 17.12_
    - _Depends on: 4.1, 9.2, 9.4, 2.5, 3.1_
    - _Files: dead-circuit-check/src/ui/InputForm.tsx, dead-circuit-check/src/ui/PresetButtons.tsx_

  - [x] 11.2 Write the calculator picker and mode control
    - Files `src/ui/CalculatorPicker.tsx` (lists the Calculators the filter returns, in registry order, with the Draft badge in development and test builds) and `src/ui/ModeControl.tsx` (a `RadioChoice`: "Live calculator" first, "Work it step by step" second; no "Guided" or "Timed" names)
    - _Requirements: 5.5, 5.6, 10.2, 14.1, 14.2, 14.6_
    - _Depends on: 9.4, 2.5_
    - _Files: dead-circuit-check/src/ui/CalculatorPicker.tsx, dead-circuit-check/src/ui/ModeControl.tsx_

  - [x] 11.3 Write the Live calculator screen
    - File `src/ui/LiveCalculator.tsx`: inputs, Presets, the Diagram, the result, the Status_Label, the Trail panel, the Sentinel link next to the result, and the study-aid line on one screen; reads Calculators from the registry only; recomputes in the same event turn as an input change; fills every input on a Preset; shows an invalid-input message next to the input and no stale result; marks each size with `sizeMarks` and applies no minimum rule
    - Motor view also shows the motor notes always and the nameplate panel only when a nameplate is typed; announces within and over changes with `announcement` through the shared live region; saves nothing to any store; states no pass promise
    - _Requirements: 5.7, 5.8, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 10.9, 10.10, 10.11, 11.13, 18.5, 18.6, 23.7_
    - _Depends on: 11.1, 11.2, 10.2, 10.3, 10.4, 10.8, 10.10, 6.15, 7.1, 7.5, 5.5, 4.5, 9.2, 2.5_
    - _Files: dead-circuit-check/src/ui/LiveCalculator.tsx_

  - [x] 11.4 Write input form and preset button tests
    - Files `src/ui/InputForm.test.tsx` and `src/ui/PresetButtons.test.tsx` using fixtures: labels and error association, the active mark appears and clears, a Preset with a dangling key renders no button
    - _Requirements: 10.3, 10.7, 12.2, 12.3, 12.4, 17.12_
    - _Depends on: 11.1, 3.4, 4.2_
    - _Files: dead-circuit-check/src/ui/InputForm.test.tsx, dead-circuit-check/src/ui/PresetButtons.test.tsx_

  - [x] 11.5 Write mode control and calculator picker tests
    - Files `src/ui/ModeControl.test.tsx` and `src/ui/CalculatorPicker.test.tsx`: mode order and arrow wrap, no "Guided" or "Timed" text, the picker lists filtered Calculators in registry order with the Draft badge only in non-production builds
    - _Requirements: 5.5, 5.6, 14.1, 14.2, 14.6_
    - _Depends on: 11.2, 3.4_
    - _Files: dead-circuit-check/src/ui/ModeControl.test.tsx, dead-circuit-check/src/ui/CalculatorPicker.test.tsx_

  - [x] 11.6 Write Live calculator component tests
    - File `src/ui/LiveCalculator.test.tsx` using fixtures: input change updates the result, Preset fills every input, the over-limit label in words, the Sentinel link href and visibility, the Trail panel, the study-aid line, no `localStorage` write, an invalid input shows its message and hides the stale result
    - _Requirements: 10.1, 10.4, 10.5, 10.6, 10.7, 10.9, 10.10, 10.11, 18.5, 18.6, 21.1_
    - _Depends on: 11.3, 3.4_
    - _Files: dead-circuit-check/src/ui/LiveCalculator.test.tsx_

  - [x] 11.7 Write Live-versus-step consistency component test
    - File `src/ui/LiveCalculator.sizes.test.tsx`: every size that fits is marked within the limit, including sizes that are not the smallest; the Live status of each size equals the `calculate` status for it; no minimum-answer text appears
    - _Requirements: 21.12, 23.7, 23.9_
    - _Depends on: 11.3, 3.4_
    - _Files: dead-circuit-check/src/ui/LiveCalculator.sizes.test.tsx_

  - [x] 11.8 Write Live motor view tests
    - File `src/ui/LiveCalculator.motor.test.tsx`: Standing_Note and Breaker_Explanation_Line show with no nameplate and with one; the side-by-side panel shows only after a nameplate is typed; a too-small conductor and a too-large breaker each turn their own block red with their own words
    - _Requirements: 11.6, 11.7, 11.8, 11.17, 11.18, 21.3_
    - _Depends on: 11.3, 3.4_
    - _Files: dead-circuit-check/src/ui/LiveCalculator.motor.test.tsx_

  - [x] 11.9 Write Live conduit view tests
    - File `src/ui/LiveCalculator.conduit.test.tsx`: mixed sizes, a total of 1 and 2 accepted, a total below 1 shows the invalid message, only Table of Contents Lookup in the Trail panel
    - _Requirements: 7.2, 7.3, 7.13, 21.11_
    - _Depends on: 11.3, 3.4_
    - _Files: dead-circuit-check/src/ui/LiveCalculator.conduit.test.tsx_

  - [x] 11.10 Write Live announcement tests
    - File `src/ui/LiveCalculator.announce.test.tsx`: no announcement on first render; one announcement when the result moves between within and over; none when the state stays the same; exactly one live region on the screen
    - _Requirements: 11.13, 17.8_
    - _Depends on: 11.3, 3.4_
    - _Files: dead-circuit-check/src/ui/LiveCalculator.announce.test.tsx_

- [x] 12. Work it step by step screens
  - [x] 12.1 Write the Stage content component
    - File `src/ui/StepStage.tsx`: the heading of the open Stage (focus moves to it within 100 ms), options from `buildOptions` as buttons, a number input with the precision words tied to it for assistive technology in Do the math, the verdict text in the live region, the helpful line for a fitting non-minimum size, Stage progress shown by name and a non-color marker, and no timer
    - _Requirements: 13.1, 13.7, 13.10, 13.11, 13.14, 17.5, 17.7, 17.13, 23.3, 23.6_
    - _Depends on: 6.11, 6.7, 2.5, 9.4_
    - _Files: dead-circuit-check/src/ui/StepStage.tsx_

  - [x] 12.2 Write the step end screen
    - File `src/ui/StepEndScreen.tsx`: the full path with each Why_Sentence that exists, the answer, the citation, the hint, the Sentinel link, and a button back to the Live calculator with the same Preset; focus moves to its heading within 100 ms
    - _Requirements: 13.15, 17.6, 18.5_
    - _Depends on: 6.11, 2.5, 10.8_
    - _Files: dead-circuit-check/src/ui/StepEndScreen.tsx_

  - [x] 12.3 Write the Work it step by step screen
    - File `src/ui/StepByStep.tsx`: runs one Preset through the Stages with `stepReducer`; draws the Diagram so each part fills as its Stage is accepted; shows a Why_Sentence only when present; lets the user leave to the Live calculator at any Stage and drops unaccepted picks; accepts only a Preset as the problem; no best time and no storage
    - _Requirements: 12.6, 13.1, 13.2, 13.11, 13.12, 13.13, 13.15, 13.18_
    - _Depends on: 12.1, 12.2, 10.2, 10.3, 10.4, 7.1, 9.2, 6.11_
    - _Files: dead-circuit-check/src/ui/StepByStep.tsx_

  - [x] 12.4 Write Work it step by step component tests
    - File `src/ui/StepByStep.test.tsx` using fixtures: each Stage accepts the correct pick and rejects a wrong one with another try; "35", "35.0", and "35.00" accepted alike; the precision shown in words; the Diagram fills as Stages are accepted; a Why_Sentence only when present; wrong options come only from founder data and number at most three
    - _Requirements: 13.3, 13.4, 13.5, 13.6, 13.7, 13.10, 13.11, 13.12, 13.16, 21.4_
    - _Depends on: 12.3, 3.4_
    - _Files: dead-circuit-check/src/ui/StepByStep.test.tsx_

  - [x] 12.5 Write Pick the size component tests
    - File `src/ui/StepByStep.pickSize.test.tsx`: the smallest passing size is accepted and the Stage advances; a size that fits but is not the smallest shows the helpful line, announces it, and does not advance; a size that does not fit shows the wrong message; the breaker uses the largest-passing direction
    - _Requirements: 13.9, 23.1, 23.2, 23.3, 23.4, 23.6, 21.12_
    - _Depends on: 12.3, 3.4_
    - _Files: dead-circuit-check/src/ui/StepByStep.pickSize.test.tsx_

  - [x] 12.6 Write step focus, announcement, and no-timer tests
    - File `src/ui/StepByStep.focus.test.tsx`: focus moves to the new Stage heading and the end heading; the verdict reaches the live region within 1 second; no timer, countdown, or best-time text or storage write; leaving drops unaccepted picks; no Stage number or progress count text
    - _Requirements: 13.13, 13.14, 13.18, 17.5, 17.6, 17.7, 21.4_
    - _Depends on: 12.3, 3.4_
    - _Files: dead-circuit-check/src/ui/StepByStep.focus.test.tsx_

  - [x] 12.7 Write the end screen tests
    - File `src/ui/StepEndScreen.test.tsx`: shows the path with Why_Sentences that exist, the answer, the citation, the hint, the Sentinel link, and a button that returns to the Live calculator with the same Preset
    - _Requirements: 13.15, 18.5, 21.4_
    - _Depends on: 12.2, 3.4, 6.11_
    - _Files: dead-circuit-check/src/ui/StepEndScreen.test.tsx_

- [x] 13. App wiring and flow tests
  - [x] 13.1 Wire the app
    - Files `src/App.tsx` and `src/main.tsx`: build the registry from the shipped Data_Sets through the builders and `createCalcRegistry`, apply `filterCalculators` with the build mode, hold mode, Calculator, inputs, Preset, and Stage state, render `Shell`, `ModeControl`, `LiveCalculator` (first), and `StepByStep`
    - Choosing step mode with a Preset starts it; with no Preset shows the choose-a-Preset prompt and starts no Stage; choosing the selected mode keeps state; a theme change keeps all state; production with nothing ready shows the coming-soon message; a Draft Calculator with empty data shows the waiting message
    - _Requirements: 3.2, 3.3, 5.7, 5.8, 10.1, 10.2, 14.3, 14.4, 14.5, 22.5_
    - _Depends on: 12.3, 11.3, 11.2, 9.10, 4.5, 5.5, 2.1, 3.2, 9.6, 4.2, 4.3, 4.4_
    - _Files: dead-circuit-check/src/App.tsx, dead-circuit-check/src/main.tsx_

  - [x] 13.2 Write the app flow test
    - File `src/App.test.tsx` using fixture-built entries: the first screen is the Live calculator; the registry holds all three Calculators and screens read through it; the shell has one `<h1>`
    - _Requirements: 10.1, 21.1, 21.8_
    - _Depends on: 13.1, 3.4_
    - _Files: dead-circuit-check/src/App.test.tsx_

  - [x] 13.3 Write the mode navigation test
    - File `src/App.modes.test.tsx`: step mode with a Preset starts that Preset; with no Preset asks for one and starts no Stage; choosing the selected mode keeps state; a theme change keeps mode, Calculator, inputs, Preset, and Stage progress; leaving step mode returns to the Live calculator
    - _Requirements: 14.3, 14.4, 14.5, 13.18, 22.5_
    - _Depends on: 13.1, 3.4_
    - _Files: dead-circuit-check/src/App.modes.test.tsx_

  - [x] 13.4 Write the build-mode test
    - File `src/App.builds.test.tsx`: in development and test builds a Draft Calculator shows the Draft badge, the "Unconfirmed trail" label, and the waiting message when its data is empty; in production a Calculator with every value checked but `founder_checked` not `true` is hidden, no badge shows, and an empty list shows the coming-soon message
    - _Requirements: 5.3, 5.5, 5.6, 5.7, 5.8, 9.11, 21.5_
    - _Depends on: 13.1, 3.4_
    - _Files: dead-circuit-check/src/App.builds.test.tsx_

  - [x] 13.5 Write the footer-on-every-screen test
    - File `src/App.footer.test.tsx`: the footer text is identical on the Live calculator, a Stage screen, and the end screen; the Sentinel link has the required href on the Live calculator and the end screen; the switcher link appears on every screen when configured
    - _Requirements: 18.2, 18.5, 19.1, 19.3_
    - _Depends on: 13.1, 3.4_
    - _Files: dead-circuit-check/src/App.footer.test.tsx_

  - [x] 13.6 Write the accessibility tests
    - File `src/ui/accessibility.test.tsx`, in the style of App 1: Tab order matches reading order; Enter and Space operate every control; focus indicator present; arrow wrap for the mode and theme choices; focus moves to the Stage heading and the end heading; exactly one polite live region; one `<h1>` per screen; `lang="en"`; labelled inputs; error and precision text associated with their inputs; disabled controls are natively disabled and out of the tab order; accessible names contain the visible text
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5, 17.6, 17.8, 17.9, 17.10, 17.11, 17.12, 17.13, 17.14_
    - _Depends on: 13.1, 3.4_
    - _Files: dead-circuit-check/src/ui/accessibility.test.tsx_

- [x] 14. Data, content, contrast, and storage tests
  - [x] 14.1 Write the shipped data test
    - File `test/data/shipped.test.ts`: the shipped Data_Set files pass `validateDataSet` with zero failures while empty; each is Draft; no shipped file imports from `test/fixtures`; Preset labels, when present, are exactly "4-inch square box", "#12 in 1/2-inch EMT", and "5 HP motor"
    - _Requirements: 4.4, 12.1, 21.10_
    - _Depends on: 6.9, 3.2_
    - _Files: dead-circuit-check/test/data/shipped.test.ts_

  - [x] 14.2 Write the fixture data test
    - File `test/data/fixtures.test.ts`: `validateDataSet` reports nothing for the fixtures and the expected issue for each entry in `brokenData.ts`; every fixture trail passes `validateCodeTrail`; `gradeTrail` called with picks built from each trail returns `matched: true`; every Preset key resolves; no pick is short of wrong options
    - _Requirements: 4.7, 4.8, 4.9, 9.3, 9.4, 12.4, 13.17, 21.10_
    - _Depends on: 6.9, 3.4, 3.5, 4.2, 4.3, 4.4, 5.1_
    - _Files: dead-circuit-check/test/data/fixtures.test.ts_

  - [x] 14.3 Write the content-scan test
    - File `test/content/content-scan.test.ts`, adapted from App 1: scan `src/`, the Data_Set files, the `test/fixtures` text, `README`-style docs in `dead-circuit-check/` for banned terms, gendered pronouns, pass-guarantee phrases, step-count phrases, and network calls; report the file path and matched phrase
    - _Requirements: 20.1, 20.3, 20.4, 20.5, 20.6, 20.7, 20.10_
    - _Depends on: 13.1, 2.3, 3.2_
    - _Files: dead-circuit-check/test/content/content-scan.test.ts_

  - [x] 14.4 Write the copy-rules test
    - File `test/content/copy-rules.test.ts`: no string holds a step count or a numeric time-savings figure; every place a Method is named uses one of the two exact labels; no mode name uses "Guided" or "Timed"; Stage names carry no number and no "n of m" text
    - _Requirements: 13.14, 14.6, 20.7, 20.8_
    - _Depends on: 2.5, 2.3, 13.1_
    - _Files: dead-circuit-check/test/content/copy-rules.test.ts_

  - [x] 14.5 Write the reading-level test
    - File `test/content/readingLevel.test.ts`: UI copy and Data_Set text fields average 15 words or fewer per sentence at Flesch-Kincaid grade 7.0 or lower, measured as App 1 measures it
    - _Requirements: 4.16, 20.9_
    - _Depends on: 2.5, 3.2, 2.3_
    - _Files: dead-circuit-check/test/content/readingLevel.test.ts_

  - [x] 14.6 Write the contrast test
    - File `test/content/contrast.test.ts`: parse both theme blocks of `theme.css`, convert each OKLCH token to sRGB, and check ink, muted, primary, on-primary, over, over on over-tint, ok, and motif against the background and surface of each theme (4.5:1 for text, 3:1 for shapes and motifs); check the dark red differs from the dark primary by hue
    - _Requirements: 11.11, 16.8, 16.10, 22.8_
    - _Depends on: 9.1, 2.3_
    - _Files: dead-circuit-check/test/content/contrast.test.ts_

  - [x] 14.7 Write the token test
    - File `test/content/tokens.test.ts`: color values appear only in `src/styles/theme.css`; every other file references tokens by name; the Red_Token is defined once per theme
    - _Requirements: 11.16, 16.4_
    - _Depends on: 9.1, 13.1_
    - _Files: dead-circuit-check/test/content/tokens.test.ts_

  - [x] 14.8 Write the external-request test
    - File `test/content/external.test.ts`: no external image, font, or script reference in `index.html`, CSS, or source; the viewport meta has no zoom lock; `lang="en"`
    - _Requirements: 11.14, 16.3, 16.6, 17.10_
    - _Depends on: 13.1, 1.3_
    - _Files: dead-circuit-check/test/content/external.test.ts_

  - [x] 14.9 Write the reduced-motion test
    - File `test/content/motion.test.ts`: every decorative animation sits inside a `prefers-reduced-motion: no-preference` rule or is stopped by a reduce rule
    - _Requirements: 16.7_
    - _Depends on: 9.1_
    - _Files: dead-circuit-check/test/content/motion.test.ts_

  - [x] 14.10 Write the no-storage test
    - File `test/content/storage.test.ts`: no file under `src/` uses `localStorage`, `sessionStorage`, `indexedDB`, or `document.cookie`; the theme choice, Presets, inputs, and Stage progress are never persisted
    - _Requirements: 10.9, 13.13, 22.6_
    - _Depends on: 13.1_
    - _Files: dead-circuit-check/test/content/storage.test.ts_

- [x] 15. Checkpoint — whole repository
  - [x] 15.1 Verify the whole repository
    - From the repository root run `npm run verify`; it must pass for `packages/skeleton-core`, `midnight-code-hunt`, and `dead-circuit-check` (typecheck, static check, tests, build, bundle check)
    - Confirm `git status` shows no change under `packages/skeleton-core/`, no change under `midnight-code-hunt/`, and no change under `.kiro/steering/` beyond what the founder already changed outside this plan; the only change outside `dead-circuit-check/` and `.kiro/specs/dead-circuit-check/` is the root `package.json` workspaces entry
    - Confirm no file under `src/` imports from `test/`, from `midnight-code-hunt/`, or from a deep Core path; ensure all tests pass, ask the user if questions arise
    - _Requirements: 1.4, 1.5, 1.7, 1.8, 1.11, 2.2, 2.3, 2.4_
    - _Depends on: 1.5, 1.6, 1.7, 1.8, 2.2, 2.4, 2.6, 4.7, 4.8, 4.9, 4.10, 4.11, 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18, 4.19, 4.20, 4.21, 5.2, 5.3, 5.4, 5.6, 5.7, 5.8, 5.9, 5.10, 6.3, 6.4, 6.5, 6.8, 6.10, 6.12, 6.13, 6.14, 6.16, 6.17, 7.2, 7.3, 7.4, 7.6, 7.8, 7.9, 9.5, 9.7, 9.9, 9.11, 10.5, 10.6, 10.7, 10.9, 10.11, 11.4, 11.5, 11.6, 11.7, 11.8, 11.9, 11.10, 12.4, 12.5, 12.6, 12.7, 13.2, 13.3, 13.4, 13.5, 13.6, 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7, 14.8, 14.9, 14.10_
    - _Files: none_

- [x] 16. Clean-clone proof
  - [x] 16.1 Prove the repository verifies from a clean copy
    - Copy the repository to a temp folder, excluding `node_modules`, `dist`, `dist-test-utils`, and other build output (for example with `rsync` and excludes)
    - In the temp folder run `npm install` and then `npm run verify`; confirm the root command passes for every workspace without any pre-built `packages/skeleton-core/dist/`
    - Show the command results in the task output, then delete the temp folder
    - _Requirements: 1.5, 2.4, 2.6_
    - _Depends on: 15.1_
    - _Files: none_

## Notes

- Every sub-task is required; there are no optional `*` markers in this plan.
- **No task enters founder data.** The founder supplies every NEC table value, rule-sourced limit and factor, citation, section number, heading, Index entry, keyword, hint, Standing_Note, Breaker_Explanation_Line, round-up note, Why_Sentence, input range, Stage precision, and `extraOptions` entry, and sets `founder_checked` and each `nfpa_checked` flag after confirming against the founder's NFPA 2026 source. That work happens outside this task list. Until then the shipped data files hold structure only, every Calculator is Draft, and a production build shows the coming-soon message. Update: the founder has since entered the box fill, conduit fill, and motor values (all `nfpa_checked` true, `founder_checked` false). Hint, round-up note, Standing_Note, Breaker_Explanation_Line, Why_Sentence, `extraOptions`, and the motor trail stay empty or absent until the founder supplies them. Every Calculator is still Draft.
- Test data lives only in `test/fixtures/`, is marked fictional, and is never imported by a non-test file under `src/`. Its numbers and names are made up and match no NEC value.
- The theme token values in task 9.1 are proposals from the design (open items O5 and O9). `test/content/contrast.test.ts` is the authority on ratios; if it disagrees with a token, change the token.
- Open items O5 to O9 in the design stay with the founder: the steering App 2 theme is not edited by any task, the theme choice is not stored (O6), the same-size round-up reading is implemented as designed (O7), and the box and conduit `rank` fields are founder data (O8).
- Property test files are split one per property so tasks never share a file within a wave.
- If a pinned version in task 1.2 is not on the registry at install time, record the substitute exact pin here.
- No task changes `packages/skeleton-core` or `midnight-code-hunt`; the app resolves the Core's public `src/index.ts` through the alias in `vite.config.ts` and `tsconfig.json`. The only file outside `dead-circuit-check/` that any task edits is the root `package.json` (task 1.1).
- Task 15.1 lists the sub-tasks that no other sub-task depends on, which covers every earlier sub-task transitively.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["1.3", "1.4"] },
    { "id": 3, "tasks": ["1.5", "1.6", "1.7", "1.8", "2.1", "2.3", "2.5", "3.1", "6.1", "9.1", "9.2"] },
    { "id": 4, "tasks": ["2.2", "2.4", "2.6", "3.2", "3.3", "3.4", "4.1", "5.1", "7.5", "7.7", "9.3", "9.4", "9.8", "10.1", "14.6", "14.9"] },
    { "id": 5, "tasks": ["3.5", "4.2", "4.3", "4.4", "4.5", "5.5", "5.10", "6.6", "7.1", "7.6", "9.5", "9.6", "9.9", "10.8", "11.1", "11.2", "14.5"] },
    { "id": 6, "tasks": ["4.6", "4.18", "4.19", "4.20", "4.21", "5.9", "6.7", "6.15", "7.9", "9.7", "9.10", "10.2", "10.3", "10.4", "10.9", "10.10", "11.4", "11.5"] },
    { "id": 7, "tasks": ["4.7", "4.8", "4.9", "4.10", "4.11", "4.12", "4.13", "4.14", "4.15", "4.16", "4.17", "5.2", "5.3", "5.4", "5.6", "5.7", "5.8", "6.2", "6.9", "6.11", "7.2", "7.3", "7.4", "9.11", "10.5", "10.6", "10.7", "10.11", "11.3"] },
    { "id": 8, "tasks": ["6.3", "6.4", "6.5", "6.8", "6.10", "6.12", "6.13", "6.14", "6.16", "6.17", "7.8", "11.6", "11.7", "11.8", "11.9", "11.10", "12.1", "12.2", "14.1", "14.2"] },
    { "id": 9, "tasks": ["12.3", "12.7"] },
    { "id": 10, "tasks": ["12.4", "12.5", "12.6", "13.1"] },
    { "id": 11, "tasks": ["13.2", "13.3", "13.4", "13.5", "13.6", "14.3", "14.4", "14.7", "14.8", "14.10"] },
    { "id": 12, "tasks": ["15.1"] },
    { "id": 13, "tasks": ["16.1"] }
  ]
}
```
