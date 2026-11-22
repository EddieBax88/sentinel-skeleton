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
