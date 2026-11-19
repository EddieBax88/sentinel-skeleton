# Implementation Plan: spanish-book-terms

## Overview

Build Spanish Book Terms in `midnight-code-hunt/` only: the founder copy in `src/copy/strings.ts`, one state and lookup module, one UI module for the provider, control, indicator, and `TermText`, wiring into the picker and the four drill-path screens, the fixtures, and the tests named in the design. The three approved gated edits are separate tasks and change only what `requirements.md` scopes for them.

Rules for every task:

- Follow `requirements.md` and `design.md` as written. Do not change either one.
- When a test or a check rejects something, do not weaken it, skip it, or work around it. Stop and report the task, the check, and the output.
- No existing test assertion changes. The only edit to an existing test file is the one Tab step in Gated Edit 3.
- No timeout is raised.
- No task touches `packages/`, `dead-circuit-check/`, any data file, any drill file, a `package.json`, or a lock file. No task sets `checked` to true on a shipped entry. No task adds a package or a dependency.
- Tests build fixture packs from placeholder strings only. Each fast-check property declares at least 100 runs.
- Known gap outside this spec: the `calculatorPassThrough` property test in `packages/checked-facts-mcp` can fail on a random seed. If a checkpoint fails only there, report the seed, run the checkpoint once more, and change nothing in that package.
- Each checkpoint runs `npm run verify` at the repository root and reads the exit code, not the tail of the output.
- Tasks run in the listed order. A checkpoint must pass before any later task starts. If tasks run in parallel, no task after a checkpoint may start before that checkpoint has passed, and tasks 4.2 and 5.1 are both finished before checkpoint 6 runs.

## Tasks

- [x] 1. Founder copy and fixture packs
  - [x] 1.1 Add the fixed label and the three prose lines
    - File: `midnight-code-hunt/src/copy/strings.ts`
    - Add `FIXED.spanishBookTerms` with the exact text `Spanish Book Terms`.
    - Add three separate `PROSE` entries, word for word from Requirement 6 criterion 2: `spanishWordingNote`, `spanishEditionNote`, `spanishScopeNote`.
    - Add no other copy.
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.7, 12.1, 12.2_

  - [x] 1.2 Create fixture packs from placeholder strings only
    - File: `midnight-code-hunt/test/fixtures/spanishPacks.ts`
    - Build fixtures with `defineTermPack` from placeholder English strings only; include a fully checked fixture pack, packs with unchecked, `"hold"`, and `"not_in_book"` entries, and generated language tags and edition labels for property tests.
    - No production file imports this folder.
    - _Requirements: 15.1, 15.17, 1.6_

- [x] 2. Choice storage and lookup module
  - [x] 2.1 Implement the state and lookup module
    - File: `midnight-code-hunt/src/logic/spanishTerms.ts`
    - Export `SPANISH_CHOICE_KEY` as `mch.terms.v1`, `packLanguage`, `lookupDisplayed`, `readSpanishChoice`, and `writeSpanishChoice`.
    - This is the only file that imports `midnight-code-hunt/src/data/termPack.es2023.ts`; read only `language` and pass the pack object to `lookupTerm`.
    - `lookupDisplayed` adds no trim, no case change, no split, no retry, and returns no wording if the lookup call throws.
    - Stored values are exactly `true` and `false`; anything else is off; storage may be missing or throw without throwing to the caller.
    - _Requirements: 1.2, 1.5, 2.5, 2.6, 2.8, 2.9, 5.6, 8.1, 8.6, 13.4_

  - [x] 2.2 Write property test P5
    - File: `midnight-code-hunt/src/logic/spanishTerms.property.test.ts`
    - P5: for all arbitrary stored strings, the choice is on only for exactly `true`, off for exactly `false` and for every other string, and never throws; include missing and throwing storage; declare at least 100 runs.
    - _Requirements: 15.2, 15.11, 2.8, 2.9_

  - [x] 2.3 Write deterministic test D13
    - File: `midnight-code-hunt/src/logic/spanishTerms.property.test.ts`
    - D13 (first half): with a stand-in for the `lookupTerm` call that throws, `lookupDisplayed` returns the no-wording result and does not throw. The second half of D13, the render, is written in task 8.1.
    - _Requirements: 8.1, 8.6_

- [x] 3. Spanish Terms UI components
  - [x] 3.1 Implement provider, hook, control, indicator, and `TermText`
    - File: `midnight-code-hunt/src/ui/SpanishTerms.tsx`
    - Export `SpanishTermsProvider`, `useSpanishTerms`, `SpanishTermsControl`, `SpanishTermsIndicator`, and `TermText` with the design's props and defaults.
    - The provider owns the on/off state, reads storage once in the state initializer, and writes only from `setOn`.
    - The control is a native checkbox in a wrapping label whose text is `FIXED.spanishBookTerms`; the indicator is one read-only paragraph with exactly that label; `TermText` returns the bare string with no added space when there is no wording result.
    - With a wording result, render the English text, a space text node, the wording element with `lang` from context and text exactly the wording, a space text node, and the label element with text exactly the edition label; use only `text-muted` and `text-sm`.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.7, 2.10, 2.11, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 5.10, 5.11, 5.12, 7.3, 9.4, 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7_

- [x] 4. Mount the provider and render the picker control
  - [x] 4.1 Mount the provider once
    - File: `midnight-code-hunt/src/App.tsx`
    - Wrap the default `App` tree with `SpanishTermsProvider`; pass no overrides in production.
    - Do not import the term pack in `App.tsx`.
    - _Requirements: 1.2, 2.11, 9.2_

  - [x] 4.2 Render the control above the drill list
    - File: `midnight-code-hunt/src/ui/DrillPicker.tsx`
    - Inside the picker section, render `SpanishTermsControl` after `PROSE.pickerBenefit` and `PROSE.pickerNecNote` and before the drill list, or before the empty message when there are no drills.
    - Keep the control outside the drill list and add no `button`, `list`, `listitem`, or `heading`.
    - _Requirements: 2.1, 2.2, 2.4, 3.6, 6.3, 9.3, 11.2_

- [x] 5. GATED Edit 3: picker keyboard test Tab step
  - [x] 5.1 Add exactly one Tab step
    - File: `midnight-code-hunt/src/ui/accessibility.test.tsx`
    - In the test "opens a drill, picks options, and checks using Enter and Space only (Req 14.1)", add exactly one Tab step before the two existing ones, so the three Tab presses land on the checkbox, then the first drill's Guided button, then the first drill's Timed button.
    - Change no assertion and nothing else in that file.
    - This is Gated Edit 3, approved November 18, 2026.
    - _Requirements: 14.2, Conflict 10, Gated Edit 3_

- [x] 6. Checkpoint 1 - control and copy build clean
  - Run `npm run verify` at the repository root and read the exit code.
  - The expected result is exit code 0 with the new logic module, UI module, copy, provider, picker control, and the Gated Edit 3 Tab step in place.
  - If the run fails only in the `calculatorPassThrough` property test in `packages/checked-facts-mcp`, report the seed and run this checkpoint once more; change nothing in that package.
  - This checkpoint covers D16 for the work so far.
  - _Requirements: 13.1, 13.3, 13.5, 14.1, 14.2, 14.3, 14.4_

- [x] 7. Wire wording into the drill-path screens
  - [x] 7.1 Add indicators to the running drill and guiding sections
    - Files: `midnight-code-hunt/src/ui/DrillScreen.tsx`, `midnight-code-hunt/src/ui/GuidedScreen.tsx`
    - Render `SpanishTermsIndicator` as the first child of the running drill section and of the guiding section only; the checked/expired phase still returns `ResultScreen` alone and the finished phase still returns `GuidedEndScreen` alone.
    - _Requirements: 3.1, 3.4, 3.5, 9.2_

  - [x] 7.2 Pass Timed option text through `TermText`
    - File: `midnight-code-hunt/src/ui/StepFlow.tsx`
    - Inside the existing option text span, replace the bare `o.text` with `TermText` using that same string.
    - Do not change option values, order, selection, disabled state, classes, or headings.
    - _Requirements: 4.1, 4.3, 4.4, 4.5, 5.1, 5.9, 10.1, 10.4_

  - [x] 7.3 Pass Guided option and accepted pick text through `TermText`
    - File: `midnight-code-hunt/src/ui/GuidedStepFlow.tsx`
    - Use `TermText` for open option text and for the accepted pick text; keep the tried `(incorrect)` span, the verdict span, and the why paragraph outside `TermText`.
    - Do not change verdicts, accepted picks, focus behavior, or classes.
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 10.1, 10.2, 10.4_

  - [x] 7.4 Add indicator and trail-step wording to the result screen
    - File: `midnight-code-hunt/src/ui/ResultScreen.tsx`
    - Render `SpanishTermsIndicator`; pass `row.pickText` through `TermText` only when it is defined; never look up `FIXED.noPickText`, fork sentences, verdicts, the answer, the citation, the hint, or the table walk.
    - _Requirements: 3.1, 4.2, 4.3, 4.4, 4.5, 5.7, 7.1, 7.2, 7.3_

  - [x] 7.5 Add indicator and trail-step wording to the Guided end screen
    - File: `midnight-code-hunt/src/ui/GuidedEndScreen.tsx`
    - Render `SpanishTermsIndicator`; pass `row.pickText` through `TermText` on keyword and step rows; never look up why sentences, the answer, the citation, the hint, or the table walk.
    - _Requirements: 3.1, 4.2, 4.3, 4.4, 4.5, 5.7, 7.1, 7.2, 7.3_

- [x] 8. Component, keyboard, copy, saved-choice, and position tests
  - [x] 8.1 Write deterministic tests D1, D3, D4, D5, D6, D7, D8, D10, D11, D12, D14, D17, and D18
    - File: `midnight-code-hunt/src/ui/SpanishTerms.test.tsx`
    - D1: off-state oracle on the picker, timed drill, guided drill, result, and guided end with a fully checked fixture pack.
    - D3: one checked fixture entry renders exact wording, run-time edition label, and run-time `lang` on a matching option and trail step in Guided and Timed on the drill screens, result screen, and Guided end screen.
    - D4: missing, unchecked, `"hold"`, and `"not_in_book"` fixture entries render English alone with the off DOM for that string.
    - D5: the choice survives a remount; unavailable, throwing, missing, and invalid storage leave the feature off and the control usable.
    - D6: a counting storage sees no write at start or on a screen change, one write when the checkbox changes, and no best-time key change.
    - D7: accessible name, exposed state, Tab, Shift+Tab, Space, no Enter toggle, focus outline, 44px label, one `h1`, page `lang` stays `en`, and indicator text equals the fixed label with no other words.
    - D8: the fixed label and three prose lines are exact and the existing reading-level test includes the three lines; the reading-level measure runs on no pack wording.
    - D10: with the feature on, the only added text is the indicator, wording, edition labels, and the space characters between the three parts; live-region text is identical on and off.
    - D11: picker role counts add no `button`, `list`, `listitem`, or `heading`; empty picker still has zero buttons.
    - D12: one indicator on each of the four screens while on, including a fixture with no checked entries; none while off.
    - D14: wording wraps inside the parent span with no new wide element; the label meets 44 by 44 and 8px separation; contrast tokens stay inside the existing checked set.
    - D17: in the picker DOM the control comes after the two existing prose lines and before the list or empty message; the checkbox is outside the list and is the first tab stop inside the picker section.
    - D18: for a checked fixture entry, on an option button and on a trail step, the text holds English, wording, and label in that order with white space between each; the accessible name holds the same order; the wording element text equals the wording exactly; the label element text equals the edition label exactly; with no wording result the text is the bare English string.
    - D13 (second half): with the feature on and the `lookupTerm` call replaced by a stand-in that throws, for this one test only and restored afterward, render the Timed drill screen for a fixture drill through the real provider and the default `lookupDisplayed`. Assert that the render does not throw and that the unavailable-drill message is absent. Assert that every option button's text equals the English text the existing view functions return for it. Assert that no element has a `lang` attribute and that no wording text, no edition label, and no placeholder text is present. Assert that the Spanish Book Terms indicator is still shown. The first half of D13 is in task 2.3.
    - _Requirements: 15.3, 15.6, 7.1, 7.2, 7.3, 2.3, 2.4, 2.7, 2.8, 2.9, 15.11, 2.5, 2.6, 2.10, 2.11, 15.12, 14.5, 11.1, 11.2, 11.3, 11.4, 11.7, 15.13, 5.5, 3.2, 3.3, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 12.1, 12.2, 15.14, 15.16, 4.5, 4.6, 5.8, 5.11, 5.12, 9.1, 12.3, 12.4, 2.1, 2.2, 3.6, 9.3, 3.1, 3.4, 3.5, 5.2, 5.9, 5.10, 11.5, 15.6, 4.1, 4.2, 4.3, 4.4, 5.1, 5.3, 5.7, 8.1, 8.6_

- [x] 9. Rendered property tests
  - [x] 9.1 Write property tests P1, P2, P3, and P4
    - File: `midnight-code-hunt/src/ui/SpanishTerms.property.test.tsx`
    - P1: unchecked entries render no wording, and `"hold"` or `"not_in_book"` entries render no wording even with fixture wording and `checked: true`; at least 100 runs.
    - P2: for generated language tags and edition labels, a checked `"found"` entry renders that pack's `language` and the wording result's `editionLabel` on an option and on a trail step; at least 100 runs.
    - P3: one inner-character insert, delete, or change, a capitals-only change, or embedding the term in a longer string renders no wording; at least 100 runs.
    - P4: option order, verdicts, the overall result, elapsed times, saved best times, and the drill list are identical with the feature on and off, and grading inputs are unchanged; at least 100 runs.
    - _Requirements: 15.2, 15.5, 7.2, 1.4, 15.7, 5.3, 5.4, 5.6, 11.6, 15.9, 8.2, 8.3, 8.4, 8.5, 15.10, 10.1, 10.2, 10.3, 10.4, 10.5_

- [x] 10. Shipped-state test
  - [x] 10.1 Write deterministic test D2
    - File: `midnight-code-hunt/src/ui/SpanishTerms.shipped.test.tsx`
    - This is the only home of the shipped-state test; it imports the shipped pack and does not import the reading-level measure.
    - Read the shipped pack at run time to learn expected entries, wording, edition label, and language tag; hold no wording literal, no accented character, and no checked-entry count literal.
    - With the feature on, render wording, edition label, and `lang` for every displayed string for which `lookupTerm` returns a wording result from the shipped pack, and for no other displayed string; unchecked, `"hold"`, `"not_in_book"`, and missing terms render English alone; while no entry is checked, nothing renders anywhere.
    - _Requirements: 15.4, 7.4, 7.5_

- [x] 11. Import, literal, and fixture-boundary gates
  - [x] 11.1 Write deterministic tests D9 and D15
    - File: `midnight-code-hunt/test/content/spanishTerms.gates.test.ts`
    - D9: the only non-test import of a term pack is `termPack.es2023.ts` inside `spanishTerms.ts`; no non-test file imports an audit file; `spanishTerms.ts` does not mention `.sourceTitle`, `.entries`, `.wording`, or `readAt`; the literal scan lives in this gate file; neither this file nor the shipped-state file imports the reading-level measure.
    - D15: fixture packs live under `midnight-code-hunt/test/fixtures`; no production file imports that folder; no test writes `checked: true` into the shipped pack; every property declares at least 100 runs.
    - _Requirements: 1.2, 1.3, 1.5, 1.6, 13.2, 13.4, 15.8, 15.15, 15.1, 15.2, 15.17, 1.1, 1.7_

- [x] 12. Checkpoint 2 - feature and tests build clean
  - Run `npm run verify` at the repository root and read the exit code.
  - The expected result is exit code 0 with all screens wired and P1 through P5 and D1 through D15, D17, and D18 in place.
  - If the run fails only in the `calculatorPassThrough` property test in `packages/checked-facts-mcp`, report the seed and run this checkpoint once more; change nothing in that package.
  - This checkpoint covers D16 for the work so far.
  - _Requirements: 13.1, 13.3, 13.5, 14.1, 14.2, 14.3, 14.4_

- [x] 13. GATED Edit 1: amend the App 1 spec
  - [x] 13.1 Amend only the scoped App 1 requirements text
    - File: `.kiro/specs/midnight-code-hunt/requirements.md`
    - Make only the amendments that Conflicts items 2, 3, and 5 of the spanish-book-terms requirements need: Timed display code may gain this feature's display path, the picker may show the control and its three lines, and result and Guided end rows may show wording, an edition label, and the indicator.
    - Change nothing else in that file and do not edit the App 1 design or tasks in this task.
    - This is Gated Edit 1, approved November 18, 2026.
    - _Requirements: 14.3, Conflicts 2, 3, 5, Gated Edit 1_

- [x] 14. GATED Edit 2: describe the feature in product steering
  - [x] 14.1 Add the App 1 feature description
    - File: `.kiro/steering/product.md`
    - Describe Spanish Book Terms under App 1 only.
    - Use only facts stated in `requirements.md`. Use the name Spanish Book Terms. Write no Spanish words. Make no claim about results for learners. Change nothing about any other app or feature.
    - Change nothing else in that file.
    - This is Gated Edit 2, approved November 18, 2026.
    - _Requirements: 14.3, Gated Edit 2_

- [x] 15. Final verification
  - Run `npm run verify` at the repository root and read the exit code; it must be 0.
  - Run `git status --short` and confirm the only paths listed are files from the design's two files tables, the three gated paths, and `.kiro/specs/spanish-book-terms/tasks.md`.
  - If `npm run verify` fails only in the `calculatorPassThrough` property test in `packages/checked-facts-mcp`, report the seed and run this final verification once more; change nothing in that package.
  - Commit the work to the `spanish-book-terms` branch and push it. Never commit to `main` and never merge. If the session opens a pull request, leave it open and unmerged.
  - Then report: the exit code and the test counts of each checkpoint and of the final run; any seed reported; every file changed; and any task that stopped, with the check and its output.
  - This final task covers D16 and closes the spec.
  - _Requirements: 13.1, 13.3, 13.5, 14.1, 14.2, 14.3, 14.4, 15.1 through 15.17_
