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
