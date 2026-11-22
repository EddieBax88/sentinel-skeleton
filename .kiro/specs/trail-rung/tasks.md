# Implementation Plan: Trail Rung

This file is the task list for the build of the `trail-rung` spec, on branch `trail-rung` of `EddieBax88/sentinel-skeleton`. A builder who reads only this file, `design.md`, and `requirements.md` in this folder can finish the build. Nothing here points to any other record.

## Where to look things up

- **Criteria** (`R<n>.<m>`) are the numbered acceptance criteria of Requirement `n` in `requirements.md`.
- **Test ids** (`TR-`, `ML-`, `MU-`, `BP-`) are the rows of `design.md` section 8.1. Each row gives the test's file, what it checks, and the criteria it covers.
- **Edit ids** (`E01` to `E93`) are the blocks of `design.md` section 9.2. Each block gives the file, the line, the Old text, and the New text. Line numbers are from commit `159c46f`. When an earlier edit has moved a line, find the edit by its Old text.
- **Build order, the sweep table, the DOM, the drawing, the copy and look, and each existing gate** are `design.md` sections 10, 1, 5, 6, 7, and 4. Read section 4 before writing any file under `midnight-code-hunt/src`.
- **Build-time commands.** Appendix B checks the edit list and the test ids. Appendix C checks that no existing test line changed outside the 50 test-line edits (test id MU-D18). Both are run by hand, read this folder and git, and add nothing to the repository. BP-1 and BP-2 are the other two commands.
- **Founder answers** that changed the requirements are in `requirements.md`, section "Founder Answers to the Design".

## Rules of this build

1. **Order.** Do the tasks in number order. Tier 1 is tasks 1 to 17, Tier 2 is tasks 18 to 20, Tier 3 is tasks 21 to 26, and tasks 27 to 32 follow. Each tier ends with a checkpoint task that runs `npm run verify` at the repository root and records the result. If it fails, stop and report. Do not start the next tier.
2. **Install once.** Task 1 runs the only `npm install` of this build. If either font package fails to install, stop and report. No later task installs or adds a package.
3. **When a rule or test rejects something, stop and report.** This covers every test, `tsc`, `check-static`, `check-boundary`, `check-bundle`, `check-fonts`, the content scan, the copy rules, the reading-level test, the contrast test, the token test, the motion test, and `external.test`. Do not work around it. Do not weaken, skip, or delete a test. Do not delete or rewrite a requirement. Report the task number and the rule or test that rejected the work.
4. **Existing tests change only where an edit says so.** An existing test that fails and that no edit of the current task explains is a stop-and-report. New tests are added as new files, or as new cases in an existing file, as each task says.
5. **Files that must not change:** everything under `dead-circuit-check/`, `packages/skeleton-core/`, and `packages/checked-facts-mcp/`, and every data file. Older documents change only through the edit list.
6. **No optional tasks.** Every task and every test below is required. No checkbox carries an optional marker.
7. **Test conventions.** Property tests use fast-check with `numRuns` of 100 or more and build drills from `test/fixtures` or from generated trails, never from `DRILL_LIBRARY`, and hold no drill count. Test strings are placeholders or fictional fixture strings. No test or document written in this build holds Spanish or code-book text.
8. **A task is done** when its "Done when" line holds, the files it names are the only files it changed, and the box below is ticked. The gate for a task that changes `midnight-code-hunt` is `npm run typecheck` and `npm run test` in that workspace.
9. **Commits.** One commit per task, on branch `trail-rung`, with the box ticked in the same commit. The message is `trail-rung: task N, <short title>`. Push at each checkpoint with `git push origin trail-rung`. Deliver on `trail-rung` only. Do not merge to `main`. Do not open a pull request unless the founder asks.
10. **Checking off.** Change `- [ ]` to `- [x]` for a task when it is finished, and not before.
11. **Nothing in the repository reads git.** No test and no script that this build adds to the repository may read git history, a commit hash, or a branch name. `npm run verify` must pass on a fresh copy with no git data. The commands that read git (BP-1, Appendix C) run by hand during the build, and no file for them is added to the repository. If a planned test or script would need git, stop and report it.



## Tier 1: the rung model, the shared view, the Timed result, sound, motion, layout, access, look, and the Spanish layout

- [x] 1. Install the new packages, once, and record the size of dist before any change
  - **Goal.** Add the workspace package and the two font packages with the one `npm install` of this build, and record the size of `dist` before anything else changes.
  - **Steps.**
    1. `git branch --show-current` prints `trail-rung`. If not, stop and report.
    2. Create only `packages/trail-rung/package.json`: name `@sentinel/trail-rung`, version `0.1.0`, `private: true`, `type: module`, `exports` `{ ".": "./src/index.ts" }`, `peerDependencies` `react` `19.3.1`, and `scripts` `typecheck` (`tsc -p tsconfig.json --noEmit`), `check:boundary` (`node scripts/check-boundary.mjs`), `test` (`vitest --run`), `verify` (`npm run typecheck && npm run check:boundary && npm run test`). Its `devDependencies` use exactly the version strings that `midnight-code-hunt/package.json` already holds for `@testing-library/dom`, `@testing-library/jest-dom`, `@testing-library/react`, `@testing-library/user-event`, `@types/node`, `@types/react`, `@types/react-dom`, `fast-check`, `jsdom`, `react`, `react-dom`, `typescript`, and `vitest`. No caret and no tilde. (The folder must exist before `npm install`, so the install can link the workspace. design.md section 10 step 2 creates the rest of the package.)
    3. In `midnight-code-hunt/package.json`, add to `dependencies`: `"@sentinel/trail-rung": "0.1.0"`, `"@fontsource/barlow-condensed": "5.3.0"`, `"@fontsource/ibm-plex-mono": "5.3.0"` (exact, no caret).
    4. Run `npm install` at the repository root. Run it this once and never again in this build.
    5. If either font package fails to install, STOP and report. Do not load fonts from another host and do not use another font package.
    6. Check: `node_modules/@fontsource/barlow-condensed/package.json` and `node_modules/@fontsource/ibm-plex-mono/package.json` both say version `5.3.0`, and each package holds a `LICENSE` file at its root. `git diff package-lock.json` shows additions only (the workspace link and the two font packages). If any existing package version changed, STOP and report.
    7. Baseline size: in `midnight-code-hunt` run `npm run build`, then add up the byte size of every file under `dist` (for example `find dist -type f -printf '%s\n' | awk '{s+=$1} END {print s}'`). Write the number in the commit message of this task and keep it for the build report (task 27). Do not commit anything from `dist`.
  - **Files.** `packages/trail-rung/package.json` (new), `midnight-code-hunt/package.json`, `package-lock.json`.
  - **Done when.** The seven steps hold and the commit holds exactly those three files.
  - **Criteria covered.** R2.1, R7.5, R7.8
  - **Edits (0).** none

- [x] 2. Build the shared package: types, sweep, hook, view, styles, boundary scan
  - **Goal.** Create `packages/trail-rung` as design.md sections 1 and 2 describe. It imports only `react`, holds no on-screen word, and reads every color and font from `var(--rung-*)` with no fallback.
  - **Files (all new, under `packages/trail-rung/`).**
    - `tsconfig.json` (same compiler options as `midnight-code-hunt/tsconfig.json`, no `paths`, `include` `src`, `scripts`, and `test`), `vitest.config.ts` (jsdom, a setup file `test/setup.ts` that loads `@testing-library/jest-dom/vitest` and cleans up, `include` `src/**/*.test.{ts,tsx}` and `scripts/**/*.test.ts`).
    - `src/types.ts`, `src/sweep.ts` (`SWEEP_TICK_MS = 150`, `sweepLastTick`, `sweepFrame`, `staticFrame`; the tick table of design.md section 1), `src/useRungSweep.ts` (the hook, the cue guard ref, cancellation at the last tick and on unmount, the Reduced_Motion start at the last tick with the final Light and Meter text at first render), `src/RungView.tsx` (the DOM of design.md section 5: label span first, the pick as one bare span second, an optional detail span, the badge span, then the `svg` last; `ol` with `data-rung` and `role="list"`; Position from `data-n`; the Meter as one element with reading, `<br>`, and word as text nodes; the `trailing` item), the drawing of design.md section 6, `src/rung.css` (plain CSS, classes prefixed `tr-`, default column rules, one `min-width: 768px` block with the row rules, pick font size `1rem`, the `overflow-wrap` rule, no animation, no transition), `src/index.ts` (the public surface of design.md section 2 plus `import "./rung.css"`).
    - `scripts/check-boundary.mjs`: fails, naming the file, on a color literal (hex, `rgb`, `hsl`, `oklch`), a font name literal, a `var(--rung-*)` with a fallback, an import from either app folder or the Core, a network word (`fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`), `localStorage` or `sessionStorage`, and an exported name that holds an electrical-code or app-specific term (Chapter, Article, Drill, NEC, Midnight, Dead Circuit, Spanish).
  - **Test files to add** (each is new): see the Tests line. Use placeholder words only. Every `fc.assert` declares `numRuns` of at least 100 and builds its data from generators, never from `DRILL_LIBRARY`.
  - **Done when.** In `packages/trail-rung`, `npm run verify` passes (typecheck, check:boundary, test).
  - **Tests.** TR-P1 `packages/trail-rung/src/sweep.property.test.ts` (new file); TR-P2 `packages/trail-rung/src/RungView.property.test.tsx` (new file); TR-D1 `packages/trail-rung/src/RungView.test.tsx` (new file); TR-D2 `packages/trail-rung/src/RungView.test.tsx` (new file); TR-D3 `packages/trail-rung/src/rung.layout.test.ts` (new file); TR-D4 `packages/trail-rung/scripts/check-boundary.test.ts` (new file); TR-D5 `packages/trail-rung/scripts/check-boundary.test.ts` (new file); TR-D6 `packages/trail-rung/src/useRungSweep.test.tsx` (new file); TR-D7 `packages/trail-rung/src/RungView.test.tsx` (new file). What each one checks is in the design.md section 8.1 row of the same id.
  - **Criteria covered.** R2.1, R2.2, R2.3, R2.4, R2.5, R2.6, R2.7, R2.8, R2.9, R2.10, R2.12, R3.4, R3.5, R3.6, R4.1, R4.2, R4.3, R4.4, R4.5, R4.6, R4.8, R5.1, R5.2, R5.4, R5.5, R5.7, R5.8, R6.1, R6.2, R6.3, R6.4, R6.5, R7.2, R12.2, R12.4, R12.5, R12.6, R12.14
  - **Edits (0).** none

- [x] 3. Wire the package into midnight-code-hunt
  - **Goal.** Resolve `@sentinel/trail-rung` in the app the same way the Core is resolved (design.md section 3).
  - **Files.** `midnight-code-hunt/vite.config.ts` (add `"@sentinel/trail-rung"` to `resolve.alias`, pointing at `../packages/trail-rung/src/index.ts`, in the same `fileURLToPath(new URL(...))` form as the Core), `midnight-code-hunt/tsconfig.json` (add `"@sentinel/trail-rung": ["../packages/trail-rung/src/index.ts"]` to `paths`).
  - **Test notes.** None added or edited. The existing `src/alias.smoke.test.ts` and the whole app suite must still pass.
  - **Done when.** In `midnight-code-hunt`, `npm run typecheck` and `npm run test` pass. `dead-circuit-check` is untouched.
  - **Criteria covered.** R2.1, R2.11
  - **Edits (0).** none

- [x] 4. Tokens, theme, and the look of every existing screen
  - **Goal.** Land the colors and the look of Requirement 7 (design.md section 1 "Fonts and tokens", section 4 "contrast.test", section 7 "Look").
  - **Files.**
    - `midnight-code-hunt/src/styles/theme.css`: rewrite as the design.md block (first comment line is the Gated Edit 6 text, edit E46). Remove `--color-ok` and `--color-surface`. `--color-danger` is `var(--color-fault)`. Keep `--color-primary: oklch(0.83 0.185 88)` and `--color-night: #050607` here only, so `test/content/tokens.test.ts` keeps passing. Add `--font-mono` and `--font-label` as shown.
    - `midnight-code-hunt/src/styles/index.css`: add the one `:root` block that maps the host tokens to the `--rung-*` names (no color literal, no font name). Leave the Reduced_Motion block as it is.
    - Every component and screen under `midnight-code-hunt/src/ui/` that uses a removed token: `bg-surface` becomes `bg-panel` or `bg-plate`; `text-ok` becomes `text-live` (the Guided correct line keeps its mark and word); `text-danger` users move to `text-fault` or are removed where the per-step verdict list goes away later (keep the screen compiling now); headings and the page title use `text-ink`; the four primary action buttons use `bg-primary text-night`; links keep `text-primary`; the footer border is `border-plate`; selected options and the selected Method use `border-ink` with their check mark; the timer and the elapsed and best lines use `font-mono font-medium` and carry no color class; labels and headings use `font-label`.
  - **Test notes.** Create `midnight-code-hunt/test/content/trailRung.look.test.ts` with MU-D8 now (task 5 adds MU-D11 to the same file). Extend `test/content/contrast.test.ts` with MU-D9 and add the MU-D16 case to `src/ui/TimerDisplay.test.tsx`.
  - **Edits.** E46, and the contrast edits E77 to E81 (Gated Edit 14 (e)). Apply each by its Old text from design.md section 9.2.
  - **Done when.** In `midnight-code-hunt`, `npm run typecheck` and `npm run test` pass. The new contrast pairs hold with the ratios in design.md section 4. If a pair fails, do not change a color to make it pass. Stop and report the value, the pair, and the ratio.
  - **Tests.** MU-D8 `midnight-code-hunt/test/content/trailRung.look.test.ts` (new file); MU-D9 `midnight-code-hunt/test/content/contrast.test.ts` (extends an existing file); MU-D16 `midnight-code-hunt/src/ui/TimerDisplay.test.tsx` (extends an existing file). What each one checks is in the design.md section 8.1 row of the same id.
  - **Criteria covered.** R7.1, R7.3, R7.4, R7.10, R7.11, R7.12, R7.13, R7.14, R7.15, R7.17, R7.18, R12.12
  - **Edits (6).** E46 (theme.css 1), E77 (SpanishTerms.test.tsx 693), E78 (SpanishTerms.test.tsx 696), E79 (contrast.test.ts 11), E80 (contrast.test.ts 14), E81 (contrast.test.ts 15). Old and New text: design.md section 9.2, under each id.

- [x] 5. Remove the moon, bat, and cobweb art
  - **Goal.** No moon, bat, or cobweb component or import remains (Requirement 7 criterion 9).
  - **Files.** Delete `midnight-code-hunt/src/ui/motifs/Moon.tsx`, `Bat.tsx`, and `Cobweb.tsx`, and the `motifs` folder. Remove their imports and uses from `midnight-code-hunt/src/ui/Shell.tsx`. `FIXED.appTitle` and the page title stay.
  - **Test notes.** Add MU-D11 to `midnight-code-hunt/test/content/trailRung.look.test.ts` (created in the previous task).
  - **Done when.** In `midnight-code-hunt`, `npm run typecheck` and `npm run test` pass.
  - **Tests.** MU-D11 `midnight-code-hunt/test/content/trailRung.look.test.ts` (added to the file that an earlier task created). What each one checks is in the design.md section 8.1 row of the same id.
  - **Criteria covered.** R7.9, R12.13
  - **Edits (0).** none

- [x] 6. Fonts, THIRD_PARTY_LICENSES, and the built-output font check
  - **Goal.** Bundle the three font files from the two packages, ship their license text, and check `dist` (Requirement 7 criteria 4 to 8, design.md sections 1 and 4, Gated Edit 7 in requirements.md).
  - **Files.**
    - `midnight-code-hunt/src/main.tsx`: before the `./styles/index.css` import, add `import "@fontsource/barlow-condensed/latin-600.css"`, `.../latin-700.css`, and `import "@fontsource/ibm-plex-mono/latin-500.css"`.
    - `THIRD_PARTY_LICENSES` at the repository root, laid out as in design.md section 1. Produce it with a shell command that reads the two `LICENSE` files (`node_modules/@fontsource/barlow-condensed/LICENSE` and `node_modules/@fontsource/ibm-plex-mono/LICENSE`), so that no license word is typed or retyped. The only words you write are the title line, each font name with its version and package name, and the blank lines. Addresses inside a notice or license text stay. If a `LICENSE` file is missing, stop and report.
    - `midnight-code-hunt/scripts/check-fonts.mjs`: reads every file under `dist`; fails and names the file when a font address that starts with `http` is found (a font address is an `http` or `https` address inside a CSS `url(...)`, or any `http` or `https` address that ends in `.woff2`, `.woff`, `.ttf`, or `.otf`; other addresses that a JavaScript bundle holds, such as the SVG namespace string inside React, are not font addresses; state this definition in the build report); fails when `dist` holds no `.woff2` file; passes on a clean `dist`.
    - `midnight-code-hunt/package.json`: add the script `check:fonts` (`node scripts/check-fonts.mjs`) and append `&& npm run check:fonts` to `verify`, after `check:bundle`.
    - No font file and no license file under any `src` folder.
  - **Test notes.** MU-D10 in the new `midnight-code-hunt/scripts/check-fonts.test.ts`. Its repository check compares `THIRD_PARTY_LICENSES` with each installed `LICENSE` file after line endings are made equal and nothing else; it finds each installed package by walking up from the test file to the nearest `node_modules/@fontsource/<name>`. It does not look for an address in that file. The checks on `dist` stay. The package check reads the `package.json` files: the two font packages and `@sentinel/trail-rung` are present with exact versions, and no other font package is listed. It compares nothing with an earlier commit. (That the build added no other dependency is checked in task 1, step 6, and reported in the build report.)
  - **Done when.** In `midnight-code-hunt`, `npm run typecheck` and `npm run test` pass. Then `npm run build` and `npm run check:fonts` in `midnight-code-hunt` pass. Write down the byte size of the six font files under `dist/assets` and the new total size of `dist` (the same command as task 1) for the build report.
  - **Tests.** MU-D10 `midnight-code-hunt/scripts/check-fonts.test.ts` (new file). What each one checks is in the design.md section 8.1 row of the same id.
  - **Criteria covered.** R7.4, R7.5, R7.6, R7.7, R7.8, R12.13
  - **Edits (0).** none

- [x] 7. Copy: the new FIXED strings and the two source edits
  - **Goal.** Store every on-screen string of the founder's decision D1 in `midnight-code-hunt/src/copy/strings.ts` (design.md section 7, first bullet). Mixed case. The characters U+2014 and U+00B7 are written as `\u2014` and `\u00B7`. Capitals come from the stylesheet only, and nothing in `src` calls `toUpperCase`.
  - **Files.** `midnight-code-hunt/src/copy/strings.ts`.
  - **Edits.** E13 (`PROSE.timeRanOut`), E14 and E15 (`FIXED.overallCorrect` and `FIXED.overallIncorrect`), E39 (Gated Edit 3 (b)). Apply each by its Old text from design.md section 9.2.
  - **Test notes.** MU-D7 in the new `midnight-code-hunt/test/content/trailRung.copy.test.ts`. The existing `copy-rules`, `content-scan`, and `readingLevel` tests must pass on the new strings.
  - **Done when.** In `midnight-code-hunt`, `npm run typecheck` and `npm run test` pass.
  - **Tests.** MU-D7 `midnight-code-hunt/test/content/trailRung.copy.test.ts` (new file). What each one checks is in the design.md section 8.1 row of the same id.
  - **Criteria covered.** R7.16, R12.11
  - **Edits (4).** E13 (strings.ts 30), E14 (strings.ts 98), E15 (strings.ts 99), E39 (strings.ts 33). Old and New text: design.md section 9.2, under each id.

- [x] 8. The rung model function
  - **Goal.** Add `midnight-code-hunt/src/logic/rung.ts` with `buildRungModel` exactly as design.md section 2 gives it (the seven-step algorithm). Pure, no clock, no store, no `gradeTrail` call. Do not touch `guided.ts`. `pendingContacts` and `pathContacts` are added in later tasks.
  - **Files.** `midnight-code-hunt/src/logic/rung.ts` (new).
  - **Tests (new files).** `src/logic/rung.property.test.ts` (ML-P1 to ML-P9), `src/logic/rung.test.ts` (ML-D1, ML-D2), `test/content/trailRung.gates.test.ts` (ML-D3; it scans a literal list in the test of the test files that design.md section 8.1 marks as added by this spec, and reads no git data). Property tests build their drills from `test/fixtures` and generated trails, run at least 100 cases, and hold no drill count.
  - **Done when.** In `midnight-code-hunt`, `npm run typecheck` and `npm run test` pass.
  - **Tests.** ML-P1 `midnight-code-hunt/src/logic/rung.property.test.ts` (new file); ML-P2 `midnight-code-hunt/src/logic/rung.property.test.ts` (new file); ML-P3 `midnight-code-hunt/src/logic/rung.property.test.ts` (new file); ML-P4 `midnight-code-hunt/src/logic/rung.property.test.ts` (new file); ML-P5 `midnight-code-hunt/src/logic/rung.property.test.ts` (new file); ML-P6 `midnight-code-hunt/src/logic/rung.property.test.ts` (new file); ML-P7 `midnight-code-hunt/src/logic/rung.property.test.ts` (new file); ML-P8 `midnight-code-hunt/src/logic/rung.property.test.ts` (new file); ML-P9 `midnight-code-hunt/src/logic/rung.property.test.ts` (new file); ML-D1 `midnight-code-hunt/src/logic/rung.test.ts` (new file); ML-D2 `midnight-code-hunt/src/logic/rung.test.ts` (new file); ML-D3 `midnight-code-hunt/test/content/trailRung.gates.test.ts` (new file). What each one checks is in the design.md section 8.1 row of the same id.
  - **Criteria covered.** R1.1, R1.2, R1.3, R1.4, R1.5, R1.6, R1.7, R1.8, R1.9, R1.10, R1.11, R1.12, R1.13, R1.14, R1.15, R1.16, R1.17, R11.1, R11.2, R11.3, R11.4, R11.5, R11.6, R11.7, R11.8, R11.9, R11.10, R12.1
  - **Edits (0).** none

- [x] 9. Sound: engine, provider, switch, and the Tab edits
  - **Goal.** Add the Sound_State and the switch (Requirement 4 criteria 10 to 21, Requirement 6 criteria 7 and 8; design.md section 1 "Sound", section 5 "The Sound switch").
  - **Files.** `midnight-code-hunt/src/logic/soundCues.ts` (`createSoundEngine`, Web Audio only, no file, no network, every call in `try` and `catch`), `src/ui/SoundProvider.tsx` (`SoundProvider`, `useSound`, in-memory state, Off on load, default context silent, optional `engine` prop), `src/ui/SoundSwitch.tsx` (native checkbox with `role="switch"` and the name "Sound", the value word hidden from assistive technology, a 44 by 44 target), `src/ui/Shell.tsx` (the switch is the last child of the header, after the Switcher link), `src/App.tsx` (mount `SoundProvider` above the screens). The sound code and its comments avoid the words that `scripts/check-static.mjs` bans.
  - **Tests (new files).** MU-D3 in `src/ui/SoundSwitch.test.tsx`, MU-D20 in `test/content/trailRung.sound.test.ts`.
  - **Edits.** The Tab edits of Gated Edit 11: E62 to E69. E62, E63, E68, and E69 insert a line before the named line. Apply each by its Old text from design.md section 9.2.
  - **Done when.** In `midnight-code-hunt`, `npm run typecheck` and `npm run test` pass.
  - **Tests.** MU-D3 `midnight-code-hunt/src/ui/SoundSwitch.test.tsx` (new file); MU-D20 `midnight-code-hunt/test/content/trailRung.sound.test.ts` (new file). What each one checks is in the design.md section 8.1 row of the same id.
  - **Criteria covered.** R4.5, R4.10, R4.11, R4.12, R4.13, R4.14, R4.15, R4.18, R4.19, R4.21, R5.6, R6.7, R6.8, R12.7, R12.8
  - **Edits (8).** E62 (accessibility.test.tsx 196), E63 (accessibility.test.tsx 234), E64 (accessibility.test.tsx 487), E65 (accessibility.test.tsx 488), E66 (accessibility.test.tsx 489), E67 (accessibility.test.tsx 490), E68 (SpanishTerms.test.tsx 439), E69 (SpanishTerms.test.tsx 724). Old and New text: design.md section 9.2, under each id.

- [x] 10. Timed result support: reduced motion, step labels, RungPanel, TermText suffix
  - **Goal.** Add the pieces the Timed result needs (design.md section 2 "Midnight components", section 7).
  - **Files.** `midnight-code-hunt/src/ui/useReducedMotion.ts` (reads `prefers-reduced-motion: reduce`, tolerates a missing `matchMedia`), `src/ui/stepLabels.ts` (the step label text by label key), `src/ui/RungPanel.tsx` (builds `RungStep` values from the contacts, the copy, and `TermText`; calls `useRungSweep` for `"result"` and `"end"` with the app `Clock` from `ClockContext`, and `staticFrame` for `"pending"`; maps the sweep cues to `play("relay")`, `play("tone")`, and `play("drop")`), `src/ui/SpanishTerms.tsx` (`TermText` gains the optional prop `suffix`: with a wording it renders the text joined to the suffix as one string, a space, the wording, a space, and the pill; without a wording it renders the text joined to the suffix; with no `suffix` its output is exactly what it is today).
  - **Test notes.** None of its own. `RungPanel` and `suffix` are tested in the next task and in task 12. The existing `SpanishTerms` tests must still pass.
  - **Done when.** In `midnight-code-hunt`, `npm run typecheck` and `npm run test` pass.
  - **Criteria covered.** R3.4, R4.8, R8.10
  - **Edits (0).** none

- [x] 11. The Timed result screen as a rung
  - **Goal.** Replace the per-step row list of `ResultScreen.tsx` with the rung, the Meter, and the Fix_Line, in the order of Requirement 3 criterion 1 (design.md section 5 "The Timed result screen"). The banner, every contact word, and the Fix_Line are in the DOM at first render. The Row_Line is the `trailing` item. Fork sentences sit inside their contact. The three 2023 messages follow the Fix_Line. `ResultScreen` takes the new optional `context?: RungContext`, and with no context it shows no right pick. `DrillScreen.tsx` builds and passes the context (the drill, the method, the names index, and the picks in click order). The period of "Right pick: {text}." goes inside the English line through `TermText`'s `suffix` (Requirement 8 criterion 10). Focus, announcement, buttons, and best-time submit stay as they are.
  - **Files.** `midnight-code-hunt/src/ui/ResultScreen.tsx`, `src/ui/DrillScreen.tsx`, `src/styles/index.css` only if a rule for the screen's own classes is needed (tokens only).
  - **Test notes.** New files: MU-D1 `src/ui/ResultScreen.rung.test.tsx`, MU-D2 `src/ui/ResultScreen.sweep.test.tsx`, MU-D19 `src/ui/rung.negatives.test.tsx`. Added cases in existing files: MU-D12 and MU-D17 in `src/ui/accessibility.test.tsx`, MU-D13 in `src/ui/ResultScreen.test.tsx` (the existing tests as edited, plus the case with no provider and no context).
  - **Edits.** The verdict-word edits of Gated Edit 2 (e), E16 to E37, and Gated Edit 13 (a), E73. Apply each by its Old text from design.md section 9.2. Line numbers in the list are from commit 159c46f and earlier edits in the same file may have moved them, so find each edit by its Old text.
  - **Done when.** In `midnight-code-hunt`, `npm run typecheck` and `npm run test` pass.
  - **Tests.** MU-D1 `midnight-code-hunt/src/ui/ResultScreen.rung.test.tsx` (new file); MU-D2 `midnight-code-hunt/src/ui/ResultScreen.sweep.test.tsx` (new file); MU-D12 `midnight-code-hunt/src/ui/accessibility.test.tsx` (extends an existing file); MU-D13 `midnight-code-hunt/src/ui/ResultScreen.test.tsx` (extends an existing file); MU-D17 `midnight-code-hunt/src/ui/accessibility.test.tsx` (extends an existing file); MU-D19 `midnight-code-hunt/src/ui/rung.negatives.test.tsx` (new file). What each one checks is in the design.md section 8.1 row of the same id.
  - **Criteria covered.** R3.1, R3.2, R3.3, R3.4, R3.5, R3.6, R3.7, R3.8, R3.9, R3.10, R3.11, R3.12, R3.13, R3.14, R3.15, R3.16, R4.7, R4.9, R4.16, R4.17, R4.20, R6.5, R6.6, R6.8, R12.3, R12.5, R12.6, R12.7, R12.9, R12.15
  - **Edits (23).** E16 (DrillScreen.grading.test.tsx 77), E17 (DrillScreen.grading.test.tsx 156), E18 (DrillScreen.grading.test.tsx 157), E19 (DrillScreen.grading.test.tsx 171), E20 (DrillScreen.grading.test.tsx 172), E21 (DrillScreen.grading.test.tsx 186), E22 (DrillScreen.grading.test.tsx 228), E23 (DrillScreen.grading.test.tsx 246), E24 (DrillScreen.grading.test.tsx 247), E25 (DrillScreen.grading.test.tsx 264), E26 (DrillScreen.grading.test.tsx 295), E27 (DrillScreen.twoTrails.test.tsx 96), E28 (DrillScreen.twoTrails.test.tsx 108), E29 (DrillScreen.twoTrails.test.tsx 123), E30 (ResultScreen.test.tsx 82), E31 (ResultScreen.test.tsx 96), E32 (ResultScreen.test.tsx 98), E33 (ResultScreen.test.tsx 107), E34 (ResultScreen.test.tsx 173), E35 (ResultScreen.test.tsx 222), E36 (accessibility.test.tsx 282), E37 (accessibility.test.tsx 290), E73 (ResultScreen.test.tsx 120). Old and New text: design.md section 9.2, under each id.

- [x] 12. Spanish layout: the wording and the pill on their own lines
  - **Goal.** Stack the Spanish form (Requirement 8; design.md section 5 "The stacked Spanish form", section 7). The wording and the pill each get `block`. The pill also gets `w-fit whitespace-nowrap rounded-full border border-hairline bg-plate px-2 font-label uppercase`. The host span keeps its five child nodes, and `lang` stays on the wording only.
  - **Files.** `midnight-code-hunt/src/ui/SpanishTerms.tsx`.
  - **Test notes.** MU-D6 added to `midnight-code-hunt/src/ui/SpanishTerms.test.tsx` (new cases, including the period before the pill on the fix line).
  - **Edits.** E54 and E55 (Gated Edit 9 (e)). Apply each by its Old text from design.md section 9.2.
  - **Done when.** In `midnight-code-hunt`, `npm run typecheck` and `npm run test` pass.
  - **Tests.** MU-D6 `midnight-code-hunt/src/ui/SpanishTerms.test.tsx` (extends an existing file). What each one checks is in the design.md section 8.1 row of the same id.
  - **Criteria covered.** R6.9, R8.1, R8.2, R8.3, R8.4, R8.5, R8.6, R8.7, R8.8, R8.9, R8.10, R12.10
  - **Edits (2).** E54 (SpanishTerms.test.tsx 674), E55 (SpanishTerms.test.tsx 684). Old and New text: design.md section 9.2, under each id.

- [x] 13. Documents of Tier 1: the older midnight-code-hunt requirements
  - **Goal.** Make the approved edits of the older requirements document that describe Tier 1 behavior (Gated Edits 1 (a to e), 2 (a, b), 3 (a), 4, 5 (a, b, e), 10 (a to c), 14 (a)).
  - **Files.** `.kiro/specs/midnight-code-hunt/requirements.md` only.
  - **How.** For each id below, open its block in design.md section 9.2, find the Old text in the file, and replace it with the New text. Change nothing else. Line numbers are from commit 159c46f and may have moved, so match by the Old text; it occurs once.
  - **Test notes.** None. The Appendix C command (task 25) checks the edit list for test files.
  - **Done when.** `git diff` of this task touches only that file, and every Old text is gone and every New text is present.
  - **Criteria covered.** R12.18
  - **Edits (21).** E01 (requirements.md 315), E02 (requirements.md 325), E03 (requirements.md 329), E04 (requirements.md 457), E05 (requirements.md 498), E07 (requirements.md 265), E08 (requirements.md 200), E09 (requirements.md 262), E10 (requirements.md 281), E11 (requirements.md 285), E12 (requirements.md 288), E38 (requirements.md 267), E40 (requirements.md 518), E41 (requirements.md 431), E42 (requirements.md 386), E43 (requirements.md 517), E45 (requirements.md 459), E56 (requirements.md 477), E57 (requirements.md 480), E58 (requirements.md 5), E75 (requirements.md 324). Old and New text: design.md section 9.2, under each id.

- [x] 14. Documents of Tier 1: the steering files
  - **Goal.** Make the approved edits of the steering files (Gated Edits 1 (f), 5 (c), 8 (a to d), 10 (d), 14 (b)).
  - **Files.** `.kiro/steering/product.md`, `.kiro/steering/nec-rules.md`, `.kiro/steering/structure.md`, `.kiro/steering/tech.md` only.
  - **How.** As in the previous task: find each Old text by its text (design.md section 9.2), replace it with the New text, change nothing else.
  - **Test notes.** None.
  - **Done when.** `git diff` of this task touches only those files, and every listed Old text is gone and every New text is present.
  - **Criteria covered.** R12.18
  - **Edits (8).** E06 (product.md 45), E44 (nec-rules.md 17), E47 (structure.md 10), E48 (structure.md 16), E49 (structure.md 25), E50 (tech.md 16), E59 (product.md 24), E76 (product.md 30). Old and New text: design.md section 9.2, under each id.

- [x] 15. Documents of Tier 1: the spanish-book-terms spec
  - **Goal.** Make the approved edits of the Spanish Book Terms spec documents (Gated Edits 9 (a, b, d) and 11 (a)).
  - **Files.** `.kiro/specs/spanish-book-terms/requirements.md` and `.kiro/specs/spanish-book-terms/design.md` only.
  - **How.** As in the previous task, by Old text from design.md section 9.2.
  - **Test notes.** None.
  - **Done when.** `git diff` of this task touches only those two files, and every listed Old text is gone and every New text is present.
  - **Criteria covered.** R12.18
  - **Edits (4).** E51 (requirements.md 108), E52 (requirements.md 116), E53 (design.md 585), E61 (requirements.md 264). Old and New text: design.md section 9.2, under each id.

- [x] 16. Gated Edit 10 (e): the test comment
  - **Goal.** Make the one comment edit of Gated Edit 10 (e) in an existing test file.
  - **Files.** `midnight-code-hunt/src/logic/guided.timedUnchanged.property.test.ts`, line 13 (the comment line only).
  - **Edits.** E60. Apply by its Old text from design.md section 9.2. No assertion changes.
  - **Test notes.** The file itself, unchanged in behavior.
  - **Done when.** In `midnight-code-hunt`, `npm run typecheck` and `npm run test` pass.
  - **Criteria covered.** R12.18
  - **Edits (1).** E60 (guided.timedUnchanged.property.test.ts 13). Old and New text: design.md section 9.2, under each id.

- [x] 17. Checkpoint of Tier 1: npm run verify at the repository root
  - **Goal.** Prove Tier 1 at the repository root before Tier 2 starts.
  - **Steps.**
    1. Run `npm run verify` at the repository root. Record the result (pass or fail) and the test count of each workspace in the build report notes.
    2. BP-2 for Tier 1 is that result. BP-1: `git diff --stat 159c46f..HEAD -- dead-circuit-check packages/skeleton-core` prints nothing, and `grep -rnE "from ['\"]react" packages/skeleton-core/src packages/skeleton-core/src-test-utils` prints nothing.
    3. Run the Appendix C command with `--through-task 17` and record its output. If it prints `RESULT: FAILED`, STOP and report the task and the lines it names.
    4. Check by test or by reading: the Guided drill screen and the Guided end screen show no rung yet.
    5. Tick this box, commit, and `git push origin trail-rung`.
  - **If `npm run verify` fails, STOP and report the task and the rule or test that failed. Do not start Tier 2.**
  - **Test notes.** BP-1, BP-2, and MU-D18 (commands, not files).
  - **Tests.** BP-1 (command, reported in the build report); BP-2 (command, reported in the build report); MU-D18 (command, reported in the build report). What each one checks is in the design.md section 8.1 row of the same id.
  - **Criteria covered.** R2.11, R10.13, R12.14, R12.18
  - **Edits (0).** none


## Tier 2: the rung on the Guided end screen

- [x] 18. The rung on the Guided end screen
  - **Start condition.** Gated Edit 18 is approved as worded (Edward Baxter, November 21, 2026; `requirements.md`, Conflict 18). Tier 2 is not blocked. Tier 1's checkpoint (task 17) passed.
  - **Goal.** Show the rung on `GuidedEndScreen.tsx` right under the heading and intro line and above the path list, in mode `"end"`: one contact per accepted pick in click order (the Index step is two contacts), all closed, the light lit, the Meter "120 V" with "Energized", the same sweep and cues as a correct Timed result, the same Reduced_Motion rule. No banner, no Fix_Line, no "at step", no storage read or write (Requirement 9; design.md section 10 Tier 2).
  - **Files.** `midnight-code-hunt/src/logic/rung.ts` (add `pathContacts(rows, labelOf)` from `guidedPathRows`), `midnight-code-hunt/src/ui/GuidedEndScreen.tsx`. Do not touch `guided.ts`.
  - **Test notes.** New files: MU-D4 and MU-D21 in `src/ui/GuidedEndScreen.rung.test.tsx`; MU-D14 in the new `src/ui/GuidedScreen.rung.test.tsx`, with the end-screen half now (a spy clock counts `setInterval`: the end screen starts exactly the sweep interval and cancels it). Task 22 adds the Guided drill half to the same file.
  - **Edits.** Gated Edit 12 (a) and (c), Gated Edit 13 (b), Gated Edit 16 (b): E70, E71, E72, E74, E85, E86. Gated Edit 12 (c) applies to the Guided end screen, and the Guided end count of Gated Edit 17 (b) is dropped (founder answer). Apply each by its Old text from design.md section 9.2.
  - **Done when.** In `midnight-code-hunt`, `npm run typecheck` and `npm run test` pass.
  - **Tests.** MU-D4 `midnight-code-hunt/src/ui/GuidedEndScreen.rung.test.tsx` (new file); MU-D21 `midnight-code-hunt/src/ui/GuidedEndScreen.rung.test.tsx` (new file); MU-D14 `midnight-code-hunt/src/ui/GuidedScreen.rung.test.tsx` (new file). What each one checks is in the design.md section 8.1 row of the same id.
  - **Criteria covered.** R9.1, R9.2, R9.3, R9.4, R9.5, R9.6, R9.7, R9.8, R9.9, R9.10, R10.11, R12.16
  - **Edits (6).** E70 (GuidedEndScreen.test.tsx 51), E71 (SpanishTerms.test.tsx 165), E72 (SpanishTerms.test.tsx 166), E74 (GuidedEndScreen.test.tsx 197), E85 (GuidedEndScreen.test.tsx 247), E86 (GuidedEndScreen.test.tsx 248). Old and New text: design.md section 9.2, under each id.

- [x] 19. Documents of Tier 2
  - **Goal.** Make the two approved document edits of Tier 2: Gated Edit 16 (a) and Gated Edit 18.
  - **Files.** `.kiro/specs/midnight-code-hunt/requirements.md` only.
  - **Edits.** E84 (Requirement 21, Gated Edit 16 (a)) and E92 (Requirement 19 criterion 11, Gated Edit 18, approved as worded on November 21, 2026). Apply each by its Old text from design.md section 9.2.
  - **Test notes.** None.
  - **Done when.** `git diff` of this task touches only that file, and both Old texts are gone and both New texts are present.
  - **Criteria covered.** R9.8, R12.18
  - **Edits (2).** E84 (requirements.md 496), E92 (requirements.md 454). Old and New text: design.md section 9.2, under each id.

- [x] 20. Checkpoint of Tier 2: npm run verify at the repository root
  - **Goal.** Prove Tier 2 at the repository root before Tier 3 starts.
  - **Steps.**
    1. Run `npm run verify` at the repository root. Record the result and the test count of each workspace.
    2. BP-2 for Tier 2 is that result. Run the BP-1 commands of task 17 again.
    3. Run the Appendix C command with `--through-task 20` and record its output. If it prints `RESULT: FAILED`, STOP and report the task and the lines it names.
    4. Tick this box, commit, and `git push origin trail-rung`.
  - **If `npm run verify` fails, STOP and report the task and the rule or test that failed. Do not start Tier 3.**
  - **Test notes.** BP-1, BP-2, and MU-D18 (commands, not files).
  - **Tests.** BP-1 (command, reported in the build report); BP-2 (command, reported in the build report); MU-D18 (command, reported in the build report). What each one checks is in the design.md section 8.1 row of the same id.
  - **Criteria covered.** R2.11, R10.13, R12.14, R12.18
  - **Edits (0).** none


## Tier 3: the rung on the drill screens

- [x] 21. The rung on the Timed drill screen
  - **Goal.** Show the rung on `DrillScreen.tsx` in mode `"pending"` (design.md section 10 Tier 3, step 1): one contact per pick made, the Keyword pick included, in click order (the Index step is two contacts), each reading "Open" with its label and pick. A change or clear of a pick, or a change of Method, updates the rung at once. Before "Check my answer" there is no state word other than "Open", the light is unlit with "Not reached", the Meter reads "0 V" with no word, no cue plays, and no text of an unpicked option appears. Timer, change rule, Check rule, grading, and best times do not change.
  - **Files.** `midnight-code-hunt/src/logic/rung.ts` (add `pendingContacts(flow, "timed", labelOf, textOf)`), `midnight-code-hunt/src/ui/DrillScreen.tsx`.
  - **Test notes.** New file: MU-D5 `src/ui/DrillScreen.rung.test.tsx`.
  - **Edits.** Gated Edit 17 (b), the three lines that count wording on a Timed drill screen: E88, E90, E91. Apply each by its Old text from design.md section 9.2.
  - **Done when.** In `midnight-code-hunt`, `npm run typecheck` and `npm run test` pass.
  - **Tests.** MU-D5 `midnight-code-hunt/src/ui/DrillScreen.rung.test.tsx` (new file). What each one checks is in the design.md section 8.1 row of the same id.
  - **Criteria covered.** R10.1, R10.2, R10.3, R10.4, R10.5, R10.12, R10.13, R12.17
  - **Edits (3).** E88 (SpanishTerms.test.tsx 253), E90 (SpanishTerms.test.tsx 679), E91 (SpanishTerms.test.tsx 687). Old and New text: design.md section 9.2, under each id.

- [x] 22. The rung on the Guided drill screen
  - **Goal.** Show the rung on `GuidedScreen.tsx` in mode `"pending"` (Requirement 10 criteria 6 to 12): a right pick closes its contact and, with Sound On, plays the relay click; a wrong pick leaves it open and plays the drop; one closed contact for each accepted pick and one open contact with no pick text for the click that awaits a pick; the light unlit and the Meter "0 V" with no word until the end screen; no total and no "n of m"; no heading, live region, or control added; focus rules unchanged. Play the cues from the existing feedback effect. Add no timer or interval and no storage use.
  - **Files.** `midnight-code-hunt/src/logic/rung.ts` (add the `"guided"` case of `pendingContacts`), `midnight-code-hunt/src/ui/GuidedScreen.tsx`.
  - **Test notes.** The file `src/ui/GuidedScreen.rung.test.tsx` exists since task 18. Add MU-D5b to it, and add the Guided drill half of MU-D14 (a spy clock: the Guided drill screen starts no interval across a full run).
  - **Edits.** Gated Edit 17 (b), the line that counts wording on a Guided drill screen: E89. Gated Edit 19, the shipped audit selector: E93. Apply each by its Old text from design.md section 9.2. Gated Edit 19 was written and approved during the build, and `requirements.md`, `design.md` and this file are updated for it in the same commit as this task.
  - **Done when.** In `midnight-code-hunt`, `npm run typecheck` and `npm run test` pass.
  - **Tests.** MU-D5b `midnight-code-hunt/src/ui/GuidedScreen.rung.test.tsx` (added to the file that an earlier task created); MU-D14 `midnight-code-hunt/src/ui/GuidedScreen.rung.test.tsx` (added to the file that an earlier task created); MU-D22 `midnight-code-hunt/src/ui/GuidedScreen.rung.test.tsx` (added to the file that an earlier task created). What each one checks is in the design.md section 8.1 row of the same id.
  - **Criteria covered.** R10.6, R10.7, R10.8, R10.9, R10.10, R10.11, R10.12, R12.17
  - **Edits (2).** E89 (SpanishTerms.test.tsx 274), E93 (SpanishTerms.shipped.test.tsx 37). Old and New text: design.md section 9.2, under each id.

- [x] 23. Class contract on every screen that shows a rung
  - **Goal.** Lock the layout classes on all rung screens (Requirement 5 criteria 3, 6, 9).
  - **Files.** None in `src` unless a class is missing, in which case change only that class in the screen file.
  - **Test notes.** MU-D15 in the new `midnight-code-hunt/src/ui/rung.classes.test.tsx`: the section keeps `flex-col` stacking; every button and link keeps `min-h-[44px]` and `min-w-[44px]`; no fixed width class wider than the viewport; no overflow-x scroll class; checked on the Timed result, the Guided end screen, the Timed drill screen, and the Guided drill screen.
  - **Done when.** In `midnight-code-hunt`, `npm run typecheck` and `npm run test` pass.
  - **Tests.** MU-D15 `midnight-code-hunt/src/ui/rung.classes.test.tsx` (new file). What each one checks is in the design.md section 8.1 row of the same id.
  - **Criteria covered.** R5.3, R5.6, R5.9
  - **Edits (0).** none

- [x] 24. Documents of Tier 3
  - **Goal.** Make the approved document edits of Tier 3: Gated Edits 15 (a, b) and 17 (a).
  - **Files.** `.kiro/specs/midnight-code-hunt/requirements.md` (E82, E83) and `.kiro/specs/spanish-book-terms/requirements.md` (E87) only.
  - **How.** By Old text from design.md section 9.2, nothing else changed.
  - **Test notes.** None.
  - **Done when.** `git diff` of this task touches only those two files, and the three Old texts are gone and the three New texts are present.
  - **Criteria covered.** R12.18
  - **Edits (3).** E82 (requirements.md 444), E83 (requirements.md 447), E87 (requirements.md 95). Old and New text: design.md section 9.2, under each id.

- [x] 25. The edit-list gate command (Appendix C)
  - **Goal.** Run the Appendix C command and record its result. MU-D18 is a build-time command, like BP-1 and BP-2. It adds no file and no test case to the repository. It checks that the build changed no existing test line except the 50 test-line edits of design.md section 9.1, and that every one of those 49 edits is in place.
  - **Steps.**
    1. Save the Appendix C script outside the repository (for example in a scratch folder) and run `python3 check_tests.py <repository-root>` with no flag. Tasks 1 to 24 are done, so every edit must be in place.
    2. Record the whole output in the commit message of this task and keep it for the build report (task 27).
    3. If the output ends with `RESULT: FAILED`, STOP and report this task and the files or edit ids it names. Do not edit a test to make it pass.
  - **Files.** None changed except the tick of this box in `tasks.md`.
  - **Done when.** The output ends with `RESULT: OK`.
  - **Tests.** MU-D18 (command, reported in the build report). What it checks is in the design.md section 8.1 row of the same id.
  - **Criteria covered.** R12.18
  - **Edits (0).** none

- [x] 26. Checkpoint of Tier 3: npm run verify at the repository root
  - **Goal.** Prove Tier 3 at the repository root.
  - **Steps.**
    1. Run `npm run verify` at the repository root. Record the result and the test count of each workspace.
    2. BP-2 for Tier 3 is that result. Run the BP-1 commands of task 17 again.
    3. Check the edit-list count with the script in Appendix B of this file (93 edits, each in exactly one task, and every edit's New text present in its file).
    4. Run the Appendix C command with no flag and record its output. It must print `RESULT: OK`. If it prints `RESULT: FAILED`, STOP and report the task and the lines it names.
    5. Tick this box, commit, and `git push origin trail-rung`.
  - **If `npm run verify` fails, STOP and report the task and the rule or test that failed.**
  - **Test notes.** BP-1, BP-2, and MU-D18 (commands, not files).
  - **Tests.** BP-1 (command, reported in the build report); BP-2 (command, reported in the build report); MU-D18 (command, reported in the build report). What each one checks is in the design.md section 8.1 row of the same id.
  - **Criteria covered.** R2.11, R10.13, R12.14, R12.18
  - **Edits (0).** none


## Closing task

- [x] 27. The build report
  - **Goal.** Write `.kiro/specs/trail-rung/build-report.md`, commit it, push it, and reply with its content. Deliver on branch `trail-rung` only: do not merge, do not open a pull request unless the founder asks.
  - **The report holds, each as its own heading:**
    1. **Commit hashes.** The commit of every task, and the last pushed commit.
    2. **Test counts per workspace.** From `npm run test` in each of `packages/checked-facts-mcp`, `packages/skeleton-core`, `packages/trail-rung`, `midnight-code-hunt`, and `dead-circuit-check`: files and tests passed.
    3. **BP-1.** The `git diff --stat 159c46f..HEAD -- dead-circuit-check packages/skeleton-core` output (empty) and the `grep` for a React import in `packages/skeleton-core` (empty).
    4. **BP-2.** The `npm run verify` result at the end of each tier.
    5. **The added size of dist.** The baseline from task 1, the new total, the difference in bytes, and the size of the six font files (design.md section 1 expects 110,512 bytes for them).
    6. **The edit list.** The result of the Appendix B script.
    7. **Appendix C (MU-D18).** The full output of the Appendix C command from task 25, and from tasks 17, 20, and 26.
    8. **Anything skipped.** Every task or check not done, and why. Write "none" if none.
    9. **Anything that could not be checked.** At least: the look and the sweep on a real phone and a desktop browser, real audio output, and the deployed preview that the founder checks after the build. Add every other check that could not run.
    10. **Colors.** Any color value that changed because the contrast test required it, with the value, the pair, and the ratio (Requirement 7 criterion 12). Write "none" if none.
    11. **The font address definition** used by `check-fonts.mjs` (task 6).
  - **Test notes.** None added. BP-1, BP-2, and MU-D18 are reported here from the checkpoints and task 25.
  - **Done when.** The report is committed on `trail-rung`, `git push origin trail-rung` has run, and the reply holds the report.
  - **Criteria covered.** R10.13, R12.14
  - **Edits (0).** none

## Closing task

- [x] 28. The flaky property: check each text node on its own
  - **Goal.** Fix the property in `packages/trail-rung/src/RungView.property.test.tsx` that failed at random on a fresh clone (seed -217814281). The joined-text check cut across two touching supplied words. Check each text node on its own: every non-empty text node, trimmed, equals one supplied word. The view prints no fixed text of its own. Add the counterexample (`[[]], "OO", "0", "AO"`) as a fixed example case. Check every other property test this spec added for the same joined-text pattern; none was found (each other test compares whole `textContent` values, never removed words across a join).
  - **Files.** `packages/trail-rung/src/RungView.property.test.tsx` only (a test this spec created; it is not an existing test outside the edit list).
  - **Done when.** The file passes 25 runs in a row, and `npm run verify` in `packages/trail-rung` passes.
  - **Tests.** TR-P2 (the test it fixes).
  - **Criteria covered.** R2.3, R2.4, R3.4, R6.1, R6.2, R6.5
  - **Edits (0).** none

- [x] 29. The wide layout: row threshold by contact count, wider rung, no mid-word breaks
  - **Goal.** Fix the wide layout (founder decision of November 21, 2026; `requirements.md` Requirement 5): the row layout starts at 62rem for up to four contacts, at 73rem for exactly five, and never for six or more; `RungView` puts the contact count on the rung as `data-steps` and no script measures width; in the row layout the rung is `width: min(78rem, calc(100vw - 2rem))` centered, each contact `flex: 1 1 11rem` with `min-width: 11rem`, the light and meter cell `flex: 0 0 12rem`; `overflow-wrap: break-word` replaces `anywhere` on the contacts and their spans in both layouts; the page never scrolls sideways.
  - **Files.** `packages/trail-rung/src/RungView.tsx` (the `data-steps` attribute), `packages/trail-rung/src/rung.css` (the two media blocks and the wrap rule). Update TR-D3 in `packages/trail-rung/src/rung.layout.test.ts` for the two media blocks, the 11rem contact, the 12rem end cell, and the wrap rule.
  - **Done when.** `npm run verify` in `packages/trail-rung` passes, and `npm run typecheck` and `npm run test` pass in `midnight-code-hunt`.
  - **Tests.** TR-D3 (the test it updates).
  - **Criteria covered.** R5.1, R5.2, R5.3, R5.5, R5.7, R5.8, R12.4, R2.10
  - **Edits (0).** none

- [x] 30. One label for each contact on every screen
  - **Goal.** Use the result screen's step label for a contact on every screen that shows the rung (founder review of November 21, 2026; Requirement 10 criterion 2). On Index Keyword Lookup the pick `250.66` is a Section on the drill screens too, never an Index.
  - **Files.** `midnight-code-hunt/src/logic/rung.ts` (`pendingContacts` takes the label from the click's level, the same label the graded row carries), `midnight-code-hunt/src/ui/DrillScreen.tsx`, `midnight-code-hunt/src/ui/GuidedScreen.tsx` (pass the level-based label), `midnight-code-hunt/src/ui/stepLabels.ts` (`labelOfLevel`).
  - **Test to add.** New test id MU-D23 in `midnight-code-hunt/src/ui/DrillScreen.rung.test.tsx`: the label of each contact is the same on the Timed drill screen and on the result screen for the same picks (Index Keyword Lookup included), and the same on the Guided drill screen and the Guided end screen. Add its row to design.md section 8.1 (R10.2, R10.1, R9.4, R12.16).
  - **Done when.** `npm run typecheck` and `npm run test` pass in `midnight-code-hunt`.
  - **Tests.** MU-D23 `midnight-code-hunt/src/ui/DrillScreen.rung.test.tsx` (added to the file that an earlier task created). Its row is in design.md section 8.1.
  - **Criteria covered.** R10.1, R10.2, R9.4, R12.16
  - **Edits (0).** none

- [x] 31. Checkpoint after the fixes: npm run verify at the repository root
  - **Goal.** Prove the fixes at the repository root.
  - **Steps.**
    1. Run `npm run verify` at the repository root. Record the result and the test count of each workspace.
    2. Run Appendix A, Appendix B, and Appendix C (no flag). Each must print `RESULT: OK`.
    3. If anything fails, STOP and report the task and the rule or test that failed.
    4. Tick this box, commit, and `git push origin trail-rung`.
  - **Test notes.** BP-1, BP-2, and MU-D18 (commands, not files).
  - **Tests.** BP-1 (command, reported in the build report); BP-2 (command, reported in the build report); MU-D18 (command, reported in the build report).
  - **Criteria covered.** R2.11, R10.13, R12.14, R12.18
  - **Edits (0).** none

- [x] 32. Update the build report
  - **Goal.** Add the three fixes (tasks 28, 29, 30) and this checkpoint to `build-report.md`: their commits, the new test counts, the 25-run result of task 28, the layout decision, and the label decision.
  - **Done when.** The report is committed on `trail-rung`, `git push origin trail-rung` has run, and the reply holds it.
  - **Tests.** none.
  - **Criteria covered.** R10.13, R12.14
  - **Edits (0).** none

- [x] 33. Scope the row rules by contact count
  - **Goal.** The third 62rem media block held row-layout rules with no contact-count scope, so a rung that stayed a column got row-style contacts. Scope every row rule: `.tr-rung:is([data-steps="0"], ..., [data-steps="4"])` at 62rem, `.tr-rung[data-steps="5"]` at 73rem. Six or more contacts get no row rule.
  - **Files.** `packages/trail-rung/src/rung.css`, `packages/trail-rung/src/rung.layout.test.ts` (the media list is now `["62", "73"]`, and a new test: inside every media block, every selector starts with `.tr-rung` and holds `data-steps`).
  - **Done when.** `npm run verify` in `packages/trail-rung` passes, and `npm run test` passes in `midnight-code-hunt`.
  - **Tests.** TR-D3 (the test it updates).
  - **Criteria covered.** R5.1, R5.2, R5.3, R5.7, R5.8, R12.4
  - **Edits (0).** none

- [x] 34. Checkpoint after the scope fix: npm run verify at the repository root
  - **Goal.** Prove the fix at the repository root.
  - **Steps.** Run `npm run verify` at the repository root and record the result and the test count of each workspace. Run Appendix A, Appendix B, and Appendix C (no flag). Each must print `RESULT: OK`. If anything fails, STOP and report. Tick this box, commit, and `git push origin trail-rung`.
  - **Tests.** BP-1 (command); BP-2 (command); MU-D18 (command).
  - **Criteria covered.** R2.11, R10.13, R12.14, R12.18
  - **Edits (0).** none

- [x] 35. Update the build report with the scope fix
  - **Goal.** Add the defect (row rules without a contact-count scope, contacts running past the rung's edge at 62rem and up), the fix, the commit hashes, and the new test counts to `build-report.md`.
  - **Done when.** The report is committed on `trail-rung`, `git push origin trail-rung` has run, and the reply holds it.
  - **Tests.** none.
  - **Criteria covered.** R10.13, R12.14
  - **Edits (0).** none

- [x] 36. Replace the hollow scope test
  - **Goal.** The test "scopes every selector of every media block to a rung with a contact count" in `rung.layout.test.ts` passed in the full file but checked no selector inside a media block (found on a fresh clone of 9ad51a0). Three causes: (1) `MEDIA` is a shared /g regex, and `rulesOutsideMedia()` calls `MEDIA.exec`, which leaves `lastIndex` after the 62rem match, so the test's `matchAll(MEDIA)` found only the 73rem block; (2) `MEDIA` stops before the block's "{", so the scan treated each media block as one rule and skipped its selectors; (3) once those are fixed, splitting on every comma breaks the `:is(a, b)` selectors. Replace that one test with the text given by the founder side: a fresh pattern that includes the opening brace, a scan that starts inside the block, and a split on commas outside parentheses only. The stylesheet is right; `rung.css` is never committed.
  - **Files.** `packages/trail-rung/src/rung.layout.test.ts` only. `rung.css` is edited temporarily in proof steps (b) and (c) and restored at once with `git checkout -- packages/trail-rung/src/rung.css`.
  - **Proof steps.** (a) `npx vitest --run src/rung.layout.test.ts`, and the same with `-t "scopes every"`: both pass. (b) Plant `.tr-step { padding: 0; }` as the first rule inside the 62rem block: the test fails and names `.tr-step`. (c) Plant `.tr-rung[data-steps="5"] .tr-step, .tr-end { padding: 0; }` as the first rule inside the 73rem block: the test fails and names `.tr-end`.
  - **Done when.** `npm run verify` in `packages/trail-rung` passes, and `git diff 9ad51a0 -- packages/trail-rung/src/rung.css` is empty.
  - **Tests.** TR-D3 (the test it fixes).
  - **Criteria covered.** R5.1, R5.2, R5.3, R5.7, R5.8, R12.4
  - **Edits (0).** none

- [x] 37. Checkpoint after the test fix: npm run verify at the repository root
  - **Goal.** Prove the fix at the repository root.
  - **Steps.** Run `npm run verify` at the repository root and read the exit code (it must be 0). Run Appendix A, Appendix B, and Appendix C (no flag). Each must print `RESULT: OK`. If anything fails, STOP, commit nothing, and report which check failed with its output. Tick this box and commit `tasks.md` alone, with the verify and Appendix results in the commit message.
  - **Tests.** BP-1 (command); BP-2 (command); MU-D18 (command).
  - **Criteria covered.** R2.11, R10.13, R12.14, R12.18
  - **Edits (0).** none

- [ ] 38. Update the build report with fix round 3
  - **Goal.** Read the real commit hashes of tasks 36 and 37 with `git log -n 2 --oneline` (never guess or plan a hash). In `build-report.md`, correct the Fix round 2 section (`rung.css` in 7487e90 is 104 insertions and 17 deletions; the founder side's 103 and 22 was `rung.css` alone in a pre-test) and add Fix round 3: the hollow test, its three causes, the replacement, the two planted cases that now fail, and the real hashes of tasks 36 and 37.
  - **Done when.** `git cat-file -e` exits 0 for every commit hash named in `build-report.md`, `git diff 9ad51a0 -- packages/trail-rung/src/rung.css` is empty, and `build-report.md` and `tasks.md` are committed together on `trail-rung` and pushed.
  - **Tests.** none.
  - **Criteria covered.** R10.13, R12.14
  - **Edits (0).** none

## Appendix B: the edit-list check

Run as `python3 check_edits.py <repository-root>` (add `--applied` after the last tier, to check that every New text is present). The script is not part of the repository. It reads this file and `design.md` section 9.2, and prints `RESULT: OK` only when every one of the 93 edit ids appears in exactly one task and every test id of design.md section 8.1 appears in at least one task.

```python
import re, sys
root = sys.argv[1].rstrip('/') + '/'
spec = root + '.kiro/specs/trail-rung/'
des = open(spec + 'design.md', encoding='utf-8').read()
tsk = open(spec + 'tasks.md', encoding='utf-8').read()
a = des.index('### 9.2 The edits'); b = des.index('### 9.3 ')
sec = des[a:b]
hdr = re.compile(r'^\*\*(E\d\d)\. [^`]*`([^`]+)`, line \d+\.\*\*$', re.M)
ms = list(hdr.finditer(sec))
listed = [m.group(1) for m in ms]
in_tasks = []
for line in tsk.split('\n'):
    m = re.match(r'^\s+- \*\*Edits \((\d+)\)\.\*\* (.*)$', line)
    if m and m.group(1) != '0':
        found = re.findall(r'\bE\d\d\b', m.group(2))
        assert len(found) == int(m.group(1)), line[:80]
        in_tasks += found
dupes = sorted({e for e in in_tasks if in_tasks.count(e) > 1})
missing = sorted(set(listed) - set(in_tasks))
extra = sorted(set(in_tasks) - set(listed))
test_ids = set()
for line in des.split('\n'):
    cells = [c.strip() for c in re.split(r'(?<!\\)\|', line.strip().strip('|'))]
    if len(cells) == 5 and re.match(r'^(TR|ML|MU|BP)-[PD]?\d+b?$', cells[0]):
        test_ids.add(cells[0])
test_lines = ' '.join(l for l in tsk.split('\n') if l.lstrip().startswith('- **Tests.**'))
untested = sorted(t for t in test_ids if not re.search(r'(?<![\w-])' + re.escape(t) + r'(?![\w])', test_lines))
print('edits in design 9.2:', len(listed), ' in tasks:', len(in_tasks))
print('duplicates:', dupes, ' missing:', missing, ' unknown:', extra)
print('test ids not in any task:', untested)
bad = []
if '--applied' in sys.argv:
    for i, m in enumerate(ms):
        body = sec[m.end(): ms[i + 1].start() if i + 1 < len(ms) else len(sec)]
        fence = '`' * 3
        fences = re.findall(fence + r'\n(.*?)\n' + fence, body, re.S)
        new = fences[1]
        text = open(root + m.group(2), encoding='utf-8').read()
        if new not in text:
            bad.append(m.group(1))
    print('New text not present:', bad)
ok = len(listed) == 93 and not (dupes or missing or extra or untested or bad)
print('RESULT:', 'OK' if ok else 'FAILED')
```

## Appendix C: the existing-test gate (MU-D18)

Run as `python3 check_tests.py <repository-root>`. It is a build-time command, like BP-1 and BP-2. It is not part of the repository, and it adds no file and no test case to it. It reads git once, to get the existing test files at commit `159c46f` (the commit the edit list was computed at). Nothing that `npm run verify` runs reads git.

It checks, for every `.test.ts` and `.test.tsx` file that exists at `159c46f`:

- The file still exists.
- Take the old file and remove the Old lines of the test-line edits that name it (design.md section 9.2, kinds "existing test"; an "insert before this line" edit keeps its Old line). Every line that is left is still in the new file, in the same order. So no existing line changed except the 49 edits, and added lines (new test cases) are allowed.
- Each of the 50 edits has its New lines in place (for an inserted line, the New line directly above the old line).

With `--through-task N`, only the edits of tasks 1 to N (the `Edits` lines of this file) must have their New lines in place. Use it at the checkpoints of tasks 17 and 20. Use no flag in tasks 25 and 26. It prints `RESULT: OK` or `RESULT: FAILED`, and exits 0 or 1.

```python
import re, subprocess, sys
root = sys.argv[1].rstrip('/') + '/'
BASE = '159c46f'
def fail(msg):
    print(msg)
    print('RESULT: FAILED')
    sys.exit(1)
def git(*args):
    r = subprocess.run(['git', '-C', root] + list(args), capture_output=True, text=True)
    if r.returncode != 0:
        fail('git ' + ' '.join(args) + ' failed: ' + r.stderr.strip())
    return r.stdout
def lines_of(text):
    return [l.rstrip('\r') for l in text.split('\n')]
def read_new(path):
    try:
        return lines_of(open(root + path, encoding='utf-8').read())
    except FileNotFoundError:
        return None
def first_lost(old, new):
    # greedy subsequence test: the first old line that cannot be matched, or None
    j = 0
    for i, line in enumerate(old):
        while j < len(new) and new[j] != line:
            j += 1
        if j == len(new):
            return i
        j += 1
    return None
def has_block(block, new):
    n = len(block)
    return any(new[k:k + n] == block for k in range(len(new) - n + 1))

des = open(root + '.kiro/specs/trail-rung/design.md', encoding='utf-8').read()
a = des.index('### 9.2 The edits'); b = des.index('### 9.3 ')
sec = des[a:b]
hdr = re.compile(r'^\*\*(E\d\d)\. (Gated Edit [^.]*)\. ([^.]*?)\. `([^`]+)`, line (\d+)\.\*\*$', re.M)
ms = list(hdr.finditer(sec))
fence = '`' * 3
by_file = {}
for i, m in enumerate(ms):
    eid, ge, kind, path, ln = m.groups()
    if kind not in ('existing test', 'insert before this line'):
        continue
    body = sec[m.end(): ms[i + 1].start() if i + 1 < len(ms) else len(sec)]
    old, new = re.findall(fence + r'\n(.*?)\n' + fence, body, re.S)[:2]
    by_file.setdefault(path, []).append((eid, kind, int(ln), old.split('\n'), new.split('\n')))
n_edits = sum(len(v) for v in by_file.values())
through = None
if '--through-task' in sys.argv:
    through = int(sys.argv[sys.argv.index('--through-task') + 1])
due = None
if through is not None:
    due = set()
    cur = 0
    for line in open(root + '.kiro/specs/trail-rung/tasks.md', encoding='utf-8').read().split('\n'):
        t = re.match(r'^- \[[ x]\] (\d+)\. ', line)
        if t:
            cur = int(t.group(1))
        e = re.match(r'^\s+- \*\*Edits \((\d+)\)\.\*\* (.*)$', line)
        if e and cur <= through:
            due |= set(re.findall(r'\bE\d\d\b', e.group(2)))

tracked = [p for p in git('ls-tree', '-r', '--name-only', BASE).split('\n') if re.search(r'\.test\.tsx?$', p)]
lost, missing_new, deleted = [], [], []
for path in tracked:
    old = lines_of(git('show', BASE + ':' + path))
    new = read_new(path)
    if new is None:
        deleted.append(path)
        continue
    removed = set()
    for eid, kind, ln, o, n in by_file.get(path, []):
        if old[ln - 1: ln - 1 + len(o)] != o:
            fail(eid + ': the Old text is not at line ' + str(ln) + ' of ' + path + ' at ' + BASE)
        if kind == 'existing test':
            removed |= set(range(ln - 1, ln - 1 + len(o)))
    kept = [l for k, l in enumerate(old) if k not in removed]
    k = first_lost(kept, new)
    if k is not None:
        lost.append((path, kept[k][:80]))
    for eid, kind, ln, o, n in by_file.get(path, []):
        block = n + o if kind != 'existing test' else n
        if (due is None or eid in due) and not has_block(block, new):
            missing_new.append(eid)
unknown = sorted(set(by_file) - set(tracked))
print('existing test files at ' + BASE + ':', len(tracked))
print('files with edits:', len(by_file), ' test-line edits:', n_edits)
print('deleted:', deleted)
print('changed outside the edit list (file, first lost line):', lost)
if due is not None:
    print('edits required so far (tasks 1 to ' + str(through) + '):', len([1 for v in by_file.values() for x in v if x[0] in due]), 'of', n_edits)
print('edits whose New text is missing:', missing_new)
print('edit files that are not existing test files:', unknown)
ok = n_edits == 50 and not (deleted or lost or missing_new or unknown)
print('RESULT:', 'OK' if ok else 'FAILED')
sys.exit(0 if ok else 1)
```

## Count of edits

Tasks with no edit are left out of the table.

| Task | Edits |
|---|---|
| 4 | 6 |
| 7 | 4 |
| 9 | 8 |
| 11 | 23 |
| 12 | 2 |
| 13 | 21 |
| 14 | 8 |
| 15 | 4 |
| 16 | 1 |
| 18 | 6 |
| 19 | 2 |
| 21 | 3 |
| 22 | 1 |
| 24 | 3 |
| 22 | 2 |
| **Total** | **93** |

**93 edits, each in exactly one task.** The edit list is design.md section 9.2 (E01 to E93).

Tasks per tier: Tier 1 17, Tier 2 3, Tier 3 6, closing task 1.
