# Build Report

The build of the book-map spec, task by task, on the branch `book-map`, from commit `7b73f6a` (the tasks commit). Every number below was read from a log of a run in this build session; the logs are kept outside the repository folder (`/projects/sandbox/.bm-build/logs/`). Nothing here is written from memory. In this file, `<banned word>` stands for the word that the rule "16.5" of `test/support/bannedTerms.ts` bans.

## Task commits

| Task | Commit | Message |
|---|---|---|
| 1 | `34255b70778187f8dcdbac325fd119bc0c6ce9af` | book-map: task 1, install and wire the Book Map package |
| 2 | `6554d9c402cf2fe680faf0eb5cbf17b50c0c0a0b` | book-map: task 2, steering, hook, and wiring tests |
| 3 | `d22c015e476d549a0cafc0c980d911a230bc0fa8` | book-map: task 3, token rules for the Book Map |
| 4 | `d714aad2338f82c7ea72ece2d8057cd7b5ea4baa` | book-map: task 4, marker model in both apps |
| 5 | `be2140f312685891a17ac9abae0546f19fd3cb62` | book-map: task 5, Book Map and first-screen copy |
| 6 | `f9152a96150b162ad9b02de2d49593969ce4c8b4` | book-map: task 6, Strip on the Guided screen |
| 7 | `a3e6bcbc8630625f360522ffe3aa954851d5b5a3` | book-map: task 7, Strip in the rung band |
| 8 | `81226e3aa1bdae59eb5f2b04664e4b70a3f9a649` | book-map: task 8, first screens |
| 9 | `7ab04562d3c8dddd74a1e1ff0b36a38c452a7e40` | book-map: task 9, vocabulary and list guards |

Tasks 10 and later are listed in the sections that follow, with their hashes added by the last task.

## Task 1: the install and the lock file

The one `npm install` of the build ran at the repository root (exit 0, "added 1 package"). As design section 2 expected, npm 11 also dropped 63 `libc` lines of optional native packages from `package-lock.json`. The build kept only the new workspace entries: it rebuilt the lock from the committed one and added the three new entries npm wrote (`"@sentinel/book-map": "0.1.0"` in the two app entries, `node_modules/@sentinel/book-map` as a link, and `packages/book-map`), 28 lines added and none removed. `npm ci` then accepted that lock (exit 0, 357 packages) and linked the workspace. So no `libc` line was removed.

## Deviations from the text of the tasks

1. **Support files.** Three helper modules sit under the apps' `test/support/` folders and are imported only by test files: `midnight-code-hunt/test/support/bookMapLists.ts` and `dead-circuit-check/test/support/bookMapLists.ts` (the lookup lists the shipped data produces, read at run time, for ML-P5, ML-D2, MU-D5, DL-P5, DL-D2, DU-D6, DU-D2), `dead-circuit-check/test/support/bookMapScreen.ts` (DOM reads of the rung and the Strip), `midnight-code-hunt/test/support/bookMapGates.ts` (the checks of MU-G11), and `midnight-code-hunt/test/support/bookMapSpecFiles.ts` (the literal list of MU-G2 and MU-G11). The design names `dead-circuit-check/test/support/bookMapSpecFiles.ts`; the Midnight Code Hunt list is the same kind of file.
2. **The package stylesheet comment.** The first comment of `book-map.css` named the picture with its on-screen label; MU-D8 and DU-D10 failed on it (Requirement 5 criterion 6: the package holds none of the strings). It now reads "Styles of the picture of one closed book and its markers." The test was not changed.
3. **DU-G6 planted case.** `StepEndScreen.tsx` holds no `RungPanel` (the step end screen's rung is built in `StepByStep.tsx`), so the test's planted copy appends a `RungPanel` element that passes `bookMap`, and the real-file proof plants `bookMap` on the `RungPanel` of `StepByStep.tsx`.
4. **DU-G2 real-file proof.** DU-G2 scans the files of `dead-circuit-check` (MU-G2 covers `packages/book-map`), so its planted line went into `dead-circuit-check/src/logic/bookMarkers.ts`, not into the package file the task names. Planting it in the package file did not fail DU-G2, as expected from its scope.
5. **DU-G9.** It restates the rules of `numRuns.guard.test.ts` and `noCounts.guard.test.ts` for this spec's list instead of importing those test files, so their tests do not run twice and the counts below stay explainable.
6. **The banned word in edited spec lines.** Edits B05 and B08 rewrite whole lines of older specs that already held the banned word (as written by the founder long before this spec). They add no new occurrence. The edit-list gate (B-4) counts occurrences per changed line, new against old.

7. **More support files (tasks 11 and 12).** `dead-circuit-check/test/support/meterFit.ts` (the arithmetic of design section 7.2, read by DU-G8 and DL-P6), and `midnight-code-hunt/test/support/pageIcon.ts` and `dead-circuit-check/test/support/pageIcon.ts` (the icon and link checks of MU-D10, MU-G4, MU-G10, DU-D12, and DU-G7). They are imported only by test files, like those of item 1.

## Guard proofs (B-6)

Each guard was run on a planted line in a real file, then the file was restored and checked. The failing test line and the restore are from the runs.

| Guard | Task | Planted line (file) | Result | Restore |
|---|---|---|---|---|
| BM-G5 | 1 | `fill: #f5c400;` after `font-weight: 600;` (`packages/book-map/src/book-map.css`) | `check-boundary: src/book-map.css: color literal: hex color`, exit 1 | file copied back, byte-equal (the file was not yet committed) |
| G04, Book map case (B13) | 3 | `.bm-x { fill: var(--rung-planted); }` (`book-map.css`) | FAIL "reads only names that rung.css reads ...", `--rung-planted: expected false to be true`, 1 failed of 5 | `git checkout`, 0 changes |
| MU-G5 | 4 | `const now = Date.now();` (`midnight-code-hunt/src/logic/bookMarkers.ts`) | FAIL "bookMarkers.ts is pure", `src/logic/bookMarkers.ts: uses Date`, 1 failed of 5 | `git checkout`, 0 changes |
| DU-G4 | 4 | `const now = Date.now();` (`dead-circuit-check/src/logic/bookMarkers.ts`) | FAIL "bookMarkers.ts is pure", `src/logic/bookMarkers.ts: uses Date`, 1 failed of 5 | `git checkout`, 0 changes |
| MU-G6 | 6 | `aria-live="polite"` on the `bm-strip` div (`packages/book-map/src/BookMap.tsx`) | FAIL "holds none on the Guided screen", 1 failed of 2 | `git checkout`, 0 changes |
| MU-G7 | 6 | `.tr-step { padding: 0; }` (`midnight-code-hunt/src/styles/index.css`) | FAIL "none in the app src or the Book map package", 1 failed of 2 | `git checkout`, 0 changes |
| MU-G8 | 6 | the fragment of `RungPanel.tsx` wrapped in `<div className="flex">` | FAIL "holds on the Guided screen", 1 failed of 2 | `git checkout`, 0 changes |
| MU-G9 | 6 | `<RungPanel bookMap` in `midnight-code-hunt/src/ui/ResultScreen.tsx` | FAIL "holds in the app source", 1 failed of 2 | `git checkout`, 0 changes |
| DU-G3 | 7 | `aria-live="polite"` on the `bm-strip` div (`BookMap.tsx`) | FAIL "holds none on the Live screen of each shipped Calculator", 1 failed of 2 | `git checkout`, 0 changes |
| DU-G5 | 7 | the fragment of `DrawnRung` wrapped in `<div className="flex">` | FAIL "holds on the Live screen of each shipped Calculator", 1 failed of 3 | `git checkout`, 0 changes |
| DU-G6 | 7 | `bookMap` on the `RungPanel` of `dead-circuit-check/src/ui/StepByStep.tsx` | FAIL "holds in the app source", 1 failed of 2 | `git checkout`, 0 changes |
| MU-G1 | 9 | `// Keyword` (`BookMap.tsx`) | FAIL "finds none in packages/book-map/src", 1 failed of 3 | `git checkout`, 0 changes |
| DU-G1 | 9 | `// Keyword` (`BookMap.tsx`) | FAIL "finds none in packages/book-map/src", 1 failed of 3 | `git checkout`, 0 changes |
| MU-G2 | 9 | `// one <banned word> here` (`BookMap.tsx`) | FAIL "finds it in no text and no file name", 1 failed of 3 | `git checkout`, 0 changes |
| DU-G2 | 9 | `// one <banned word> here` (`dead-circuit-check/src/logic/bookMarkers.ts`) | FAIL "finds it in no text and no file name", 1 failed of 2 | `git checkout`, 0 changes |
| MU-G3 | 9 | `@font-face { src: url(https://example.invalid/x.woff2) }` (`book-map.css`) | FAIL "holds in the package and in both apps", 1 failed of 3 | `git checkout`, 0 changes |
| MU-G11 | 9 | `const RUNS = { numRuns: 10 };` (`packages/book-map/src/BookMap.property.test.tsx`) | FAIL "set numRuns of at least 100 ...", 1 failed of 28 | `git checkout`, 0 changes |
| DU-G9 | 9 | `const RUNS = { numRuns: 10 };` (`dead-circuit-check/src/logic/bookMarkers.property.test.ts`) | FAIL "set numRuns of at least 100 and hold no count literal", 1 failed of 25 | `git checkout`, 0 changes |

| DU-G8 | 11 | `font-size: 0.9375rem;` in `.tr-meter::first-line` (`packages/trail-rung/src/rung.css`) | FAIL "fits every Preset reading and the widest reading the data can produce, with a first line of 1rem or more", 3 failed of 4 (the two planted cases read the real file too) | `git checkout`, 0 changes |
| MU-G4 | 12 | an empty file `packages/book-map/src/x.png` | FAIL "holds in the repository", `packages/book-map/src/x.png: an image file that is not a page icon`, 1 failed of 3 | file removed, 0 changes |
| MU-G10 | 12 | `midnight-code-hunt/public/icon.svg` renamed to `icon-moved.svg` | FAIL "holds for index.html and public", `index.html: icon href /icon.svg names no file of public`, 1 failed of 4 | renamed back, 0 changes |
| DU-G7 | 12 | `dead-circuit-check/public/icon.svg` renamed to `icon-moved.svg` | FAIL "holds for index.html and public", `index.html: icon href /icon.svg names no file of public`, 1 failed of 4 | renamed back, 0 changes |

Every guard also has its planted cases inside its own test file, which pass (they expect the failure).

## Checkpoint 1: end of Tier 1 (task 10)

A fresh `npm ci` at the repository root (`node_modules` removed first): exit 0, 357 packages. Then, from the repository root, one command for each workspace, one after another, in the order of Build rule 7, each `timeout -k 10 1800 npm run verify -w <name>` with its output in `/projects/sandbox/.bm-build/logs/cp1/seq-<name>.log`:

| Workspace | Exit | Tests | Founder count on main | Difference |
|---|---|---|---|---|
| `@sentinel/book-map` | 0 | 37 passed (37), 4 files | (new) | +37: `src/BookMap.test.tsx` 11, `src/BookMap.property.test.tsx` 2, `scripts/check-boundary.test.ts` 20, `scripts/packageFacts.test.ts` 4 |
| `@sentinel/checked-facts-mcp` | 0 | 244 passed (244) | 244 | 0 |
| `@sentinel/skeleton-core` | 0 | 130 passed (130) | 130 | 0 |
| `@sentinel/trail-rung` | 0 | 49 passed (49) | 49 | 0 |
| `midnight-code-hunt` | 0 | 926 passed (926) | 828 | +98 |
| `dead-circuit-check` | 0 | 1181 passed (1181) | 1079 | +102 |

The two "before" numbers of design section 10.4 (829 and 1081) were not right: the build ran both apps' tests on an export of main at `806b942` (outside the repository folder, after `npm ci`) and counted 828 and 1079, the founder side's numbers.

**midnight-code-hunt, +98.** New test files, 97 cases: `src/alias.book-map.smoke.test.ts` 1, `src/logic/bookMarkers.property.test.ts` 4, `src/logic/bookMarkers.real.property.test.ts` 2, `src/ui/DrillPicker.try.test.tsx` 8, `src/ui/GuidedScreen.bookMap.test.tsx` 7, `src/ui/SpanishTerms.bookMap.test.tsx` 1, `src/ui/bookMap.access.test.tsx` 2, `src/ui/bookMap.placement.test.tsx` 2, `src/ui/bookMap.region.test.tsx` 2, `src/ui/bookMap.screens.test.tsx` 4, `test/content/bookMap.contrast.test.ts` 5, `test/content/bookMap.copy.test.ts` 8, `test/content/bookMap.gates.test.ts` 28, `test/content/bookMap.hosts.test.ts` 2, `test/content/bookMap.outside.test.ts` 3, `test/content/bookMap.purity.test.ts` 5, `test/content/bookMap.rungSelector.test.ts` 2, `test/content/bookMap.vocabulary.test.ts` 3, `test/content/bookMap.word.test.ts` 3, `test/content/bookMapSlot.css.test.ts` 3, `test/data/bookMap.lists.test.ts` 2. One more case in an existing file: `test/content/readingLevel.test.ts` runs one case for each `PROSE` entry, and `PROSE.bookMapNote` is new (26 to 27). No other existing file changed its count.

**dead-circuit-check, +102.** New test files, 98 cases: `src/alias.book-map.smoke.test.ts` 1, `src/logic/bookMarkers.property.test.ts` 4, `src/logic/bookMarkers.real.property.test.ts` 2, `src/ui/RungPanel.bookMap.reduced.test.tsx` 1, `src/ui/RungPanel.bookMap.sweep.test.tsx` 2, `src/ui/Shell.lead.test.tsx` 4, `src/ui/TrailPanel.bookMap.test.tsx` 11, `src/ui/bookMap.access.test.tsx` 2, `src/ui/bookMap.screens.test.tsx` 4, `src/ui/bookMap.targets.test.tsx` 1, `src/ui/theme.bookMap.test.tsx` 2, `test/content/bookMap.contrast.test.ts` 10, `test/content/bookMap.copy.test.ts` 7, `test/content/bookMapSlot.css.test.ts` 3, `test/data/bookMap.lists.test.ts` 2, `test/guards/bookMapGates.guard.test.ts` 25, `test/guards/bookMapHosts.guard.test.ts` 2, `test/guards/bookMapPlacement.guard.test.ts` 3, `test/guards/bookMapPurity.guard.test.ts` 5, `test/guards/bookMapRegion.guard.test.ts` 2, `test/guards/bookMapVocabulary.guard.test.ts` 3, `test/guards/bookMapWord.guard.test.ts` 2. Four more cases in existing files: `test/content/readingLevel.test.ts` 38 to 40 (`PROSE.appLead` and `PROSE.bookMapNote`), and `test/guards/rungTokens.guard.test.ts` 3 to 5 (the two cases added by edit B13).

The checkpoint passed: all six exit 0.

## Checkpoint 2: end of Tier 2 (task 13)

A fresh `npm ci` at the repository root (it removes `node_modules` first): exit 0, "added 357 packages". Then, from the repository root, one command for each workspace, one after another, in the order of Build rule 7, each `timeout -k 10 1800 npm run verify -w <name>` with its output in `/projects/sandbox/.bm-build/logs/cp2/seq-<n>-<name>.log`:

| Workspace | Log | Exit | Tests | Founder count on main | Difference from main | Difference from checkpoint 1 |
|---|---|---|---|---|---|---|
| `@sentinel/book-map` | `seq-1-book-map.log` | 0 | 37 passed (37) | (new) | +37 | 0 |
| `@sentinel/checked-facts-mcp` | `seq-2-checked-facts-mcp.log` | 0 | 244 passed (244) | 244 | 0 | 0 |
| `@sentinel/skeleton-core` | `seq-3-skeleton-core.log` | 0 | 130 passed (130) | 130 | 0 | 0 |
| `@sentinel/trail-rung` | `seq-4-trail-rung.log` | 0 | 53 passed (53) | 49 | +4 | +4 |
| `midnight-code-hunt` | `seq-5-midnight-code-hunt.log` | 0 | 950 passed (950) | 828 | +122 | +24 |
| `dead-circuit-check` | `seq-6-dead-circuit-check.log` | 0 | 1202 passed (1202) | 1079 | +123 | +21 |

The differences from main up to checkpoint 1 are those of the checkpoint 1 section. The changes since then, read file by file from the per-file lines of the logs of both checkpoints:

**@sentinel/trail-rung, +4.** The new file `src/meter.layout.test.ts` (TR-D8), 4 cases. No existing file changed its count.

**midnight-code-hunt, +24.** New test files, 19 cases: `test/content/bookMap.meter.test.ts` 1 (MU-D9), `test/content/pageIcon.test.ts` 11 (MU-D10), `test/content/bookMap.images.test.ts` 3 (MU-G4), `test/content/pageIcon.link.test.ts` 4 (MU-G10). Five more cases in `test/content/bookMap.gates.test.ts` (MU-G11), 28 to 33: it runs one "sits next to its file or in a test folder" case for each listed test file that exists, and five listed files now exist (`packages/trail-rung/src/meter.layout.test.ts` and the four above). No other file changed its count.

**dead-circuit-check, +21.** New test files, 17 cases: `src/logic/meterReading.property.test.ts` 3 (DL-P6), `test/guards/meterFits.guard.test.ts` 4 (DU-G8), `test/content/pageIcon.test.ts` 6 (DU-D12), `test/guards/pageIconLink.guard.test.ts` 4 (DU-G7). Four more cases in `test/guards/bookMapGates.guard.test.ts` (DU-G9), 25 to 29, for the same reason: one case for each listed file that exists, and those four now exist. No other file changed its count.

The checkpoint passed: all six exit 0.
