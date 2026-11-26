# Implementation Plan

This plan builds the book-map spec from `requirements.md` (with the founder decisions N3 and N4) and `design.md` of `.kiro/specs/book-map/`. A builder needs only those two files and this one. Test IDs, file names, and edit IDs (B01 to B29) are the ones of design sections 10.3 and 11; criteria are written `R<requirement>.<criterion>` of `requirements.md`.

## Build rules

5. Task 1 holds the one `npm install` of the build, with the `package-lock.json` diff checked as design section 2 says. If the install fails, stop and report.
6. Make one commit for each task, with the message "book-map: task N, " followed by a few words. Push the branch (`git push origin book-map`) at each checkpoint and at the end.
7. Each tier ends with a checkpoint task, and the build ends with one. A checkpoint is: a fresh `npm ci` at the repository root; then the verify of each workspace as its own command, in this order: `@sentinel/book-map`, `@sentinel/checked-facts-mcp`, `@sentinel/skeleton-core`, `@sentinel/trail-rung`, `midnight-code-hunt`, `dead-circuit-check`. Each command is `npm run verify -w <name>`, run from the repository root under `timeout -k 10 1800`, with its output sent to a log file outside the repository folder, and its exit code and test count read from that run and recorded. All six must exit 0. This is check B-7. A pass is never written from memory. If a command is cut off or gives no exit code, run that one workspace again once; if that happens again, stop and report. The record explains every difference from the founder side's counts on main (244, 130, 49, 828, 1079) by naming the new test files and cases. If a checkpoint fails, stop and report, and do not start the next tier. Never run the root `npm run verify` as one command.
8. A guard test counts only after it has been shown to fail: for each guard of design section 11.3, the task that adds it also runs its Planted_Case on the real file, records the failing output, restores the file, and shows `git status` clean.
9. No test and no task may hold a count of the shipped data as a literal. Counts are read at run time.
10. No task is optional, and no task is marked with an asterisk. Every task is required.
11. When a test, a rule, or a requirement rejects something, do not work around it and do not delete or weaken a requirement or a test. Do not change a file under `packages/skeleton-core` or `packages/checked-facts-mcp`. Under `packages/trail-rung` change only the two declarations of design section 7.1 in `src/rung.css` and add the new test file `src/meter.layout.test.ts`. Stop, commit nothing more, and report which task and which rule.
12. Helper scripts (the Appendix A two-way check, the edit-list gate of B-4, and any probe) live outside the repository folder and are never added to the repository. Each task that needs one recreates it from design.md if it is missing: Appendix A for the two-way check, sections 10.1 and 10.3 for the edit list. No task may assume that a file outside the repository survives from an earlier task.
13. Add no on-screen wording that `requirements.md` does not give, and no code-book text. No added line outside `.kiro/specs/book-map/` holds the banned word of D1; comments, class names, file names, and test titles say "marker".
14. The last task writes `.kiro/specs/book-map/build-report.md`: every task's commit hash; the record of each checkpoint; checks B-1 to B-7; the edit-list gate B-4 printing `RESULT: OK`; the two `git diff --stat` outputs of design section 13, step 11; each guard's real-file proof. If no real browser can start in the build session, write that plainly under B-1, B-2, B-3, and B-5 and record no measured number there: an estimate is never written as a measurement. The founder side then measures in a real browser.
15. The build delivers on the branch `book-map` only. No merge to main and no pull request. Check off each task in this file as it finishes.
16. Tasks run one at a time, in the order written; no two tasks run at the same time. Each task depends on the task before it and starts only after that task is committed.

These twelve rules restate rules 5 to 16 of N4 in `requirements.md`, with the same numbers; rules 1 to 4 of N4 govern how this file is written. Where a task cites a Build rule, it means the number in this list.

Any measured pixel number goes in `build-report.md` only. The Vercel preview is not checked: the founder side checks the built `dist` of both apps in a real browser (N3, M3).

## Tasks

### Tier 1

- [x] 1. Install the package and wire it into both apps
  - Depends on: nothing (first task).
  - Files: `packages/book-map/` (every file of design section 1.1); `midnight-code-hunt/package.json`; `midnight-code-hunt/vite.config.ts`; `midnight-code-hunt/tsconfig.json`; `midnight-code-hunt/src/alias.book-map.smoke.test.ts`; `dead-circuit-check/package.json`; `dead-circuit-check/vite.config.ts`; `dead-circuit-check/tsconfig.json`; `dead-circuit-check/src/alias.book-map.smoke.test.ts`; `package-lock.json` (by npm install only).
  - Create `packages/book-map` exactly as design sections 1.1 to 1.5 give it: `package.json` (section 1.2), `tsconfig.json`, `vitest.config.ts`, `test/setup.ts`, and `src/css.d.ts` copied from `packages/trail-rung`; `src/index.ts`, `src/types.ts` (section 1.3); `src/BookMap.tsx` with the DOM of section 4.1; `src/book-map.css` (section 1.4); `scripts/check-boundary.mjs` (section 1.5).
  - Add the alias, the `paths` entry, and the dependency line `"@sentinel/book-map": "0.1.0"` to both apps as the table of design section 2 says.
  - Run the one `npm install` of the build at the repository root. Check the `package-lock.json` diff as design section 2 says: keep the new workspace entries; if npm also drops `libc` lines, record that in `build-report.md` under this task. If the install fails, stop and report.
  - Add the two alias smoke tests and the package tests listed below. Run `npm run verify -w @sentinel/book-map` and both apps' `npm run typecheck` and `npx vitest --run src/alias.book-map.smoke.test.ts`.
  - Guard BM-G5: run its Planted_Case on the real file (add `fill: #f5c400;` to a rule of `packages/book-map/src/book-map.css`), record the failing output of `npm run check:boundary -w @sentinel/book-map`, restore the file with `git checkout`, and show `git status` clean (Build rule 8).
  - Edits: none.
  - Tests: BM-P5, BM-D1, BM-D2, BM-D3, BM-D4, BM-G5, MU-D12, DU-D15.
    - BM-P5 (property, `packages/book-map/src/BookMap.property.test.tsx`)
    - BM-D1 (deterministic, `packages/book-map/src/BookMap.test.tsx`)
    - BM-D2 (deterministic, `packages/book-map/scripts/packageFacts.test.ts`)
    - BM-D3 (deterministic, `packages/book-map/src/BookMap.test.tsx`)
    - BM-D4 (deterministic, `packages/book-map/src/BookMap.test.tsx`)
    - BM-G5 (guard, `packages/book-map/scripts/check-boundary.test.ts`)
    - MU-D12 (deterministic, `midnight-code-hunt/src/alias.book-map.smoke.test.ts`)
    - DU-D15 (deterministic, `dead-circuit-check/src/alias.book-map.smoke.test.ts`)
  - Covers: R1.1, R1.2, R1.3, R1.4, R1.5, R1.7, R1.8, R1.9, R1.10, R1.11, R1.12, R1.13, R1.14, R1.15, R1.16, R1.17, R1.18, R2.7, R3.6, R3.10, R4.12, R5.5, R8.6, R10.2.
  - Commit: "book-map: task 1, install and wire the Book Map package".

- [x] 2. Steering, hook, and Dead Circuit Check spec and wiring tests (Gated Edits 8 and 9)
  - Depends on: task 1, committed.
  - Files: `.kiro/steering/structure.md`; `.kiro/steering/tech.md`; `.kiro/steering/kiro-workflow.md`; `.kiro/hooks/book-map-tests-on-save.json` (new); `.kiro/specs/dead-circuit-check/requirements.md`; `dead-circuit-check/scripts/packageDeps.test.ts`; `midnight-code-hunt/scripts/check-fonts.test.ts`; `dead-circuit-check/scripts/check-fonts.test.ts`.
  - Make edits B18 to B29 of design section 10.3, exactly as listed there (old text on the named line, new text in its place). The tree line of B18 is built from the existing line 11 of `.kiro/steering/structure.md`, so its box-drawing characters are copied, not typed.
  - Run `npx vitest --run scripts` in both apps.
  - Edits: B18, B19, B20, B21, B22, B23, B24, B25, B26, B27, B28, B29.
  - Tests: none added.
  - Covers: R1.3.
  - Commit: "book-map: task 2, steering, hook, and wiring tests".

- [x] 3. Token rules (Gated Edit 5)
  - Depends on: task 2, committed.
  - Files: `.kiro/steering/design-tokens.md`; `.kiro/specs/instrument-panel/requirements.md`; `dead-circuit-check/test/guards/rungTokens.guard.test.ts`.
  - Make edits B11 to B13 of design section 10.3.
  - Run `npx vitest --run test/guards/rungTokens.guard.test.ts` in `dead-circuit-check`. The added case of B13 holds its own planted case; also run it on the real file once: add `.bm-x { fill: var(--rung-planted); }` to `packages/book-map/src/book-map.css`, record the failing output, restore the file, and show `git status` clean.
  - Edits: B11, B12, B13.
  - Tests: none added.
  - Covers: R1.11.
  - Commit: "book-map: task 3, token rules for the Book Map".

- [x] 4. The Marker_Model_Function in both apps
  - Depends on: task 3, committed.
  - Files: `midnight-code-hunt/src/logic/bookMarkers.ts` (new); `dead-circuit-check/src/logic/bookMarkers.ts` (new); and the test files below.
  - Write `bookMarkers` in each app exactly as design sections 3.1 and 3.2 give the signature and the algorithm. Import only types.
  - Add the property tests, the list tests, and the purity guards below. The list tests read the shipped data at run time and export the longest list for later tasks.
  - Guards MU-G5 and DU-G4: run each Planted_Case on the real file (add `const now = Date.now();` to the app's `src/logic/bookMarkers.ts`), record the failing output, restore, and show `git status` clean.
  - Edits: none.
  - Tests: ML-P1, ML-P2, ML-P3, ML-P4, ML-P5, DL-P1, DL-P2, DL-P3, DL-P4, DL-P5, ML-D2, DL-D2, MU-G5, DU-G4.
    - ML-P1 (property, `midnight-code-hunt/src/logic/bookMarkers.property.test.ts`)
    - ML-P2 (property, same file)
    - ML-P3 (property, same file)
    - ML-P4 (property, same file)
    - ML-P5 (property, `midnight-code-hunt/src/logic/bookMarkers.real.property.test.ts`)
    - DL-P1 (property, `dead-circuit-check/src/logic/bookMarkers.property.test.ts`)
    - DL-P2 (property, same file)
    - DL-P3 (property, same file)
    - DL-P4 (property, same file)
    - DL-P5 (property, `dead-circuit-check/src/logic/bookMarkers.real.property.test.ts`)
    - ML-D2 (deterministic, `midnight-code-hunt/test/data/bookMap.lists.test.ts`)
    - DL-D2 (deterministic, `dead-circuit-check/test/data/bookMap.lists.test.ts`)
    - MU-G5 (guard, `midnight-code-hunt/test/content/bookMap.purity.test.ts`)
    - DU-G4 (guard, `dead-circuit-check/test/guards/bookMapPurity.guard.test.ts`)
  - Covers: R1.8, R2.1, R2.2, R2.3, R2.4, R2.5, R2.6, R2.7, R2.8, R2.9, R2.10, R3.7, R8.2, R8.3, R8.4, R8.5, R8.7, R8.8.
  - Commit: "book-map: task 4, marker model in both apps".

- [x] 5. The copy (Requirement 5) and Gated Edit 1
  - Depends on: task 4, committed.
  - Files: `midnight-code-hunt/src/copy/strings.ts`; `dead-circuit-check/src/copy/strings.ts`; `.kiro/specs/midnight-code-hunt/requirements.md`; `midnight-code-hunt/src/ui/DrillPicker.test.tsx`; and the test files below.
  - Store the strings of requirements Requirement 5 criteria 1 and 4 exactly as written, in the groups named there: in Midnight Code Hunt `PROSE.pickerNecNote` (new text, key unchanged), `PROSE.bookMapNote`, `FIXED.bookMapLabel`, `FIXED.tryGuidedButton`; in Dead Circuit Check `PROSE.appLead`, `PROSE.bookMapNote`, `FIXED.bookMapLabel`. Add no other words.
  - Make edits B01 and B02 of design section 10.3 in the same commit as the new `pickerNecNote` text.
  - Add the copy tests below. Run both apps' `test/content` and the Midnight Code Hunt `src/ui/DrillPicker.test.tsx`.
  - Edits: B01, B02.
  - Tests: MU-D8, DU-D10.
    - MU-D8 (deterministic, `midnight-code-hunt/test/content/bookMap.copy.test.ts`)
    - DU-D10 (deterministic, `dead-circuit-check/test/content/bookMap.copy.test.ts`)
  - Covers: R5.1, R5.2, R5.3, R5.4, R5.6, R5.7, R5.9, R9.11.
  - Commit: "book-map: task 5, Book Map and first-screen copy".

- [x] 6. The Strip on the Midnight Code Hunt Guided screen (Gated Edit 7)
  - Depends on: task 5, committed.
  - Files: `midnight-code-hunt/src/ui/RungPanel.tsx`; `midnight-code-hunt/src/ui/GuidedScreen.tsx`; `midnight-code-hunt/src/styles/index.css`; `.kiro/specs/midnight-code-hunt/requirements.md`; and the test files below.
  - Give `RungPanel` the optional `bookMap` prop of design section 3.4: when false, the output is exactly today's; when true, a fragment of the rung and the slot `<div className="book-map-slot" data-steps={steps.length}>` holding `<BookMap label={FIXED.bookMapLabel} note={PROSE.bookMapNote} markers={bookMarkers(contacts, frame)} />`, from the same `frame` variable the rung draws (section 3.3).
  - Pass `bookMap` from the one `RungPanel` of `GuidedScreen.tsx`. Add the slot rule of design section 4.4 to `index.css`, before `:focus-visible`, with no `margin-top` (the section's `gap-2` gives the gap).
  - Make edit B17 of design section 10.3.
  - Add the tests and guards below. Guards MU-G6 to MU-G9: for each, run its Planted_Case on the real file (MU-G6: add `aria-live="polite"` to the `bm-strip` div of `packages/book-map/src/BookMap.tsx`; MU-G7: add `.tr-step { padding: 0; }` to `midnight-code-hunt/src/styles/index.css`; MU-G8: wrap the fragment of `RungPanel.tsx` in `<div className="flex">`; MU-G9: pass `bookMap` from `ResultScreen.tsx`), record the failing output, restore, and show `git status` clean.
  - Run the Midnight Code Hunt tests of `src/ui` and `test/content`, including the three Spanish Book Terms test files, which must pass with no assertion changed.
  - Edits: B17.
  - Tests: MU-D1, MU-D2, MU-D3, MU-D4, MU-D5, MU-D6, MU-D11, MU-G6, MU-G7, MU-G8, MU-G9.
    - MU-D1 (deterministic, `midnight-code-hunt/src/ui/GuidedScreen.bookMap.test.tsx`)
    - MU-D2 (deterministic, `midnight-code-hunt/src/ui/GuidedScreen.bookMap.test.tsx`)
    - MU-D3 (deterministic, `midnight-code-hunt/src/ui/SpanishTerms.bookMap.test.tsx`)
    - MU-D4 (deterministic, `midnight-code-hunt/src/ui/bookMap.screens.test.tsx`)
    - MU-D5 (deterministic, `midnight-code-hunt/test/content/bookMapSlot.css.test.ts`)
    - MU-D6 (deterministic, `midnight-code-hunt/src/ui/bookMap.access.test.tsx`)
    - MU-D11 (deterministic, `midnight-code-hunt/test/content/bookMap.contrast.test.ts`)
    - MU-G6 (guard, `midnight-code-hunt/src/ui/bookMap.region.test.tsx`)
    - MU-G7 (guard, `midnight-code-hunt/test/content/bookMap.rungSelector.test.ts`)
    - MU-G8 (guard, `midnight-code-hunt/src/ui/bookMap.placement.test.tsx`)
    - MU-G9 (guard, `midnight-code-hunt/test/content/bookMap.hosts.test.ts`)
  - Covers: R1.14, R1.16, R2.3, R2.5, R2.6, R2.7, R2.8, R3.1, R3.3, R3.4, R3.5, R3.7, R3.8, R3.9, R3.10, R3.11, R4.11, R4.12, R5.5, R9.1, R9.2, R9.3, R9.6, R9.8, R9.9, R9.10, R9.14.
  - Commit: "book-map: task 6, Strip on the Guided screen".

- [x] 7. The Strip in the Dead Circuit Check Rung_Band (Gated Edit 3)
  - Depends on: task 6, committed.
  - Files: `dead-circuit-check/src/ui/RungPanel.tsx`; `dead-circuit-check/src/ui/TrailPanel.tsx`; `dead-circuit-check/src/styles/index.css`; `.kiro/specs/instrument-panel/requirements.md`; and the test files below.
  - Give `RungPanel` the `bookMap` prop of design section 3.4, passed through `SweptRung` to `DrawnRung`, which renders the rung and the slot with `bookMarkers(model.contacts, frame)` from its `frame` parameter (section 3.3).
  - In `TrailPanel.tsx` pass `bookMap` to `RungPanel` and change the two `gap-3` tokens of design section 5.3 (the section and the inner heading block) to `gap-2`. Nothing else in the Trail_Panel changes.
  - Add the slot rule of design section 4.4 to `index.css` with `margin-top: 0.5rem`, before `:focus-visible`.
  - Make edits B07 and B08 of design section 10.3.
  - Add the tests and guards below. Guards DU-G3, DU-G5, DU-G6: run each Planted_Case on the real file (DU-G3: `aria-live="polite"` on the `bm-strip` div of `BookMap.tsx`; DU-G5: wrap the fragment of `DrawnRung` in `<div className="flex">`; DU-G6: pass `bookMap` from `StepEndScreen.tsx`), record the failing output, restore, and show `git status` clean.
  - Run the whole `dead-circuit-check` test suite: every existing guard of Conflicts 3 and 5 (G04, G05, G06, G07, G12, G20) must pass unchanged.
  - Edits: B07, B08.
  - Tests: DU-D2, DU-D3, DU-D4, DU-D5, DU-D6, DU-D7, DU-D13, DU-D14, DU-G3, DU-G5, DU-G6.
    - DU-D2 (deterministic, `dead-circuit-check/src/ui/TrailPanel.bookMap.test.tsx`)
    - DU-D3 (deterministic, `dead-circuit-check/src/ui/RungPanel.bookMap.sweep.test.tsx`)
    - DU-D4 (deterministic, `dead-circuit-check/src/ui/RungPanel.bookMap.reduced.test.tsx`)
    - DU-D5 (deterministic, `dead-circuit-check/src/ui/bookMap.screens.test.tsx`)
    - DU-D6 (deterministic, `dead-circuit-check/test/content/bookMapSlot.css.test.ts`)
    - DU-D7 (deterministic, `dead-circuit-check/src/ui/bookMap.access.test.tsx`)
    - DU-D13 (deterministic, `dead-circuit-check/src/ui/theme.bookMap.test.tsx`)
    - DU-D14 (deterministic, `dead-circuit-check/test/content/bookMap.contrast.test.ts`)
    - DU-G3 (guard, `dead-circuit-check/test/guards/bookMapRegion.guard.test.ts`)
    - DU-G5 (guard, `dead-circuit-check/test/guards/bookMapPlacement.guard.test.ts`)
    - DU-G6 (guard, `dead-circuit-check/test/guards/bookMapHosts.guard.test.ts`)
  - Covers: R1.11, R1.14, R2.5, R2.6, R2.9, R3.2, R3.3, R3.4, R3.5, R3.7, R3.8, R3.9, R3.10, R3.11, R4.11, R5.5, R9.1, R9.2, R9.3, R9.4, R9.5, R9.8, R9.9, R9.10, R9.14.
  - Commit: "book-map: task 7, Strip in the rung band".

- [x] 8. The first screens (Gated Edit 2)
  - Depends on: task 7, committed.
  - Files: `midnight-code-hunt/src/ui/DrillPicker.tsx`; `midnight-code-hunt/test/fixtures/tryDrill.ts` (new fixture file); `dead-circuit-check/src/ui/Shell.tsx`; `.kiro/specs/midnight-code-hunt/requirements.md`; `.kiro/specs/spanish-book-terms/requirements.md`; and the test files below.
  - In `DrillPicker.tsx` add the Try_Button of design section 5.1 after `PROSE.pickerNecNote` and before the Spanish control, shown only when the entries hold the id "box-fill-4-square", calling `onOpen("box-fill-4-square", "guided")`.
  - Put the fixture drill with that id in a new fixture file of its own. Do not give the id to a shared fixture list; if a test can only pass that way, stop and report it as a new numbered edit under Gated Edit 2 (e), not carried out.
  - In the Dead Circuit Check `Shell.tsx` wrap the `<h1>` in `<div className="flex flex-col gap-1">` with `<p className="text-ink">{PROSE.appLead}</p>` after it (design section 5.3). It shows on every screen.
  - Make edits B03 to B06 of design section 10.3.
  - Do not use the two spare tightenings of design section 5.3 here; they belong to task 14 and only under founder answer 3 (N3).
  - Add the tests below and run both apps' `src/ui` tests, including `accessibility.test.tsx` and the Spanish Book Terms tests, unchanged.
  - Edits: B03, B04, B05, B06.
  - Tests: MU-D7, DU-D8, DU-D9.
    - MU-D7 (deterministic, `midnight-code-hunt/src/ui/DrillPicker.try.test.tsx`)
    - DU-D8 (deterministic, `dead-circuit-check/src/ui/bookMap.targets.test.tsx`)
    - DU-D9 (deterministic, `dead-circuit-check/src/ui/Shell.lead.test.tsx`)
  - Covers: R3.12, R4.1, R4.2, R4.3, R4.4, R4.5, R4.8, R4.9, R5.4, R9.7.
  - Commit: "book-map: task 8, first screens".

- [x] 9. Vocabulary, banned-word, outside-request, and test-list guards
  - Depends on: task 8, committed.
  - Files: `the` test files below; `dead-circuit-check/test/support/bookMapSpecFiles.ts` (new).
  - Add the guards below as design section 11.3 gives them. G-A reads every list at test time from the apps' own sources and `test/support/bannedTerms.ts`, and holds no name and no number as a literal (answer 3 under Open Questions and Requirement 1 criterion 6 of `requirements.md`). G-B takes the banned word from the rule's own pattern at test time.
  - The two test lists of MU-G11 and DU-G9 name every new test file of design section 11, including those of tasks 11 and 12 (a listed file that does not exist yet is skipped).
  - For each guard, run its Planted_Case on the real file (MU-G1 and DU-G1: add the app's first level name, read at that moment from its label source, to a comment of `packages/book-map/src/BookMap.tsx`; MU-G2 and DU-G2: add the banned word, built from the rule's sample string, to a comment of `BookMap.tsx`; MU-G3: add `@font-face { src: url(https://example.invalid/x.woff2) }` to `book-map.css`; MU-G11 and DU-G9: set `numRuns` to 10 in `BookMap.property.test.tsx`), record the failing output, restore, and show `git status` clean.
  - Edits: none.
  - Tests: MU-G1, DU-G1, MU-G2, DU-G2, MU-G3, MU-G11, DU-G9.
    - MU-G1 (guard, `midnight-code-hunt/test/content/bookMap.vocabulary.test.ts`)
    - DU-G1 (guard, `dead-circuit-check/test/guards/bookMapVocabulary.guard.test.ts`)
    - MU-G2 (guard, `midnight-code-hunt/test/content/bookMap.word.test.ts`)
    - DU-G2 (guard, `dead-circuit-check/test/guards/bookMapWord.guard.test.ts`)
    - MU-G3 (guard, `midnight-code-hunt/test/content/bookMap.outside.test.ts`)
    - MU-G11 (guard, `midnight-code-hunt/test/content/bookMap.gates.test.ts`)
    - DU-G9 (guard, `dead-circuit-check/test/guards/bookMapGates.guard.test.ts` with `test/support/bookMapSpecFiles.ts`)
  - Covers: R1.6, R1.9, R5.8, R7.4, R7.6, R8.1, R8.9, R9.15, R10.3.
  - Commit: "book-map: task 9, vocabulary and list guards".

- [x] 10. Checkpoint: end of Tier 1
  - Depends on: task 9, committed.
  - Files: `.kiro/specs/book-map/build-report.md`.
  - Run the checkpoint of Build rule 7 (the procedure of check B-7): a fresh `npm ci` at the repository root; then, from the repository root, `timeout -k 10 1800 npm run verify -w <name> > <log outside the repository folder> 2>&1` for `@sentinel/book-map`, `@sentinel/checked-facts-mcp`, `@sentinel/skeleton-core`, `@sentinel/trail-rung`, `midnight-code-hunt`, and `dead-circuit-check`, one command each, in that order. Read each exit code and test count from its own log and record them in `.kiro/specs/book-map/build-report.md` under a heading for this checkpoint, with the log file names. All six must exit 0. If a command is cut off or gives no exit code, run that one workspace again once; if that happens again, stop and report. Explain every difference from the founder side's counts on main (244, 130, 49, 828, 1079) by naming the new test files and cases. If any workspace fails, stop and report, and do not start the next task. Commit `build-report.md` only, then push the branch (`git push origin book-map`).
  - Edits: none.
  - Tests: none added.
  - Covers: R1.3.
  - Commit: "book-map: task 10, checkpoint, end of Tier 1".

### Tier 2

- [x] 11. The meter reading on one line (Gated Edit 4)
  - Depends on: task 10, committed.
  - Files: `packages/trail-rung/src/rung.css`; `packages/trail-rung/src/meter.layout.test.ts` (new); `.kiro/specs/instrument-panel/requirements.md`; and the test files below.
  - Make edits B09 and B10 of design section 10.3: in `rung.css` only the two declarations of design section 7.1 (`font-size: 1rem;` in place of `font-size: 1.5rem;`, and `letter-spacing: 0;`). No other line of `packages/trail-rung` changes except the new test file (Build rule 11).
  - Add the tests and the guard below. Guard DU-G8: run its Planted_Case on the real file (set the first-line size to `0.9375rem` in `rung.css`), record the failing output, restore, and show `git status` clean.
  - Run `npm run verify -w @sentinel/trail-rung` under `timeout -k 10 1800`, and both apps' tests that read `rung.css` (design section 7.4).
  - Edits: B09, B10.
  - Tests: TR-D8, DL-P6, MU-D9, DU-G8.
    - TR-D8 (deterministic, `packages/trail-rung/src/meter.layout.test.ts`)
    - DL-P6 (property, `dead-circuit-check/src/logic/meterReading.property.test.ts`)
    - MU-D9 (deterministic, `midnight-code-hunt/test/content/bookMap.meter.test.ts`)
    - DU-G8 (guard, `dead-circuit-check/test/guards/meterFits.guard.test.ts`)
  - Covers: R6.1, R6.2, R6.3, R6.4, R6.5, R6.7, R9.12.
  - Commit: "book-map: task 11, meter reading on one line".

- [x] 12. The page icons (Gated Edit 6)
  - Depends on: task 11, committed.
  - Files: `midnight-code-hunt/public/icon.svg` (new); `dead-circuit-check/public/icon.svg` (new); `midnight-code-hunt/index.html`; `dead-circuit-check/index.html`; `midnight-code-hunt/src/styles/theme.css`; `midnight-code-hunt/test/content/trailRung.look.test.ts`; `dead-circuit-check/src/styles/theme.css`; and the test files below.
  - Write each `public/icon.svg` with the one line of design section 8.2 and add the `<link rel="icon" type="image/svg+xml" href="/icon.svg" />` line after the viewport meta of each `index.html`.
  - Make edits B14 to B16 of design section 10.3.
  - Add the tests and guards below. Guards MU-G4, MU-G10, DU-G7: run each Planted_Case on the real file (MU-G4: add an empty `packages/book-map/src/x.png`; MU-G10 and DU-G7: rename the app's `public/icon.svg`), record the failing output, restore, and show `git status` clean.
  - Run both apps' `test/content`, `npm run build`, and the `check:static`, `check:bundle`, and `check:fonts` scripts: each passes with no edit to an external, content, or token test (design section 8.3).
  - Edits: B14, B15, B16.
  - Tests: MU-D10, DU-D12, MU-G4, MU-G10, DU-G7.
    - MU-D10 (deterministic, `midnight-code-hunt/test/content/pageIcon.test.ts`)
    - DU-D12 (deterministic, `dead-circuit-check/test/content/pageIcon.test.ts`)
    - MU-G4 (guard, `midnight-code-hunt/test/content/bookMap.images.test.ts`)
    - MU-G10 (guard, `midnight-code-hunt/test/content/pageIcon.link.test.ts`)
    - DU-G7 (guard, `dead-circuit-check/test/guards/pageIconLink.guard.test.ts`)
  - Covers: R1.9, R7.1, R7.2, R7.3, R7.4, R7.5, R9.13.
  - Commit: "book-map: task 12, page icons".

- [x] 13. Checkpoint: end of Tier 2
  - Depends on: task 12, committed.
  - Files: `.kiro/specs/book-map/build-report.md`.
  - Run the checkpoint of Build rule 7 (the procedure of check B-7): a fresh `npm ci` at the repository root; then, from the repository root, `timeout -k 10 1800 npm run verify -w <name> > <log outside the repository folder> 2>&1` for `@sentinel/book-map`, `@sentinel/checked-facts-mcp`, `@sentinel/skeleton-core`, `@sentinel/trail-rung`, `midnight-code-hunt`, and `dead-circuit-check`, one command each, in that order. Read each exit code and test count from its own log and record them in `.kiro/specs/book-map/build-report.md` under a heading for this checkpoint, with the log file names. All six must exit 0. If a command is cut off or gives no exit code, run that one workspace again once; if that happens again, stop and report. Explain every difference from the founder side's counts on main (244, 130, 49, 828, 1079) by naming the new test files and cases. If any workspace fails, stop and report, and do not start the next task. Commit `build-report.md` only, then push the branch (`git push origin book-map`).
  - Edits: none.
  - Tests: none added.
  - Covers: R1.3.
  - Commit: "book-map: task 13, checkpoint, end of Tier 2".

### The end

- [x] 14. Real-browser checks
  - Depends on: task 13, committed.
  - Files: `.kiro/specs/book-map/build-report.md`; `dead-circuit-check/src/ui/Shell.tsx` (only if founder answer 3 of N3 allows a tightening).
  - Build both apps (`npm run build -w midnight-code-hunt`, `npm run build -w dead-circuit-check`, each under `timeout -k 10 1800`) and measure the built `dist` in a real browser for checks B-1, B-2, B-3, and B-5 of design section 11.4, by the method of design sections 4.3, 5, 7.3, and 8.2. Record measured values only.
  - If no real browser can start in this session, write that plainly under B-1, B-2, B-3, and B-5 in `build-report.md` and record no measured number there; an estimate is never written as a measurement (Build rule 14). The founder side then measures.
  - Founder answer 3 (N3): only if a real-browser measurement shows the bottom edge of the Dead Circuit Check first screen over 800 CSS pixels at 1280 by 800, apply the spare tightenings of design section 5.3 in order (the Shell header `pt-4` to `pt-2` first, then the mode area `pt-2` to `pt-0`), only as many as needed, and record the number before and after and which one was used. If it is still over 800 after both, record the number and change nothing more. With no real browser, use neither. A number that is not met is recorded and not adjusted.
  - Commit `build-report.md` (and the tightening, only if one was used).
  - Edits: none.
  - Tests: B-1, B-2, B-3, B-5.
    - B-1 (build-report, build report)
    - B-2 (build-report, build report)
    - B-3 (build-report, build report)
    - B-5 (build-report, build report)
  - Covers: R1.17, R1.18, R3.4, R3.5, R3.6, R3.13, R4.6, R4.7, R4.8, R4.9, R4.10, R4.11, R4.13, R6.1, R6.4, R6.5, R6.6, R7.3.
  - Commit: "book-map: task 14, real-browser checks".

- [x] 15. Edit-list gate, two-way check, and fence diffs
  - Depends on: task 14, committed.
  - Files: `.kiro/specs/book-map/build-report.md`.
  - Recreate outside the repository folder, from design.md, the two-way check (Appendix A) and the edit-list gate of B-4 (sections 10.1 and 10.3), if they are missing (Build rule 12).
  - Run the two-way check on `.kiro/specs/book-map` and record its output; it must print `RESULT: OK both ways`.
  - Run the edit-list gate B-4 against the files changed since commit `1caa07d`: every one of B01 to B29 is in place; the existing test files changed are exactly those of B02, B13, B15, and B26 to B29; the Spanish Book Terms test files and every external, content, and token test are unchanged; no added line outside `.kiro/specs/book-map/` holds the banned word of D1. Record its output; it must print `RESULT: OK`.
  - Record the two `git diff --stat` outputs of design section 13, step 11: nothing for `packages/skeleton-core` and `packages/checked-facts-mcp`; only `src/rung.css` and `src/meter.layout.test.ts` for `packages/trail-rung`. If either differs, stop and report.
  - Edits: none.
  - Tests: B-4.
    - B-4 (build-report, build report)
  - Covers: R2.3, R5.8, R5.9, R7.4, R9.15, R10.3.
  - Commit: "book-map: task 15, edit-list gate and fence diffs".

- [x] 16. Checkpoint: end of the build
  - Depends on: task 15, committed.
  - Files: `.kiro/specs/book-map/build-report.md`.
  - Run the checkpoint of Build rule 7 (the procedure of check B-7): a fresh `npm ci` at the repository root; then, from the repository root, `timeout -k 10 1800 npm run verify -w <name> > <log outside the repository folder> 2>&1` for `@sentinel/book-map`, `@sentinel/checked-facts-mcp`, `@sentinel/skeleton-core`, `@sentinel/trail-rung`, `midnight-code-hunt`, and `dead-circuit-check`, one command each, in that order. Read each exit code and test count from its own log and record them in `.kiro/specs/book-map/build-report.md` under a heading for this checkpoint, with the log file names. All six must exit 0. If a command is cut off or gives no exit code, run that one workspace again once; if that happens again, stop and report. Explain every difference from the founder side's counts on main (244, 130, 49, 828, 1079) by naming the new test files and cases. If any workspace fails, stop and report, and do not start the next task. Commit `build-report.md` only, then push the branch (`git push origin book-map`). This checkpoint is check B-7.
  - Edits: none.
  - Tests: B-7.
    - B-7 (build-report, build report)
  - Covers: R1.3.
  - Commit: "book-map: task 16, final checkpoint".

- [x] 17. The build report
  - Depends on: task 16, committed.
  - Files: `.kiro/specs/book-map/build-report.md`; `.kiro/specs/book-map/tasks.md` (check-offs).
  - Complete `.kiro/specs/book-map/build-report.md` (Build rule 14): every task's commit hash; the record of each of the three checkpoints; checks B-1 to B-7; the edit-list gate B-4 printing `RESULT: OK`; the two `git diff --stat` outputs of task 15; and each guard's real-file proof gathered from tasks 1, 3, 4, 6, 7, 8, 9, 11, and 12 (check B-6: the one-line change, the failing output, the restore, a clean `git status`).
  - Check off every task in `tasks.md`. Commit both files and push the branch. Do not merge and open no pull request.
  - Edits: none.
  - Tests: B-6.
    - B-6 (build-report, build report)
  - Covers: R10.1, R10.2.
  - Commit: "book-map: task 17, build report".

### After the build

- [ ] 18. Founder decisions after the build (N5), documents only
  - Depends on: task 17, committed.
  - Files: `.kiro/specs/book-map/requirements.md`; `.kiro/specs/book-map/design.md`; `.kiro/specs/book-map/tasks.md`.
  - Record N5 in `requirements.md`: both founder decisions of November 26, 2026, with the exact rule of Decision 1. Amend Requirement 4 criterion 11 (a Marker value under that rule is never broken across lines) and criterion 10 (the 800 CSS pixel number names the three cases of instrument-panel Requirement 6 criterion 11; the column rung of box fill and the motor under Table of Contents Lookup is recorded as measured and accepted). Change no other criterion and delete none.
  - Update design sections 1.3, 1.4, 4.1, 4.3, 11, and 13 so they state the value markup and the stylesheet of task 19, and add BM-P6, BM-D5, BM-D6, BM-G6, and B-8 to section 11. Add tasks 18 to 20 here and make the Counts true.
  - Recreate the Appendix A two-way check outside the repository folder if it is missing (Build rule 12) and run it on `.kiro/specs/book-map`. It must print `RESULT: OK both ways`; if it does not, fix the documents, not the script.
  - Check that the four files of `.kiro/specs/book-map/` (`requirements.md`, `design.md`, `tasks.md`, `build-report.md`) are 7-bit ASCII and that `git status --porcelain --untracked-files=all` lists only files under `.kiro/specs/book-map/`.
  - Edits: none.
  - Tests: none added.
  - Covers: R4.10, R4.11.
  - Commit: "book-map: task 18, founder decisions after the build".

- [ ] 19. Marker values kept whole (N5, Decision 1)
  - Depends on: task 18, committed.
  - Files: `packages/book-map/src/BookMap.tsx`; `packages/book-map/src/book-map.css`; and the test files below. No other file changes: not `index.ts`, `types.ts`, `package.json`, or anything outside `packages/book-map/src/`.
  - Make the change of design sections 1.3, 1.4, and 4.1: the view marks a value it keeps whole with `data-whole="true"`, decided from the value string alone; the stylesheet adds the one rule `.bm-marker-value[data-whole="true"]` before the media block. The media block stays last with its one rule; no dependency and no animation is added.
  - Add the tests and the guard below, with generated strings only and no shipped value as a literal. Guard BM-G6: run its Planted_Case on the real file (add `white-space: nowrap;` to the `.bm-marker-value` rule of `book-map.css`), record the failing output, restore, and show `git status` clean (Build rule 8).
  - Run `npm run verify -w @sentinel/book-map` under `timeout -k 10 1800`; it must exit 0.
  - Browser gate B-8: build both apps (each under `timeout -k 10 1800`), build the same two apps from an export of commit c52ed35 outside the repository folder, and measure both builds in a real browser by the B-1 method of task 14 (scripts recreated outside the repository folder if they are gone). Record the worst frame and its number for each of G1 to G5.
  - If any of G1 to G5 fails on any frame, or no real browser can start: restore `packages/book-map` to its state at the end of task 18 (`git checkout -- packages/book-map`, then `git clean -fd packages/book-map/src`), show `git status` clean, commit nothing for this task, do not start task 20, push the branch with task 18 only, and report the gate, the frame, the width, and the numbers. Do not change the rule, the 10, the font, or the spacing to make a gate pass.
  - Check before the commit: `git status --porcelain --untracked-files=all` lists only files under `packages/book-map/src/`; `git diff --stat 806b942 HEAD -- packages/skeleton-core packages/checked-facts-mcp` prints nothing.
  - Edits: none.
  - Tests: BM-P6, BM-D5, BM-D6, BM-G6, B-8.
    - BM-P6 (property, `packages/book-map/src/BookMap.whole.property.test.tsx`)
    - BM-D5 (deterministic, `packages/book-map/src/BookMap.whole.test.tsx`)
    - BM-D6 (deterministic, `packages/book-map/src/bookMapWhole.css.test.tsx`)
    - BM-G6 (guard, `packages/book-map/src/bookMapWhole.guard.test.ts`)
    - B-8 (build-report, build report)
  - Covers: R3.6, R4.11.
  - Commit: "book-map: task 19, marker values kept whole".

- [ ] 20. Checkpoint 4 and the report
  - Depends on: task 19, committed.
  - Files: `.kiro/specs/book-map/build-report.md`; `.kiro/specs/book-map/tasks.md` (check-offs).
  - Run the checkpoint of Build rule 7 (the procedure of check B-7): a fresh `npm ci` at the repository root, which must not change `package-lock.json`; then each workspace's verify as its own command under `timeout -k 10 1800`, in the usual order, each with a log outside the repository folder and its real exit code. Compare every test count with checkpoint 3 (book-map 37, checked-facts-mcp 244, skeleton-core 130, trail-rung 53, midnight-code-hunt 950, dead-circuit-check 1202) and name the new test cases behind each difference. If any exit code is not 0: stop, change no test and no timeout, commit nothing more, and report the failing lines.
  - Run the edit-list gate B-4 again (it must print `RESULT: OK`) and the two-way check again (`RESULT: OK both ways`).
  - In `build-report.md`: add the commits of tasks 18 to 20; add "Checkpoint 4"; add the G1 to G5 results with the worst frame of each; add the real-file proof of BM-G6; and replace the two entries under "Open for the founder" with a record of the two founder decisions (N5) and what was done for each. Keep every earlier measured number as it is.
  - Check off tasks 18 to 20. Commit both files, then push the branch (`git push origin book-map`) as its own command. Do not merge and open no pull request.
  - Edits: none.
  - Tests: none added.
  - Covers: R1.3, R10.1.
  - Commit: "book-map: task 20, checkpoint 4 and report".

## Counts

- Edits of design section 10.3: 29 of 29 appear in exactly one task (B01, B02, B03, B04, B05, B06, B07, B08, B09, B10, B11, B12, B13, B14, B15, B16, B17, B18, B19, B20, B21, B22, B23, B24, B25, B26, B27, B28, B29); edits in no task or in more than one: 0.
- Tests of design section 11 (11.1 to 11.4): 77 of 77 appear in exactly one task; tests in no task or in more than one: 0.
- Criteria of `requirements.md` covered by at least one task: 103 of 103.
- Tasks: 10 in Tier 1 (tasks 1 to 10), 3 in Tier 2 (tasks 11 to 13), 4 at the end (tasks 14 to 17), 3 after the build (tasks 18 to 20).

How this was checked: a script kept outside the repository read the edit IDs of design section 10.3 (every line "- Bnn. Gated Edit ...") and the test IDs of design section 11 (the first cell of every row of tables 11.1 to 11.4), and counted how often each appears in the "Edits" and "Tests" lines of the tasks above; every count was exactly 1. It also took the union of the "Covers" lines and compared it with the criteria of `requirements.md` (every numbered line under a "### Requirement n" heading).
