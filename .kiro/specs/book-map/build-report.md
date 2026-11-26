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
| 10 | `71995412bf05a451fab5fb50e190193e2112d485` | book-map: task 10, checkpoint, end of Tier 1 |
| 11 | `91d6da23b249e4a560f491525cd52219f04d7e66` | book-map: task 11, meter reading on one line |
| 12 | `340b7487d64ef7df517fb03020d7ac39deabe489` | book-map: task 12, page icons |
| 13 | `80911d010253199ea5e623305a4eaad30094131b` | book-map: task 13, checkpoint, end of Tier 2 |
| 14 | `97c073f4414e78bd575098227e8ea7d4f6c2d90e` | book-map: task 14, real-browser checks |
| 15 | `f1462b20de89c0084baac0b2a961f0c3c8f903a1` | book-map: task 15, edit-list gate and fence diffs |
| 16 | `222b44b0514679a20d1851ce7312805a52faaf41` | book-map: task 16, final checkpoint |
| 17 | `c52ed35044661f2d96492b34a5bd75984b692a04` | book-map: task 17, build report |
| 18 | `0f7e32998e0382033dfef660824fe986f203c8bb` | book-map: task 18, founder decisions after the build |
| 19 | `99a53a58a5e6c4c435a16c4b1c8ff6bd99d104c4` | book-map: task 19, marker values kept whole |
| 20 | the commit that holds this line | book-map: task 20, checkpoint 4 and report |

A commit cannot hold its own hash, so task 20's hash is the tip of the branch `book-map` once this file is committed. The branch was pushed at each checkpoint (tasks 10, 13, and 16), after task 17, and after task 20.

## Checks B-1 to B-8

| Check | Result | Where |
|---|---|---|
| B-1 | Measured in a real browser. Strip width equals rung width (largest difference 0 px), and the rung box does not change when the Strip is removed (0 px). The Strip is 90 px tall at 1280. There are at most 2 value lines, the head row is 1 line at 1280, and there is no sideways scroll or overflow. **Not met:** in 3 Midnight Code Hunt frames (the end frames of the 7-marker Table of Contents paths) the last section value splits at a parenthesis, from 1000 px up. Fixed in task 19 (N5); measured again under B-8. | Task 14, B-1 |
| B-2 | Measured. Every first-screen target is inside 800 px. The lowest edges are 332 (Drill_Picker), 636 (Guided screen of the Try_Drill), and 760 (Dead Circuit Check). Neither spare tightening was used. At 390 every band top is under 900, and the Readout overlap after `scrollIntoView` is 0 px in all 10 cases. **Not met:** with Table of Contents Lookup, the box fill and motor bands end at 1432 and 1545 at 1280 (column rung). | Task 14, B-2 |
| B-3 | Measured. Every meter reading takes 1 line: 53 Dead Circuit Check readings and 228 Midnight Code Hunt readings. The widest is "100.8125 CU IN." at 144.0 px. The Meter box for "29.25 CU IN." is 94 px before and 58 px after, at 1180 and at 1280. | Task 14, B-3 |
| B-4 | `RESULT: OK` | Task 15 |
| B-5 | Measured. `/icon.svg` returned 200 for both apps. No request failed, and none went to another host. | Task 14, B-5 |
| B-6 | All 21 guards of design section 11.3 have a real-file proof: the change, the failing output, the restore, and 0 changes left. G04 also has one for its B13 case. Task 19 added guard BM-G6, with its proof in the same table: 22 of 22. | Guard proofs (B-6) |
| B-7 | All six workspaces exit 0: 37, 244, 130, 53, 950, and 1202 tests. Each difference from main is named. | Checkpoint 3 |
| B-8 | Measured in task 19 on 920 frames. G1 to G5 pass on every frame. | Task 19, B-8 |

## Founder decisions after the build (N5)

Edward Baxter answered both findings that this report left open at commit c52ed35, on November 26, 2026, with "yes on both". `requirements.md` records them as N5.

1. **The section value split at a parenthesis (Requirement 4 criterion 11).** Decision 1: fix it inside `packages/book-map`. A Marker value that has no whitespace character, or that is 10 characters long or shorter, is never broken across lines. A value of 11 characters or more with whitespace may still wrap.
   - What was done: task 18 recorded N5, amended criterion 11, and updated design sections 1.3, 1.4, 4.1, 4.3, 11, and 13. Task 19 made the change in `BookMap.tsx` and `book-map.css`, added BM-D5, BM-D6, BM-P6, and guard BM-G6, and passed the browser gate B-8 on every frame.
   - The three values that split at commit c52ed35 ("210.8(A)(7)", "210.12(B)(8)", and "210.52(A)(1)") now take one line at every width.
2. **Two Dead Circuit Check bands past 800 px (Requirement 4 criterion 10).** Decision 2: accepted as measured. With Table of Contents Lookup, box fill and the motor draw the column rung; their band bottoms of 1432 and 1545 px at 1280 by 800 (task 14, B-2) stay on record.
   - What was done: task 18 amended criterion 10 so the 800 px number names the three cases of instrument-panel Requirement 6 criterion 11. No code changed for it.

Nothing is open for the founder.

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
8. **The apps' lists of this spec's test files (task 19).** The four new test files of task 19 are in `packages/book-map/src/`, and they are not in the literal lists `midnight-code-hunt/test/support/bookMapSpecFiles.ts` and `dead-circuit-check/test/support/bookMapSpecFiles.ts` that MU-G2, MU-G11, and DU-G9 read. The scope of tasks 18 to 20 allows no edit in either app. MU-G2 scans every file of `packages/book-map` in any case. MU-G11's other rules were checked by hand on the four files: BM-P6 uses `numRuns: 100`, and no file holds a count of shipped data.
9. **The browser tool (task 19).** The sandbox Playwright tool of task 14 was no longer connected. The Playwright power drove the same browser, `HeadlessChrome/151.0.0.0`, with the same method.
10. **The first run of checkpoint 4 (task 20) was not valid.** It ran the six verify commands as parallel calls while `npm ci` was still reinstalling `node_modules`, against Build rule 7, which asks for one command after another. In that run `@sentinel/book-map` exited 2 with `error TS2688: Cannot find type definition file for 'node'`, because its typecheck started before `@types/node` was in place. Its logs are kept in `/projects/sandbox/.bm-build/logs/cp4-invalid-parallel/`. The checkpoint was run again from a fresh `npm ci`, one command after another in one script; that is the run of record below. No test, timeout, or file was changed between the two runs.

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
| BM-G6 | 19 | `white-space: nowrap;` added to the `.bm-marker-value` rule (`packages/book-map/src/book-map.css`) | FAIL "holds for book-map.css and BookMap.tsx", `expected [ '.bm-marker-value' ] to deeply equal []`, 1 failed of 5 | `git checkout`, 0 changes |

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

## Task 14: real-browser checks (B-1, B-2, B-3, B-5)

**How it was measured.**

- A real browser did start: headless Chrome 151 (`HeadlessChrome/151.0.0.0`) of the sandbox Playwright tool. Every number below is a measurement in that one browser.
- The pages are the production builds of both apps (`timeout -k 10 1800 npm run build -w midnight-code-hunt` and `-w dead-circuit-check`, both exit 0, from commit `80911d0`, the task 13 commit). The browser cannot reach the network of the build session, and no server outlives a shell command there. So each script (kept outside the repository, in `/projects/sandbox/.bm-build/browser/`, and copied to `/projects/sandbox/.kiro/artifacts/screenshots/`, the one folder the browser tool reads scripts from) answered every request to `http://mch.test/` or `http://dcc.test/` with the matching file of `dist`, through `route.fulfill({ path })`. A request to any other host would be logged and aborted.
- `document.fonts` reported Barlow Condensed 600 and 700 and IBM Plex Mono 500 `loaded` in every run that measured text in those fonts. (The Drill_Picker run reports Plex Mono `unloaded`, because the picker shows no text in that font.)
- Headless Chrome draws no scrollbar. As in the instrument-panel build report, a classic 17 px scrollbar was stood in for by `html { padding-right: 17px }`, with `body { overflow-x: visible }` so a real overflow would show. This is a stand-in, not a real scrollbar.
- Reduced motion was emulated, so the rung sweep does not run while a frame is read.
- Viewports: 320, 390, 1000, 1104, 1180, 1280, and 1920 CSS pixels wide; 700 px tall below 1000, 1280 by 800, and 900 px tall otherwise. Storage was cleared before each load.
- The Guided walks use the correct path of every drill the production build shows, for each Method it offers: 19 paths, 110 frames. A Vitest probe in an export of HEAD outside the repository (`/projects/sandbox/.bm-build/copy/`) wrote the paths from `DRILL_LIBRARY`, `filterDrills(..., "production")`, and the step engine.
- Raw results: `/projects/sandbox/.bm-build/logs/t14/b1-mch.json`, `b1-dcc.json`, `b2-mch-b5.json`, `b2-dcc.json`, `b3-mch.json`, `b3-dcc.json`.
- Discarded runs, with the reason for each:
  - The first Midnight Code Hunt B-1 run at 1180 to 1920 compared the rung box with and without the Strip in viewport coordinates. Removing the Strip changed the page scroll, so it reported 98 px. The run was repeated in page coordinates, which gave 0 px.
  - The first Midnight Code Hunt B-3 runs failed to choose the Method on the Timed screen. They were repeated with a click.
  - The first-load log of the B-2 picker run came from a browser context that had already loaded the icon. B-5 was run again, each app in a new browser context.

### B-1: the Strip against the rung

Midnight Code Hunt measured every Guided frame of the 19 paths (110 frames) at each width. Dead Circuit Check measured the Live calculator of each Calculator and each Method it offers, with the first Preset loaded (5 cases) at each width.

| Check | Midnight Code Hunt (110 frames per width) | Dead Circuit Check (5 cases per width) |
|---|---|---|
| Strip width minus rung width, largest | 0 px at every width | 0 px at every width |
| Rung box with and without the Strip (1104, 1180, 1280), largest change | 0 px | 0 px |
| Strip height at 1280 | 90 px in every frame | 90 px in every case |
| Value lines, most | 2 | 1 |
| Head row lines at 1280 | 1 (also 1 from 1000 up; 2 at 390; 3 at 320) | 1 (also 1 from 390 up; 2 at 320) |
| `scrollWidth - clientWidth` | 0 at every width | 0 at every width |
| Boxes outside the Strip, clipped boxes, boxes outside the viewport | 0, 0, 0 | 0, 0, 0 |
| Words split across two lines | **3 frames at each of 1000, 1104, 1180, 1280, and 1920** (see below); 0 at 320 and 390 | 0 at every width |
| Strip height below 48rem | 130 to 322 px at 320, 110 to 302 px at 390 | 110 to 238 px at 320, 90 to 154 px at 390 |

The rung widths of Dead Circuit Check (px), by width:

| Case | 320 | 390 | 1000 | 1104 | 1180 | 1280 | 1920 |
|---|---|---|---|---|---|---|---|
| Box fill, Index Keyword Lookup (4 markers) | 303 | 373 | 983 | 1087 | 1148 | 1248 | 1248 |
| Box fill, Table of Contents Lookup (5 markers) | 303 | 373 | 983 | 1087 | 1163 | 1263 | 1903 |
| Conduit fill, Table of Contents Lookup (3 markers) | 303 | 373 | 968 | 1072 | 1148 | 1248 | 1248 |
| Motor branch circuit, Index Keyword Lookup (3 markers) | 303 | 373 | 983 | 1087 | 1148 | 1248 | 1248 |
| Motor branch circuit, Table of Contents Lookup (5 markers) | 303 | 373 | 983 | 1087 | 1163 | 1263 | 1903 |

**Finding, not met (Requirement 4 criterion 11, "no word SHALL break in the middle").** At 1000 px and wider, the end frame of the three 7-marker Table of Contents paths splits its last value across two lines. On that frame all seven markers have values.

| Path | Split value | Lines |
|---|---|---|
| `gfci-kitchen-countertop`, Table of Contents | "210.8(A)(7)" | "210.8(A)" then "(7)" |
| `afci-bedroom`, Table of Contents | "210.12(B)(8)" | split the same way |
| `receptacle-spacing-living-room`, Table of Contents | "210.52(A)(1)" | split the same way |

These Strips are 736 px wide in the column layout, so the frames are the same at every width from 1000 up. The value box of "210.8(A)(7)" is 52.3 px wide at 1280 and 1920. Its marker is 70.3 px wide, and the seven markers are 64.1, 219.8, 147, 44.7, 58.5, 58.5, and 70.3 px wide.

The browser allows a line break between ")" and "(". So the narrowest width of the value is the width of "210.8(A)", and `flex: 1 1 auto` shrinks the marker to that width. The arithmetic of design section 4.3 assumed a value never shrinks below its longest space-separated word.

The Strip still holds two value lines, is 90 px tall, and clips nothing. Nothing was changed, because task 14 allows no change to the package. This is open for the founder.

### B-2: the first screens at 1280 by 800

Distances are CSS pixels from the top of the page.

**Midnight Code Hunt, Drill_Picker**

| Piece | Top | Bottom |
|---|---|---|
| Heading | 20 | 56 |
| "Drills that help you ..." | 76 | 100 |
| New sentence | 108 | 132 |
| Try_Button | 140 | 184 |
| Spanish Book Terms switch | 192 | 236 |
| First Spanish sentence | 244 | 268 |
| Second Spanish sentence | 276 | 300 |
| Third Spanish sentence | 308 | 332 |
| Drill list | 340 | 1384 |

- The order on screen is that of Requirement 4 criterion 1.
- Every piece of criterion 6 ends by 332, inside 800.
- The Try_Button is 127.4 by 44 px, with 8 px to its nearest neighbor.
- These are the numbers of design section 5.1.

**Midnight Code Hunt, Guided screen of the Try_Drill at its first step**

The screen was opened with the Try_Button, and Index Keyword Lookup was checked.

| Piece | Top | Bottom |
|---|---|---|
| Question | 76 | 132 |
| Choices of the current step (the "Keyword" group) | 280 | 376 |
| Rung | 384 | 538 |
| Strip (90 px) | 546 | 636 |
| Back to drills | 644 | 688 |

- The lowest of the four pieces of criterion 7 ends at 636, inside 800. The highest starts at 76, which is not negative.
- The founder measured the rung at 412 to 578 on November 24. This build measured 384 to 538. The number is recorded as measured.

**Dead Circuit Check, first screen (box fill, first Preset, Index Keyword Lookup)**

| Piece | Top | Bottom |
|---|---|---|
| App name | 22 | 58 |
| New sentence (the next sibling of the app name) | 62 | 86 |
| Theme | 48 | 92 |
| Mode | 132 | 176 |
| Calculator | 216 | 260 |
| Presets | 314 | 358 |
| Method | 434 | 478 |
| Rung | 486 | 662 |
| Meter (inside the rung) | 592.3 | 650.3 |
| Strip | 670 | 760 |
| Rung_Band | 486 | 760 |

- The lowest edge is 760, which is 40 px inside 800.
- Design section 5.3 expected the rung at 486 to 676 and the Strip at 684 to 774. The rung is 14 px shorter than expected, because the meter reading now takes one line.
- **Founder answer 3 (N3):** the measured bottom edge, 760, is not over 800. So neither spare tightening was used, and `Shell.tsx` is unchanged.

**Dead Circuit Check, every Calculator and Method (Requirement 4 criterion 10, instrument-panel Requirement 6 criterion 11)**

Each case has its first Preset loaded.

| Case | Band at 1280 by 800 (top to bottom) | Band top at 390 | Presets before the band at 390 | Readout overlap after `scrollIntoView`, 1280 and 390 |
|---|---|---|---|---|
| Box fill, Index Keyword Lookup | 486 to 760 | 889 | yes | 0 px, 0 px |
| Box fill, Table of Contents Lookup | 486 to **1432** | 889 | yes | 0 px, 0 px |
| Conduit fill, Table of Contents Lookup | 486 to 738 | 785 | yes | 0 px, 0 px |
| Motor branch circuit, Index Keyword Lookup | 486 to 760 | 889 | yes | 0 px, 0 px |
| Motor branch circuit, Table of Contents Lookup | 486 to **1545** | 889 | yes | 0 px, 0 px |

- At 390 every band top is under 900. The design estimated about 889 for box fill.
- After `scrollIntoView` the Readout stays in the viewport in all 10 cases.
- **Finding, not met (Requirement 4 criterion 10, "for every Calculator and Method").** With Table of Contents Lookup, box fill (6 contacts) and the motor (7 contacts) draw the rung as a column at 1280. Their bands end at 1432 and 1545, below 800.
- instrument-panel Requirement 6 criterion 11 names only box fill and the motor with Index Keyword Lookup, and conduit fill. Those three end at 760, 760, and 738.
- The numbers are recorded and not adjusted (criterion 10). This is open for the founder.

**The new sentences at every width (Requirement 4 criterion 11)**

- `scrollWidth - clientWidth` was 0 on the Drill_Picker and on the Dead Circuit Check first screen at all seven widths.
- The new picker sentence, the Try_Button, and the Dead Circuit Check sentence lay inside the viewport content width at all seven widths.
- Each sentence takes 48 px (two lines) at 320 and 390, and 24 px from 1000 up.

### B-3: the meter reading on one line

The method is that of design section 7.3: a `Range` over the first text node of `.tr-meter`, counting the distinct `top` values of its client rects.

**Dead Circuit Check**

The Row_Layout cases are:

| Case | Widths |
|---|---|
| Box fill, Index Keyword Lookup | 1180, 1280, 1920 |
| Conduit fill, Table of Contents Lookup | 1104, 1180, 1280, 1920 |
| Motor branch circuit, Index Keyword Lookup | 1180, 1280, 1920 |

The readings were put on screen through the real inputs:

- Every Preset.
- The 15-character box fill input of design section 7.2: box `sq-4-1-1-4`, no clamps, 29 conductors of 14 AWG, 10 devices on 14 AWG, 5 grounds of 12 AWG. It reads "100.8125 CU IN.".
- A 13-character conduit fill input: 1 EMT, 48 conductors of 10 AWG. It reads "1.0128 SQ IN.".
- Every motor row (3 HP, 5 HP, and 7-1/2 HP at 208 V, 230 V, and 460 V).
- "--" from an invalid input (14 AWG conductors set to -1).

All 53 readings took **1 line**. Measured widths:

| Reading | Width | Design arithmetic |
|---|---|---|
| "100.8125 CU IN." (the widest) | 144.0 px | 144.0 |
| "1.0128 SQ IN." and "0.1197 SQ IN." | 124.8 px | 124.8 |
| "29.25 CU IN." | 115.2 px | |
| "24.2 A" | 57.6 px | |
| "--" | 19.2 px | |

The Meter box for "29.25 CU IN." (Requirement 6 criterion 6) measured:

| Width | Before (old first-line rule) | After |
|---|---|---|
| 1180 | 94 px, 2 lines | 58 px, 1 line |
| 1280 | 94 px, 2 lines | 58 px, 1 line |

The "before" state was the old rule (`font-size: 1.5rem` with the inherited 0.8 px letter spacing), injected as a style in the same page. 94 px is the founder side's number.

**Midnight Code Hunt**

The fixture drills of design section 7.3 are not in the production build. So the check used every production drill and Method instead (19 paths), on three screens:

- The Guided first frame ("0 V").
- The Guided end screen after "Show the full path" ("120 V").
- The Timed result after the correct picks and "Check my answer" ("120 V").

It ran at 1104, 1180, 1280, and 1920, with 57 cases at each width. They draw the Row_Layout with 1, 3, 4, and 5 contacts: 35 cases at 1104 and 51 at each other width. The 7-contact paths draw a column.

All 228 readings took **1 line**. "0 V" is 28.8 px and "120 V" is 48.0 px wide, the numbers of design section 7.2.

### B-5: the network log of the first load

Each app was loaded once at 1280 by 800, in a new browser context with nothing cached.

| App | Requests, all answered 200 from `dist` |
|---|---|
| Midnight Code Hunt | `/`, `/assets/index-DYpAhu3P.css`, `/assets/index-Bv-x2AUF.js`, **`/icon.svg`**, the Barlow Condensed 700 and 600 `.woff2` files |
| Dead Circuit Check | `/`, `/assets/index-CPOIXP6y.css`, `/assets/index-BVPTl-l7.js`, the Barlow Condensed 700, IBM Plex Mono 500, and Barlow Condensed 600 `.woff2` files, **`/icon.svg`** |

- Each page holds `<link rel="icon" type="image/svg+xml" href="/icon.svg">`.
- No request failed, and none went to another host, in either app.
- The 200 is the answer of the route from the file in `dist`. Every path the browser asked for was found there.

## Task 15: two-way check, edit-list gate (B-4), and fence diffs

The helpers were recreated outside the repository folder (Build rule 12):

- `/projects/sandbox/.bm-build/t15/check_map.py` was copied from the code block of design Appendix A.
- `/projects/sandbox/.bm-build/t15/b4_gate.py` is the gate of B-4. It reads the edit list of design section 10.3 through `/projects/sandbox/.bm-build/edits.py` (sections 10.1 and 10.3).

The gate checks five things against `git diff 1caa07d..HEAD`:

1. Every new text of B01 to B29 is in place.
2. Every changed existing file outside `.kiro/specs/book-map/` is a file of the edit list or a build-code file named in design sections 2 to 8 (section 10.1).
3. The existing test files changed are exactly those of B02, B13, B15, and B26 to B29, and every removed or added line in them belongs to one of their edits.
4. The Spanish Book Terms test files and the external, content-scan, and token tests are unchanged.
5. No added line outside `.kiro/specs/book-map/` holds the banned word more often than the line it replaces (per line, new against old), and no added file name holds it. The pattern is read at run time from the rule "16.5" of `dead-circuit-check/test/support/bannedTerms.ts`. That pattern matches whole words, so "table" and `tableCurrents` do not match.

**Two-way check** (`python3 check_map.py .kiro/specs/book-map`, exit 0, log `/projects/sandbox/.bm-build/logs/t15-check-map.log`):

```
criteria in requirements.md: 103; tests in the plan: 72 {'build-report': 7, 'deterministic': 32, 'guard': 21, 'property': 12}
criteria with no test: 0 []
tests with no criterion or no Planted_Case: 0 []
unknown criterion refs: 0 []; duplicate IDs: 0 []
RESULT: OK both ways
```

**Edit-list gate B-4** (`python3 b4_gate.py . 1caa07d`, exit 0, log `/projects/sandbox/.bm-build/logs/t15-b4-gate.log`):

```
1. edits in place: 29 of 29
2. changed existing files outside .kiro/specs/book-map/: 36 (17 of the edit list, 19 build code)
3. dead-circuit-check/scripts/check-fonts.test.ts: -1 +1 lines, edits B29
3. dead-circuit-check/scripts/packageDeps.test.ts: -0 +3 lines, edits B26, B27
3. dead-circuit-check/test/guards/rungTokens.guard.test.ts: -0 +18 lines, edits B13
3. midnight-code-hunt/scripts/check-fonts.test.ts: -1 +1 lines, edits B28
3. midnight-code-hunt/src/ui/DrillPicker.test.tsx: -1 +1 lines, edits B02
3. midnight-code-hunt/test/content/trailRung.look.test.ts: -1 +1 lines, edits B15
3. existing test files changed: 6; expected (B02, B13, B15, B26 to B29): 6
4. Spanish Book Terms, external, content-scan, and token test files unchanged: 11 of 11
   dead-circuit-check/test/content/content-scan.test.ts
   dead-circuit-check/test/content/external.test.ts
   dead-circuit-check/test/content/tokens.test.ts
   midnight-code-hunt/src/logic/spanishTerms.property.test.ts
   midnight-code-hunt/src/ui/SpanishTerms.property.test.tsx
   midnight-code-hunt/src/ui/SpanishTerms.shipped.test.tsx
   midnight-code-hunt/src/ui/SpanishTerms.test.tsx
   midnight-code-hunt/test/content/content-scan.test.ts
   midnight-code-hunt/test/content/external.test.ts
   midnight-code-hunt/test/content/spanishTerms.gates.test.ts
   midnight-code-hunt/test/content/tokens.test.ts
5. new occurrences of the banned word outside .kiro/specs/book-map/: 0 (files read: 117)
RESULT: OK
```

The first run of the gate printed `RESULT: FAILED` on three lines of B02, B28, and B29. Each new text there is one part of a longer added line, and the first version of the check compared whole lines only. The check now also accepts an added line that contains a whole line of a new text. It was run again with no other change, and that run is the one recorded above.

**Fence diffs** (design section 13, step 11):

`git diff --stat 1caa07d..HEAD -- packages/skeleton-core packages/checked-facts-mcp` printed nothing (log `t15-fence-core-mcp.log`).

`git diff --stat 1caa07d..HEAD -- packages/trail-rung` (log `t15-fence-trail-rung.log`):

```
 packages/trail-rung/src/meter.layout.test.ts | 55 ++++++++++++++++++++++++++++
 packages/trail-rung/src/rung.css             |  3 +-
 2 files changed, 57 insertions(+), 1 deletion(-)
```

## Checkpoint 3: end of the build (task 16, check B-7)

A fresh `npm ci` at the repository root removed `node_modules` first, then exited 0 with "added 357 packages". Then, from the repository root, the build ran one command for each workspace, one after another, in the order of Build rule 7: `timeout -k 10 1800 npm run verify -w <name>`. Each output is in `/projects/sandbox/.bm-build/logs/cp3/seq-<n>-<name>.log`.

| Workspace | Log | Exit | Tests | Founder count on main | Difference from main |
|---|---|---|---|---|---|
| `@sentinel/book-map` | `seq-1-book-map.log` | 0 | 37 passed (37) | (new) | +37 |
| `@sentinel/checked-facts-mcp` | `seq-2-checked-facts-mcp.log` | 0 | 244 passed (244) | 244 | 0 |
| `@sentinel/skeleton-core` | `seq-3-skeleton-core.log` | 0 | 130 passed (130) | 130 | 0 |
| `@sentinel/trail-rung` | `seq-4-trail-rung.log` | 0 | 53 passed (53) | 49 | +4 |
| `midnight-code-hunt` | `seq-5-midnight-code-hunt.log` | 0 | 950 passed (950) | 828 | +122 |
| `dead-circuit-check` | `seq-6-dead-circuit-check.log` | 0 | 1202 passed (1202) | 1079 | +123 |

Tasks 14 and 15 added no test. The per-file test counts of the trail-rung, Midnight Code Hunt, and Dead Circuit Check logs equal those of checkpoint 2, file by file. So the differences from main are the sum of the two earlier sections:

**`@sentinel/book-map`, +37.** All 37 cases are in the 4 new files of the package (checkpoint 1).

**`@sentinel/trail-rung`, +4.** All 4 are in `src/meter.layout.test.ts`.

**`midnight-code-hunt`, +122.**

- 116 cases are in the 25 new test files: 97 listed in checkpoint 1, and 19 in checkpoint 2.
- 1 case is new in `test/content/readingLevel.test.ts` (26 to 27).
- 5 cases are new in `test/content/bookMap.gates.test.ts` (28 to 33).

**`dead-circuit-check`, +123.**

- 115 cases are in the 26 new test files: 98 listed in checkpoint 1, and 17 in checkpoint 2.
- 2 cases are new in `test/content/readingLevel.test.ts` (38 to 40).
- 2 cases are new in `test/guards/rungTokens.guard.test.ts` (3 to 5, edit B13).
- 4 cases are new in `test/guards/bookMapGates.guard.test.ts` (25 to 29).

The checkpoint passed: all six exit 0.

## Task 19: values kept whole, and the browser gate B-8

**The change.** In `packages/book-map/src/BookMap.tsx`, the module function `keepsWhole(value)` returns `!/\s/u.test(value) || [...value].length <= WHOLE_MAX`, with `WHOLE_MAX = 10`. The value span gets `data-whole="true"` when it is true and no `data-whole` attribute otherwise. `book-map.css` gains one rule, placed before the media block:

```css
.bm-marker-value[data-whole="true"] {
  white-space: nowrap;
}
```

`index.ts`, `types.ts`, `package.json`, and the media block did not change.

**Tests.**

- BM-D5 `src/BookMap.whole.test.tsx`: 7 cases.
- BM-P6 `src/BookMap.whole.property.test.tsx`: 1 case, `numRuns: 100`.
- BM-D6 `src/bookMapWhole.css.test.tsx`: 3 cases.
- BM-G6 `src/bookMapWhole.guard.test.ts`: 5 cases.

`timeout -k 10 1800 npm run verify -w @sentinel/book-map` exited 0 with 53 tests (log `/projects/sandbox/.bm-build/logs/t19/verify-book-map.log`). The app tests that read the package were also run, and all passed:

- Midnight Code Hunt: MU-G1, MU-G2, MU-G3, MU-G4, MU-G9, MU-G11, MU-D1, and MU-D3, 55 cases.
- Dead Circuit Check: DU-G1, DU-G2, G04, and DU-D13, 12 cases.

**How B-8 was measured.**

- Both apps were built at HEAD (task 19's tree) with `timeout -k 10 1800 npm run build -w <app>`, exit 0. The same two apps were built from an export of commit c52ed35 in `/projects/sandbox/.bm-build/old-c52ed35/` after `npm ci`, also exit 0.
- One script per run opened both builds side by side in headless Chrome 151. The method is that of task 14: `dist` served through `route.fulfill`, a 17 px scrollbar stand-in, reduced motion, storage cleared, and all three fonts `loaded`.
- At each width it walked every Guided frame of the 19 production paths of Midnight Code Hunt (110 frames), with real clicks on both builds. It also measured the Live calculator of each of the 5 Calculator and Method cases of Dead Circuit Check, first Preset.
- Widths: 320, 390, 768, 1000, 1104, 1180, 1280, and 1920; 700 px tall below 1000, 800 at 1280, and 900 otherwise.
- That makes 920 frames: 880 for Midnight Code Hunt and 40 for Dead Circuit Check. Results: `/projects/sandbox/.bm-build/logs/t19/gate-mch.json` and `gate-dcc.json`. No request went to another host.
- Line counts come from the client rects of a `Range` over each value's text node, counting distinct `top` values more than 8 px apart.

| Gate | Result | Worst frame and number |
|---|---|---|
| G1, a value kept whole takes one line | pass, 0 failures (104 kept-whole values per Midnight Code Hunt width, 64 in Dead Circuit Check in all) | 1 line at every frame; for example "110.26" on `panel-working-space`, Index Keyword Lookup, frame 3 |
| G2, no marker past the book, no value past its marker | pass, 0 failures | Marker: its right edge is 11 px inside the book's border edge and 0 px past the book's content edge (`panel-working-space`, Index Keyword Lookup, frame 0, at every width; Dead Circuit Check box fill, Index Keyword Lookup). Value: 0 px past its marker, at most ("Part II" on `box-fill-4-square`, Table of Contents Lookup, frame 4, at 768 to 1104; "Part I" on `gfci-kitchen-countertop`, Table of Contents Lookup, frame 7, at 1180 to 1920) |
| G3, `scrollWidth - clientWidth` is 0 | pass, 0 failures | 0 at every frame |
| G4, the Strip at 1280 is at most 96 px | pass, 0 failures | 90 px at every frame |
| G5, at 1280 no value over two lines; elsewhere no value over its line count at c52ed35 | pass, 0 failures | At 1280, 2 lines: "Ch 2 Plan: circuits, protection, grounding" on `gfci-kitchen-countertop`, Table of Contents Lookup, frame 7. At the other widths, no value took more lines than at c52ed35 |

Also measured, outside G1 to G5:

- The smallest gap between two markers on one line was 8 px.
- The Strip height did not change from c52ed35 in any frame (largest change 0 px).
- No word split across lines in any frame of the new build.
- In the c52ed35 build, "210.8(A)(7)", "210.12(B)(8)", and "210.52(A)(1)" split at 768, 1000, 1104, 1180, 1280, and 1920. Task 14 measured the same splits at 1000 and wider; 768 was not measured then. They did not split at 320 or 390.
- In every frame, the mark in the DOM agreed with the rule computed again in the page.

## Checkpoint 4: after the build (task 20)

The checkpoint started with a fresh `npm ci` at the repository root, which removed `node_modules` first. It exited 0 with "added 357 packages", and `package-lock.json` was byte-equal before and after (`sha1sum -c`: OK). Then, from the repository root, the build ran one command for each workspace, one after another in one script, in the order of Build rule 7: `timeout -k 10 1800 npm run verify -w <name>`. Each output is in `/projects/sandbox/.bm-build/logs/cp4/seq-<n>-<name>.log`. See deviation 10 for the first attempt, which was not valid.

| Workspace | Log | Exit | Tests | Checkpoint 3 | Difference |
|---|---|---|---|---|---|
| `@sentinel/book-map` | `seq-1-book-map.log` | 0 | 53 passed (53) | 37 | +16 |
| `@sentinel/checked-facts-mcp` | `seq-2-checked-facts-mcp.log` | 0 | 244 passed (244) | 244 | 0 |
| `@sentinel/skeleton-core` | `seq-3-skeleton-core.log` | 0 | 130 passed (130) | 130 | 0 |
| `@sentinel/trail-rung` | `seq-4-trail-rung.log` | 0 | 53 passed (53) | 53 | 0 |
| `midnight-code-hunt` | `seq-5-midnight-code-hunt.log` | 0 | 950 passed (950) | 950 | 0 |
| `dead-circuit-check` | `seq-6-dead-circuit-check.log` | 0 | 1202 passed (1202) | 1202 | 0 |

**`@sentinel/book-map`, +16.** All 16 cases are in the 4 new files of task 19:

- `src/BookMap.whole.test.tsx` 7 (BM-D5)
- `src/BookMap.whole.property.test.tsx` 1 (BM-P6)
- `src/bookMapWhole.css.test.tsx` 3 (BM-D6)
- `src/bookMapWhole.guard.test.ts` 5 (BM-G6)

The per-file counts of the other five workspaces equal those of checkpoint 3, file by file.

The edit-list gate B-4 was run again (`python3 b4_gate.py . 1caa07d`, exit 0, log `/projects/sandbox/.bm-build/logs/t20-b4-gate.log`): 29 of 29 edits in place, 6 existing test files changed as expected, 11 of 11 frozen test files unchanged, 0 new occurrences of the banned word, `RESULT: OK`. The two-way check was run again (exit 0, log `t20-check-map.log`): 103 criteria, 77 tests, `RESULT: OK both ways`.

The checkpoint passed: all six exit 0.
