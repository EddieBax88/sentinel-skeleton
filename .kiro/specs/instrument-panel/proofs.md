# Instrument panel: proofs

This file collects the baseline, the guard proofs, and the checkpoint records of the build.

## Baseline dist size

Taken at the last commit before the build (`0d928e2`), after `npm ci` at the repository root and `npm run build` in `dead-circuit-check`.

Command, run in `dead-circuit-check`:

```
find dist -type f -printf '%s\n' | awk '{s+=$1} END {print s}'
```

Result: **329936** bytes.

## G09 check-fonts guard (task 1)

Planted case 1: a file `dist/assets/planted.css` holding `@font-face{src:url(https://fonts.example.test/a.woff2)}` was added to the built `dist`, then `npm run check:fonts` was run in `dead-circuit-check`. The file was removed after the run, and `npm run check:fonts` exits 0 again.

```
> dead-circuit-check@0.1.0 check:fonts
> node scripts/check-fonts.mjs

.../dead-circuit-check/dist/assets/planted.css: font address found in a url(...)
npm error Lifecycle script `check:fonts` failed with error:
npm error command sh -c node scripts/check-fonts.mjs
exit=1
```

Planted case 2: a temporary root whose `dist/assets` holds only `a.css` (no `.woff2` file), checked with `run(root)` from `scripts/check-fonts.mjs`.

```
/tmp/nowoff/dist: no .woff2 file under dist
exit=1
```

Both planted cases are also run by `scripts/check-fonts.guard.test.ts`, with a clean paired case that exits 0.

Dist size after task 1 (fonts added), same command: 441189 bytes.

## G01 Energized guard (task 2)

Planted case: a temporary file `src/planted.ts` holding the word was added (unstaged) and `npx vitest --run test/guards/energized.guard.test.ts` was run in `dead-circuit-check`. The file was removed afterward.

```
 FAIL  test/guards/energized.guard.test.ts > G01 the word Energized > is in no source, data, copy, or doc file of the app
AssertionError: expected [ Array(1) ] to deeply equal []
 Tests  2 failed (2)
exit=1
```

(The second test also failed in this run, because the planted file sat in `src` and was found in addition to the temporary one.)

## G11 Live-only guard (task 2)

Planted case: in `src/App.tsx` (unstaged) the line `const usable = stepPresets(choices);` was replaced by the old filter `choices.filter((c) => c.fields !== null && c.fields !== undefined)`, and `npx vitest --run test/guards/liveOnly.guard.test.ts` was run. The file was then restored with `git checkout src/App.tsx`.

```
 FAIL  test/guards/liveOnly.guard.test.ts > G11 ... > App.tsx offers the step Presets through stepPresets
AssertionError: expected 'import { useMemo, useState } from "re...' to contain 'stepPresets(choices)'
 FAIL  test/guards/liveOnly.guard.test.ts > G11 ... > offers no Preset whose Data_Set entry has liveOnly: true
AssertionError: expected [ 'four-inch-square-box', ...(1) ] to not include 'overfilled-box'
 Tests  3 failed (3)
exit=1
```

## G02 removed color tokens (task 3)

Planted case: a temporary source file `src/ui/Planted.tsx` with `fill-ok`, removed after the run.

```
 FAIL  test/guards/removedTokens.guard.test.ts > G02 removed color tokens > no source file in src names a removed token
AssertionError: ui/Planted.tsx:1 fill-ok: expected [ 'ui/Planted.tsx:1 fill-ok' ] to deeply equal []
      Tests  1 failed | 2 passed (3)
exit=1 (the guard failed)
```

## G03 art guard (task 3)

Planted case: a temporary source file `src/ui/Planted.tsx` that imports `./motifs/Bat`, removed after the run.

```
 FAIL  test/guards/art.guard.test.ts > G03 the art is gone > src holds no art file, folder, import, or component
AssertionError: ui/Planted.tsx: imports ./motifs/Bat: expected [ Array(1) ] to deeply equal []
 FAIL  test/guards/art.guard.test.ts > G03 the art is gone > keeps the Theme_Changer moon and sun icons
AssertionError: expected [ Array(1) ] to deeply equal []
      Tests  2 failed | 2 passed (4)
exit=1 (the guard failed)
```

## G04 Rung_Token guard (task 3)

Planted case: the line `--rung-dead-text` was deleted from `src/styles/index.css` (unstaged), then restored with `git checkout src/styles/index.css`.

```
 FAIL  test/guards/rungTokens.guard.test.ts > G04 Rung_Tokens > every --rung-* name rung.css reads is set from a theme token, with no color literal
AssertionError: --rung-dead-text is not set under :root in index.css: expected [ Array(1) ] to deeply equal []
 FAIL  test/guards/rungTokens.guard.test.ts > G04 Rung_Tokens > names --rung-dead-text in a planted stylesheet that leaves it out (planted case)
AssertionError: expected '@import "tailwindcss";\n@import "./th...' not to be '@import "tailwindcss";\n@import "./th...' // Object.is equality
      Tests  2 failed | 1 passed (3)
exit=1 (the guard failed)
```

## G15 primary color guard (task 3)

Planted case: a temporary component `src/ui/Planted.tsx` with `<h1 className="text-primary">`, removed after the run.

```
 FAIL  test/guards/primaryUse.guard.test.ts > G15 primary color use > is on links and the one primary action button only
AssertionError: src/ui/Planted.tsx: primary color on <h1>: expected [ Array(1) ] to deeply equal []
 FAIL  test/guards/primaryUse.guard.test.ts > G15 primary color use > names a planted component with a primary heading (planted case)
AssertionError: expected [ ...(2) ] to deeply equal [ Array(1) ]
      Tests  2 failed | 2 passed (4)
exit=1 (the guard failed)
```

## G10 no sound code (task 4)

Planted case: a temporary source file `src/planted.ts` with `new AudioContext()`, removed after the run.

```
 FAIL  test/guards/noSound.guard.test.ts > G10 no sound code > src and index.html name no sound code
AssertionError: planted.ts:1 AudioContext: expected [ 'planted.ts:1 AudioContext' ] to deeply equal []
      Tests  1 failed | 2 passed (3)
exit=1 (the guard failed)
```

## G14 model purity (task 5)

Planted case: the line `export const stamp = (): number => Date.now();` was appended to `src/logic/rungModel.ts` (unstaged), then the file was restored with `git checkout src/logic/rungModel.ts`.

```
 FAIL  test/guards/modelPurity.guard.test.ts > G14 model purity > rungModel.ts, endResult.ts (once it exists), and presets.ts are pure
AssertionError: src/logic/rungModel.ts: uses Date: expected [ 'src/logic/rungModel.ts: uses Date' ] to deeply equal []
      Tests  1 failed | 2 passed (3)
exit=1 (the guard failed)
```

## G18 numRuns guard (task 6)

Planted case: a temporary property file `src/logic/planted.property.test.ts` with `numRuns: 10`, removed after the run.

```
 FAIL  test/guards/numRuns.guard.test.ts > G18 numRuns > every property test file sets numRuns of at least 100
AssertionError: src/logic/planted.property.test.ts: numRuns 10 is below 100: expected [ Array(1) ] to deeply equal []
      Tests  1 failed | 3 passed (4)
exit=1 (the guard failed)
```

## G19 no count literals guard (task 6)

Planted case: the line `expect(rows).toHaveLength(5);` was appended to `test/data/presets.test.ts` (unstaged), then the file was restored with `git checkout test/data/presets.test.ts`.

```
 FAIL  test/guards/noCounts.guard.test.ts > G19 no count literals > the new test files read every count at run time
AssertionError: test/data/presets.test.ts:118 expect(rows).toHaveLength(5);: expected [ Array(1) ] to deeply equal []
      Tests  1 failed | 2 passed (3)
exit=1 (the guard failed)
```

## G05 no rung override guard (task 7)

Planted case: a temporary stylesheet `src/styles/planted.css` with `.tr-step { padding: 0; }`, removed after the run.

```
 FAIL  test/guards/noRungOverride.guard.test.ts > G05 no override of the Shared_Rung > no stylesheet or source file of the app selects a .tr- class
AssertionError: styles/planted.css:1 .tr-step { padding: 0; }: expected [ Array(1) ] to deeply equal []
      Tests  1 failed | 2 passed (3)
exit=1 (the guard failed)
```

## G08 no live region guard (task 8)

Planted case: `aria-live="polite"` was added to the Readout in `src/ui/Readout.tsx` (unstaged), then the file was restored with `git checkout src/ui/Readout.tsx`.

```
 FAIL  test/guards/noLiveRegion.guard.test.ts > G08 no live region on the rung or the Readout > the rung, its Light and Meter, and the Readout hold none, in every state
AssertionError: expected [ 'div[readout]: aria-live' ] to deeply equal []
 FAIL  test/guards/noLiveRegion.guard.test.ts > G08 no live region on the rung or the Readout > the source of the Readout and the rung adapter holds no live-region attribute
AssertionError: Readout.tsx: expected 'export interface ReadoutProps {\n  re...' not to match /aria-live|aria-atomic|role=["']?(?:st.../
      Tests  2 failed | 2 passed (4)
exit=1 (the guard failed)
```

## G06 rung placement guard (task 10)

Planted case: the rung band in `src/ui/RungBand.tsx` was wrapped in `<div className="flex">` (unstaged), then restored with `git checkout src/ui/RungBand.tsx`.

```
 FAIL  test/guards/placement.guard.test.ts > G06 rung placement > holds on the Live screen of each shipped Calculator
AssertionError: <div class="flex">: flex without flex-col: expected [ Array(1) ] to deeply equal []
      Tests  1 failed | 3 passed (4)
exit=1 (the guard failed)
```

## G07 Readout pin guard (task 10)

Planted case: the Shell root in `src/ui/Shell.tsx` was given `overflow-hidden` again (unstaged), then restored with `git checkout src/ui/Shell.tsx`.

```
 FAIL  test/guards/readoutPin.guard.test.ts > G07 Readout pin > holds on the Live screen of each shipped Calculator
AssertionError: <div class="relative isolate flex min-h-screen flex-col overflow-hidden">: overflow-hidden: expected [ Array(1) ] to deeply equal []
      Tests  1 failed | 4 passed (5)
exit=1 (the guard failed)
```

## G12 band width guard (task 10)

Planted case: the band in `src/ui/RungBand.tsx` was given `max-w-3xl` (unstaged), then restored with `git checkout src/ui/RungBand.tsx`.

```
 FAIL  test/guards/band.guard.test.ts > G12 band width > holds the rung at every width of Requirement 6 on each shipped Calculator
AssertionError: at 1000px the band holds 768px but the rung needs 968px; at 1104px the band holds 768px but the rung needs 1072px; at 1180px the band holds 768px but the rung needs 1148px; at 1280px the band holds 768px but the rung needs 1248px; at 1920px the band holds 768px but the rung needs 124
      Tests  1 failed | 3 passed (4)
exit=1 (the guard failed)
```

## Tier 1 checkpoint

Run after task 14, at the repository root: a fresh `npm ci` (exit 0, after removing every `node_modules` folder), then `npm run verify` (exit 0). The root `verify` runs the `verify` script of each workspace in turn. Each workspace exited 0 with these test counts:

| Workspace | Exit code | Test files | Tests |
|---|---|---|---|
| `packages/checked-facts-mcp` | 0 | 50 | 244 |
| `packages/skeleton-core` | 0 | 21 | 130 |
| `packages/trail-rung` | 0 | 6 | 49 |
| `midnight-code-hunt` | 0 | 90 | 828 |
| `dead-circuit-check` | 0 | 146 | 1011 |

`dead-circuit-check` also ran `npm run build`, `npm run check:bundle`, and `npm run check:fonts` inside its `verify`, each exit 0.

## G16 no width script guard (task 17)

Planted case: a temporary source file `src/planted.ts` with `window.innerWidth`, removed after the run.

```
 FAIL  test/guards/noWidthScript.guard.test.ts > G16 no width script > no source file under src reads the viewport width
AssertionError: planted.ts:1 innerWidth: expected [ 'planted.ts:1 innerWidth' ] to deeply equal []
      Tests  1 failed | 2 passed (3)
exit=1 (the guard failed)
```

## G06 rung placement guard, end screen leg (task 19)

The guard of task 10 now also checks the end screen of each Calculator. Planted case, run again: the rung band in `src/ui/RungBand.tsx` was wrapped in `<div className="flex">` (unstaged), then restored with `git checkout src/ui/RungBand.tsx`.

```
 FAIL  test/guards/placement.guard.test.ts > G06 rung placement > holds on the Live screen of each shipped Calculator
AssertionError: <div class="flex">: flex without flex-col: expected [ Array(1) ] to deeply equal []
 FAIL  test/guards/placement.guard.test.ts > G06 rung placement > holds on the end screen of each shipped Calculator
AssertionError: <div class="flex">: flex without flex-col: expected [ Array(1) ] to deeply equal []
      Tests  2 failed | 3 passed (5)
exit=1 (the guard failed)
```

## Tier 2 checkpoint

Run after task 19, at the repository root: a fresh `npm ci` (exit 0, after removing every `node_modules` folder), then `npm run verify` (exit 0). Each workspace exited 0 with these test counts:

| Workspace | Exit code | Test files | Tests |
|---|---|---|---|
| `packages/checked-facts-mcp` | 0 | 50 | 244 |
| `packages/skeleton-core` | 0 | 21 | 130 |
| `packages/trail-rung` | 0 | 6 | 49 |
| `midnight-code-hunt` | 0 | 90 | 828 |
| `dead-circuit-check` | 0 | 154 | 1066 |

`dead-circuit-check` also ran `npm run build`, `npm run check:bundle`, and `npm run check:fonts` inside its `verify`, each exit 0.

## Final checkpoint

Run after task 20, at the repository root: a fresh `npm ci` (exit 0, after removing every `node_modules` folder), then `npm run verify` (exit 0). Each workspace exited 0 with these test counts:

| Workspace | Exit code | Test files | Tests |
|---|---|---|---|
| `packages/checked-facts-mcp` | 0 | 50 | 244 |
| `packages/skeleton-core` | 0 | 21 | 130 |
| `packages/trail-rung` | 0 | 6 | 49 |
| `midnight-code-hunt` | 0 | 90 | 828 |
| `dead-circuit-check` | 0 | 154 | 1066 |

Package diff, run at the repository root:

```
git diff --stat 387d5c5..HEAD -- packages/trail-rung midnight-code-hunt packages/skeleton-core packages/checked-facts-mcp
```

Output: no output

## Edit-list gate B04

Command, run at the repository root after task 21 (the working tree and `HEAD` hold every edit of design section 10.2):

```
python3 .kiro/specs/instrument-panel/check_edits.py
```

Output:

```
76 edits checked
RESULT: OK
```

The gate was also run against three planted failures, all restored afterward: a new text put back to its old text (E56), an appended text removed from its line (E43), and, in a script check, one file name taken out of the edit list. Each gave a `FAIL` line and `RESULT: FAIL`.

## Added size of dist

Command, run in `dead-circuit-check` after `npm run build` (the command of the baseline above):

```
find dist -type f -printf '%s\n' | awk '{s+=$1} END {print s}'
```

Result: **462827** bytes. Baseline: 329936 bytes. Added size: **132891** bytes.

## Browser measurement B01

**A browser started, through the Playwright power of the build session.** The bare binary `/usr/local/bin/chrome` did not start. The command and its error output:

```
/usr/local/bin/chrome --headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage --user-data-dir=/projects/sandbox/.dp-tools/chrome-data --dump-dom about:blank
chrome_crashpad_handler: --database is required
Try 'chrome_crashpad_handler --help' for more information.
[6:6:1122/213558.340286:ERROR:third_party/crashpad/crashpad/util/linux/socket.cc:120] recvmsg: Connection reset by peer (104)
timeout: the monitored command dumped core   (exit 133)
```

The same crash came with `--headless=old`, `--disable-crash-reporter --disable-breakpad --no-zygote`, and `--single-process`. The Playwright browser of the power ran, so the measurement below comes from it.

**How it was measured.**

- The page is the production build of `dead-circuit-check` (`npm run build`, then `dist`, from the commit of task 22). The Playwright browser cannot reach the local network of the build session, and it blocks `file:` addresses. So a script (kept outside the repository) answered every request of `http://dcc.test/` from the files of `dist`, through `page.route`. The two stylesheet and script files were sent as text, and the three `.woff2` font files by file path.
- A first run served the fonts in a form the browser did not accept, so the fonts stayed in the state `loading` and the text used the fallback fonts. Its numbers were discarded and are not recorded here. In the run recorded here `document.fonts` reports all three fonts `loaded`, and `document.fonts.check` is true for both families.
- Headless Chrome draws no scrollbar (`window.innerWidth` equal to `documentElement.clientWidth`). A classic scrollbar of 17 CSS pixels was stood in for by `padding-right: 17px` on `<html>`, which takes 17 px of content width and leaves `100vw` and the media queries at the full width. `body { overflow-x: visible !important }` was injected, as design section 5.1 says, so a real overflow shows. This is a stand-in for the scrollbar, not a real one.
- Viewport sizes: 320, 390, 1000, 1104, 1180, 1280, and 1920 CSS pixels wide; 700 px high below 1000 and 900 px high from 1000.
- For every Calculator and every Method it offers (35 cases): the Calculator and the Method were chosen with the real controls, and the page was in its first-screen state (the First_Preset active).

**Results.**

- Sideways scroll: `scrollWidth - clientWidth` of the document was **0** in all 35 cases (maximum 0).
- The rung box lay inside the viewport content width in all 35 cases, and every contact box lay inside its rung box in all 35 cases. No contact box had content wider than itself (0 contacts).
- In the 11 cases that drew the Row_Layout, the narrowest contact was **177 px** (the stylesheet minimum is 11rem, 176 px).
- The rung width and layout of each case (the layout, then the rung width in px):

| Calculator | Method | Contacts | 320 | 390 | 1000 | 1104 | 1180 | 1280 | 1920 |
|---|---|---|---|---|---|---|---|---|---|
| Box fill | Index Keyword Lookup | 5 | column 303 | column 373 | column 983 | column 1087 | row 1148 | row 1248 | row 1248 |
| Box fill | Table of Contents Lookup | 6 | column 303 | column 373 | column 983 | column 1087 | column 1163 | column 1263 | column 1903 |
| Conduit fill | Table of Contents Lookup | 4 | column 303 | column 373 | row 968 | row 1072 | row 1148 | row 1248 | row 1248 |
| Motor branch circuit | Index Keyword Lookup | 5 | column 303 | column 373 | column 983 | column 1087 | row 1148 | row 1248 | row 1248 |
| Motor branch circuit | Table of Contents Lookup | 7 | column 303 | column 373 | column 983 | column 1087 | column 1163 | column 1263 | column 1903 |

- The Readout height (it is the box of `[data-testid=readout]`; the design's arithmetic gave 45 px and at most 65 px at 320, and 46 px at 1280):

| Width (CSS px) | Readout height, first screen of each Calculator (px) | Readout height, worst-case words (px) | Readout width, worst-case (px) |
|---|---|---|---|
| 320 | 45, 65 | 65 | 303 |
| 390 | 45 | 45 | 373 |
| 1000 | 45 | 45 | 983 |
| 1104 | 46 | 46 | 515.5 |
| 1180 | 46 | 46 | 548 |
| 1280 | 46 | 46 | 548 |
| 1920 | 46 | 46 | 548 |

  The worst-case words were made with the motor, conductor 14 AWG and breaker 50 A: "15.2 A Breaker check: Over the maximum". At 320 the word wrapped under the reading (65 px), and at no width was the Readout taller than 65 px.
- Readout still in view after scrolling to the band: after `scrollIntoView({block: "start"})` on the Rung_Band, the Readout box was inside the viewport in all 35 cases (its top at 0).
- A focused control clear of the Readout: in each of the 35 cases every control under `.live` (504 focus operations in all) was scrolled past and then given keyboard focus with `focus()`. After the browser scrolled it into view, **none** lay under the Readout box or outside the viewport (0 of 504).

**Finding, not a pass: the band's top edge sits under the Readout when the band is scrolled to the top of the viewport.** With `scrollIntoView({block: "start"})` the top of the band is at the top of the viewport, so the Readout box covers the first 44.6 to 65.4 px of the band in 24 of 35 cases (the full-width bar below 1024 px, and the right half at wider widths when the rung is a column). The stylesheet has a scroll margin for controls under `.live` (Requirement 3 criterion 4) but none for the band itself. Whether this breaks Requirement 6 criterion 8 depends on how "scrolled to the band" is read. Task 23 allows no code change, so nothing was changed. A rule of the form `[data-band="rung"] { scroll-margin-top: var(--readout-offset); }` in `index.css` would leave the band clear of the Readout. This is open for the founder.

Everything above is a measurement in one browser (headless Chromium of the Playwright power), with the scrollbar stood in for as stated.

## D33 page order test (task 25)

D33 is a test and not a guard. It was shown to fail on the old order all the same. Planted case: the committed file of commit 437ca27, `dead-circuit-check/src/ui/LiveCalculator.tsx`, put back over the new one (the Preset buttons inside the controls section, the Trail_Panel after the columns), unstaged. After the run the file was restored with `git checkout -- dead-circuit-check/src/ui/LiveCalculator.tsx`, and `git status --short` showed only the staged files of the task.

```
 FAIL  src/ui/LiveCalculator.order.test.tsx > Live screen of Calculator 0 > keeps the DOM order of N4 F1
 FAIL  src/ui/LiveCalculator.order.test.tsx > Live screen of Calculator 0 > keeps the Preset buttons out of the columns and out of the controls section
 FAIL  src/ui/LiveCalculator.order.test.tsx > Live screen of Calculator 0 > has a tab order equal to the DOM order
 (the same three tests fail for Calculator 1 and Calculator 2)
AssertionError: controls section follows citation: expected +0 to be truthy
AssertionError: expected true to be false // Object.is equality
AssertionError: expected 14 to be less than 8   (and 18 and 23 for the other Calculators)
 Test Files  1 failed (1)
      Tests  9 failed (9)
exit=1 (the test failed on the old order)
```

With the new order: `src/ui/LiveCalculator.order.test.tsx` 9 passed (3 tests for each of the 3 Calculators, read at run time), and `LiveCalculator.desktop.test.tsx` 5 passed with E77 applied.


## G20 band scroll margin guard (task 26)

Planted case, real file: the new rule (`[data-band="rung"], #trail-panel-heading` with `scroll-margin-top: var(--readout-offset)`) deleted from `dead-circuit-check/src/styles/index.css`, unstaged. After the run the file was restored with `git checkout -- dead-circuit-check/src/styles/index.css`, and `git status --short` showed only the staged files of the task. The two planted stylesheets of the paired test (a stylesheet with the rule left out, and one with `scroll-margin-top: 0` on the band) also make the guard name the offender.

```
 FAIL  test/guards/bandMargin.guard.test.ts > G20 band scroll margin guard > holds in the real index.css
AssertionError: expected [ Array(1) ] to deeply equal []
+   "no one rule lists [data-band=\"rung\"] and #trail-panel-heading",
 Test Files  1 failed (1)
      Tests  1 failed | 3 passed (4)
exit=1 (the guard failed)
```

## F3 arithmetic (task 26)

Read from `packages/trail-rung/src/rung.css` with `grep` and `sed`, nothing changed: `.tr-end` in the row layout is `flex: 0 0 12rem` with `padding: 0.5rem 0.75rem` (the same rule for 0 to 4 contacts and for 5 contacts, at 62rem and 73rem); `.tr-meter` has `padding: 0.25rem 0.5rem`, a 1px border, `letter-spacing: 0.05em`, `text-transform: uppercase`, `overflow-wrap: break-word`; `.tr-meter::first-line` has `font-size: 1.5rem` in the number font; the file holds 0 occurrences of `white-space`. The widths worked out from those values (arithmetic, not a measurement; the advance of the number font is 0.6 em, as design section 5.3 computed it from the font file):

```
.tr-end in the row layout: flex 0 0 12rem = 192 px, box-sizing border-box, padding 0.5rem 0.75rem, so 168 px of content.
.tr-meter: padding 0.25rem 0.5rem and a 1px border, so its text area is at most 168 - 18 = 150 px.
First line: 1.5rem = 24 px, number font (advance 0.6 em = 14.4 px), letter-spacing 0.05em = 1.2 px, so 15.6 px for each character; 9 characters fit in 150 px.
"29.25 CU IN." is 12 characters = 187.2 px. It does not fit in 150 px. The line breaks at the space.
Room for the box fill rung of 5 contacts at 1180: rung = 1180 - 32 = 1148 px; 5 contacts at 11rem = 880 px; light cell 192 px; left for the two rails: 76 px.
Widening the light cell by 37.2 px (the Meter needs 187.2 + 18 + 24 = 229.2 px against 192 px) takes 37.2 px from the contacts. The narrowest contact measured in task 23 at 1180 was 177 px, 1 px over the 11rem minimum (176 px), so the 5 contacts have about 5 px to give. A contact would fall under 11rem.
```

Result: every value is as design section 5.5 says. F3 is Blocked: it cannot be done by a rule on a `.tr-` class (Requirement 4 criterion 13 and the guard G05 forbid it, and no room is left at 1180 for a rung of 5 contacts), nor by composing the band (inheriting `white-space: nowrap` would stop every pick and badge from wrapping, against Requirement 6 criterion 4, and the Meter text would still overflow its cell). Nothing is changed for F3. Task 29 measures the real Meter width and cell width at 1104 to 1920 to confirm.

## Fix round 1 checkpoint (task 27)

A fresh `npm ci` at the repository root (exit 0, 356 packages), then `npm run verify` at the repository root (exit 0). The test count of each workspace:

| Workspace | Exit code | Test files | Tests |
|---|---|---|---|
| `packages/checked-facts-mcp` | 0 | 50 | 244 |
| `packages/skeleton-core` | 0 | 21 | 130 |
| `packages/trail-rung` | 0 | 6 | 49 |
| `midnight-code-hunt` | 0 | 90 | 828 |
| `dead-circuit-check` | 0 | 156 | 1079 |

`dead-circuit-check` went from 1066 tests (commit 437ca27) to 1079: D33 adds 9 (3 tests for each of the 3 Calculators) and G20 adds 4. The other four workspaces are as at commit 437ca27.

Package diff, run at this commit: `git diff --stat 387d5c5..HEAD -- packages/trail-rung midnight-code-hunt packages/skeleton-core packages/checked-facts-mcp`

Output: no output

## Fix round 1 edit-list gate B04 (task 28)

`python3 .kiro/specs/instrument-panel/check_edits.py`, run at the repository root with E77 applied:

```
77 edits checked
RESULT: OK
```

The two-way check of design Appendix A (copied out of the appendix to a file outside the repository, run as `python3 check_map.py .`):

```
criteria in requirements.md: 140; tests in the plan: 66 {'build-report': 4, 'deterministic': 28, 'guard': 18, 'property': 16}
criteria covered: 140 of 140; tests with at least one criterion: 66 of 66
guards with a Planted_Case: 18 of 18
RESULT: OK both ways
```

The check of the Appendix of `tasks.md` (`python3 check_tasks.py .`):

```
tasks: 30; edits in design 10.2: 77, placed once: 77
tests in design 11.1 to 11.3: 62 (P 16, D 28, G 18), placed once: 62
RESULT: OK
```

## Fix round 1 browser measurement B05 (task 29)

**A browser started, through the Playwright power of this session.** The bare binary `/usr/local/bin/chrome` did not start. The command and its error output:

```
/usr/local/bin/chrome --headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage --user-data-dir=<scratch dir> --dump-dom about:blank
chrome_crashpad_handler: --database is required
Try 'chrome_crashpad_handler --help' for more information.
[174:174:1123/012500.116673:ERROR:third_party/crashpad/crashpad/util/linux/socket.cc:120] recvmsg: Connection reset by peer (104)
timeout: the monitored command dumped core
```

**How it was measured** (the method of task 23, `Browser measurement B01` in `build-report.md`):

- The page is the production build of `dead-circuit-check` (`npm run build` at the commit of task 28, then `dist`). The Playwright browser (HeadlessChrome 151) cannot reach the local network, so every request of `http://dcc.test/` was answered from the files of `dist` through `page.route` and `route.fulfill` by file path. The Playwright code cannot read files and may read only under its allowed roots, so a copy of `dist` was put under `/projects/sandbox/.kiro/artifacts/screenshots/r1-work/` (outside the repository) for the run and removed after it. `document.fonts` reported all three fonts `loaded` and `document.fonts.check` was true for both families at all 7 widths.
- Headless Chrome draws no scrollbar. A classic scrollbar of 17 CSS pixels was stood in for by `padding-right: 17px` on `<html>`, and `body { overflow-x: visible !important }` was injected, as design section 5.1 says. This is a stand-in for the scrollbar, not a real one.
- Viewport sizes: 320 and 390 wide by 700 high, 1000, 1104, 1180, and 1920 wide by 900 high, and 1280 wide by 800 high (the size of F4). The page was in its first-screen state (the First_Preset active). For every Calculator and every Method it offers (35 cases), the Calculator and the Method were chosen with the real controls.
- All lengths are CSS pixels. Positions from the top of the page are `getBoundingClientRect().top + scrollY` at scroll position 0. "Overlap" is the height of the intersection of the Readout box with the band box (or the Trail_Panel heading box) after `scrollIntoView({block: "start"})` on it, 0 when the boxes do not meet. "Focus" counts the controls under `.live` that, after `focus()` from the bottom of the page, lay under the Readout box or outside the viewport. A contact is a `.tr-step` or the light cell `.tr-end`.

### F4 at 1280 wide by 800 tall: the Rung_Band against the first 800 px

| Calculator | Method | Layout | Band top | Band bottom | Bottom within 800 px |
|---|---|---|---|---|---|
| Box fill | Index Keyword Lookup | row | 494 | 684 | yes |
| Conduit fill | Table of Contents Lookup | row | 494 | 684 | yes |
| Motor branch circuit | Index Keyword Lookup | row | 494 | 670 | yes |

### F4 at 390 wide (700 tall): the Preset buttons and the band

| Calculator | Method | Preset buttons top | Preset buttons bottom | Band top | Preset buttons before the band (DOM and page) | Band top under 900 px |
|---|---|---|---|---|---|---|
| Box fill | Index Keyword Lookup | 561 | 657 | 845 | yes | yes |
| Box fill | Table of Contents Lookup | 561 | 657 | 845 | yes | yes |
| Conduit fill | Table of Contents Lookup | 561 | 605 | 741 | yes | yes |
| Motor branch circuit | Index Keyword Lookup | 561 | 657 | 845 | yes | yes |
| Motor branch circuit | Table of Contents Lookup | 561 | 657 | 845 | yes | yes |

### F4 at all seven widths: every case

Columns: sideways = document `scrollWidth` minus `clientWidth`; outside = contacts not inside the rung box, of the contacts counted; rung in viewport; band top and Trail_Panel heading top in the viewport after `scrollIntoView` (the margin the rule gives); overlap of the Readout with the band, and with the heading; Readout in view after the scroll; focus = controls under the Readout or outside the viewport, of the controls tried; Readout height.

| Width | Calculator | Method | Layout | Rung width | Sideways | Outside | Rung in viewport | Band top after scroll | Heading top after scroll | Overlap band | Overlap heading | Readout in view | Focus bad/tried | Readout height |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 320 | Box fill | Index Keyword Lookup | column | 303 | 0 | 0 of 6 | yes | 72 | 72 | 0 | 0 | yes | 0/16 | 45 |
| 320 | Box fill | Table of Contents Lookup | column | 303 | 0 | 0 of 7 | yes | 72 | 72 | 0 | 0 | yes | 0/16 | 45 |
| 320 | Conduit fill | Table of Contents Lookup | column | 303 | 0 | 0 of 5 | yes | 72 | 72 | 0 | 0 | yes | 0/7 | 65 |
| 320 | Motor branch circuit | Index Keyword Lookup | column | 303 | 0 | 0 of 6 | yes | 72 | 72 | 0 | 0 | yes | 0/11 | 45 |
| 320 | Motor branch circuit | Table of Contents Lookup | column | 303 | 0 | 0 of 8 | yes | 72 | 72 | 0 | 0 | yes | 0/11 | 45 |
| 390 | Box fill | Index Keyword Lookup | column | 373 | 0 | 0 of 6 | yes | 72 | 72 | 0 | 0 | yes | 0/16 | 45 |
| 390 | Box fill | Table of Contents Lookup | column | 373 | 0 | 0 of 7 | yes | 72 | 72 | 0 | 0 | yes | 0/16 | 45 |
| 390 | Conduit fill | Table of Contents Lookup | column | 373 | 0 | 0 of 5 | yes | 72 | 72 | 0 | 0 | yes | 0/7 | 45 |
| 390 | Motor branch circuit | Index Keyword Lookup | column | 373 | 0 | 0 of 6 | yes | 72 | 72 | 0 | 0 | yes | 0/11 | 45 |
| 390 | Motor branch circuit | Table of Contents Lookup | column | 373 | 0 | 0 of 8 | yes | 72 | 72 | 0 | 0 | yes | 0/11 | 45 |
| 1000 | Box fill | Index Keyword Lookup | column | 983 | 0 | 0 of 6 | yes | 72 | 72 | 0 | 0 | yes | 0/16 | 45 |
| 1000 | Box fill | Table of Contents Lookup | column | 983 | 0 | 0 of 7 | yes | 72 | 72 | 0 | 0 | yes | 0/16 | 45 |
| 1000 | Conduit fill | Table of Contents Lookup | row | 968 | 0 | 0 of 5 | yes | 72 | 72 | 0 | 0 | yes | 0/7 | 45 |
| 1000 | Motor branch circuit | Index Keyword Lookup | column | 983 | 0 | 0 of 6 | yes | 72 | 72 | 0 | 0 | yes | 0/11 | 45 |
| 1000 | Motor branch circuit | Table of Contents Lookup | column | 983 | 0 | 0 of 8 | yes | 72 | 72 | 0 | 0 | yes | 0/11 | 45 |
| 1104 | Box fill | Index Keyword Lookup | column | 1087 | 0 | 0 of 6 | yes | 72 | 72 | 0 | 0 | yes | 0/16 | 46 |
| 1104 | Box fill | Table of Contents Lookup | column | 1087 | 0 | 0 of 7 | yes | 72 | 72 | 0 | 0 | yes | 0/16 | 46 |
| 1104 | Conduit fill | Table of Contents Lookup | row | 1072 | 0 | 0 of 5 | yes | 72 | 72 | 0 | 0 | yes | 0/7 | 46 |
| 1104 | Motor branch circuit | Index Keyword Lookup | column | 1087 | 0 | 0 of 6 | yes | 72 | 72 | 0 | 0 | yes | 0/11 | 46 |
| 1104 | Motor branch circuit | Table of Contents Lookup | column | 1087 | 0 | 0 of 8 | yes | 72 | 72 | 0 | 0 | yes | 0/11 | 46 |
| 1180 | Box fill | Index Keyword Lookup | row | 1148 | 0 | 0 of 6 | yes | 72 | 72 | 0 | 0 | yes | 0/16 | 46 |
| 1180 | Box fill | Table of Contents Lookup | column | 1163 | 0 | 0 of 7 | yes | 72 | 72 | 0 | 0 | yes | 0/16 | 46 |
| 1180 | Conduit fill | Table of Contents Lookup | row | 1148 | 0 | 0 of 5 | yes | 72 | 72 | 0 | 0 | yes | 0/7 | 46 |
| 1180 | Motor branch circuit | Index Keyword Lookup | row | 1148 | 0 | 0 of 6 | yes | 72 | 72 | 0 | 0 | yes | 0/11 | 46 |
| 1180 | Motor branch circuit | Table of Contents Lookup | column | 1163 | 0 | 0 of 8 | yes | 72 | 72 | 0 | 0 | yes | 0/11 | 46 |
| 1280 | Box fill | Index Keyword Lookup | row | 1248 | 0 | 0 of 6 | yes | 72 | 72 | 0 | 0 | yes | 0/16 | 46 |
| 1280 | Box fill | Table of Contents Lookup | column | 1263 | 0 | 0 of 7 | yes | 72 | 72 | 0 | 0 | yes | 0/16 | 46 |
| 1280 | Conduit fill | Table of Contents Lookup | row | 1248 | 0 | 0 of 5 | yes | 72 | 72 | 0 | 0 | yes | 0/7 | 46 |
| 1280 | Motor branch circuit | Index Keyword Lookup | row | 1248 | 0 | 0 of 6 | yes | 72 | 72 | 0 | 0 | yes | 0/11 | 46 |
| 1280 | Motor branch circuit | Table of Contents Lookup | column | 1263 | 0 | 0 of 8 | yes | 72 | 72 | 0 | 0 | yes | 0/11 | 46 |
| 1920 | Box fill | Index Keyword Lookup | row | 1248 | 0 | 0 of 6 | yes | 72 | 72 | 0 | 0 | yes | 0/16 | 46 |
| 1920 | Box fill | Table of Contents Lookup | column | 1903 | 0 | 0 of 7 | yes | 72 | 72 | 0 | 0 | yes | 0/16 | 46 |
| 1920 | Conduit fill | Table of Contents Lookup | row | 1248 | 0 | 0 of 5 | yes | 72 | 72 | 0 | 0 | yes | 0/7 | 46 |
| 1920 | Motor branch circuit | Index Keyword Lookup | row | 1248 | 0 | 0 of 6 | yes | 72 | 72 | 0 | 0 | yes | 0/11 | 46 |
| 1920 | Motor branch circuit | Table of Contents Lookup | column | 1903 | 0 | 0 of 8 | yes | 72 | 72 | 0 | 0 | yes | 0/11 | 46 |

### F3: the Meter reading in the Row_Layout, 1104 to 1920

Only the cases that drew the Row_Layout are listed. Lines = distinct line tops of the Meter reading (the first text of the Meter). Text area = the Meter width less its padding. Needs = the width of the reading with `white-space: nowrap` set for the measurement, then removed. Narrowest contact = the narrowest `.tr-step`.

| Width | Calculator | Method | Reading | Lines | Meter text area | Reading needs | Light cell width | Narrowest contact |
|---|---|---|---|---|---|---|---|---|
| 1104 | Conduit fill | Table of Contents Lookup | 0.1197 sq in. | 2 | 150 | 197.6 | 192 | 203 |
| 1180 | Box fill | Index Keyword Lookup | 29.25 cu in. | 2 | 150 | 182.4 | 192 | 177.6 |
| 1180 | Conduit fill | Table of Contents Lookup | 0.1197 sq in. | 2 | 150 | 197.6 | 192 | 222 |
| 1180 | Motor branch circuit | Index Keyword Lookup | 15.2 A | 1 | 91 | 91.2 | 192 | 177.6 |
| 1280 | Box fill | Index Keyword Lookup | 29.25 cu in. | 2 | 150 | 182.4 | 192 | 197.6 |
| 1280 | Conduit fill | Table of Contents Lookup | 0.1197 sq in. | 2 | 150 | 197.6 | 192 | 247 |
| 1280 | Motor branch circuit | Index Keyword Lookup | 15.2 A | 1 | 91 | 91.2 | 192 | 197.6 |
| 1920 | Box fill | Index Keyword Lookup | 29.25 cu in. | 2 | 150 | 182.4 | 192 | 197.6 |
| 1920 | Conduit fill | Table of Contents Lookup | 0.1197 sq in. | 2 | 150 | 197.6 | 192 | 247 |
| 1920 | Motor branch circuit | Index Keyword Lookup | 15.2 A | 1 | 91 | 91.2 | 192 | 197.6 |

### Summary

- Sideways scroll: the largest `scrollWidth - clientWidth` of the 35 cases was 0.
- Contacts outside their rung box: 0 in 224 counted; rung box outside the viewport content width: 0 cases of 35.
- After `scrollIntoView` on the Rung_Band: the largest overlap of the Readout with the band was 0 px; with the Trail_Panel heading 0 px; the Readout was out of view in 0 cases of 35; the band top stood at ['72'] px from the top of the viewport.
- A focused control under the Readout or outside the viewport: 0 of 427 focus operations.
- F4 at 1280 by 800: bottom edge of the band 684 px (Box fill), 684 px (Conduit fill), 670 px (Motor branch circuit); the first 800 px hold the whole band in all three.
- F4 at 390: Preset buttons before the band in 5 of 5 cases; band top 741, 845 px, all under 900 px.
- F3: of 10 Row_Layout cases from 1104 to 1920, the Meter reading was on two lines in 7 (0.1197 sq in. at 150 px against 197.6 px; 29.25 cu in. at 150 px against 182.4 px). The text area never exceeded 150 px: the light cell is a fixed 12rem (192 px) in every case, and a short reading such as "15.2 A" makes the Meter box shrink to its content. The arithmetic of task 26 gave 187.2 px for "29.25 CU IN."; the browser measured 182.4 px. Both are over the 150 px text area, so the conclusion is the same. F3 is Blocked as design section 5.5 says, and nothing was changed for it: the arithmetic of task 26 holds, and the narrowest contact of the 5-contact cases at 1180 was 177.6 px against the 176 px minimum, so the light cell has no room to grow.

These are measurements in one browser (headless Chromium of the Playwright power), with the scrollbar stood in for as stated. No estimate is written as a measurement.
