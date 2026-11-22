# Build Report: Trail Rung

Branch `trail-rung` of `EddieBax88/sentinel-skeleton`. Tasks 1 to 27 of `tasks.md`, all done. Not merged to `main`; no pull request opened.

## Commit hashes

| Task | Commit | Subject |
|---|---|---|
| 1 | `6bb1159` | install the new packages once |
| 2 | `0349e6d` | the shared package |
| 3 | `5e7b71e` | wire the package into midnight-code-hunt |
| 4 | `a50a10b` | tokens, theme, and the look of every existing screen |
| 5 | `6a3b76e` | remove the moon, bat, and cobweb art |
| 6 | `c2d5323` | fonts, THIRD_PARTY_LICENSES, and the built-output font check |
| 7 | `e44f9eb` | copy for the rung |
| 8 | `dae59c4` | the rung model function |
| 9 | `d037351` | sound: engine, provider, switch, and the Tab edits |
| 10 | `876bd72` | Timed result support: reduced motion, step labels, RungPanel, TermText suffix |
| 11 | `281958f` | the Timed result screen as a rung |
| 12 | `839279b` | Spanish layout: the wording and the pill on their own lines |
| 13 | `624b632` | documents of Tier 1: the older midnight-code-hunt requirements |
| 14 | `9bd70f8` | documents of Tier 1: the steering files |
| 15 | `f31e1d1` | documents of Tier 1: the spanish-book-terms spec |
| 16 | `b6f8ad3` | Gated Edit 10 (e): the test comment |
| 17 | `722fc79` | checkpoint of Tier 1 |
| 18 | `98f550a` | the rung on the Guided end screen |
| 19 | `00ea648` | documents of Tier 2 |
| 20 | `75ac389` | checkpoint of Tier 2 |
| 21 | `c0977a9` | the rung on the Timed drill screen |
| 22 | `d2eb816` | the rung on the Guided drill screen |
| 23 | `dfa95da` | class contract on every screen that shows a rung |
| 24 | `288363d` | documents of Tier 3 |
| 25 | `27eb54d` | the edit-list gate command |
| 26 | `26f38f9` | checkpoint of Tier 3 |
| 27 | `653156f` | the build report |
| 28 | `e879d2c` | the flaky property: check each text node on its own |
| 29 | `c37035b` | the wide layout: row threshold by contact count, wider rung, no mid-word breaks |
| 30 | `603355e` | one label for each contact on every screen |
| 31 | `1330d49` | checkpoint after the fixes |
| 32 | `c766cef`, `a487036` | update the build report |
| 33 | `7487e90` | scope the row rules by contact count |
| 34 | `7487e90` | checkpoint after the scope fix (same commit; the checkpoint ran before it) |
| 35 | `7fbf292`, `9ad51a0` | update the build report (the report landed in two commits; the first named wrong hashes for tasks 33 and 34, and the second corrected them) |
| 36 | `96081f3` | replace the hollow scope test |
| 37 | `0ba5adb` | checkpoint after the test fix |
| 38 | this commit | update the build report with fix round 3 |

The last pushed commit is the task 27 commit.

## Test counts per workspace

From `npm run test` in each workspace at the Tier 3 checkpoint:

| Workspace | Files | Tests |
|---|---|---|
| `packages/checked-facts-mcp` | 50 | 244 |
| `packages/skeleton-core` | 21 | 130 |
| `packages/trail-rung` | 6 | 49 |
| `midnight-code-hunt` | 90 | 828 |
| `dead-circuit-check` | 94 | 636 |

## BP-1

`git diff --stat 159c46f..HEAD -- dead-circuit-check packages/skeleton-core` printed nothing (empty).

`grep -rnE "from ['\"]react" packages/skeleton-core/src packages/skeleton-core/src-test-utils` printed nothing (empty).

## BP-2

`npm run verify` at the repository root passed at the end of each tier:

- End of Tier 1 (task 17): pass.
- End of Tier 2 (task 20): pass.
- End of Tier 3 (task 26): pass.
- After the three fixes (task 31): pass.
- After the scope fix (task 34): pass.

## The added size of dist

- Baseline before any change (task 1): 307,750 bytes.
- Final total after task 26: 436,409 bytes.
- Added: 128,659 bytes.
- The six font files under `dist/assets` account for 110,512 bytes of that, the figure design.md section 1 expects. The rest is the rung code, styles, and copy.

## The edit list

Appendix B of `tasks.md`: `RESULT: OK` — 93 edits in design.md section 9.2, each in exactly one task, no duplicates, no missing, no unknown ids, and every test id of section 8.1 in a task.

Appendix B with `--applied`: `RESULT: OK` — every edit's New text is present in its file.

Appendix A at task 31: `RESULT: OK both ways` (163 criteria, 47 tests).

## Appendix C (MU-D18)

Run from the checkpoints and task 25, each with `RESULT: OK`:

- Task 17 (`--through-task 17`): 240 existing test files at `159c46f`; 8 files with edits; 39 of 50 edits required so far, none missing; no file changed outside the edit list.
- Task 20 (`--through-task 20`): 45 of 50 edits required, none missing; no file changed outside the edit list.
- Task 25 (no flag): 240 existing test files; 9 files with edits; 50 test-line edits; none missing; no file changed outside the edit list.
- Task 26 (no flag): same as task 25, `RESULT: OK`.
- Task 31 (no flag): same, `RESULT: OK`.
- Task 34 (no flag): same, `RESULT: OK`.

## Anything skipped

None. Every task ran, every planned test was added, and every gate ran. The three fixes of the founder review ran as tasks 28 to 32.

## Anything that could not be checked

- The look and the sweep on a real phone and a desktop browser: this build adds no browser test tool (Open Question 8). The founder checks real widths on a phone and on a desktop.
- Real audio output: the cues are synthesized with Web Audio and exercised through a fake audio engine; no sound was heard in a real browser.
- The deployed preview: the Vercel project settings are outside the repository. The founder checks the deployed preview after the build.
- The fallback `.woff` files are in `dist` but no current-browser download path was measured (current browsers take the `.woff2` files).

## Colors

None. No color value changed because the contrast test required it. The founder's value `dead` `#5f6a7b` holds on `panel` (3.367) and on `plate` (3.152) at the required 3.0:1, and every text token reaches 4.5:1 on `night`, `panel`, and `plate` (the extended `contrast.test.ts`, MU-D9, passed).

## The font address definition

`midnight-code-hunt/scripts/check-fonts.mjs` (task 6): a font address is an `http` or `https` address inside a CSS `url(...)`, or any `http` or `https` address that ends in `.woff2`, `.woff`, `.ttf`, or `.otf`. Other addresses that a JavaScript bundle holds, such as the SVG namespace string inside React, are not font addresses. The check also fails when `dist` holds no `.woff2` file.

## Stops during the build

Two stops required the founder:

1. **Task 22, Gated Edit 19.** `SpanishTerms.shipped.test.tsx` read the state badge of the Guided contact that awaits a pick as a pick host. The founder approved Gated Edit 19 (edit E93, the selector gains `:not(.tr-badge)`) on November 21, 2026. It is recorded in `requirements.md` Conflict 19, `design.md` section 9 (93 edits, 50 test-line edits), and `tasks.md`. The new test id MU-D22 pins the DOM of that contact. After the edit, the test passes and every Appendix check is OK.
2. **Three additions beyond the design wording, all recorded here:** the `package-lock.json` diff was made additions-only after npm 11.4.2 dropped `libc` metadata from existing entries; `useRungSweep` raises each cue from the interval callback as well as from the effect, so several ticks landing in one render keep every cue; the font address definition above was chosen for `check-fonts.mjs`.

## The founder review of November 21, 2026, and its three fixes

The build was checked on a fresh clone and in a real browser at 390 px and 1280 px. Three defects were fixed as tasks 28 to 30, with the checkpoint at task 31.

- **Task 28 (the flaky property).** The property in `packages/trail-rung/src/RungView.property.test.tsx` failed at random (seed -217814281): the joined-text check removed supplied words across the join of two touching words. The view was right; the test was wrong. The property now checks each text node on its own, and the counterexample is a fixed example case. Every other property test of this spec was checked for the same pattern and none was found. **The file passed 25 runs in a row.**
- **Task 29 (the wide layout).** At 1280 px labels and picks broke in the middle of a word, and the Spanish wording and the edition pill were cut off. Founder decision of November 21, 2026 (recorded in `requirements.md` Requirement 5 and Open Question 7): the row layout depends on the contact count — 62rem for up to four contacts, 73rem for exactly five, never for six or more. `RungView` puts the contact count on the rung as `data-steps`; no script measures width. In the row layout the rung is `min(78rem, calc(100vw - 2rem))` wide and centered, each contact is at least 11rem, the light and meter cell is 12rem, and `overflow-wrap: break-word` replaced `anywhere` in both layouts. The page never scrolls sideways. TR-D3 in the package now checks these rules.
- **Task 30 (one label per contact).** On Index Keyword Lookup the pick `250.66` was labeled INDEX on the drill screens and SECTION on the result screen. The result screen's label is now used on every screen: `pendingContacts` labels each contact from its click's level, and the Guided end screen labels its path rows the same way. The new test MU-D23 checks that the label of each contact is the same on the drill screen and the result screen, and on the Guided drill screen and the Guided end screen.

## Fix round 2: the unscoped row rules (tasks 33 to 35)

The founder side found in headless Chrome at `a487036` that the third `@media (min-width: 62rem)` block of `rung.css` held the row-layout rules with no contact-count scope. They applied to every rung at 62rem and up, so a rung that stayed a column (5 contacts below 73rem, or 6 or more at any width) got row-style contacts that ran past the rung's edge and off the screen (gec-service at 1104 px; gfci-kitchen-countertop, afci-bedroom and receptacle-spacing-living-room at 1280 px).

Task 33 scopes every row rule: `.tr-rung:is([data-steps="0"], ..., [data-steps="4"])` at 62rem and `.tr-rung[data-steps="5"]` at 73rem, in two media blocks. `rung.layout.test.ts` now holds a test that inside every media block every selector starts with `.tr-rung` and holds `data-steps`. The diff of `rung.css` in `7487e90` is 104 insertions and 17 deletions (`git diff --numstat`). The founder side's 103 and 22 was `rung.css` alone in a pre-test; formatting differs. That scope test was hollow until fix round 3 (below). `requirements.md` Requirement 5 criterion 2 and `design.md` section 6 (the wide bullet, the DOM-order bullet, and the TR-D3 row) record the scope. Task 34: `npm run verify` at the repository root passed; Appendix A, B, and C printed `RESULT: OK`.

## Fix round 3: the hollow scope test (tasks 36 to 38)

The founder side found on a fresh clone of `9ad51a0` that the test "scopes every selector of every media block to a rung with a contact count" in `packages/trail-rung/src/rung.layout.test.ts` passed in the full file but checked no selector inside a media block. With `.tr-step { padding: 0; }` placed inside the 62rem block, the file still passed. Run alone (`vitest -t "scopes every"`), it failed on the 73rem block. The stylesheet was right. `rung.css` is unchanged from `9ad51a0`: `git diff 9ad51a0 -- packages/trail-rung/src/rung.css` is empty.

Three causes:

1. `MEDIA` is a shared /g regex, and `rulesOutsideMedia()` calls `MEDIA.exec`, which leaves `lastIndex` after the 62rem match, so the test's `matchAll(MEDIA)` found only the 73rem block.
2. `MEDIA` stops before the block's "{", so the scan treated each media block as one rule and skipped its selectors.
3. Once those were fixed, splitting on every comma broke the `:is(a, b)` selectors.

Task 36 (`96081f3`) replaces that one test. It uses a fresh pattern that includes the opening brace, checks that the two blocks are 62rem and 73rem, scans the rules inside each block, splits selectors on commas outside parentheses only, and requires that more than 20 selectors were checked. `git diff --numstat` on `rung.layout.test.ts` is 22 insertions and 17 deletions. Nothing else in the file changed, and the trail-rung package passes 49 of 49.

Proof, with `rung.css` restored by `git checkout` after each planted step:

- (a) The file passes, and the test passes alone with `-t "scopes every"`.
- (b) `.tr-step { padding: 0; }` as the first rule inside the 62rem block: the test fails and names `.tr-step`.
- (c) `.tr-rung[data-steps="5"] .tr-step, .tr-end { padding: 0; }` as the first rule inside the 73rem block: the test fails and names `.tr-end`.

Task 37 (`0ba5adb`): `npm run verify` at the repository root exited 0. Tests: checked-facts-mcp 244, skeleton-core 130, trail-rung 49, midnight-code-hunt 828, dead-circuit-check 636. Appendix A, B, and C each printed `RESULT: OK`.
