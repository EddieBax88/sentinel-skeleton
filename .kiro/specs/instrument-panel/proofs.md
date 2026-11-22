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
