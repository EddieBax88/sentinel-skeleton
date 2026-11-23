# Build report: instrument panel

This report is written from `proofs.md` and the git log. The branch is `instrument-panel`; nothing is merged and no pull request is open. The base commit of the branch is `79308b9`, the design commit is `387d5c5`, and the tasks file was committed at `0d928e2`.

## Commit hashes

The commits before the build (requirements, design, and tasks):

| Commit | Subject |
|---|---|
| `a782753` | instrument-panel: requirements |
| `d16c8a8` | instrument-panel: requirements, founder decisions |
| `387d5c5` | instrument-panel: design |
| `57bfe67` | instrument-panel: record design answers |
| `2b5d317` | instrument-panel: design, founder answers |
| `0d928e2` | instrument-panel: tasks |

The commit of each task:

| Task | Commit | Subject |
|---|---|---|
| 1 | `cd2ada6` | instrument-panel: task 1, install |
| 2 | `7362d90` | instrument-panel: task 2, words and data |
| 3 | `c14d9fb` | instrument-panel: task 3, tokens, theme, art |
| 4 | `45e4762` | instrument-panel: task 4, Shell and columns |
| 5 | `bc0691e` | instrument-panel: task 5, rung model |
| 6 | `8cb7d2a` | instrument-panel: task 6, end result, guards |
| 7 | `0215f21` | instrument-panel: task 7, RungPanel |
| 8 | `268ca95` | instrument-panel: task 8, Readout |
| 9 | `d912be8` | instrument-panel: task 9, TrailPanel rung |
| 10 | `cb260ec` | instrument-panel: task 10, Live skeleton |
| 11 | `b08f43b` | instrument-panel: task 11, Preset default load |
| 12 | `3daf787` | instrument-panel: task 12, access tests |
| 13 | `eba5f82` | instrument-panel: task 13, dead-circuit-check docs |
| 14 | `e3f955b` | instrument-panel: task 14, product docs |
| 15 | `b7390a7` | instrument-panel: task 15, tier 1 checkpoint |
| 16 | `95fd379` | instrument-panel: task 16, count grid |
| 17 | `40a5801` | instrument-panel: task 17, desktop columns |
| 18 | `0f984a7` | instrument-panel: task 18, sweep |
| 19 | `a50e023` | instrument-panel: task 19, end screen rung |
| 20 | `a406e4f` | instrument-panel: task 20, tier 2 checkpoint |
| 21 | `c3e756b` | instrument-panel: task 21, final checkpoint |
| 22 | `e5d9045` | instrument-panel: task 22, edit-list gate |
| 23 | `40f026e` | instrument-panel: task 23, browser measurement |
| 24 | this commit (see `git log`) | instrument-panel: task 24, build report |

The build was pushed at the three checkpoints (tasks 15, 20, and 21) and is pushed again with this report.

## Test counts

The test count of each workspace at the final checkpoint (task 21), after a fresh `npm ci` and `npm run verify` at the repository root. Tasks 22 and 23 changed no code and no test, and task 24 adds only this document.

| Workspace | Exit code | Test files | Tests |
|---|---|---|---|
| `packages/checked-facts-mcp` | 0 | 50 | 244 |
| `packages/skeleton-core` | 0 | 21 | 130 |
| `packages/trail-rung` | 0 | 6 | 49 |
| `midnight-code-hunt` | 0 | 90 | 828 |
| `dead-circuit-check` | 0 | 154 | 1066 |

The Tier 1 and Tier 2 checkpoints are recorded in `proofs.md` under `Tier 1 checkpoint` and `Tier 2 checkpoint`. `dead-circuit-check` went from 653 tests at the end of task 1 to 1066 at the end of the build.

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

The result line is `RESULT: OK`.

## Package diff

Run at the repository root at task 21:

```
git diff --stat 387d5c5..HEAD -- packages/trail-rung midnight-code-hunt packages/skeleton-core packages/checked-facts-mcp
```

Output: no output

## Guard proofs B02

One entry for each of the 17 guards (G01 to G12, G14 to G16, G18, G19). Each entry holds the Planted_Case, the failing output, and the restore of the file. The guard of task 10 (G06) was run a second time in task 19, after it gained the end screen leg.

### G01 Energized guard (task 2)

Planted case: a temporary file `src/planted.ts` holding the word was added (unstaged) and `npx vitest --run test/guards/energized.guard.test.ts` was run in `dead-circuit-check`. The file was removed afterward.

```
 FAIL  test/guards/energized.guard.test.ts > G01 the word Energized > is in no source, data, copy, or doc file of the app
AssertionError: expected [ Array(1) ] to deeply equal []
 Tests  2 failed (2)
exit=1
```

(The second test also failed in this run, because the planted file sat in `src` and was found in addition to the temporary one.)

After the restore, `git status --porcelain` showed nothing unstaged and nothing untracked (checked before the task commit).

### G02 removed color tokens (task 3)

Planted case: a temporary source file `src/ui/Planted.tsx` with `fill-ok`, removed after the run.

```
 FAIL  test/guards/removedTokens.guard.test.ts > G02 removed color tokens > no source file in src names a removed token
AssertionError: ui/Planted.tsx:1 fill-ok: expected [ 'ui/Planted.tsx:1 fill-ok' ] to deeply equal []
      Tests  1 failed | 2 passed (3)
exit=1 (the guard failed)
```

After the restore, `git status --porcelain` showed nothing unstaged and nothing untracked (checked before the task commit).

### G03 art guard (task 3)

Planted case: a temporary source file `src/ui/Planted.tsx` that imports `./motifs/Bat`, removed after the run.

```
 FAIL  test/guards/art.guard.test.ts > G03 the art is gone > src holds no art file, folder, import, or component
AssertionError: ui/Planted.tsx: imports ./motifs/Bat: expected [ Array(1) ] to deeply equal []
 FAIL  test/guards/art.guard.test.ts > G03 the art is gone > keeps the Theme_Changer moon and sun icons
AssertionError: expected [ Array(1) ] to deeply equal []
      Tests  2 failed | 2 passed (4)
exit=1 (the guard failed)
```

After the restore, `git status --porcelain` showed nothing unstaged and nothing untracked (checked before the task commit).

### G04 Rung_Token guard (task 3)

Planted case: the line `--rung-dead-text` was deleted from `src/styles/index.css` (unstaged), then restored with `git checkout src/styles/index.css`.

```
 FAIL  test/guards/rungTokens.guard.test.ts > G04 Rung_Tokens > every --rung-* name rung.css reads is set from a theme token, with no color literal
AssertionError: --rung-dead-text is not set under :root in index.css: expected [ Array(1) ] to deeply equal []
 FAIL  test/guards/rungTokens.guard.test.ts > G04 Rung_Tokens > names --rung-dead-text in a planted stylesheet that leaves it out (planted case)
AssertionError: expected '@import "tailwindcss";\n@import "./th...' not to be '@import "tailwindcss";\n@import "./th...' // Object.is equality
      Tests  2 failed | 1 passed (3)
exit=1 (the guard failed)
```

After the restore, `git status --porcelain` showed nothing unstaged and nothing untracked (checked before the task commit).

### G05 no rung override guard (task 7)

Planted case: a temporary stylesheet `src/styles/planted.css` with `.tr-step { padding: 0; }`, removed after the run.

```
 FAIL  test/guards/noRungOverride.guard.test.ts > G05 no override of the Shared_Rung > no stylesheet or source file of the app selects a .tr- class
AssertionError: styles/planted.css:1 .tr-step { padding: 0; }: expected [ Array(1) ] to deeply equal []
      Tests  1 failed | 2 passed (3)
exit=1 (the guard failed)
```

After the restore, `git status --porcelain` showed nothing unstaged and nothing untracked (checked before the task commit).

### G06 rung placement guard (task 10)

Planted case: the rung band in `src/ui/RungBand.tsx` was wrapped in `<div className="flex">` (unstaged), then restored with `git checkout src/ui/RungBand.tsx`.

```
 FAIL  test/guards/placement.guard.test.ts > G06 rung placement > holds on the Live screen of each shipped Calculator
AssertionError: <div class="flex">: flex without flex-col: expected [ Array(1) ] to deeply equal []
      Tests  1 failed | 3 passed (4)
exit=1 (the guard failed)
```

After the restore, `git status --porcelain` showed nothing unstaged and nothing untracked (checked before the task commit).

### G06 rung placement guard, end screen leg (task 19)

The guard of task 10 now also checks the end screen of each Calculator. Planted case, run again: the rung band in `src/ui/RungBand.tsx` was wrapped in `<div className="flex">` (unstaged), then restored with `git checkout src/ui/RungBand.tsx`.

```
 FAIL  test/guards/placement.guard.test.ts > G06 rung placement > holds on the Live screen of each shipped Calculator
AssertionError: <div class="flex">: flex without flex-col: expected [ Array(1) ] to deeply equal []
 FAIL  test/guards/placement.guard.test.ts > G06 rung placement > holds on the end screen of each shipped Calculator
AssertionError: <div class="flex">: flex without flex-col: expected [ Array(1) ] to deeply equal []
      Tests  2 failed | 3 passed (5)
exit=1 (the guard failed)
```

After the restore, `git status --porcelain` showed nothing unstaged and nothing untracked (checked before the task commit).

### G07 Readout pin guard (task 10)

Planted case: the Shell root in `src/ui/Shell.tsx` was given `overflow-hidden` again (unstaged), then restored with `git checkout src/ui/Shell.tsx`.

```
 FAIL  test/guards/readoutPin.guard.test.ts > G07 Readout pin > holds on the Live screen of each shipped Calculator
AssertionError: <div class="relative isolate flex min-h-screen flex-col overflow-hidden">: overflow-hidden: expected [ Array(1) ] to deeply equal []
      Tests  1 failed | 4 passed (5)
exit=1 (the guard failed)
```

After the restore, `git status --porcelain` showed nothing unstaged and nothing untracked (checked before the task commit).

### G08 no live region guard (task 8)

Planted case: `aria-live="polite"` was added to the Readout in `src/ui/Readout.tsx` (unstaged), then the file was restored with `git checkout src/ui/Readout.tsx`.

```
 FAIL  test/guards/noLiveRegion.guard.test.ts > G08 no live region on the rung or the Readout > the rung, its Light and Meter, and the Readout hold none, in every state
AssertionError: expected [ 'div[readout]: aria-live' ] to deeply equal []
 FAIL  test/guards/noLiveRegion.guard.test.ts > G08 no live region on the rung or the Readout > the source of the Readout and the rung adapter holds no live-region attribute
AssertionError: Readout.tsx: expected 'export interface ReadoutProps {\n  re...' not to match /aria-live|aria-atomic|role=["']?(?:st.../
      Tests  2 failed | 2 passed (4)
exit=1 (the guard failed)
```

After the restore, `git status --porcelain` showed nothing unstaged and nothing untracked (checked before the task commit).

### G09 check-fonts guard (task 1)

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

After the restore, `git status --porcelain` showed nothing unstaged and nothing untracked (checked before the task commit).

### G10 no sound code (task 4)

Planted case: a temporary source file `src/planted.ts` with `new AudioContext()`, removed after the run.

```
 FAIL  test/guards/noSound.guard.test.ts > G10 no sound code > src and index.html name no sound code
AssertionError: planted.ts:1 AudioContext: expected [ 'planted.ts:1 AudioContext' ] to deeply equal []
      Tests  1 failed | 2 passed (3)
exit=1 (the guard failed)
```

After the restore, `git status --porcelain` showed nothing unstaged and nothing untracked (checked before the task commit).

### G11 Live-only guard (task 2)

Planted case: in `src/App.tsx` (unstaged) the line `const usable = stepPresets(choices);` was replaced by the old filter `choices.filter((c) => c.fields !== null && c.fields !== undefined)`, and `npx vitest --run test/guards/liveOnly.guard.test.ts` was run. The file was then restored with `git checkout src/App.tsx`.

```
 FAIL  test/guards/liveOnly.guard.test.ts > G11 ... > App.tsx offers the step Presets through stepPresets
AssertionError: expected 'import { useMemo, useState } from "re...' to contain 'stepPresets(choices)'
 FAIL  test/guards/liveOnly.guard.test.ts > G11 ... > offers no Preset whose Data_Set entry has liveOnly: true
AssertionError: expected [ 'four-inch-square-box', ...(1) ] to not include 'overfilled-box'
 Tests  3 failed (3)
exit=1
```

After the restore, `git status --porcelain` showed nothing unstaged and nothing untracked (checked before the task commit).

### G12 band width guard (task 10)

Planted case: the band in `src/ui/RungBand.tsx` was given `max-w-3xl` (unstaged), then restored with `git checkout src/ui/RungBand.tsx`.

```
 FAIL  test/guards/band.guard.test.ts > G12 band width > holds the rung at every width of Requirement 6 on each shipped Calculator
AssertionError: at 1000px the band holds 768px but the rung needs 968px; at 1104px the band holds 768px but the rung needs 1072px; at 1180px the band holds 768px but the rung needs 1148px; at 1280px the band holds 768px but the rung needs 1248px; at 1920px the band holds 768px but the rung needs 124
      Tests  1 failed | 3 passed (4)
exit=1 (the guard failed)
```

After the restore, `git status --porcelain` showed nothing unstaged and nothing untracked (checked before the task commit).

### G14 model purity (task 5)

Planted case: the line `export const stamp = (): number => Date.now();` was appended to `src/logic/rungModel.ts` (unstaged), then the file was restored with `git checkout src/logic/rungModel.ts`.

```
 FAIL  test/guards/modelPurity.guard.test.ts > G14 model purity > rungModel.ts, endResult.ts (once it exists), and presets.ts are pure
AssertionError: src/logic/rungModel.ts: uses Date: expected [ 'src/logic/rungModel.ts: uses Date' ] to deeply equal []
      Tests  1 failed | 2 passed (3)
exit=1 (the guard failed)
```

After the restore, `git status --porcelain` showed nothing unstaged and nothing untracked (checked before the task commit).

### G15 primary color guard (task 3)

Planted case: a temporary component `src/ui/Planted.tsx` with `<h1 className="text-primary">`, removed after the run.

```
 FAIL  test/guards/primaryUse.guard.test.ts > G15 primary color use > is on links and the one primary action button only
AssertionError: src/ui/Planted.tsx: primary color on <h1>: expected [ Array(1) ] to deeply equal []
 FAIL  test/guards/primaryUse.guard.test.ts > G15 primary color use > names a planted component with a primary heading (planted case)
AssertionError: expected [ ...(2) ] to deeply equal [ Array(1) ]
      Tests  2 failed | 2 passed (4)
exit=1 (the guard failed)
```

After the restore, `git status --porcelain` showed nothing unstaged and nothing untracked (checked before the task commit).

### G16 no width script guard (task 17)

Planted case: a temporary source file `src/planted.ts` with `window.innerWidth`, removed after the run.

```
 FAIL  test/guards/noWidthScript.guard.test.ts > G16 no width script > no source file under src reads the viewport width
AssertionError: planted.ts:1 innerWidth: expected [ 'planted.ts:1 innerWidth' ] to deeply equal []
      Tests  1 failed | 2 passed (3)
exit=1 (the guard failed)
```

After the restore, `git status --porcelain` showed nothing unstaged and nothing untracked (checked before the task commit).

### G18 numRuns guard (task 6)

Planted case: a temporary property file `src/logic/planted.property.test.ts` with `numRuns: 10`, removed after the run.

```
 FAIL  test/guards/numRuns.guard.test.ts > G18 numRuns > every property test file sets numRuns of at least 100
AssertionError: src/logic/planted.property.test.ts: numRuns 10 is below 100: expected [ Array(1) ] to deeply equal []
      Tests  1 failed | 3 passed (4)
exit=1 (the guard failed)
```

After the restore, `git status --porcelain` showed nothing unstaged and nothing untracked (checked before the task commit).

### G19 no count literals guard (task 6)

Planted case: the line `expect(rows).toHaveLength(5);` was appended to `test/data/presets.test.ts` (unstaged), then the file was restored with `git checkout test/data/presets.test.ts`.

```
 FAIL  test/guards/noCounts.guard.test.ts > G19 no count literals > the new test files read every count at run time
AssertionError: test/data/presets.test.ts:118 expect(rows).toHaveLength(5);: expected [ Array(1) ] to deeply equal []
      Tests  1 failed | 2 passed (3)
exit=1 (the guard failed)
```

After the restore, `git status --porcelain` showed nothing unstaged and nothing untracked (checked before the task commit).


## Added size of dist

Command, run in `dead-circuit-check` after `npm run build` (the command of the baseline above):

```
find dist -type f -printf '%s\n' | awk '{s+=$1} END {print s}'
```

Result: **462827** bytes. Baseline: 329936 bytes. Added size: **132891** bytes.

The baseline was taken at the commit before the build:

Taken at the last commit before the build (`0d928e2`), after `npm ci` at the repository root and `npm run build` in `dead-circuit-check`.

Command, run in `dead-circuit-check`:

```
find dist -type f -printf '%s\n' | awk '{s+=$1} END {print s}'
```

Result: **329936** bytes.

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

## Deviations

Differences from `design.md` and from the plain reading of the tasks, in the order they came up. None changes a requirement.

1. **Lock file (task 1).** `npm install` dropped the `libc` lines of platform packages in `package-lock.json`. They were put back so the lock diff only adds (6 added lines, 0 deleted).
2. **Hue gap test (task 3).** The design lists "the hue gap of `fault` and `primary`" in D13. The test checks it in the dark theme only, as the test it replaces did. In the light theme the two hues are about 12 degrees apart, which the design's light values give; no value was changed.
3. **Guard files (tasks 6 and 10).** G18 reads a `numRuns` value that is a number or a named constant (`NUM_RUNS`), and checks every property file on disk. G19 reads the list of new test files from `test/support/specFiles.ts`, which is built from the file column of design tables 11.1 to 11.3, and it lets a count of zero through (an absence check). The placement, Readout pin, and band guards (G06, G07, G12) are `.test.ts` files that render through `test/support/liveScreens.tsx`.
4. **Readout bar classes (tasks 8 and 10).** The `lg:` classes of the Readout box (`lg:col-start-2`, border, radius) came with the Readout in task 8, and the `lg:` classes of the bar came with the skeleton in task 10, before the two-column container of task 17. At and above 1024 px the Readout therefore sat in the right column's x-range from task 10, over a single column, until task 17.
5. **Count_Grid label (task 16).** The visible label is the size and the hidden prefix is the group. The comma and its space sit in two text nodes (`<span>Conductors,</span>`, a space, `<span>12 AWG</span>`) so that the computed accessible name is "Conductors, 12 AWG" with the space (a single span with a trailing space lost its space in the computed name). The text content and the existing label queries are unchanged.
6. **Tests that this build wrote and later changed (tasks 11 and 18).** D18 (`LiveCalculator.sameTurn.test.tsx`, task 10) was adapted twice: once for the First_Preset default load (it calls `clearInputs()` first), and once for the sweep (the words are final at once and the drawing follows the sweep). P12 runs 100 cases with a 120 second limit, because each case renders the whole screen.
7. **D07 and D08 end screen legs (task 19).** The end screen rung did not exist at task 18, so the end screen parts of D07 and D08 and the end screen leg of G06 were added in task 19, in the same files. The planted case of G06 was run again for it.
8. **`presetItems` (task 2).** It copies `liveOnly` on a Preset with no button as well, so the field is on every item.
9. **Document edits (tasks 13 and 14).** E43, E70, and E71 (append edits) and E76 (the last item of its section) were applied by hand from the base line and the text of the edit. E4, E52, and E76 hold the em dash that design section 10.2 writes as `<U+2014>`.
10. **`proofs.md` (task 8).** The proofs recorded in task 3 held the character "..." as a single non-ASCII character that vitest prints. It was replaced by three full stops in the task 8 commit; the proofs of later tasks use the plain form.
11. **Browser measurement (task 23).** The bare `/usr/local/bin/chrome` did not start. The measurement was made with the Playwright power, with the build served through `page.route` and a 17 pixel scrollbar stood in for by padding on `<html>`; both are stated under B01. A first run with the fonts not loaded was discarded.
12. **Open finding (task 23).** When the band is scrolled to the top of the viewport, the Readout covers its first 44.6 to 65.4 px in 24 of 35 cases. No code was changed, because task 23 allows none. See B01.
13. **Style of tests.** Where a test needed a count (the number of rows, sizes, contacts), it reads the count from the Data_Set or the fixture at run time; the 60 tests of design section 11 are all present (G13 and G17 do not exist in the design's list).


## Fix round 1

Fix round 1 answers the three defects the founder side measured on commit 437ca27 (N4 in `requirements.md`): the Rung_Band far below the first screen, the Readout covering the first 45 px of the band, and the Meter reading on two lines in the row layout. It carries out F1 to F4 of N4 on the branch `instrument-panel`. Nothing is merged and no pull request is open.

### Commit hashes of the round

| Step | Hash | Subject |
|---|---|---|
| A0 | `1b3e83a` | instrument-panel: record fix round 1 |
| A | `e90ab0c` | instrument-panel: fix round 1, documents |
| A (correction) | `69c2897` | instrument-panel: fix round 1, design task numbers |
| B | `58a4452` | instrument-panel: fix round 1, tasks |
| 25 | `06161b6` | instrument-panel: task 25, page order |
| 26 | `0fcd43a` | instrument-panel: task 26, scroll margin |
| 27 | `968c19d` | instrument-panel: task 27, fix round 1 checkpoint |
| 28 | `99b6c65` | instrument-panel: task 28, edit-list gate |
| 29 | `fa41db1` | instrument-panel: task 29, browser measurement |
| 30 | this commit (see `git log`) | instrument-panel: task 30, fix round 1 report |

The branch is pushed once, after the commit of task 30.

### Test counts

At the checkpoint of task 27 (a fresh `npm ci` at the repository root, then `npm run verify`, exit code 0):

| Workspace | Exit code | Test files | Tests |
|---|---|---|---|
| `packages/checked-facts-mcp` | 0 | 50 | 244 |
| `packages/skeleton-core` | 0 | 21 | 130 |
| `packages/trail-rung` | 0 | 6 | 49 |
| `midnight-code-hunt` | 0 | 90 | 828 |
| `dead-circuit-check` | 0 | 156 | 1079 |

`dead-circuit-check` had 1066 tests at commit 437ca27. D33 adds 9 (3 tests for each of the 3 Calculators) and G20 adds 4. Tasks 28 to 30 changed no code and no test.

### Package diff

Run at the repository root at task 30:

```
git diff --stat 387d5c5..HEAD -- packages/trail-rung midnight-code-hunt packages/skeleton-core packages/checked-facts-mcp
```

Output: no output

### Edit-list gate B04

`python3 .kiro/specs/instrument-panel/check_edits.py` at task 28, with the one new edit E77 (Gated Edit 13, `LiveCalculator.desktop.test.tsx`: `DOCUMENT_POSITION_FOLLOWING` became `DOCUMENT_POSITION_PRECEDING` on the line that tests the band against the columns). It was the only existing test assertion that needed a change: the whole suite was run before the change in a scratch copy and after it in the repository.

```
77 edits checked
RESULT: OK
```

The two-way check of design Appendix A printed `RESULT: OK both ways` (140 criteria, 66 tests in the plan) and the check of the Appendix of `tasks.md` printed `RESULT: OK` (30 tasks, 77 edits and 62 tests each placed once).

### Proofs of the new test and guard

- **D33** (task 25): shown to fail on the old order. The committed file of 437ca27 put back over `LiveCalculator.tsx` made all 9 tests fail (`controls section follows citation: expected +0 to be truthy`, the Preset group inside the controls section, and the tab order of the Preset buttons after the Method choice). The file was restored with `git checkout` and `git status` showed only the staged files of the task.
- **G20** (task 26): the real-file proof deleted the new rule from `index.css`. The guard failed with `no one rule lists [data-band="rung"] and #trail-panel-heading` (1 failed, 3 passed). The file was restored with `git checkout` and `git status` showed only the staged files of the task.

The full failing output of both is in `proofs.md`.

### Browser measurement B05 (F4 and F3)

A browser started through the Playwright power; the bare `/usr/local/bin/chrome` dumped core again, as in task 23. The method is the one of task 23 (the built `dist`, served from its files through `page.route`, `body { overflow-x: visible !important }`, a 17 px stand-in for the scrollbar), with the first Preset loaded; the sizes are 320 and 390 wide by 700 high, 1000, 1104, 1180, and 1920 wide by 900 high, and 1280 wide by 800 high. All numbers below are measurements in one browser (headless Chromium of the Playwright power), copied from `proofs.md`.

#### F4 at 1280 wide by 800 tall: the Rung_Band against the first 800 px

| Calculator | Method | Layout | Band top | Band bottom | Bottom within 800 px |
|---|---|---|---|---|---|
| Box fill | Index Keyword Lookup | row | 494 | 684 | yes |
| Conduit fill | Table of Contents Lookup | row | 494 | 684 | yes |
| Motor branch circuit | Index Keyword Lookup | row | 494 | 670 | yes |

#### F4 at 390 wide (700 tall): the Preset buttons and the band

| Calculator | Method | Preset buttons top | Preset buttons bottom | Band top | Preset buttons before the band (DOM and page) | Band top under 900 px |
|---|---|---|---|---|---|---|
| Box fill | Index Keyword Lookup | 561 | 657 | 845 | yes | yes |
| Box fill | Table of Contents Lookup | 561 | 657 | 845 | yes | yes |
| Conduit fill | Table of Contents Lookup | 561 | 605 | 741 | yes | yes |
| Motor branch circuit | Index Keyword Lookup | 561 | 657 | 845 | yes | yes |
| Motor branch circuit | Table of Contents Lookup | 561 | 657 | 845 | yes | yes |

#### F4 at all seven widths: every case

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

#### F3: the Meter reading in the Row_Layout, 1104 to 1920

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

#### Summary

- Sideways scroll: the largest `scrollWidth - clientWidth` of the 35 cases was 0.
- Contacts outside their rung box: 0 in 224 counted; rung box outside the viewport content width: 0 cases of 35.
- After `scrollIntoView` on the Rung_Band: the largest overlap of the Readout with the band was 0 px; with the Trail_Panel heading 0 px; the Readout was out of view in 0 cases of 35; the band top stood at ['72'] px from the top of the viewport.
- A focused control under the Readout or outside the viewport: 0 of 427 focus operations.
- F4 at 1280 by 800: bottom edge of the band 684 px (Box fill), 684 px (Conduit fill), 670 px (Motor branch circuit); the first 800 px hold the whole band in all three.
- F4 at 390: Preset buttons before the band in 5 of 5 cases; band top 741, 845 px, all under 900 px.
- F3: of 10 Row_Layout cases from 1104 to 1920, the Meter reading was on two lines in 7 (0.1197 sq in. at 150 px against 197.6 px; 29.25 cu in. at 150 px against 182.4 px). The text area never exceeded 150 px: the light cell is a fixed 12rem (192 px) in every case, and a short reading such as "15.2 A" makes the Meter box shrink to its content. The arithmetic of task 26 gave 187.2 px for "29.25 CU IN."; the browser measured 182.4 px. Both are over the 150 px text area, so the conclusion is the same. F3 is Blocked as design section 5.5 says, and nothing was changed for it: the arithmetic of task 26 holds, and the narrowest contact of the 5-contact cases at 1180 was 177.6 px against the 176 px minimum, so the light cell has no room to grow.

These are measurements in one browser (headless Chromium of the Playwright power), with the scrollbar stood in for as stated. No estimate is written as a measurement.

Against the founder side's numbers on commit 437ca27 (Rung_Band top edge from the top of the page, first Preset loaded): at 1280 wide box fill was 1132 px and motor 1798 px; they are now 494 px and 494 px. At 390 wide box fill was 2064 px and motor 3150 px; they are now 845 px and 845 px. (The 437ca27 numbers are the founder side's, not measured in this session.) The open finding of task 23 (the Readout covering the first 45 px or so of the band) is closed: the overlap after `scrollIntoView` is 0 px in all 35 cases, with the band top at 72 px from the top of the viewport.

### F3: Blocked

The Meter reading is on two lines in the row layout from 1104 to 1920 for box fill ("29.25 cu in.") and conduit fill ("0.1197 sq in."), in 7 of the 10 row cases. The motor reading ("15.2 A") is on one line. Nothing was changed for F3. The reason, from `rung.css` and the measurement above: the light cell is a fixed `flex: 0 0 12rem` (192 px) with a 150 px text area for the Meter, and the readings need 182.4 and 197.6 px. A rule on a `.tr-` class is forbidden by Requirement 4 criterion 13 and the guard G05, composing the band cannot reach the Meter without stopping every pick from wrapping, and for the 5-contact rung at 1180 the narrowest contact is 177.6 px against 176 px, so the cell cannot grow. Changing it takes a change to `packages/trail-rung`, which the fence of this round forbids. The question for the founder is in design section "New questions for the founder".

### Deviations

1. **A fourth documents commit.** After step A, design section 5.5 named the browser measurement "task 28" and "task 31". The tasks were then written with the measurement as task 29. Commit `69c2897` changed those three references in `design.md` before the tasks file was written. It is the only change in it.
2. **The study-aid line.** F1 does not name it. It stays the last child of the Live screen, so it now follows the two columns (design section 2.12).
3. **The Preset row.** F1 says "in the page column". The Preset buttons and the line `PROSE.choosePreset` sit in the existing `PageColumn` component, after the Readout bar. `PresetButtons`, `TrailPanel`, `RungBand`, and `PageColumn` changed no interface.
4. **The measurement setup.** The Playwright code cannot read files and may read only under its allowed roots, so a copy of `dist` was put under `/projects/sandbox/.kiro/artifacts/screenshots/r1-work/` for the run and removed after it. The 1280 wide cases are 800 high (F4), where task 23 used 900. The results were saved from the page with `browser_evaluate` and formatted into `proofs.md` by a script.
5. **F3 arithmetic against the measurement.** The arithmetic of task 26 gave 187.2 px for "29.25 CU IN."; the browser measured 182.4 px. Both are over the 150 px text area.
6. **Push.** Tasks 25 to 29 pushed nothing, as the founder ordered; the branch is pushed once, after this commit.
