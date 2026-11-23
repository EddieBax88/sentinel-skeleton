# Implementation Plan: Instrument Panel

This file is the task list for the build of the `instrument-panel` spec. A builder who reads only this file, `design.md`, and `requirements.md` in this folder can finish the build. Section numbers ("design section 5.3") and edit numbers ("E21") refer to `design.md`. Requirement numbers ("R4.5") refer to `requirements.md`. The base commit of the branch is `79308b9`; the commit of the founder-approved design is `387d5c5`.

## Build rules

These rules restate rules 5 to 16 of `requirements.md` (N3) for the builder. They apply to every task.

5. **Task 1 is the one `npm install` of the build** (the two font packages and the workspace dependency). If a package fails to install, stop and report. No other task installs anything.
6. **One commit for each task**, with the message `instrument-panel: task N, ` followed by a few words (each task below gives the message). Push at each checkpoint (tasks 15 and 20), after the final checkpoint, and at the end: `git push origin instrument-panel`.
7. **Each tier ends with a checkpoint task:** a fresh `npm ci` at the repository root, then `npm run verify` at the repository root, with the exit code and the test count of each workspace recorded in `.kiro/specs/instrument-panel/proofs.md`. If it fails, stop and report. Do not start the next tier.
8. **A guard test counts only after it has been shown to fail.** For each guard of design section 11.3, the task that adds it also runs its Planted_Case, records the failing output, restores the file, and shows `git status` clean. The procedure keeps one commit for the task: (a) write the guard and its paired test, and stage the task's work with `git add`; (b) apply the Planted_Case to a real file of the app (a temporary file for a Planted_Case that names one), without staging it; (c) run the guard and copy the failing output, with the Planted_Case, under the heading of the guard in `proofs.md`, then stage `proofs.md`; (d) restore the real file (`git checkout -- <file>` for a tracked file, delete the temporary file otherwise); (e) run `git status --porcelain` and check that nothing is unstaged or untracked; (f) commit.
9. **No test and no task may hold a count of the shipped data as a literal.** Counts are read at run time (design section 11, and guard G19).
10. **No optional task.** No task is marked with an asterisk. Every task is required.
11. **When a test, a rule, or a requirement rejects something, do not work around it.** Do not delete or weaken a requirement or a test, and do not change a file under `packages/trail-rung`, `midnight-code-hunt`, `packages/skeleton-core`, or `packages/checked-facts-mcp`. Stop, commit nothing more, and report which task and which rule.
12. **Add no on-screen wording that `requirements.md` does not give, and no code-book text.**
13. **The last task writes `build-report.md`** (task 24): every task's commit hash; the test count of each workspace; the edit-list gate B04 printing `RESULT: OK`; the output of `git diff --stat 387d5c5..HEAD` for the four packages above, which must print nothing; each guard's real-file proof (B02); the added size of `dist`; and the browser measurement B01. If no browser can start in the build session, write that plainly under B01 and record no measured number: an estimate is never written as a measurement.
14. **The build delivers on the branch `instrument-panel` only.** No merge to `main` and no pull request.
15. **Tasks are checked off in this file as they finish.** Change `- [ ]` to `- [x]` in the same commit as the task.
16. **Tasks run one at a time, in the order written.** No two tasks run at the same time. Each task depends on the task before it: start a task only when the previous task is committed and its gate passed.

**How a task gate works.** Each task ends with its gate (given in the task) and then its commit. Unless the task says otherwise, the gate is: in `dead-circuit-check`, `npm run typecheck`, `npm run check:static`, and `npm run test`, all exit 0. A task that adds a test adds only the tests it names (by the ID of design section 11), in the file the design gives for that ID. A test that must fail before the code exists is written after the code, in the same task.

**How to apply an edit of design section 10.2.** The line numbers there are the lines of the base commit `79308b9`. They shift when earlier edits change the same file. Find the old text of the edit (it must match exactly one place, except for an insert edit, which names the line it follows by that line's old text), replace it with the new text, and leave every other line as it is. After the last edit of a file, `git diff` for that file shows only the listed edits.

**Writing rules for new source.** New source and comments must pass the content scan of the app: no whole word `tab`, no step count, no gendered pronoun, and none of `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon` (write "keyboard focus" for the first). No color value outside `theme.css`. No `animate-*` class. Plain ASCII in the new files, except the `\u2014` escape for the fault word.

## Tasks


### Tier 1

- [x] **1. Install the package, the fonts, and the font check**
  - Commit message: `instrument-panel: task 1, install`
  - Depends on: the base commit of the branch (the design commits).
  - Files: `package.json` (root lock file); `dead-circuit-check/package.json`; `dead-circuit-check/vite.config.ts`; `dead-circuit-check/tsconfig.json`; `dead-circuit-check/src/main.tsx`; `dead-circuit-check/scripts/check-fonts.mjs` (copy); `dead-circuit-check/scripts/check-fonts.test.ts` (copy); `dead-circuit-check/scripts/check-fonts.guard.test.ts` (new); `dead-circuit-check/scripts/packageDeps.test.ts` (new); `dead-circuit-check/src/alias.trail-rung.smoke.test.ts` (new); `.kiro/specs/instrument-panel/proofs.md` (new)
  - Criteria: R4.7, R4.8, R4.9, R4.13
  - Do:
    - Start from a clean checkout of the branch at the last commit. Run `npm ci` at the repository root, then `npm run build` in `dead-circuit-check`. Add up the size in bytes of every file under `dead-circuit-check/dist` and write the number and the command under the heading `Baseline dist size` in a new file `.kiro/specs/instrument-panel/proofs.md`. This file also collects the guard proofs (Build rules, rule 8).
    - Edit `dead-circuit-check/package.json` as design section 3 says: add the dependencies `@fontsource/barlow-condensed` `5.3.0`, `@fontsource/ibm-plex-mono` `5.3.0`, and `@sentinel/trail-rung` `0.1.0`; add the script `check:fonts` (`node scripts/check-fonts.mjs`); append `&& npm run check:fonts` to `verify`.
    - Run the one `npm install` of the build, at the repository root. If a package fails to install, stop and report (rule 5). Check the lock file diff: `git diff --numstat package-lock.json` must show no deleted line. If npm dropped metadata from existing entries, restore those lines so the diff only adds.
    - Edit `vite.config.ts` (the `@sentinel/trail-rung` alias to `../packages/trail-rung/src/index.ts`, and `resolve.dedupe` of `react` and `react-dom`), `tsconfig.json` (the `paths` entry), and `src/main.tsx` (three font imports before `./styles/index.css`, in the order of design section 3).
    - Copy `midnight-code-hunt/scripts/check-fonts.mjs` and `midnight-code-hunt/scripts/check-fonts.test.ts` to `dead-circuit-check/scripts/` byte for byte (D28). Add the smoke test and `scripts/packageDeps.test.ts` (D27). Add the guard test G09 as `scripts/check-fonts.guard.test.ts`.
    - Run `npm run build`, `npm run check:bundle`, and `npm run check:fonts` in `dead-circuit-check`; all three exit 0. Do not edit any file under `packages/` or `midnight-code-hunt/`.
  - Edits: none
  - Tests: D27, D28, G09
    - D27 (`src/alias.trail-rung.smoke.test.ts` and `scripts/packageDeps.test.ts`): `@sentinel/trail-rung` resolves through the alias; `package.json` lists `@sentinel/trail-rung` 0.1.0 and the two fonts at 5.3.0; `vite.config.ts` and `tsconfig.json` name the alias and the path.
    - D28 (`scripts/check-fonts.test.ts` (copy)`): The `dist` cases; the font imports in `main.tsx` in order; the exact pins; no font file or license text under any `src`; `THIRD_PARTY_LICENSES` holds each font's license text word for word.
    - G09 (`scripts/check-fonts.guard.test.ts`): `check-fonts.mjs` fails on a remote font address and on a `dist` with no `.woff2`.
      - Planted_Case and proof (rule 8): A temporary `dist` with `url(https://fonts.example.test/a.woff2)`, and one with no `.woff2` file. Record the failing output under `G09` in `proofs.md`, restore the file, and show `git status` clean.
  - Gate: In `dead-circuit-check` run `npm run typecheck`, `npm run check:static`, and `npm run test`. All three must exit 0 before the commit.
  - Check off this task in this file in the same commit.

- [x] **2. Words, Preset data, and the Live-only mark**
  - Commit message: `instrument-panel: task 2, words and data`
  - Depends on: task 1 committed and its gate passed.
  - Files: `dead-circuit-check/src/copy/strings.ts`; `dead-circuit-check/src/data/types.ts`; `dead-circuit-check/src/data/boxFill.data.ts`; `dead-circuit-check/src/data/conduitFill.data.ts`; `dead-circuit-check/src/data/motor.data.ts`; `dead-circuit-check/src/logic/presets.ts` (new); `dead-circuit-check/src/ui/PresetButtons.tsx`; `dead-circuit-check/src/ui/LiveCalculator.tsx` (`presetItems` only); `dead-circuit-check/src/App.tsx`; `dead-circuit-check/test/data/shipped.test.ts`
  - Criteria: R4.12, R5.1, R5.2, R5.3, R5.8, R5.10, R5.11, R5.12, R12.10
  - Do:
    - Add the `FIXED` entries of design section 2.1 to `strings.ts`, exactly as written there. The fault word is written with the escape `\u2014`. Add no other wording.
    - Add `liveOnly` to `PresetCommon` (design 2.2). Make every Preset `label` in the three Data_Sets hold the matching `FIXED` constant (the five labels are stored once, in `strings.ts`). Add the two Presets `overfilled-box` (after `four-inch-square-box`) and `undersized-conductor` (after `five-hp-motor`) with the values of design 2.2, `liveOnly: true`, and no `why`.
    - Add `src/logic/presets.ts` (`firstPreset`, `stepPresets`, design 2.3). Add `liveOnly` to `PresetItem`; make `presetItems` copy it; make `App.tsx` offer `stepPresets(choices)` in the step mode.
    - Apply the edits E53 to E56 on `test/data/shipped.test.ts` (find each by its old text).
    - Add the tests below. G11 plants a fixture Data_Set whose Live-only Preset is offered by a copy of `App.tsx` with the filter removed; follow the guard procedure of rule 8.
  - Edits: E53, E54, E55, E56
    - `dead-circuit-check/test/data/shipped.test.ts`: E53 line 18 (GE5); E54 line 45 (GE5); E55 line 46 (GE5); E56 line 62 (GE5)
  - Tests: D11, P16, G01, G11
    - D11 (`test/data/presets.test.ts`): The five Presets, their labels and order across the Registry; each label has one literal (in `strings.ts`); the `liveOnly` marks; no `why` on the two new Presets; the key references of the two new Presets; the statuses of the "Overfilled box" and "Undersized conductor" Presets read from `calculate`; the "5 HP motor" Preset keeps no chosen size.
    - P16 (`src/logic/presets.property.test.ts`): `firstPreset` returns the first item with a button (none when none has one); `stepPresets` returns every item with a button and not `liveOnly`, in order.
    - G01 (`test/guards/energized.guard.test.ts`): The word "Energized" is in no source, data, copy, or doc file of the app.
      - Planted_Case and proof (rule 8): A temporary source file that holds the word. Record the failing output under `G01` in `proofs.md`, restore the file, and show `git status` clean.
    - G11 (`test/guards/liveOnly.guard.test.ts`): Step_By_Step offers no Preset whose Data_Set entry has `liveOnly: true`.
      - Planted_Case and proof (rule 8): A fixture Data_Set whose Live_Only_Preset is offered by a copy of `App.tsx` that skips the filter. Record the failing output under `G11` in `proofs.md`, restore the file, and show `git status` clean.
  - Gate: In `dead-circuit-check` run `npm run typecheck`, `npm run check:static`, and `npm run test`. All three must exit 0 before the commit.
  - Check off this task in this file in the same commit.

- [x] **3. Tokens, theme, and the removal of the art**
  - Commit message: `instrument-panel: task 3, tokens, theme, art`
  - Depends on: task 2 committed and its gate passed.
  - Files: `dead-circuit-check/src/styles/theme.css`; `dead-circuit-check/src/styles/index.css`; `dead-circuit-check/src/ui/**` (class changes only); `dead-circuit-check/src/ui/diagrams/**`; `dead-circuit-check/src/ui/motifs/` (delete); `dead-circuit-check/src/ui/Shell.tsx` (art and the h1 class only); `dead-circuit-check/test/content/contrast.test.ts`; `dead-circuit-check/test/content/tokens.test.ts`; `dead-circuit-check/src/ui/diagrams/MotorDiagram.fit.test.tsx`; `dead-circuit-check/src/ui/Shell.test.tsx`
  - Criteria: R3.9, R4.1, R4.2, R4.3, R4.4, R4.5, R4.6, R4.10, R4.11, R4.14, R7.8, R12.3, R12.12
  - Do:
    - Rewrite `theme.css` with the token table of design section 9.1 (dark values in `@theme`, light values in `[data-theme="light"]`; `--color-over` is the alias `var(--color-fault)` written once; remove `surface`, `ok`, `motif`, `motif-warm`; add `--font-mono` and `--font-label`).
    - In `index.css` add the eleven Rung_Tokens in `:root` as `var(...)` references (design 9.1), and the rule `h1, h2, h3, label, legend { font-family: var(--font-label); }`. Do not add any color literal outside `theme.css`.
    - Make the class changes of design section 5.4 in every file named there, including the Shell `<h1>` class (`text-primary` to `text-ink`). Delete the four motif components, their folder, and their imports and uses in `Shell.tsx`; change nothing else in `Shell.tsx` yet (task 4 does). The result: no `surface`, `ok`, or `motif` class remains in non-test source.
    - Apply the edits E5, E6 (`Shell.test.tsx`) and E9 to E21 (the `theme.css` comment, `tokens.test.ts`, `contrast.test.ts`, and `MotorDiagram.fit.test.tsx` line 90). The `contrast.test.ts` edits include the new `resolveAliases` helper applied after the light merge (Gated Edit 2 (d)).
    - Extend `contrast.test.ts` with the pairs of Requirement 12 criterion 12 (D13) and add the other tests below. Follow the guard procedure of rule 8 for G02, G03, G04, and G15 (G03 plants a temporary file that imports `./motifs/Bat`).
  - Edits: E5, E6, E9, E10, E11, E12, E13, E14, E15, E16, E17, E18, E19, E20, E21
    - `dead-circuit-check/src/ui/Shell.test.tsx`: E5 line 55 (GE1); E6 line 58 (GE1)
    - `dead-circuit-check/src/styles/theme.css`: E9 line 2 (GE2)
    - `dead-circuit-check/test/content/tokens.test.ts`: E10 line 4 (GE2); E11 line 91 (GE2); E12 line 93 (insert after) (GE2); E13 line 99 (GE2)
    - `dead-circuit-check/test/content/contrast.test.ts`: E14 line 29 (insert after) (GE2); E15 line 78-79 (GE2); E16 line 86-87 (GE2); E17 line 96 (GE2); E18 line 99 (GE2); E19 line 104 (GE2); E20 line 122-126 (GE2)
    - `dead-circuit-check/src/ui/diagrams/MotorDiagram.fit.test.tsx`: E21 line 90 (GE2 (g))
  - Tests: D13, D31, D04, D32, G02, G03, G04, G15
    - D13 (`test/content/contrast.test.ts` (extended)`): Every pair of the matrix of section 9.2 in both themes (text 4.5, shapes 3.0), the focus ring, `on-primary` on `primary`, `fault` on `over-tint`, and the hue gap of `fault` and `primary`.
    - D31 (`src/ui/diagrams/colors.test.tsx`): Within marks carry `fill-live` or `stroke-live`, over marks carry the `over` classes, no Diagram class names a removed token, and the hatch, dashed outline, icon, and words stay.
    - D04 (`src/ui/theme.rung.test.tsx`): Dark on load; after the Theme_Changer, light; the Calculator, inputs, Preset, and mode stay; every Rung_Token is defined by `index.css` under `:root` for both themes.
    - D32 (`src/ui/screens.look.test.tsx`): On each screen (Live, each Step stage, the end screen, the Preset prompt, the cannot-start message, the production empty message, the waiting message): no art, headings use `text-ink`, no removed token, no "Energized".
    - G02 (`test/guards/removedTokens.guard.test.ts`): No source file names a removed color token (`ok`, `motif`, `motif-warm`, `surface`) in a class, a style, or a `var()`.
      - Planted_Case and proof (rule 8): A temporary source file with `fill-ok`. Record the failing output under `G02` in `proofs.md`, restore the file, and show `git status` clean.
    - G03 (`test/guards/art.guard.test.ts`): No moon, bat, cobweb, or pumpkin component, file, or import remains.
      - Planted_Case and proof (rule 8): A temporary file that imports `./motifs/Bat`. Record the failing output under `G03` in `proofs.md`, restore the file, and show `git status` clean.
    - G04 (`test/guards/rungTokens.guard.test.ts`): Every `--rung-*` name that `rung.css` reads (found at run time) is set in `index.css` as a `var(--color-...)` or `var(--font-...)` reference and holds no color literal; every referenced `--color-*` exists in both theme blocks or in the dark block.
      - Planted_Case and proof (rule 8): A temporary stylesheet that leaves out `--rung-dead-text`. Record the failing output under `G04` in `proofs.md`, restore the file, and show `git status` clean.
    - G15 (`test/guards/primaryUse.guard.test.ts`): `text-primary` and `border-primary` appear only on links, the focus ring, and the one primary action button; headings and selected choices use `ink`.
      - Planted_Case and proof (rule 8): A temporary component with `<h1 className="text-primary">`. Record the failing output under `G15` in `proofs.md`, restore the file, and show `git status` clean.
  - Gate: In `dead-circuit-check` run `npm run typecheck`, `npm run check:static`, and `npm run test`. All three must exit 0 before the commit.
  - Check off this task in this file in the same commit.

- [x] **4. The Shell and the page columns**
  - Commit message: `instrument-panel: task 4, Shell and columns`
  - Depends on: task 3 committed and its gate passed.
  - Files: `dead-circuit-check/src/ui/Shell.tsx`; `dead-circuit-check/src/ui/PageColumn.tsx` (new); `dead-circuit-check/src/App.tsx`; `dead-circuit-check/src/ui/StepByStep.tsx`; `dead-circuit-check/src/ui/LiveCalculator.tsx` (wrapper only); `dead-circuit-check/test/guards/noSound.guard.test.ts` (new)
  - Criteria: R10.6
  - Do:
    - Change `Shell.tsx` as design 5.1 says: the root loses `overflow-hidden`; the header and the mode area use `max-w-6xl`; `<main>` becomes `flex w-full flex-1 flex-col` with no width, padding, or gap.
    - Add `PageColumn` (design 5.2). Wrap in it every screen that `<main>` used to center: the Preset choice of the step mode, the production empty message, the waiting message, the choose-a-Preset and cannot-start messages, every part of `StepBody`, and (for now) the whole `LiveCalculator` body. Task 10 replaces the last wrapper. No test changes: every existing test must pass as it is.
    - Add the guard G10 (no sound code). It plants a temporary source file with `new AudioContext()`. Follow rule 8.
  - Edits: none
  - Tests: G10
    - G10 (`test/guards/noSound.guard.test.ts`): No source file names `AudioContext`, `webkitAudioContext`, `new Audio`, `HTMLAudioElement`, or an audio file extension.
      - Planted_Case and proof (rule 8): A temporary source file with `new AudioContext()`. Record the failing output under `G10` in `proofs.md`, restore the file, and show `git status` clean.
  - Gate: In `dead-circuit-check` run `npm run typecheck`, `npm run check:static`, and `npm run test`. All three must exit 0 before the commit.
  - Check off this task in this file in the same commit.

- [x] **5. The Rung_Model_Function**
  - Commit message: `instrument-panel: task 5, rung model`
  - Depends on: task 4 committed and its gate passed.
  - Files: `dead-circuit-check/src/logic/rungModel.ts` (new); `dead-circuit-check/src/logic/trailSets.ts` (`rowLabel`); `dead-circuit-check/src/ui/TrailPanel.tsx` (use `rowLabel`); `dead-circuit-check/test/support/` (generators); `dead-circuit-check/test/guards/modelPurity.guard.test.ts` (new)
  - Criteria: R1.1, R1.2, R1.3, R1.4, R1.5, R1.6, R1.7, R1.8, R1.9, R1.10, R1.11, R1.12, R1.13, R1.14, R2.7, R3.1, R3.6, R4.12, R11.1, R11.2, R11.3, R11.4, R11.5, R11.6, R11.7, R11.8, R11.9, R11.10, R11.11, R11.12, R11.14, R12.9
  - Do:
    - Add `rungModel.ts` with `summarize` and `buildRungModel` exactly as design section 2.4 declares them: no Data_Set input; the series rule of Requirement 1 criterion 4; the table of criterion 14; the Meter state word of Change M1 (the Check label, a colon, one space, then the existing status word, joined with a template and no new literal). The Readout is the Meter.
    - Add `rowLabel(row)` to `trailSets.ts` and make `TrailPanel.tsx` use it for its rows (the rows still render as today in this task).
    - Add the generators of design section 11.1 under `test/support/`. Add the property tests below, each with `numRuns` of at least 100, and the copy test D10. Follow rule 8 for G14 (plant a temporary model file that calls `Date.now()`).
  - Edits: none
  - Tests: P01, P02, P03, P04, P05, P06, P07, P08, P09, P10, P11, P13, P15, D10, G14
    - P01 (`src/logic/rungModel.light.property.test.ts`): The Light is lit if and only if there is a result and every Check_Status is "within".
    - P02 (`src/logic/rungModel.series.property.test.ts`): Each Check_Contact equals an independent oracle written in the test: Closed before the first non-"within" Check; that Check is the Fault_Contact for "over", Open for null or no result; every later Check_Contact is "No power".
    - P03 (`src/logic/rungModel.fault.property.test.ts`): At most one Fault_Contact; one exists if and only if the first non-"within" Check has the status "over".
    - P04 (`src/logic/rungModel.order.property.test.ts`): No Contact (trail or check) after a Contact that is not Closed is Closed.
    - P05 (`src/logic/rungModel.trail.property.test.ts`): The Trail_Contacts equal the Trail_Rows in number, order, label (level name, "Keyword"), pick, and state Closed.
    - P06 (`src/logic/rungModel.pure.property.test.ts`): The same input gives an equal Rung_Model; the input is deep-frozen before the call and is unchanged.
    - P07 (`src/logic/rungModel.norule.property.test.ts`): `calculate` is called zero times (a spy); changing `numbers`, `usedKeys`, `candidates`, `breakdown`, or `overall` without changing the `parts` statuses changes no Contact_State, Light, or Meter state word.
    - P08 (`src/logic/rungModel.motor.property.test.ts`): The breaker Contact is "No power" after a conductor Contact that is not Closed, whatever the breaker's own status; `toDiagramVM` of the same result is unchanged by the rung.
    - P09 (`src/logic/rungModel.meter.property.test.ts`): The Readout equals the Meter reading and state word; the reading is "--" with no state word if and only if there is no result; the word under an unlit Light is "Open circuit" if and only if a Fault_Contact exists, else "No result yet"; the state word is the one of Requirement 1 criterion 7, including the motor words "Conductor check: Too small" and "Breaker check: Over the maximum" (Change M1), built in the test from `FIXED.checkConductor`, `FIXED.checkBreaker`, and `STATUS_WORDS`, and the unchanged "Over the limit" for box fill and conduit fill.
    - P10 (`src/logic/rungModel.count.property.test.ts`): Contact_Count is Trail_Rows plus Checks of the kind; Check labels and order are the D1 labels.
    - P11 (`src/logic/rungModel.sweep.property.test.ts`): The sweep input's `lit` equals the model's Light, and `sweepFrame` at its last tick has `lightLit` equal to it.
    - P13 (`src/logic/rungModel.table.property.test.ts`): For every row of the table of Requirement 1 criterion 14 (read from a typed copy of the table in the test, with the motor Meter words of Change M1), the model gives that row's states, Light, word, and Meter state word.
    - P15 (`src/logic/rungModel.value.property.test.ts`): Each Check_Contact pick is the Check_Value formatted as the result list formats it in every state, and "--" when there is no result.
    - D10 (`test/content/instrumentPanel.copy.test.ts`): Each D1 and N1 string equals its stored value character for character (including U+2014); each is in `FIXED`, in no `PROSE` entry; the content scan, the copy rules, and the reading-level tests run on them; the word "Energized" appears in no source, data, copy, or rendered text; the two motor fault words of Change M1 equal the Check label, a colon, one space, and the existing status word, and the source holds no literal of either full phrase.
    - G14 (`test/guards/modelPurity.guard.test.ts`): `rungModel.ts`, `endResult.ts`, and `presets.ts` import no React, no module that reads a clock or a store, and use no `Date`, `Math.random`, `localStorage`, or `document`.
      - Planted_Case and proof (rule 8): A temporary model file that calls `Date.now()`. Record the failing output under `G14` in `proofs.md`, restore the file, and show `git status` clean.
  - Gate: In `dead-circuit-check` run `npm run typecheck`, `npm run check:static`, and `npm run test`. All three must exit 0 before the commit.
  - Check off this task in this file in the same commit.

- [x] **6. The End_Result and the test-wide guards**
  - Commit message: `instrument-panel: task 6, end result, guards`
  - Depends on: task 5 committed and its gate passed.
  - Files: `dead-circuit-check/src/logic/endResult.ts` (new); `dead-circuit-check/test/guards/numRuns.guard.test.ts` (new); `dead-circuit-check/test/guards/noCounts.guard.test.ts` (new)
  - Criteria: R10.2, R11.1, R11.15, R12.1
  - Do:
    - Add `endResult.ts` (`PICK_INPUT`, `endResult`) as design section 2.5 declares it. Nothing uses it yet.
    - Add P14. Add the guards G18 (every property test file sets `numRuns` of at least 100) and G19 (no numeric count literal against a Data_Set-derived collection in the new tests, with the allow-list of design 11.3). If G19 finds a literal in a test of tasks 1 to 5, fix that test; do not widen the allow-list. Follow rule 8: plant a property file with `numRuns: 10` for G18, and `expect(rows).toHaveLength(5)` for G19.
  - Edits: none
  - Tests: P14, G18, G19
    - P14 (`src/logic/endResult.property.test.ts`): `endResult` writes each accepted size into the input of `PICK_INPUT`; with the Minimum_Answers accepted, every Check_Status is "within", and the rung built from it is all Closed with the Light lit.
    - G18 (`test/guards/numRuns.guard.test.ts`): Every `*.property.test.ts` and `*.property.test.tsx` file of this spec sets `numRuns` to at least 100.
      - Planted_Case and proof (rule 8): A temporary property file with `numRuns: 10`. Record the failing output under `G18` in `proofs.md`, restore the file, and show `git status` clean.
    - G19 (`test/guards/noCounts.guard.test.ts`): New test files hold no numeric literal in `toHaveLength(...)`, `.length).toBe(...)`, or `.toEqual([N...` against a collection derived from a Data_Set (rows, contacts, sizes, presets), apart from an allow-list of structural constants (the 11 Rung_Tokens, the 2 rail tags).
      - Planted_Case and proof (rule 8): A temporary test with `expect(rows).toHaveLength(5)`. Record the failing output under `G19` in `proofs.md`, restore the file, and show `git status` clean.
  - Gate: In `dead-circuit-check` run `npm run typecheck`, `npm run check:static`, and `npm run test`. All three must exit 0 before the commit.
  - Check off this task in this file in the same commit.

- [x] **7. RungPanel (final state) and RungBand**
  - Commit message: `instrument-panel: task 7, RungPanel`
  - Depends on: task 6 committed and its gate passed.
  - Files: `dead-circuit-check/src/ui/RungPanel.tsx` (new); `dead-circuit-check/src/ui/RungBand.tsx` (new); `dead-circuit-check/test/guards/noRungOverride.guard.test.ts` (new)
  - Criteria: R2.2, R2.5, R4.13, R6.1, R6.4, R7.3, R7.4, R12.2
  - Do:
    - Add `RungPanel` as design section 2.7 declares it, with this limit for now: the `sweepId` prop is accepted and ignored, and every frame is `staticFrame(model.sweepInput, true)`. Map the model to the Shared_View props as 2.7 says (`meterPending` equal to `meter`; the unlit word empty when the final Light is lit). Add `RungBand` (design 5.2).
    - Add the tests below. G05 plants a temporary stylesheet with `.tr-step { padding: 0; }`. Follow rule 8.
  - Edits: none
  - Tests: D01, D02, G05
    - D01 (`src/ui/RungPanel.states.test.tsx`): Renders pass, fail, no power, and no result for box fill, conduit fill, and motor; checks each state word, `data-state`, the badge mark, the drawing `data-shape`, the Light label and unlit word, and the Meter text.
    - D02 (`src/ui/RungPanel.table.test.tsx`): Renders each row of the table of Requirement 1 criterion 14 and the motor with no chosen size.
    - G05 (`test/guards/noRungOverride.guard.test.ts`): No stylesheet or class string of the app selects a `.tr-` class of the Shared_Rung.
      - Planted_Case and proof (rule 8): A temporary stylesheet with `.tr-step { padding: 0; }`. Record the failing output under `G05` in `proofs.md`, restore the file, and show `git status` clean.
  - Gate: In `dead-circuit-check` run `npm run typecheck`, `npm run check:static`, and `npm run test`. All three must exit 0 before the commit.
  - Check off this task in this file in the same commit.

- [x] **8. The Readout**
  - Commit message: `instrument-panel: task 8, Readout`
  - Depends on: task 7 committed and its gate passed.
  - Files: `dead-circuit-check/src/ui/Readout.tsx` (new); `dead-circuit-check/test/guards/noLiveRegion.guard.test.ts` (new)
  - Criteria: R2.8, R3.5, R3.8, R4.7, R7.2, R7.5
  - Do:
    - Add `Readout` as design section 2.10 and 5.3 give it: two spans, the classes of the height arithmetic of 5.3, no role, no `aria-*`, no heading.
    - Add the tests below. G08 checks the rung and the Readout; plant markup with `aria-live="polite"` on the Readout. Follow rule 8.
  - Edits: none
  - Tests: D20, G08
    - D20 (`src/ui/Readout.test.tsx`): The Readout holds one or two spans, no heading, no role; the class contract of the compact height (`leading-7`, `leading-5`, `py-2`, `flex-wrap`); the number span uses `font-mono`.
    - G08 (`test/guards/noLiveRegion.guard.test.ts`): No element inside the rung, the Light, the Meter, or the Readout has `role` of `status`, `alert`, or `log`, `aria-live`, or `aria-atomic`.
      - Planted_Case and proof (rule 8): Markup with `aria-live="polite"` on the Readout. Record the failing output under `G08` in `proofs.md`, restore the file, and show `git status` clean.
  - Gate: In `dead-circuit-check` run `npm run typecheck`, `npm run check:static`, and `npm run test`. All three must exit 0 before the commit.
  - Check off this task in this file in the same commit.

- [x] **9. TrailPanel with the rung**
  - Commit message: `instrument-panel: task 9, TrailPanel rung`
  - Depends on: task 8 committed and its gate passed.
  - Files: `dead-circuit-check/src/ui/TrailPanel.tsx`; `dead-circuit-check/src/ui/LiveCalculator.tsx` (pass `calc`); `dead-circuit-check/src/ui/TrailPanel.test.tsx`; `dead-circuit-check/src/ui/LiveCalculator.test.tsx`
  - Criteria: R2.1, R2.3, R2.9
  - Do:
    - Change `TrailPanel` as design section 2.8 says: the new `calc` prop (`TrailCalc`), the rung in a `RungBand` in place of the row list, `calc.onMethodChange` called on a Method change, the heading, the "Unconfirmed trail" label, the Method choice, the hint, and the citation kept.
    - Make `LiveBody` pass `calc={{ kind, result, sweepId: null }}` for now (task 11 adds the sweep id).
    - Apply the edits E24 to E41 (`TrailPanel.test.tsx` and `LiveCalculator.test.tsx` line 75). Add the test below.
  - Edits: E24, E25, E26, E27, E28, E29, E30, E31, E32, E33, E34, E35, E36, E37, E38, E39, E40, E41
    - `dead-circuit-check/src/ui/TrailPanel.test.tsx`: E24 line 8 (insert after) (GE3); E25 line 11 (insert after) (GE3); E26 line 63-67 (GE3); E27 line 82 (GE3); E28 line 88 (GE3); E29 line 103 (GE3); E30 line 106 (GE3); E31 line 74 (GE3); E32 line 86 (GE3); E33 line 92 (GE3); E34 line 101 (GE3); E35 line 105 (GE3); E36 line 113 (GE3); E37 line 117 (GE3); E38 line 124 (GE3); E39 line 132 (GE3); E40 line 141 (GE3)
    - `dead-circuit-check/src/ui/LiveCalculator.test.tsx`: E41 line 75 (GE3)
  - Tests: D15
    - D15 (`src/ui/TrailPanel.rung.test.tsx`): The heading, the "Unconfirmed trail" label, the Method choice, the hint, and the citation stay; the rung replaces the rows; the rung follows the Selected_Method; the panel takes only the documented props.
  - Gate: In `dead-circuit-check` run `npm run typecheck`, `npm run check:static`, and `npm run test`. All three must exit 0 before the commit.
  - Check off this task in this file in the same commit.

- [x] **10. The Live screen skeleton**
  - Commit message: `instrument-panel: task 10, Live skeleton`
  - Depends on: task 9 committed and its gate passed.
  - Files: `dead-circuit-check/src/ui/LiveCalculator.tsx`; `dead-circuit-check/src/styles/index.css`; `dead-circuit-check/src/App.tsx`; `dead-circuit-check/test/guards/placement.guard.test.ts` (new); `dead-circuit-check/test/guards/readoutPin.guard.test.ts` (new); `dead-circuit-check/test/guards/band.guard.test.ts` (new)
  - Criteria: R2.4, R2.5, R2.6, R2.7, R3.2, R3.3, R3.4, R3.7, R3.10, R5.7, R6.1, R6.2, R6.3, R6.5, R6.7, R6.8, R9.3, R9.4, R10.11, R12.2, R12.4
  - Do:
    - Rebuild the markup of `LiveBody` as the single-column version of design section 5.3: the `.live` parent, the sticky Readout bar (`summarize(kind, result).meter` into `Readout`), the columns container with `grid-cols-1` (no `lg:` classes yet), the Trail_Panel as the band, and the study-aid line. Remove the temporary `PageColumn` wrapper of task 4 for the Live screen. Keep every existing `data-testid`, heading, and section label.
    - Add to `index.css` the variable `--readout-offset: 4.5rem` and the rule `.live :is(a[href], button, input, select, textarea, [tabindex]) { scroll-margin-top: var(--readout-offset); }` (design 5.3).
    - Add the tests below. Follow rule 8 for the three guards: G06 plants markup that wraps the rung in `<div class="flex">`; G07 plants `overflow-hidden` on the Shell root; G12 plants a band with `max-w-3xl`.
  - Edits: none
  - Tests: D03, D05, D17, D18, D22, G06, G07, G12
    - D03 (`src/ui/LiveCalculator.motor.rung.test.tsx`): With the rung showing "No power" on the breaker contact, the existing Status_Labels, the Motor_Diagram blocks, the result list, the hint, and the citation still state each result on its own.
    - D05 (`src/ui/layout.rung.test.tsx`): For every Data_Set and Method (counts read at run time) and the widths 320, 390, 1000, 1104, 1180, 1280, 1920: the expected layout from the `rung.css` thresholds, `data-steps` equal to the Contact_Count, DOM order rail, list, light block, rail; the Method change flips `data-steps`.
    - D17 (`src/ui/LiveCalculator.invalid.test.tsx`): An invalid input shows the no-result state: first Check Open, later "No power", picks "--", the Light unlit with "No result yet", the Meter and Readout "--", the result hidden.
    - D18 (`src/ui/LiveCalculator.sameTurn.test.tsx`): After an input change, the rung, the Readout, the Diagram, and the result show the new state in the same event turn; after a Preset activation the text of the result, the Diagram, the Readout, and the Trail_Panel is final in the same turn.
    - D22 (`src/App.readout.test.tsx`): The Readout is absent in Step_By_Step, on the production empty message, and on the waiting message.
    - G06 (`test/guards/placement.guard.test.ts`): The placement contract of section 5.3 for each rendered Live screen and each end screen: from the `.tr-rung` to `<main>`, no grid, no `flex-row`, no width cap, no padding, no overflow class, and every `flex` also `flex-col`.
      - Planted_Case and proof (rule 8): Markup that wraps the rung in `<div class="flex">`. Record the failing output under `G06` in `proofs.md`, restore the file, and show `git status` clean.
    - G07 (`test/guards/readoutPin.guard.test.ts`): The Readout bar has `sticky` and `top-0`; no ancestor up to `<html>` has an `overflow` class or style other than `visible`; `index.css` holds the `scroll-margin-top` rule for focusable elements under `.live` with a value of at least the tallest Readout (66 px); the Rung_Band sits below the bar.
      - Planted_Case and proof (rule 8): The Shell root given `overflow-hidden` again. Record the failing output under `G07` in `proofs.md`, restore the file, and show `git status` clean.
    - G12 (`test/guards/band.guard.test.ts`): The stylesheet and the class contract give the band a content box of at least `min(78rem, 100vw - 2rem)` at the widths of Requirement 6 (checked with a classic scrollbar of 17 px).
      - Planted_Case and proof (rule 8): A band with `max-w-3xl`. Record the failing output under `G12` in `proofs.md`, restore the file, and show `git status` clean.
  - Gate: In `dead-circuit-check` run `npm run typecheck`, `npm run check:static`, and `npm run test`. All three must exit 0 before the commit.
  - Check off this task in this file in the same commit.

- [x] **11. Presets: default load, active mark, first screen**
  - Commit message: `instrument-panel: task 11, Preset default load`
  - Depends on: task 10 committed and its gate passed.
  - Files: `dead-circuit-check/src/ui/PresetButtons.tsx`; `dead-circuit-check/src/ui/LiveCalculator.tsx`; `dead-circuit-check/test/support/clearInputs.ts` (new); `dead-circuit-check/src/ui/LiveCalculator.test.tsx`; `dead-circuit-check/src/ui/LiveCalculator.conduit.test.tsx`; `dead-circuit-check/src/ui/LiveCalculator.display.test.tsx`; `dead-circuit-check/src/ui/LiveCalculator.motor.test.tsx`
  - Criteria: R5.4, R5.5, R5.6, R5.9, R12.5, R12.10
  - Do:
    - Add `activeId` to `PresetButtonsProps` (design 2.12). Change `LiveBody` as 2.12 says: `fields`, `activeId`, and `sweepId` start from `firstPreset(presets)`; an input change clears `activeId` and `sweepId`; a Preset activation sets them; the `choosePreset` line shows only when `!touched && activeId === null`. `sweepId` is held but nothing plays yet.
    - Add `test/support/clearInputs.ts` (the new file of Gated Edit 5 (g); its text is at the end of design section 10.2). Apply the edits E57 to E69 (the nine tests and their four imports). Confirm that `shipped.values.test.ts` is unchanged.
    - Add the tests below.
  - Edits: E57, E58, E59, E60, E61, E62, E63, E64, E65, E66, E67, E68, E69
    - `dead-circuit-check/src/ui/LiveCalculator.test.tsx`: E57 line 65 (insert after) (GE5); E58 line 7 (insert after) (GE5)
    - `dead-circuit-check/src/ui/LiveCalculator.conduit.test.tsx`: E59 line 55 (insert after) (GE5); E60 line 10 (insert after) (GE5)
    - `dead-circuit-check/src/ui/LiveCalculator.display.test.tsx`: E61 line 94 (insert after) (GE5); E62 line 21 (insert after) (GE5); E63 line 145 (insert after) (GE5); E64 line 193 (insert after) (GE5); E65 line 236 (insert after) (GE5); E66 line 313 (insert after) (GE5)
    - `dead-circuit-check/src/ui/LiveCalculator.motor.test.tsx`: E67 line 36 (insert after) (GE5); E68 line 8 (insert after) (GE5); E69 line 43 (insert after) (GE5)
  - Tests: D06, D12
    - D06 (`src/ui/LiveCalculator.first.test.tsx`): First screen: the first Calculator, its First_Preset active, a live result, the rung, and the Readout in the DOM before any input.
    - D12 (`src/ui/LiveCalculator.presets.test.tsx`): The First_Preset loads each time a Calculator is shown (first load, a switch); the active mark shows and clears on an edit; the line `PROSE.choosePreset` is hidden while a Preset is active and shows for a Data_Set with no Preset; Step_By_Step offers no Live_Only_Preset and keeps its own choice.
  - Gate: In `dead-circuit-check` run `npm run typecheck`, `npm run check:static`, and `npm run test`. All three must exit 0 before the commit.
  - Check off this task in this file in the same commit.

- [x] **12. Access and announcements**
  - Commit message: `instrument-panel: task 12, access tests`
  - Depends on: task 11 committed and its gate passed.
  - Files: `dead-circuit-check/src/ui/instrumentPanel.access.test.tsx` (new); `dead-circuit-check/src/ui/LiveCalculator.announce.rung.test.tsx` (new)
  - Criteria: R7.1, R7.2, R7.3, R7.4, R7.5, R7.6, R7.7, R7.9, R12.8
  - Do:
    - Add the two tests below. If one fails, fix the code of the earlier task that caused it (do not weaken the test) and name that task in the commit message body.
  - Edits: none
  - Tests: D09, D26
    - D09 (`src/ui/instrumentPanel.access.test.tsx`): The Readout text equals the Meter text; neither holds a live region; exactly one polite live region on each screen; the rung is an ordered list whose items hold label, pick, and state word in that order; no heading, button, link, or other control added; one `<h1>` and `lang="en"`; the tab order equals the DOM order, including the grid; every accessible name holds its visible text.
    - D26 (`src/ui/LiveCalculator.announce.rung.test.tsx`): The existing announcement texts are unchanged; a change in the rung (a Method change, a Preset activation) posts no announcement of its own.
  - Gate: In `dead-circuit-check` run `npm run typecheck`, `npm run check:static`, and `npm run test`. All three must exit 0 before the commit.
  - Check off this task in this file in the same commit.

- [x] **13. Document edits: the dead-circuit-check requirements**
  - Commit message: `instrument-panel: task 13, dead-circuit-check docs`
  - Depends on: task 12 committed and its gate passed.
  - Files: `.kiro/specs/dead-circuit-check/requirements.md`
  - Criteria: none (a document, record, or checkpoint task)
  - Do:
    - Apply the edits listed below, one at a time. The line numbers of design section 10.2 are the lines of the base commit `79308b9`, so they shift as edits are made. Locate each edit by its old text (it must match exactly one line) and replace it with the new text of section 10.2. Apply the insert edit E48 after the line of E47.
    - No code and no test changes in this task. Run the gate anyway.
  - Edits: E1, E2, E3, E7, E8, E22, E23, E42, E43, E44, E45, E46, E47, E48, E49, E50, E51, E70, E71, E72, E74, E75
    - `.kiro/specs/dead-circuit-check/requirements.md`: E1 line 477 (GE1); E2 line 481 (GE1); E3 line 27 (GE1); E7 line 476 (GE2); E8 line 370 (GE2); E22 line 317 (GE3); E23 line 112 (GE3); E42 line 340 (GE4); E43 line 342 (GE4); E44 line 99 (GE4); E45 line 393 (GE5); E46 line 397 (GE5); E47 line 398 (GE5); E48 line 398 (insert after) (GE5); E49 line 12 (GE5); E50 line 26 (GE5); E51 line 103 (GE5); E70 line 421 (GE6); E71 line 369 (GE7); E72 line 478 (GE8); E74 line 32 (GE10); E75 line 140 (GE10)
  - Tests: none added or edited
  - Gate: In `dead-circuit-check` run `npm run typecheck`, `npm run check:static`, and `npm run test`. All three must exit 0 before the commit.
  - Check off this task in this file in the same commit.

- [x] **14. Document edits: product.md**
  - Commit message: `instrument-panel: task 14, product docs`
  - Depends on: task 13 committed and its gate passed.
  - Files: `.kiro/steering/product.md`
  - Criteria: none (a document, record, or checkpoint task)
  - Do:
    - Apply the three edits below by old text (design section 10.2). The edit for line 45 and the edit for line 41 do not overlap the edit for line 38.
  - Edits: E4, E52, E76
    - `.kiro/steering/product.md`: E4 line 45 (GE1); E52 line 38 (GE5); E76 line 41 (GE12)
  - Tests: none added or edited
  - Gate: In `dead-circuit-check` run `npm run typecheck`, `npm run check:static`, and `npm run test`. All three must exit 0 before the commit.
  - Check off this task in this file in the same commit.

- [x] **15. Tier 1 checkpoint**
  - Commit message: `instrument-panel: task 15, tier 1 checkpoint` (then push)
  - Depends on: task 14 committed and its gate passed.
  - Files: `.kiro/specs/instrument-panel/proofs.md`; `.kiro/specs/instrument-panel/tasks.md` (check-offs)
  - Criteria: none (a document, record, or checkpoint task)
  - Do:
    - Run the checkpoint of Build rules, rule 7: a fresh `npm ci` at the repository root, then `npm run verify` at the repository root. Record in `proofs.md`, under `Tier 1 checkpoint`, the exit code and the test count of each workspace (`packages/checked-facts-mcp`, `packages/skeleton-core`, `packages/trail-rung`, `midnight-code-hunt`, `dead-circuit-check`).
    - If anything fails, stop and report. Do not start Tier 2. When it passes, push the branch: `git push origin instrument-panel`.
  - Edits: none
  - Tests: none added or edited
  - Gate: No separate gate: the checkpoint is the gate.
  - Check off this task in this file in the same commit.


### Tier 2

- [x] **16. The Count_Grid**
  - Commit message: `instrument-panel: task 16, count grid`
  - Depends on: task 15 committed and its gate passed.
  - Files: `dead-circuit-check/src/ui/CountGrid.tsx` (new); `dead-circuit-check/src/ui/InputForm.tsx`; `dead-circuit-check/src/ui/LiveCalculator.tsx`; `dead-circuit-check/test/support/` (`withSizes`)
  - Criteria: R6.9, R8.1, R8.2, R8.3, R8.4, R8.5, R8.6, R8.7, R8.8, R8.9, R11.13, R12.11
  - Do:
    - Add `CountGrid` and the `grid` prop of `InputForm` (design 2.11 and the DOM of 7.2). `LiveBody` builds the spec for box fill from the Data_Set; conduit fill and the motor pass no `grid`.
    - Add `withSizes(k)` (a box fill Data_Set with `k` conductor sizes) under `test/support/`, and the tests below. D09 and D21 together cover the tab order of the grid; do not edit D09.
  - Edits: none
  - Tests: P12, D21, D24
    - P12 (`src/ui/CountGrid.property.test.tsx`): For a box fill Data_Set with 1 to the largest fixture count of sizes: one row for each group, one cell for each size, one input for each cell, each with the accessible name "group, size".
    - D21 (`src/ui/CountGrid.test.tsx`): On the shipped box fill Data_Set and on fixtures with other size counts: unit text and range of each cell; the error message next to its input with `aria-describedby` and `aria-invalid`; the cells wrap inside their row (`flex-wrap`, fixed 5.5rem cells); the tab order is row by row; the conduit and motor forms render with no grid; one control for each input descriptor.
    - D24 (`src/ui/targets.rung.test.tsx`): Every control on the Live screen (grid inputs, Presets, Method choice, theme choice, link) carries the 44 pixel target classes and the 8 pixel gap.
  - Gate: In `dead-circuit-check` run `npm run typecheck`, `npm run check:static`, and `npm run test`. All three must exit 0 before the commit.
  - Check off this task in this file in the same commit.

- [x] **17. The desktop columns**
  - Commit message: `instrument-panel: task 17, desktop columns`
  - Depends on: task 16 committed and its gate passed.
  - Files: `dead-circuit-check/src/ui/LiveCalculator.tsx`; `dead-circuit-check/test/guards/noWidthScript.guard.test.ts` (new)
  - Criteria: R9.1, R9.2, R9.3, R9.5, R9.6, R9.8
  - Do:
    - Add the `lg:` classes of design section 5.3: `lg:grid-cols-2` on the columns container, `lg:col-start-1` on the controls section, `lg:col-start-2` on the result section, and `lg:col-start-2` with the `lg:` border and radius on the Readout. The controls section stays first in the DOM. The band stays outside the columns.
    - Add the tests below. G16 plants a temporary source file with `window.innerWidth`. Follow rule 8.
  - Edits: none
  - Tests: D25, G16
    - D25 (`src/ui/LiveCalculator.desktop.test.tsx`): The class contract of the columns: `grid-cols-1` and `lg:grid-cols-2` (64rem); the controls section comes first in the DOM and takes `lg:col-start-1`; the result section takes `lg:col-start-2`; the Sentinel link is in the result section; the Rung_Band is a sibling of the columns, not inside them.
    - G16 (`test/guards/noWidthScript.guard.test.ts`): No source file reads the viewport width (`innerWidth`, `ResizeObserver`, `clientWidth`, `matchMedia` with a width query).
      - Planted_Case and proof (rule 8): A temporary source file with `window.innerWidth`. Record the failing output under `G16` in `proofs.md`, restore the file, and show `git status` clean.
  - Gate: In `dead-circuit-check` run `npm run typecheck`, `npm run check:static`, and `npm run test`. All three must exit 0 before the commit.
  - Check off this task in this file in the same commit.

- [x] **18. Tick_Source, Reduced_Motion, and the sweep**
  - Commit message: `instrument-panel: task 18, sweep`
  - Depends on: task 17 committed and its gate passed.
  - Files: `dead-circuit-check/src/ui/providers.tsx`; `dead-circuit-check/src/ui/useReducedMotion.ts` (new); `dead-circuit-check/src/ui/RungPanel.tsx`; `dead-circuit-check/src/ui/LiveCalculator.tsx`; `dead-circuit-check/src/ui/TrailPanel.tsx`; `.kiro/specs/dead-circuit-check/requirements.md`
  - Criteria: R10.3, R10.4, R10.5, R10.7, R10.8, R10.10, R10.11, R12.6, R12.7
  - Do:
    - Add `browserTicker`, `TickContext`, and `useTickSource` to `providers.tsx`, and `useReducedMotion` (design 2.6). Add the `SweptRung` branch of `RungPanel` with `key={sweepId}` (design 2.7). Make `LiveBody` pass the real `sweepId` to `TrailPanel` through `calc` (it is already held by task 11), clear it on an input change and on a Method change, and set it on a Preset activation.
    - Apply the edit E73 on `.kiro/specs/dead-circuit-check/requirements.md` by its old text.
    - Add the tests below. Existing tests that render `LiveCalculator` now start a sweep with the browser ticker; they must still pass without an edit (the sweep is cancelled on unmount).
  - Edits: E73
    - `.kiro/specs/dead-circuit-check/requirements.md`: E73 line 339 (GE9)
  - Tests: D07, D08
    - D07 (`src/ui/RungPanel.reduced.test.tsx`): With `matchMedia` set to reduce: the final state at first render, no interval started (fake Tick_Source count 0), on a Preset activation and on the end screen.
    - D08 (`src/ui/RungPanel.sweep.test.tsx`): With a fake Tick_Source: the sweep ticks on a Preset activation, on the First_Preset default load, on a Calculator switch, and on the end screen, one tick per 150 ms; no sweep on an input change, a Method change, or a theme change; at most one interval, cancelled at the last tick and on unmount; every word final from the first render; the default Tick_Source is the browser interval.
  - Gate: In `dead-circuit-check` run `npm run typecheck`, `npm run check:static`, and `npm run test`. All three must exit 0 before the commit.
  - Check off this task in this file in the same commit.

- [x] **19. The end screen rung**
  - Commit message: `instrument-panel: task 19, end screen rung`
  - Depends on: task 18 committed and its gate passed.
  - Files: `dead-circuit-check/src/ui/StepEndScreen.tsx`; `dead-circuit-check/src/ui/StepByStep.tsx`
  - Criteria: R10.1, R10.9, R12.13
  - Do:
    - Give `StepEndScreen` the optional prop `rung` and restructure it as design section 5.3 says (heading in a `PageColumn`, then the `RungBand`, then the rest in a `PageColumn`). Make `StepBody` build the End_Result and the rung as design section 2.9 says and pass `rung={<RungPanel model={...} sweepId={1} />}`. `StepEndScreen.test.tsx` passes no `rung` and must pass unchanged.
    - Add the test below.
  - Edits: none
  - Tests: D14
    - D14 (`src/ui/StepEndScreen.rung.test.tsx`): The end screen rung for each Calculator: built from the End_Result, all Closed, Light lit, after the heading and before the path list; the path list, answer, citation, hint, link, and button unchanged; focus reaches the heading within 100 ms with the sweep running.
  - Gate: In `dead-circuit-check` run `npm run typecheck`, `npm run check:static`, and `npm run test`. All three must exit 0 before the commit.
  - Check off this task in this file in the same commit.

- [x] **20. Tier 2 checkpoint**
  - Commit message: `instrument-panel: task 20, tier 2 checkpoint` (then push)
  - Depends on: task 19 committed and its gate passed.
  - Files: `.kiro/specs/instrument-panel/proofs.md`; `.kiro/specs/instrument-panel/tasks.md` (check-offs)
  - Criteria: none (a document, record, or checkpoint task)
  - Do:
    - Run the checkpoint of Build rules, rule 7, and record it in `proofs.md` under `Tier 2 checkpoint`. If anything fails, stop and report. When it passes, push the branch.
  - Edits: none
  - Tests: none added or edited
  - Gate: No separate gate: the checkpoint is the gate.
  - Check off this task in this file in the same commit.


### The end

- [x] **21. Final checkpoint and the package diff**
  - Commit message: `instrument-panel: task 21, final checkpoint` (then push)
  - Depends on: task 20 committed and its gate passed.
  - Files: `.kiro/specs/instrument-panel/proofs.md`
  - Criteria: none (a document, record, or checkpoint task)
  - Do:
    - A fresh `npm ci` and `npm run verify` at the repository root, recorded in `proofs.md` under `Final checkpoint`, as in rule 7.
    - Run `git diff --stat 387d5c5..HEAD -- packages/trail-rung midnight-code-hunt packages/skeleton-core packages/checked-facts-mcp`. It must print nothing. Record the output (an empty output is written as the words `no output`). If it prints a line, stop and report (rule 11).
  - Edits: none
  - Tests: none added or edited
  - Gate: No separate gate: the checkpoint is the gate.
  - Check off this task in this file in the same commit.

- [x] **22. The edit-list gate**
  - Commit message: `instrument-panel: task 22, edit-list gate`
  - Depends on: task 21 committed and its gate passed.
  - Files: `.kiro/specs/instrument-panel/check_edits.py` (new); `.kiro/specs/instrument-panel/proofs.md`
  - Criteria: R12.15
  - Do:
    - Write `check_edits.py`. It reads design section 10.2 (every `- E<n>.` item with its old and new text) and checks the working tree: for each replace edit, the new text is present in the named file and the old text is gone; for each insert edit, the new lines are present; for each append edit, the line ends with the added text. It runs `git diff --name-status 79308b9..HEAD` and checks that every existing test file that was modified (any `*.test.ts` or `*.test.tsx`, and every file under `test/`) is named in the edit list; new files are not checked. It prints one line for each failure, then the count of edits checked, then `RESULT: OK` or `RESULT: FAIL`. Write the output under `Edit-list gate B04` in `proofs.md`. If the result is not OK, stop and report.
    - Measure the added size of `dead-circuit-check/dist`: build it, add up the bytes of every file with the command of the baseline in `proofs.md`, and write the new total and the difference from the baseline under `Added size of dist`.
  - Edits: none
  - Tests: none added or edited
  - Gate: Run `python3 .kiro/specs/instrument-panel/check_edits.py`; it must print `RESULT: OK`.
  - Check off this task in this file in the same commit.

- [x] **23. The browser measurement**
  - Commit message: `instrument-panel: task 23, browser measurement`
  - Depends on: task 22 committed and its gate passed.
  - Files: `.kiro/specs/instrument-panel/proofs.md`
  - Criteria: R3.8, R6.3, R6.6, R9.7
  - Do:
    - Try to start a headless browser (`/usr/local/bin/chrome` or any other in the build session). If one starts, serve the built app (`dead-circuit-check/dist`) and measure, for every Calculator and every Method, at 320, 390, 1000, 1104, 1180, 1280, and 1920 CSS pixels: the document scroll width against its client width with `body { overflow-x: visible !important }` injected; that each contact box lies inside the rung box and the rung box inside the viewport; the Readout height; that the Readout is still in view after scrolling to the Rung_Band; and that a focused control is clear of the Readout. Write the measured numbers under `Browser measurement B01` in `proofs.md`.
    - If no browser starts, write under `Browser measurement B01` the words `No browser could start in the build session`, the command tried, and its error output. Record no number. An estimate is never written as a measurement (rule 13).
  - Edits: none
  - Tests: none added or edited
  - Gate: No code changes in this task.
  - Check off this task in this file in the same commit.

- [x] **24. The build report**
  - Commit message: `instrument-panel: task 24, build report` (then push)
  - Depends on: task 23 committed and its gate passed.
  - Files: `.kiro/specs/instrument-panel/build-report.md` (new)
  - Criteria: none (a document, record, or checkpoint task)
  - Do:
    - Write `build-report.md` from `proofs.md` and the git log, with these headings: `Commit hashes` (one row for each task: number, hash, subject); `Test counts` (each workspace, at the final checkpoint); `Edit-list gate B04` (its `RESULT: OK` line); `Package diff` (the empty output of task 21); `Guard proofs B02` (one entry for each of the 17 guards: the Planted_Case, the failing output, and the clean `git status`); `Added size of dist`; `Browser measurement B01` (as recorded, with no estimate written as a measurement); `Deviations` (anything that differed from design.md, or the words `none`).
    - Check off this task and every earlier task in this file. Commit, then push: `git push origin instrument-panel`. Do not merge. Open no pull request.
  - Edits: none
  - Tests: none added or edited
  - Gate: No separate gate.
  - Check off this task in this file in the same commit.

### Fix round 1

These tasks carry out N4 of `requirements.md` (the founder decisions F1 to F4 of Nov 22, 2026) on the branch `instrument-panel`, starting from commit 437ca27. The Build rules above apply to them unchanged: one commit for each task with the message `instrument-panel: task N, ` and a few words, tasks one at a time and in order, each new guard shown to fail on a Planted_Case (rule 8), no optional task, no file under `packages/trail-rung`, `midnight-code-hunt`, `packages/skeleton-core`, or `packages/checked-facts-mcp`, no new dependency, no `npm install` (`npm ci` is allowed), no on-screen wording, no code-book text. Two points differ from the rules above, both by the founder's order for this round: tasks 25 to 29 push nothing, and the one push (`git push origin instrument-panel`) comes after the commit of task 30; and rule 13 is met by task 30, which adds a section to the existing `build-report.md`. Plain 7-bit ASCII in `design.md`, `tasks.md`, `proofs.md`, and `build-report.md`. If a number of F4 is not met, record the measured value and report it: never adjust the number.

- [x] **25. F1: the page order of the Live calculator**
  - Commit message: `instrument-panel: task 25, page order`
  - Depends on: task 24 committed.
  - Files: `dead-circuit-check/src/ui/LiveCalculator.tsx`; `dead-circuit-check/src/ui/LiveCalculator.desktop.test.tsx` (edit E77); `dead-circuit-check/src/ui/LiveCalculator.order.test.tsx` (new); `.kiro/specs/instrument-panel/proofs.md`
  - Criteria: R5.5, R6.10, R7.1, R9.5, R12.16
  - Do:
    - In `LiveBody` (`LiveCalculator.tsx`), as design section 2.12 and the listing of section 5.3 say: take `PresetButtons` and the `PROSE.choosePreset` line (with its `!touched && activeId === null` condition) out of the controls section and put them in a `PageColumn` right after the Readout bar; move `TrailPanel` from after the columns to before `[data-columns]`. The controls section keeps `InputForm` only. The study-aid line stays the last child of `.live`. Change no prop, no state, no class name, and no string.
    - Apply E77 in `LiveCalculator.desktop.test.tsx`: `DOCUMENT_POSITION_FOLLOWING` becomes `DOCUMENT_POSITION_PRECEDING` on the line that tests the band against the columns. This is the only edit under Gated Edit 13. Change no other assertion of any existing test. Run the whole `dead-circuit-check` suite: if any other existing test fails, stop and report (rule 11).
    - Write D33. It is a test and not a guard, but show it fails on the old order all the same: (a) stage the task's work with `git add`; (b) copy the committed old file over the new one, without staging (`git show HEAD:dead-circuit-check/src/ui/LiveCalculator.tsx > dead-circuit-check/src/ui/LiveCalculator.tsx`); (c) run D33, copy the failing output under `D33` in `proofs.md`, and stage `proofs.md`; (d) restore the staged file (`git checkout -- dead-circuit-check/src/ui/LiveCalculator.tsx`) and show `git status` with nothing unstaged.
  - Edits: E77
  - Tests: D33
    - D33 (`src/ui/LiveCalculator.order.test.tsx`): For each Calculator of the Registry (read at run time, chosen with the real Calculator choice): the DOM order Mode choice, Calculator choice, Readout, the Preset group (`role="group"`, name "Presets"), the Trail_Panel (its heading, the Method choice, the band, the hint, the citation, in that order), the controls section, the result section, the study-aid line, the Footer_Disclaimer; the Preset group is not inside `[data-columns]` or the controls section; the controls section holds no Preset button; the tab order of the tabbable controls equals the DOM order; the Preset group comes before the Method choice. It holds no count as a literal.
  - Gate: In `dead-circuit-check` run `npm run typecheck`, `npm run check:static`, and `npm run test`. All three must exit 0 before the commit.
  - Check off this task in this file in the same commit.

- [x] **26. F2 and F3: the scroll margin, and the Meter line**
  - Commit message: `instrument-panel: task 26, scroll margin`
  - Depends on: task 25 committed and its gate passed.
  - Files: `dead-circuit-check/src/styles/index.css`; `dead-circuit-check/test/guards/bandMargin.guard.test.ts` (new); `.kiro/specs/instrument-panel/proofs.md`
  - Criteria: R6.8, R6.13, R12.14
  - Do:
    - F2: in `index.css`, after the existing `.live :is(...)` rule, add the rule of design section 5.5: the selectors `[data-band="rung"]` and `#trail-panel-heading`, the declaration `scroll-margin-top: var(--readout-offset);`. Do not change `--readout-offset`.
    - Add G20. The guard function takes the text of a stylesheet and returns the offenders. Its paired test feeds it the two Planted_Cases of design section 11.3 and the real `index.css`. Follow rule 8: the real-file proof deletes the new rule from `index.css` (unstaged), runs the guard, records the failing output under `G20` in `proofs.md`, restores the file, and shows `git status` clean of unstaged changes.
    - F3: change nothing in this task. Under `F3 arithmetic` in `proofs.md`, record what `packages/trail-rung/src/rung.css` says (read it with `grep` and `sed`, and change nothing): the `flex` and the `padding` of `.tr-end` in the row layout, the `padding` and `border` of `.tr-meter`, the `font-size` of `.tr-meter::first-line`, its `letter-spacing`, and whether any rule sets `white-space`; then the widths of design section 5.5 worked out from those values (the text area of the Meter, the width of "29.25 CU IN.", the room left for a rung of 5 contacts at 1180). If every value is as design section 5.5 says, write that F3 is Blocked and that task 29 measures the real widths to confirm it. If a value differs and F3 can be done in the stylesheet of the app or in how the band is composed without breaking Requirement 4 criterion 13 or the guard G05, stop and report instead of building it: the founder decides (rule 11).
  - Edits: none
  - Tests: G20
    - G20 (`test/guards/bandMargin.guard.test.ts`): `index.css` holds one rule whose selectors are `[data-band="rung"]` and `#trail-panel-heading` and whose declaration is `scroll-margin-top: var(--readout-offset)`, and `:root` sets `--readout-offset` to at least 66 px (4.125rem).
      - Planted_Case and proof (rule 8): A temporary stylesheet with `--readout-offset` set but the rule left out, and one that sets `scroll-margin-top: 0` on the band. The real-file proof is the deleted rule in `index.css`.
  - Gate: In `dead-circuit-check` run `npm run typecheck`, `npm run check:static`, and `npm run test`. All three must exit 0 before the commit.
  - Check off this task in this file in the same commit.

- [x] **27. Fix round 1 checkpoint**
  - Commit message: `instrument-panel: task 27, fix round 1 checkpoint`
  - Depends on: task 26 committed and its gate passed.
  - Files: `.kiro/specs/instrument-panel/proofs.md`; `.kiro/specs/instrument-panel/tasks.md` (check-offs)
  - Criteria: none (a document, record, or checkpoint task)
  - Do:
    - Run the checkpoint of Build rules, rule 7: a fresh `npm ci` at the repository root, then `npm run verify` at the repository root. Record in `proofs.md`, under `Fix round 1 checkpoint`, the exit code and the test count of each workspace (`packages/checked-facts-mcp`, `packages/skeleton-core`, `packages/trail-rung`, `midnight-code-hunt`, `dead-circuit-check`).
    - Run `git diff --stat 387d5c5..HEAD -- packages/trail-rung midnight-code-hunt packages/skeleton-core packages/checked-facts-mcp` and record its output under the same heading (an empty output is written as the words `no output`). If it prints a line, stop and report (rule 11).
    - If anything fails, stop and report. Do not push in this task.
  - Edits: none
  - Tests: none added or edited
  - Gate: No separate gate: the checkpoint is the gate.
  - Check off this task in this file in the same commit.

- [ ] **28. The edit-list gate**
  - Commit message: `instrument-panel: task 28, edit-list gate`
  - Depends on: task 27 committed and its gate passed.
  - Files: `.kiro/specs/instrument-panel/proofs.md`
  - Criteria: R12.15
  - Do:
    - Run `python3 .kiro/specs/instrument-panel/check_edits.py` from the repository root. With E77 applied it must print `77 edits checked` and `RESULT: OK`. Record the output under `Fix round 1 edit-list gate B04` in `proofs.md`.
    - Run the two-way check of design Appendix A and the check of the Appendix of this file: copy each script out of its appendix to a file outside the repository, run it as its appendix says, and record both outputs under the same heading. Both must print `RESULT: OK` (the first prints `RESULT: OK both ways`).
  - Edits: none
  - Tests: none added or edited
  - Gate: `check_edits.py` prints `RESULT: OK`.
  - Check off this task in this file in the same commit.

- [ ] **29. The browser measurement**
  - Commit message: `instrument-panel: task 29, browser measurement`
  - Depends on: task 28 committed and its gate passed.
  - Files: `.kiro/specs/instrument-panel/proofs.md`
  - Criteria: R6.8, R6.11, R6.12, R6.13
  - Do:
    - Repeat the measurement by the method recorded for task 23 under `Browser measurement B01` in `build-report.md`: build `dead-circuit-check` (`npm run build`), serve `dist` to a real browser (the bare `/usr/local/bin/chrome` first, then the Playwright power with every request answered from `dist` through `page.route`, with the fonts confirmed `loaded`), inject `body { overflow-x: visible !important }`, and stand in for the 17 px scrollbar with `padding-right: 17px` on `<html>`. The page is in its first-screen state (the first Preset active). Run the helper script outside the repository.
    - Record under `Fix round 1 browser measurement B05` in `proofs.md`, every number as measured, by width and Calculator (and Method where the case has one): (1) at 1280 wide by 800 tall: the top and bottom edge of the Rung_Band from the top of the page for box fill (Index Keyword Lookup), conduit fill, and motor (Index Keyword Lookup), and whether the bottom edge is within 800 px; (2) at 390 wide: whether the Preset buttons come before the Rung_Band in the document and on the page, the top edge of the Rung_Band for each Calculator, and whether it is under 900 px; (3) at 320, 390, 1000, 1104, 1180, 1280, and 1920, for every Calculator and Method (as in task 23): the document `scrollWidth` minus `clientWidth`; whether every contact box lies inside its rung box and the rung box inside the viewport; after `scrollIntoView({block: "start"})` on the Rung_Band, the overlap in px of the Readout box with the band box (0 expected) and whether the Readout is in view; and, for every control under `.live` given keyboard focus with `focus()`, whether it lies under the Readout box (0 expected); (4) from 1104 to 1920, for every case that draws the Row_Layout: the number of lines of the Meter reading, the width of the Meter text area, and the width its reading needs, which confirm or refute F3 (Blocked, no change).
    - If no browser can start in this session, write that plainly under that heading, with the command tried and its error output, record no measured number, and go on: an estimate is never written as a measurement. If a number of F4 is not met, record the measured value and do not adjust the number or the code in this task.
  - Edits: none
  - Tests: none added or edited
  - Gate: No code changes in this task. `git status` shows only `proofs.md` and this file.
  - Check off this task in this file in the same commit.

- [ ] **30. The fix round 1 section of the build report**
  - Commit message: `instrument-panel: task 30, fix round 1 report` (then push)
  - Depends on: task 29 committed and its gate passed.
  - Files: `.kiro/specs/instrument-panel/build-report.md`
  - Criteria: none (a document, record, or checkpoint task)
  - Do:
    - Add a section `## Fix round 1` at the end of `build-report.md`, written from `proofs.md` and the git log, with these parts: the commit hashes of the round, one row each, with the subject (`record fix round 1`, `fix round 1, documents`, `fix round 1, design task numbers`, `fix round 1, tasks`, and tasks 25 to 29; task 30 reads `this commit (see git log)`); the test count of each workspace at the checkpoint of task 27; the package diff (`git diff --stat 387d5c5..HEAD -- packages/trail-rung midnight-code-hunt packages/skeleton-core packages/checked-facts-mcp`, run again here, written as `no output` when empty); the edit-list gate (`RESULT: OK`); the proofs of D33 and G20 (the failing output and the clean `git status`); every F4 number of task 29 as measured, by width and Calculator; whether F3 was done or is Blocked, with the measured widths; and `Deviations` (anything that differed from `design.md`, or the words `none`). Plain 7-bit ASCII. Write no estimate as a measurement.
    - Check off tasks 25 to 30 in this file. Commit, then push: `git push origin instrument-panel`. Do not merge. Open no pull request.
  - Edits: none
  - Tests: none added or edited
  - Gate: No separate gate.
  - Check off this task in this file in the same commit.

## Counts and how they were checked

- **Edits of design section 10.2: 77**, E1 to E77, each in exactly one task. E21 is Gated Edit 2 (g) (`MotorDiagram.fit.test.tsx` line 90). E77 is Gated Edit 13 (page order, `LiveCalculator.desktop.test.tsx` line 61), task 25. Edits by task: task 2 4; task 3 15; task 9 18; task 11 13; task 13 22; task 14 3; task 18 1; task 25 1.
- **Tests of design section 11: 62** (16 property tests P01 to P16, 28 deterministic tests D01 to D33 as listed, and 18 guards G01 to G20 as listed), each in exactly one task. D33 is task 25 and G20 is task 26. The D25 row changed by E77 stays in task 17, where it was added. The 4 build-report checks are not counted in the 62: B04 is task 22 (and again task 28), B01 is task 23, B02 is the guard proofs of the guard tasks collected in task 24, and B05 is task 29.
- **Tasks: 30** (Tier 1: 15, Tier 2: 5, the end: 4, fix round 1: 6).
- **How they were checked.** `check_tasks.py` (Appendix) reads `design.md` and this file. It takes the edit numbers from the `- E<n>.` items of design section 10.2 and the test IDs from the three tables of design sections 11.1 to 11.3. It reads the `Edits:` and `Tests:` lines of each task here. It fails if any edit or test is in no task, in two tasks, or in a task but not in the design, and if a task is not numbered in order. Its output at the commit of this file is printed at the end of this section.

Output of `check_tasks.py` for this file and `design.md`:

```
tasks: 30; edits in design 10.2: 77, placed once: 77
tests in design 11.1 to 11.3: 62 (P 16, D 28, G 18), placed once: 62
RESULT: OK
```

## Appendix: the check script

`check_tasks.py`, run as `python3 check_tasks.py <repo-root>` from the repository root.

```
#!/usr/bin/env python3
"""Checks tasks.md against design.md. Usage: python3 check_tasks.py <repo-root>"""
import re, sys
root = sys.argv[1] if len(sys.argv) > 1 else '.'
base = root + '/.kiro/specs/instrument-panel/'
design = open(base + 'design.md', encoding='utf-8').read()
tasks = open(base + 'tasks.md', encoding='utf-8').read()
sec = design[design.index('### 10.2 The list'):design.index('### 10.3')]
edit_ids = sorted(int(m) for m in re.findall(r'^- E(\d+)\. ', sec, re.M))
plan = design[design.index('## 11. Test plan'):design.index('### 11.4')]
test_ids = sorted(m for m in re.findall(r'^\| ([PDG]\d\d) \|', plan, re.M))
body = tasks[tasks.index('## Tasks'):tasks.index('## Counts and how they were checked')]
blocks = re.split(r'^- \[[ x]\] \*\*(\d+)\. ', body, flags=re.M)[1:]
errors, edit_seen, test_seen, nums = [], {}, {}, []
for k in range(0, len(blocks), 2):
    n = int(blocks[k]); text = blocks[k + 1]; nums.append(n)
    m = re.search(r'^  - Edits: (.*)$', text, re.M)
    if m and m.group(1).strip() != 'none':
        for e in re.findall(r'E(\d+)', m.group(1)): edit_seen.setdefault(int(e), []).append(n)
    m = re.search(r'^  - Tests: (.*)$', text, re.M)
    if m and not m.group(1).startswith('none'):
        for t in re.findall(r'[PDG]\d\d', m.group(1)): test_seen.setdefault(t, []).append(n)
if nums != list(range(1, len(nums) + 1)): errors.append(f'task numbers out of order: {nums}')
for e in edit_ids:
    if e not in edit_seen: errors.append(f'E{e} is in no task')
    elif len(edit_seen[e]) > 1: errors.append(f'E{e} is in tasks {edit_seen[e]}')
for e in edit_seen:
    if e not in edit_ids: errors.append(f'E{e} is not in design section 10.2')
for t in test_ids:
    if t not in test_seen: errors.append(f'{t} is in no task')
    elif len(test_seen[t]) > 1: errors.append(f'{t} is in tasks {test_seen[t]}')
for t in test_seen:
    if t not in test_ids: errors.append(f'{t} is not in design section 11')
print(f'tasks: {len(nums)}; edits in design 10.2: {len(edit_ids)}, placed once: {sum(1 for e in edit_ids if len(edit_seen.get(e, [])) == 1)}')
print(f'tests in design 11.1 to 11.3: {len(test_ids)} (P {sum(t[0]=="P" for t in test_ids)}, D {sum(t[0]=="D" for t in test_ids)}, G {sum(t[0]=="G" for t in test_ids)}), placed once: {sum(1 for t in test_ids if len(test_seen.get(t, [])) == 1)}')
for e in errors: print('ERROR: ' + e)
print('RESULT: OK' if not errors else f'RESULT: FAIL ({len(errors)} errors)')
sys.exit(1 if errors else 0)
```
