# Requirements Document

## Introduction

Book Map adds one small schematic picture to both apps. Most people who will judge the apps have never opened a code book. The rung (the shared view in `packages/trail-rung`) shows that a lookup is a circuit. The Book Map shows where in the book each contact is: a flat picture of one closed book with a row of markers. As each lookup contact on the rung closes, the matching marker lights. The same new shared package, `packages/book-map` (workspace name `@sentinel/book-map`), draws it in both apps. The first screen of each app also says what the app is and gives one obvious thing to do.

This document holds requirements only. It has no design, no task list, and no code. It adds no calculator rule, no grading rule, and no drill content. The picture adds no rule and no state of its own: every marker is computed from the rung that is on the same screen, in the same frame.

The founder's decisions of November 24, 2026 (D1 to D11) are recorded word for word in "Founder Decisions Recorded". Every on-screen string below is given as the founder wrote it. This document adds no wording of its own to any on-screen string. Where a decision cannot be built without changing an existing requirement, steering rule, or test, the case is listed under Conflicts with a numbered Gated Edit. No Gated Edit is carried out by this spec; each stays a build task. The founder decided every Gated Edit, answered every Open Question, and gave two design notes on November 24, 2026; they are recorded under "Founder Decisions of November 24, 2026, on the requirements", as "Amended Nov 24, 2026:" lines under the decisions they change, under Conflicts, and under Open Questions, and are applied in the criteria.

**Tiers.** The requirements are grouped so that later phases can order the work by tier.

| Tier | Requirements | What it holds |
|---|---|---|
| Tier 1 | 1 to 5 | The package (A), the marker model in each app (B), placement, shape, room, and access (C), first screens and narrow screens (D), and copy (E) |
| Tier 2 | 6 and 7 | The meter reading on one line (F) and the page icons (G) |
| Tests | 8 to 10 | Property tests, rendered tests, and guard tests (H) |

Each requirement names the item of the founder's brief it covers (A to H) and the decisions it carries out.

**Data.** This spec assumes nothing about how many drills, calculators, presets, trail steps, or readings the shipped data holds. Every test reads counts, labels, and readings from the shipped data or from fixtures at run time. The one exception is the drill id "box-fill-4-square" of D6, which is the founder's own pick. This document contains no Spanish and no code-book text.

**How this document was checked.** The files named in the brief were opened and read: every file of `.kiro/steering/`; `packages/trail-rung/` (`package.json`, `tsconfig.json`, `vitest.config.ts`, `scripts/check-boundary.mjs`, every non-test file of `src/`, and the tests that read `rung.css`, `RungView`, and the boundary scan); the source files of both apps that the brief names; and the content, guard, and screen tests that assert on the first screen, page order, the rung band, widths, copy rules, color tokens, fonts, or outside requests. Of the very large spec files (`trail-rung`, `instrument-panel`, `midnight-code-hunt`, `dead-circuit-check`, `spanish-book-terms`), the founder decisions, glossaries, the requirements this spec touches, the conflicts, the open questions, and the build report sections on browser measurement were read; the design, tasks, and proofs files were searched, not read line by line. Four experiments were made in a scratch copy of the repository outside the repository folder (deleted afterward): (1) the D1 strings and the picker button were added to Midnight Code Hunt and its whole suite was run; (2) the D1 sentence and a plain marker strip were added to Dead Circuit Check and its whole suite was run; (3) a marker strip with Spanish wording was added to the Guided screen and the Midnight Code Hunt suite was run; (4) a page icon was added in two forms and the content tests, the build, and the three `check:` scripts of each app were run. The results are in Conflicts and in "Checked, no clash". No file of the repository other than the files of this folder changed.

**Confirmed from the code (D3).** Each app's `ui/RungPanel.tsx` already makes the one frame the rung draws and hands it to `RungView`: Midnight Code Hunt calls `useRungSweep` for the modes "result" and "end" and `staticFrame` for the mode "pending" (the only mode the Guided screen uses); Dead Circuit Check calls `useRungSweep` inside `SweptRung` and `staticFrame` for a null sweep. `RungView` draws `frame.drawn[i] ?? step.state` for contact i. So the marker list can be computed from that same frame in the host, with no second timer, no second sweep, and no change to `packages/trail-rung` for the sync.

**Out of scope.** Every table value, rule value, trail, hint, citation, and why sentence; the calculators' math; drill content; method names and order; the footer; Spanish Book Terms content; `packages/skeleton-core`; `packages/checked-facts-mcp`; sound; and any screen not named in D5 to D7. No Spanish and no code-book text is written here.

## Founder Decisions Recorded

Edward Baxter, Sentinel Learning Inc., November 24, 2026. Written in as given.

**D1. On-screen words**, stored exactly as written here:

- Label of the picture: "Book map" (a label).
- One sentence shown with it: "Each marker lights when you find that place in the book." (prose).
- Midnight Code Hunt, Drill_Picker: the sentence "You need a printed or digital copy of the 2026 NEC to use these drills." is replaced by "Guided needs no book. Timed is practice with your own book." (prose, two sentences, one string).
- Midnight Code Hunt, Drill_Picker: one primary button labeled "Try a Guided drill" (a label).
- Dead Circuit Check, under the app name: "Work a code calculation and see where its rule lives in the book." (prose).
- The existing rule stays in force: no file in either app or in the new package names a tab, a tab color, or a tab maker. The pieces of the picture are called "markers" in every string, comment, class name, file name, and test title. Do not write the banned word in any file outside .kiro/specs/book-map/. (Checked Nov 24: a spec file that quotes the rule passes the commit gate, and "marker" passes both apps' content tests.)
- Check each string above against test/support/bannedTerms.ts and the reading-level test of the app it goes in. If one conflicts with a copy rule, do not stop: record it in Conflicts with the exact rule and file.

Amended Nov 24, 2026: the key `PROSE.pickerNecNote` keeps its name and holds the new Drill_Picker sentence (Gated Edit 1, answer 11). The Dead Circuit Check sentence shows under the app name on every screen of Dead_Circuit_Check (answer 9).

**D2. The shared package.** A new workspace package packages/book-map, built the same way as packages/trail-rung (same boundary rule, same kind of checks, React as a peer, no new runtime dependency). It knows nothing about code books: it holds no level name, no method name, no number, and no word from any Data_Set. The host gives it an ordered list of markers, each with a key, a label, an optional value, and whether it is lit, plus the label of the picture. The same package must draw a list of any length from 0 to 8 markers with any labels.

Amended Nov 24, 2026: the package draws a list of any length; a test fails if any shipped lookup list is longer than 8 when the test runs (answer 2). The package scan bans the level names, the Method names, the calculator names, the app names, and the existing forbidden words, each list read at test time from the apps' own label and copy sources and from test/support/bannedTerms.ts, not typed into the test; there is no scan of every Data_Set word and no allow-list. "No number" means no code-book number and no table value; drawing coordinates and sizes are fine (answer 3). The host passes the sentence in, and the package draws it inside the Strip; the package holds no on-screen word of its own (answer 5).

**D3. What the picture shows.** One marker for each lookup contact of the rung on the same screen, in the same order, with the same label and the same pick value the rung contact shows. A check contact (Dead Circuit Check's "Fill check", "Conductor check", "Breaker check") is not a place in the book and gets no marker. A marker is lit if and only if its rung contact is drawn Closed in the frame the rung is showing at that moment, so the picture and the rung move together during a sweep, and both show the final state at once when reduced motion is on. The picture adds no rule and no state of its own. How they stay in step (read in the code Nov 24; confirm it): each app's ui/RungPanel.tsx already calls useRungSweep and hands the resulting frame to RungView, and the frame's drawn list holds what is drawn for each step. The marker list is computed from that same frame in the host. No second timer, no second sweep, and no change to packages/trail-rung is needed for this.

Amended Nov 24, 2026: a Marker's value is the English text of the pick its contact shows. The Spanish wording stays on the rung and is not shown on a Marker. No assertion of the Spanish Book Terms tests changes (answer 1; Gated Edit 10 is not approved and not needed).

**D4. Look.** A flat schematic of one closed book with its markers, in the same instrument-panel style as the rung, drawn with SVG and CSS only. It uses the existing --rung-* color tokens and the bundled fonts, in both themes. A lit marker uses the live color and also changes shape or weight, so color is never the only signal. No cover art, no logo, no publisher name, no edition name, no trademark, and no code-book text: only the host's labels and values and plain lines. No image file in the package, no new font, no request to another host, no 3D effect. (The page icon in D10 is the one image this spec adds, and it is outside the package.)

**D5. Where it goes.** (a) Midnight Code Hunt, the Guided screen: the Book Map sits with the rung. Each right pick closes a contact and lights its marker in the same moment. (b) Dead Circuit Check, the Live calculator: the Book Map sits in the rung band with the rung. Changing the Method changes the markers, because the trail changes. Other screens that show a rung are not changed by this spec. (c) Shape and room. The rung's row layout is keyed on the viewport (rung.css: media rules at 62rem and 73rem; the row rung is min(78rem, 100vw - 2rem) wide), so nothing may sit beside the rung. The Book Map is one horizontal strip stacked directly above or below the rung, as wide as the rung, and no taller than 96 CSS pixels at 1280 wide. It takes no width from the rung and does not change the rung's own size at any width. Check this with the longest contact count in the shipped data, read at test time, at 1104, 1180, and 1280 CSS pixels.

Amended Nov 24, 2026: the Strip sits below the rung, in both apps, so the rung does not move (answer 14). The Strip is the picture, its label, and its sentence together; the 96 CSS pixel ceiling is checked at 1280 wide; the rule that the Strip takes no width from the rung and does not change the rung's own size is checked at 1104, 1180, and 1280 (answer 4). The label "Book map" and the sentence sit on one compact top row of the Strip, so the picture of the book has room inside the 96 CSS pixels (note N1).

**D6. First screen, Midnight Code Hunt, at 1280 by 800 CSS pixels.** Drill_Picker order from the top: the heading; the existing sentence "Drills that help you find answers in your own code book in less time."; the new sentence from D1; the button "Try a Guided drill"; then the Spanish Book Terms switch with its existing sentences, word for word; then the drill list. The Drill_Picker itself shows no Book Map and no rung: they are one click away, on the Guided screen. The button opens the drill with id "box-fill-4-square" in Guided with Index Keyword Lookup selected, the same as choosing Guided on that drill's card. If that drill is not in the build's drill list, the button is not shown. That id is a founder pick and the one data value this spec names; the rule under Tests about not assuming today's data does not apply to it. On the Guided screen for that drill at its first step, at 1280 by 800, the question, the choices for the current step, the whole Book Map, and the whole rung are in view without scrolling. (Measured on the live app Nov 24: the rung spans 412 to 578 px from the top and the page is 800 px tall, so there is room.)

**D7. First screen, Dead Circuit Check, at 1280 by 800 CSS pixels,** first preset of the first calculator loaded: the app name, the new sentence from D1, the choice controls (Theme, Mode, Calculator, the preset buttons, and Method), the whole Book Map, and the whole rung band with its meter are in view without scrolling. The input grid, the Diagram, and the result list may be below the first screen. (Measured on the live app Nov 24: the rung spans 494 to 684 px from the top at 1280 by 800, which leaves 116 px.) The spacing of the control rows above the band may be tightened to do this. No control loses its visible label, its accessible name, or its 44 by 44 CSS pixel target.

Amended Nov 24, 2026: the instrument-panel number at 390 CSS pixels wide stays 900. If the build measures 900 or more there, the measured value is recorded and nothing is adjusted (answer 10).

**D8. Narrow screens.** No special phone layout is designed in this spec. From 320 to 1920 CSS pixels wide the new pieces stack in reading order with no sideways scroll, no overflow, and no squeezed text, and every existing width, band, readout, and placement rule still holds. The first-screen targets in D6 and D7 apply at 1280 by 800 only.

**D9. Meter reading.** In both apps, at every width where the rung uses its row layout, the meter reading and its unit stay on one line for every reading the shipped Data_Sets and drills can produce (today "29.25 cu in." wraps after "CU" in Dead Circuit Check: the meter box is 94 px tall at 1180 and 1280 wide). Read the readings at test time; do not list them in the spec.

Amended Nov 24, 2026: Gated Edit 4 is approved, in the founder's words: "go ahead and change that one line in packages/trail-rung to fix the wrapped meter ... just keep the meter number readable and non-wrapping". This replaces, for the meter only, the Nov 22 agreement that packages/trail-rung would not change. The change is inside the .tr-meter rules of packages/trail-rung/src/rung.css only, as small as it can be, with no markup change. The reading and its unit stay on one line, with the state word on the line under it as today. The number is never smaller than 1rem. Measured by the founder side in Chrome on the live app on Nov 24, 2026, with only the first-line font size overridden, at 1180 and 1280 wide: at 1.125rem "29.25 CU IN." is on one line but "0.1197 SQ IN." still wraps; at 1.0625rem and at 1rem both are on one line. So 1.125rem does not pass. Design picks the largest size that keeps every shipped reading on one line in every Row_Layout case, and may also change the letter spacing of that first line if that allows a larger number. If no size of 1rem or more does it, nothing is changed for this and the case is listed under Blocked (answer 6).

**D10. Page icon.** Each app ships its own small page icon, an original plain SVG mark in the app's own colors, so the browser's icon request is answered by the app (today each app has no icon and the browser's request for one fails). It may be one file in the app's own public folder or an inline data address in index.html; design picks the one that passes that app's outside-request tests and content scan unchanged. It is the one image this spec adds. On first load of each first screen there is no failed request.

Amended Nov 24, 2026: the page icon is the file form (Gated Edit 6; its part (b), the inline form, is not chosen). Both apps use the same mark, each file in its own app's colors (answer 13). The icon is bold enough to stay crisp at 16 by 16 CSS pixels: one simple shape, no text, no thin lines (note N2).

**D11. Access.** Exactly one polite live region stays in each app; the Book Map is not one. Every lit marker state is also in words, either in the picture or through the rung's own ordered list, with nothing announced twice. Keyboard focus order equals reading order. The Book Map takes no focus.

Amended Nov 24, 2026: the Shell's polite region stays in each app. This spec adds no live region and changes the count of none (answer 8).

## Founder Decisions of November 24, 2026, on the requirements

Edward Baxter, Sentinel Learning Inc., November 24, 2026. Written in as given.

**Gated Edits.**

- Approved as written: 1, 3, 5, 6, 7, 8, and 9. For 1, the key `PROSE.pickerNecNote` keeps its name. For 6, the page icon is the file form; part (b), the inline form, is not chosen.
- Gated Edit 2 is approved with one change: in part (c) the list of this spec's Gated Edits becomes "1, 2, 5, 6, and 9". If the build has to give the id "box-fill-4-square" to a shared fixture list (part (e)), that is a new numbered edit: it is not carried out; it is reported.
- Gated Edit 4 is approved. The founder's words: "go ahead and change that one line in packages/trail-rung to fix the wrapped meter ... just keep the meter number readable and non-wrapping". This replaces, for the meter only, the Nov 22 agreement that the package would not change. The limits are in answer 6.
- Gated Edit 10 is not approved and not needed (answer 1).

**Design notes.**

- N1. The label "Book map" and the sentence sit on one compact top row of the Strip, so the picture of the book has room inside the 96 CSS pixels.
- N2. The page icon is bold enough to stay crisp at 16 by 16 CSS pixels: one simple shape, no text, no thin lines.

**Other answers that shape the build.** Committed tests check the class and stylesheet contract and add no test dependency; every number in pixels is a real-browser measurement recorded in the build report (answer 7). The build runs one `npm install` in its first task, then `npm ci` (answer 12). The answers are listed in full under Open Questions.

**N3. Design answers, Nov 24, 2026.** Edward Baxter answered the three questions of the design (commit 35187a1) and gave four founder-side notes.

Answers:

1. Yes. The marker values are 0.875rem.
2. Yes. One rule. The meter number is 1rem with a first-line letter spacing of 0 in both apps and both layouts. No scoped rule is added.
3. Yes, with limits. The build may use the two spare tightenings of design section 5.3 only when a real-browser measurement shows the bottom edge of the Dead Circuit Check first screen over 800 CSS pixels at 1280 by 800. It uses them in the order written there (the Shell header first, then the mode area) and only as many as it needs. It records the measured number before and after, and which one it used. If the edge is still over 800 after both, it records the number and changes nothing more. With no real browser, neither is used.

Founder-side notes:

- M1. The meter. The founder side measured in a real browser on November 24, 2026 (the live Dead Circuit Check, 1280 CSS pixels wide, a 15-character reading in the meter): at 1.0625rem with letter spacing 0 the reading takes two lines; at 1rem with today's letter spacing it takes two lines; at 1rem with letter spacing 0 it takes one line, 144 CSS pixels wide. This agrees with design section 7.2. Add it to section 7.2 as a founder-side measurement.
- M2. The test counts. On main at commit 806b942 the founder side counts 244, 130, 49, 828, and 1079 tests (checked-facts-mcp, skeleton-core, trail-rung, midnight-code-hunt, dead-circuit-check). Design section 10.4 says 829 and 1081 "before". The outside copy is gone, so do not guess why. Add one line to section 10.4 that says the two "before" numbers differ from the founder side's and are not confirmed. Change no other number there. The build report settles it (rule 7 of N4).
- M3. Previews. Vercel does not deploy a preview for a commit authored by Kiro Agent. In design section 13, step 12, replace the check of the deployed previews with: the founder side checks the built dist of both apps in a real browser. No task waits for a preview.
- M4. Helper scripts. The design's tools folder is deleted. Rule 12 of N4 says how the build gets its helper scripts.

**N4. Rules for tasks.md.** These sixteen rules govern `tasks.md`, word for word.

1. A builder who reads only tasks.md, design.md, and requirements.md can finish the build. Nothing may point to this chat.
2. Follow the build order of design section 13: Tier 1, Tier 2, then the end. Each task names its files, the criteria it covers, and the tests it adds or edits.
3. Every edit of design section 10.3 (B01 to B29) appears in exactly one task. Give the count at the end of the file and say how you checked it.
4. Every test of design section 11 (each row of 11.1, 11.2, 11.3, and 11.4) appears in exactly one task. Give that count at the end of the file too.
5. Task 1 holds the one npm install of the build, with the lock file diff checked as design section 2 says. If the install fails, stop and report.
6. One commit for each task, with the message "book-map: task N, " followed by a few words. Push at each checkpoint and at the end.
7. Each tier ends with a checkpoint task, and the build ends with one. A checkpoint is: a fresh npm ci at the repository root; then the verify of each workspace as its own command, in this order: @sentinel/book-map, @sentinel/checked-facts-mcp, @sentinel/skeleton-core, @sentinel/trail-rung, midnight-code-hunt, dead-circuit-check. Each command is "npm run verify -w <name>" run from the repository root under "timeout -k 10 1800", with its output sent to a log file outside the repository folder, and its exit code and test count read from that run and recorded. All six must exit 0. This is check B-7. A pass is never written from memory. If a command is cut off or gives no exit code, run that one workspace again once; if that happens again, stop and report. The record explains every difference from the founder side's counts on main (244, 130, 49, 828, 1079) by naming the new test files and cases. If a checkpoint fails, stop and report. Do not start the next tier.
8. A guard test counts only after it has been shown to fail: for each guard of design section 11.3, the task that adds it also runs its Planted_Case on the real file, records the failing output, restores the file, and shows git status clean.
9. No test and no task may hold a count of the shipped data as a literal. Counts are read at run time.
10. No optional task. No task marked with an asterisk. Every task is required.
11. When a test, a rule, or a requirement rejects something, do not work around it and do not delete or weaken a requirement or a test. Do not change a file under packages/skeleton-core or packages/checked-facts-mcp. Under packages/trail-rung change only the two declarations of design section 7.1 in src/rung.css and add the new test file src/meter.layout.test.ts. Stop, commit nothing more, and report which task and which rule.
12. Helper scripts (the Appendix A check, the edit-list gate of B-4, and any probe) live outside the repository folder and are never added to the repository. Each task that needs one recreates it from design.md if it is missing: Appendix A for the two-way check, sections 10.1 and 10.3 for the edit list. No task may assume that a file outside the repository survives from an earlier task.
13. Add no on-screen wording that requirements.md does not give, and no code-book text. No added line outside .kiro/specs/book-map/ holds the banned word of D1.
14. The last task writes .kiro/specs/book-map/build-report.md: every task's commit hash; the record of each checkpoint; checks B-1 to B-7; the edit-list gate B-4 printing RESULT: OK; the two git diff --stat outputs of design section 13, step 11; each guard's real-file proof. If no real browser can start in the build session, write that plainly under B-1, B-2, B-3, and B-5 and record no measured number there: an estimate is never written as a measurement. The founder side then measures in a real browser.
15. The build delivers on the branch book-map only. No merge to main and no pull request. Tasks are checked off in tasks.md as they finish.
16. Tasks run one at a time, in the order written. Write each task so that it depends on the task before it, and say in the Build rules that no two tasks run at the same time.

## Founder Decisions of November 26, 2026, after the build

**N5. Founder decisions after the build, Nov 26, 2026.** Edward Baxter answered the two findings under "Open for the founder" in `build-report.md` (commit c52ed35) with "yes on both".

1. **Decision 1, for the first finding** (Requirement 4 criterion 11: a Marker value split across lines at a parenthesis). It is fixed inside `packages/book-map`. The rule: a Marker value that has no whitespace character, or that is 10 characters long or shorter, is never broken across lines. A value that is 11 characters or longer and has whitespace may still wrap, at its whitespace only, onto at most two lines, as before. The view decides this from the value string alone, by its length and whether it has whitespace. The package holds no list of values, no section number, no drill name, no calculator name, and no app name. The rule is not widened: keeping every value on one line was tried on the founder side and failed, because the Markers of the receptacle-spacing drill ran 56 CSS pixels past the book.
2. **Decision 2, for the second finding** (Requirement 4 criterion 10: two Dead Circuit Check cases past 800 CSS pixels). It is accepted as measured, and no code changes for it. With Table of Contents Lookup, box fill and the motor branch circuit draw the column rung of the instrument-panel spec. Their measured band bottoms at 1280 by 800, 1432 and 1545 CSS pixels (`build-report.md`, task 14), stay on record. The 800 CSS pixel number keeps applying to the three cases of instrument-panel Requirement 6 criterion 11.

Founder-side lead, to be measured again by the build and not copied: on the built Midnight Code Hunt `dist` in headless Chrome, with a trial of the rule of Decision 1 injected in the page, the last Guided frame of the three drills with seven Markers under Table of Contents Lookup showed a Strip 736 CSS pixels wide and 90 tall at 768, 1000, and 1280 wide, no value under the rule split, no Marker past the book, no value past its Marker, at least 8 CSS pixels between Markers, and no sideways scroll. Without the rule, "Part I" and "Part III" also split.

## Glossary

- **Midnight_Code_Hunt**: App 1, the static app in `midnight-code-hunt/`.
- **Dead_Circuit_Check**: App 2, the static app in `dead-circuit-check/`.
- **Host_App**: Either app. It supplies every word, every color token, and every font token to a shared package.
- **Shared_Rung**: The workspace package `packages/trail-rung` (`@sentinel/trail-rung`).
- **Shared_View**: The `RungView` component of the Shared_Rung. **Shared_Sweep**: `useRungSweep`, `sweepFrame`, `staticFrame`, `sweepLastTick`, and `SWEEP_TICK_MS` of the Shared_Rung.
- **Frame**: The `SweepFrame` value the Shared_View draws. Its `drawn` list holds the state drawn for each contact at that moment.
- **Drawn_State**: The state a contact is drawn in: `frame.drawn[i]` when the Frame holds a value at position i, and the contact's own state otherwise (the rule `RungView.tsx` uses).
- **Book_Map_Package**: The new workspace package `packages/book-map` (`@sentinel/book-map`). **Book_Map**: The picture it draws, together with its label and its one sentence. **Strip**: The Book_Map as laid out on a screen: the picture, its label, and its sentence together, as one horizontal block directly below the rung. The label and the sentence sit on one compact top row (note N1).
- **Marker**: One piece of the picture, drawn for one lookup contact: a key, a label, an optional value (the English text of the pick its contact shows), and a lit flag. The word "marker" is the only word used for it in every string, comment, class name, file name, and test title.
- **Lit, Unlit**: A Marker is Lit if and only if its contact's Drawn_State is "closed". Otherwise it is Unlit.
- **Lookup_Contact**: A rung contact that stands for a place in the book: every contact in Midnight_Code_Hunt, and each trail contact (kind "trail") in Dead_Circuit_Check. **Check_Contact**: A rung contact of Dead_Circuit_Check with kind "check": "Fill check", "Conductor check", "Breaker check". A Check_Contact is not a place in the book.
- **Marker_Model_Function**: The pure function of Requirement 2, one in each app, from the rung's ordered contacts and the Frame to the ordered list of Markers.
- **Contact_Count**: The number of contacts on one rung (it sets `data-steps`). **Row_Layout, Column_Layout**: The two layouts of the Shared_View (62rem for 0 to 4 contacts, 73rem for exactly 5, never for 6 or more).
- **Rung_Band**: The full-width part of the Live calculator page that holds the Trail_Panel's rung (`data-band="rung"`).
- **Drill_Picker, Guided_Screen, Live_Calculator, Method, Preset, Readout, Data_Set**: As defined in the `midnight-code-hunt`, `dead-circuit-check`, and `instrument-panel` specs.
- **Try_Button**: The button "Try a Guided drill" of D6. **Try_Drill**: The drill with id "box-fill-4-square".
- **Meter, Reading**: The `.tr-meter` element of the rung and its first line (the reading with its unit). **State_Word**: The words after the line break in the Meter.
- **Rung_Tokens**: The eleven `--rung-*` names the `rung.css` stylesheet reads (`--rung-live`, `--rung-fault`, `--rung-dead`, `--rung-dead-text`, `--rung-plate`, `--rung-hairline`, `--rung-ink`, `--rung-muted`, `--rung-night`, `--rung-font-label`, `--rung-font-number`).
- **First_Screen_Box**: A viewport of 1280 by 800 CSS pixels.
- **Page_Icon**: The one SVG image file each app ships (Requirement 7). Both apps use the same mark, each in its own app's colors.
- **Banned_Word_Rule**: The rule named "tab word (16.5)" in `test/support/bannedTerms.ts` of each app, and Requirement 16 criterion 5 of the `midnight-code-hunt` spec.
- **Guard_Test**: A test that scans files or styles for a rule. Every Guard_Test is paired with a Planted_Case. **Planted_Case**: A deliberately bad input (a text, a temporary folder, or a one-line change to a real file) on which a Guard_Test must fail, naming the offender.
- **Gated Edit**: A numbered edit to an existing requirement, steering file, or test that waits for the founder's approval. Listed under Conflicts.

## Requirements

The requirements are numbered 1 to 10 and grouped by tier.

## Tier 1

### Requirement 1: The Book Map Package (brief item A, decisions D2 and D4)

**User Story:** As a developer, I want one shared Book Map view that knows nothing about code books, so that both apps draw the same picture and a host can give it any list of markers.

#### Acceptance Criteria

1. THE Book_Map_Package SHALL live in `packages/book-map`, SHALL have the workspace name `@sentinel/book-map` and the version `0.1.0`, SHALL be `private` with `"type": "module"`, and SHALL export its public API from `./src/index.ts` through an `exports` entry for ".", as `packages/trail-rung/package.json` does. THE root `workspaces` glob `packages/*` SHALL pick it up with no change to the root `package.json`.
2. THE Book_Map_Package SHALL declare `react` only as a peer dependency, at the version the Shared_Rung pins (`19.3.1`), SHALL declare no `dependencies`, and SHALL declare its test and type packages in `devDependencies` at the same pinned versions the Shared_Rung uses. IT SHALL add no package that the Shared_Rung does not already use.
3. THE Book_Map_Package SHALL have the same kind of checks as the Shared_Rung: a `typecheck`, a `check:boundary`, a `test`, and a `verify` script that runs the three; a `tsconfig.json`; a `vitest.config.ts` with jsdom and a setup file; and a `scripts/check-boundary.mjs` with its own test file. THE root command `npm run verify` SHALL run the package's `verify`.
4. THE boundary scan of the Book_Map_Package SHALL apply every rule the scan of the Shared_Rung applies to its `src` folder (comments included): no color literal (hex, `rgb`, `hsl`, `hwb`, `lab`, `lch`, `oklab`, `oklch`, `color(`), no `var(--rung-*, fallback)`, no font name literal, no `font-family` that is not a single `var(--rung-*)`, no network word (`fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`), no browser storage word, no import except `react`, `react/*`, and files inside the package, and no exported name that holds a forbidden word (`chapter`, `article`, `drill`, `nec`, `midnight`, `spanish`, `dead circuit`). THE scan SHALL name each offending file and rule.
5. THE Book_Map_Package SHALL import nothing from either app, from `packages/skeleton-core`, or from the Shared_Rung. IT SHALL know nothing of the rung: its inputs SHALL hold no frame, no tick, no contact state, and no Data_Set.
6. THE Book_Map_Package SHALL know nothing about code books. ITS source, comments included, SHALL hold no level name, no Method name, no calculator name, no app name, and no existing forbidden word, each list read at test time by Guard G-A from the apps' own label and copy sources and from `test/support/bannedTerms.ts`, not typed into the test. IT SHALL hold no code-book number and no table value; drawing coordinates and sizes are not code-book numbers. THERE SHALL be no scan of every Data_Set word and no allow-list.
7. THE Book_Map_Package SHALL take, from the host: the label of the picture; the one sentence shown with it, which the package draws inside the Strip; and an ordered list of Markers, each with a key, a label, an optional value (plain text), and a lit flag. IT SHALL hold no on-screen word and no accessible-name word of its own. IT SHALL draw a list of any length, with any labels, in the order given, one Marker for each entry.
8. FOR a list of 0 Markers, THE Book_Map_Package SHALL draw the book, the label, and the sentence with no error and no empty element that looks like a Marker. A list of more than 8 Markers SHALL draw with no error. THE shipped data SHALL be read at test time, and a test SHALL fail if any lookup list that the shipped data of either app produces is longer than 8 Markers when the test runs.
9. THE Book_Map_Package SHALL draw a flat schematic of one closed book and a row of its Markers, in the same instrument-panel style as the rung, with inline SVG and CSS only. IT SHALL hold no image file, no `<img>`, no `<image>`, no raster or data address, no font file, no `@font-face`, no `url(...)` that leaves the document, and no request to another host. IT SHALL draw no cover art, no logo, no publisher name, no edition name, no trademark, and no code-book text. EVERY text it shows SHALL come from the host.
10. THE Book_Map_Package SHALL use no 3D effect: no `perspective`, no 3D transform function (`rotateX`, `rotateY`, `rotateZ`, `rotate3d`, `translateZ`, `translate3d`, `scale3d`, `matrix3d`), no `transform-style: preserve-3d`, no `box-shadow`, no `text-shadow`, no `drop-shadow`, and no `filter` or `backdrop-filter`.
11. THE Book_Map_Package SHALL read every color and every font from the Rung_Tokens that the host sets, with no new token name. WHEN the host changes the token values while the page is open (as Dead_Circuit_Check does between its dark and light themes), THE Book_Map SHALL show the new values with no change to its markup and no remount.
12. A Lit Marker SHALL use the live color token and SHALL also differ from an Unlit Marker in at least one shape or one stroke weight, so that color is never the only signal. THE difference SHALL be visible in the markup or in the package stylesheet, so that a test can read it at run time without a browser.
13. THE Book_Map_Package SHALL use no animation and no transition (no `@keyframes`, no `animation`, no `transition`). THEREFORE a Marker lights in the same render in which its lit flag changes, and Reduced_Motion needs no special case inside the package.
14. THE Book_Map_Package SHALL add no heading, no button, no link, no other control, no focusable element, no `tabindex`, no live region (`role="status"`, `role="alert"`, `role="log"`, `aria-live`, `aria-atomic`), and no element with a `role` of its own. IT SHALL NOT take keyboard focus.
15. THE Book_Map_Package SHALL read no viewport width with a script (no `innerWidth`, `ResizeObserver`, `clientWidth`, `offsetWidth`, `getBoundingClientRect`, or `matchMedia` with a width query). ITS layout rules SHALL be keyed on the viewport in the stylesheet, as Requirement 3 states.
16. THE Book_Map_Package SHALL select no class that starts with `tr-` and SHALL set no style on any element it does not draw.
17. THE Book_Map SHALL draw each Marker's label and optional value so that a long label or value wraps inside its Marker without breaking in the middle of a word (`overflow-wrap: break-word`, never `anywhere`), and so that no label, value, or Marker leaves the Strip's box or causes sideways scroll at any width from 320 to 1920 CSS pixels.
18. THE label and the sentence SHALL sit on one compact top row of the Strip, above the picture of the book (note N1), so that the picture has room inside the ceiling of Requirement 3 criterion 6. AT a width where they do not fit on one line, the row MAY wrap.

### Requirement 2: The Marker Model in Each App (brief item B, decision D3)

**User Story:** As a learner, I want each marker to light exactly when its contact on the rung closes, so that the picture and the rung tell one story.

#### Acceptance Criteria

1. EACH app SHALL have one Marker_Model_Function in its `src/logic/` folder (next to `rung.ts` in Midnight_Code_Hunt and next to `rungModel.ts` in Dead_Circuit_Check). IT SHALL be a pure, deterministic function from the rung's ordered contacts and the Frame to an ordered list of Markers. IT SHALL import no React and no module that reads a clock or a store, SHALL use no `Date`, `Math.random`, storage, `document`, `window`, `performance`, `setTimeout`, or `setInterval`, SHALL NOT modify its input, and SHALL hold no on-screen word.
2. THE function SHALL return one Marker for each Lookup_Contact, in the order of the rung, and none for a Check_Contact. EACH Marker SHALL carry the key of its contact, the label of its contact, as its value the English text of the pick its contact shows, and its lit flag. WHEN the contact has no pick (the contact that awaits a pick on the Guided_Screen), the Marker SHALL have no value.
3. THE label of a Marker SHALL be the label the rung contact shows. THE value of a Marker SHALL be the English text of the pick its contact shows. WHEN Spanish Book Terms is on, THE Spanish wording and its edition label SHALL stay on the rung and SHALL NOT be shown on a Marker: the Book_Map SHALL hold no element with a `lang` attribute and no edition label, and it SHALL be the same with the feature on and off. NO assertion of the Spanish Book Terms tests SHALL change for this spec (answer 1).
4. A Marker SHALL be Lit if and only if its contact's Drawn_State is "closed". THE Drawn_State of the contact at position i of the whole rung (the Lookup_Contacts and the Check_Contacts together) SHALL be `frame.drawn[i]` when the Frame holds a value there, and the contact's own state otherwise, as `RungView` draws it. A contact in the state "open", "fault", or "unpowered" SHALL give an Unlit Marker.
5. THE Frame SHALL be the one the rung is drawing at that moment. EACH rung SHALL call the Shared_Sweep once, and the Markers SHALL be computed from the Frame that call returns. THE Book_Map and the code that builds its Markers SHALL start no timer, interval, or animation frame, SHALL call `useRungSweep` no second time for the same rung, and SHALL need no change to `packages/trail-rung`.
6. DURING a sweep, THE lit Markers SHALL equal the contacts the rung draws Closed at every tick, from tick 0 to the last tick, so that the picture and the rung move together. WHEN Reduced_Motion is on, or when the host draws a final Frame at once (an input change or a Method change in Dead_Circuit_Check), THE Markers SHALL show the final state at once together with the rung.
7. THE picture SHALL add no rule and no state of its own. THE lit flag SHALL be derived in the render from the Frame, with no `useState`, `useRef`, or `useEffect` of the Book_Map holding it.
8. IN Midnight_Code_Hunt, ON the Guided_Screen, THE Markers SHALL be the contacts of the rung of that screen: one Lit Marker for each accepted pick and one Unlit Marker with no value for the click that awaits a pick. A wrong pick SHALL change no Marker. A right pick SHALL light its Marker in the same render in which the rung closes its contact. THE Book_Map SHALL hold no Marker for a click not yet reached, so that it shows no total and no progress count (Requirement 10 criterion 10 of the `trail-rung` spec; Requirement 19 criterion 16 of the `midnight-code-hunt` spec).
9. IN Dead_Circuit_Check, THE Markers SHALL be the trail rows of the selected Method, in order, keyword first, with the level name as the label and the row value as the value. WHEN the user changes the Method, THE Markers SHALL change at once to the rows of the new Method and no sweep SHALL replay, as the rung does. THE Check_Contacts SHALL never give a Marker, in any state of the Calculator_Result, including no result.
10. FOR every input, calling the function twice with the same arguments SHALL return equal lists.

### Requirement 3: Placement, Shape, Room, and Access in Both Apps (brief item C, decisions D5 and D11)

**User Story:** As a learner on any screen from a phone to a wide monitor, I want the Book Map next to the rung without squeezing it, and I want it to add nothing to hear twice or to move through with the keyboard, so that the picture helps and gets in no one's way.

#### Acceptance Criteria

1. IN Midnight_Code_Hunt, THE Guided_Screen SHALL show the Book_Map with the rung, from the first step of every drill and Method. THE Drill_Screen (Timed), the Result_Screen, the Guided_End_Screen, and the Drill_Picker SHALL show no Book_Map and no Marker.
2. IN Dead_Circuit_Check, THE Live_Calculator SHALL show the Book_Map in the Rung_Band with the rung, on the first screen and after every change of Preset, input, Method, Calculator, or theme. THE Step_By_Step screens and their end screen (which show a rung), the choose-a-Preset message, the production empty message, and the waiting message SHALL show no Book_Map and no Marker.
3. THE Strip SHALL be one horizontal block stacked directly below the rung, in both apps, with no element between them other than a gap, so that the rung does not move (answer 14). NOTHING SHALL sit beside the rung.
4. AT every viewport width from 320 to 1920 CSS pixels, THE Strip's width SHALL equal the rung's own width (within 1 CSS pixel), for every Contact_Count: in the Row_Layout the rung is `min(78rem, 100vw - 2rem)` wide and centered, and in the Column_Layout it is the width of its parent. THE Strip SHALL follow the rung's layout with no script that measures width, with no selector on a `.tr-` class, and with no change to `packages/trail-rung/src/rung.css` for this criterion.
5. THE Strip SHALL take no width from the rung and SHALL NOT change the rung's own size at any width; this rule is checked at 1104, 1180, and 1280 CSS pixels (answer 4). WITH the Book_Map present, THE rung SHALL have the same `data-steps`, the same layout at each width, and the same width as on the same screen without it. THE placement contract of Dead_Circuit_Check (no ancestor of the rung up to `<main>` is a grid, a flex row, a width cap, an inline padding, or an overflow rule; every flex is also flex-col) and the band contract (the band's content box at least `min(78rem, 100vw - 2rem)` with a 17 px scrollbar) SHALL hold with the Book_Map present, and the class contract of Midnight_Code_Hunt (no fixed-pixel or viewport width class, no horizontal scroll class, 44 pixel targets) SHALL hold on the Guided_Screen.
6. THE Strip, the picture, its label, and its sentence together, SHALL be no taller than 96 CSS pixels at 1280 CSS pixels wide, with the longest lookup list in the shipped data of that app (read at test time) and with every other list the shipped data produces (answer 4). AT other widths the Strip may be taller, with the Markers wrapping onto more lines, as Requirement 4 criterion 11 states.
7. THE shipped data SHALL be read at run time to find, for each app, the longest list of Lookup_Contacts, and the checks of criteria 4 to 6 SHALL use it. NO test SHALL hold that count as a literal.
8. THE DOM order of each screen SHALL equal its reading order and its visual order. THE keyboard focus order of every screen SHALL equal what it is without the Book_Map: THE Book_Map SHALL add no focus stop and take no focus. ON the Live_Calculator the order of Requirement 6 criterion 10 of the `instrument-panel` spec holds, with the Strip inside the Rung_Band (Conflict 3).
9. THE Book_Map SHALL add no live region: no `role="status"`, `role="alert"`, `role="log"`, `aria-live`, or `aria-atomic` on it or inside it. THE count of polite live regions on each screen SHALL be what it is without the Book_Map; the one the Shell renders stays, this spec adds no live region, and it changes the count of none (answer 8). THE Book_Map SHALL cause no announcement.
10. FOR each Lookup_Contact, its label, its pick, and its state in words SHALL reach assistive technology exactly once on the screen: through the rung's own ordered list. THE picture's Marker texts SHALL NOT be announced a second time. NO state SHALL be shown by color alone.
11. THE Book_Map SHALL add no heading and no control. THE screen SHALL keep its one `<h1>` and the page language `en`.
12. THE rows above the Rung_Band of Dead_Circuit_Check keep the rules of Requirement 16 criterion 2 of the `dead-circuit-check` spec: every control keeps at least 44 by 44 CSS pixels and at least 8 CSS pixels between adjacent controls.
13. THE committed tests SHALL check the class and stylesheet contract of criteria 3 to 6 (thresholds and the width rule read from `rung.css` at test time). A real-browser measurement of criteria 4 to 6 at 1104, 1180, and 1280 CSS pixels SHALL be recorded in the build report. NO test dependency SHALL be added (answer 7). IF a number is not met, THE measured value SHALL be recorded and the number SHALL NOT be adjusted.

### Requirement 4: First Screens and Narrow Screens (brief item D, decisions D6, D7, and D8)

**User Story:** As someone who has never opened a code book, I want each app's first screen to say what the app is and give me one obvious thing to do, so that I know where to start.

#### Acceptance Criteria

1. THE Drill_Picker of Midnight_Code_Hunt SHALL show, in this order from the top, in the DOM and on screen: the heading (the `<h1>` of the screen); the sentence "Drills that help you find answers in your own code book in less time."; the new sentence of Requirement 5 criterion 1; the Try_Button; the Spanish Book Terms switch with its three existing sentences, word for word and in their existing order; then the drill list. WHERE the Try_Button is not shown, the order is the same without it.
2. THE Try_Button SHALL be a native `<button>` with the visible text "Try a Guided drill". IT SHALL be the one primary-styled button of the Drill_Picker (the primary color with the dark page color for its text). ITS accessible name SHALL contain its complete visible text. IT SHALL keep a target of at least 44 by 44 CSS pixels with at least 8 CSS pixels to its neighbors.
3. WHEN the user activates the Try_Button by pointer, touch, or the Enter or Space key, THE Midnight_Code_Hunt SHALL open the Guided_Screen of the Try_Drill with Index Keyword Lookup selected, exactly as choosing Guided on that drill's card does, and SHALL write nothing to storage.
4. IF the build's drill list does not hold the Try_Drill, THEN THE Drill_Picker SHALL NOT show the Try_Button and SHALL show no other change. THIS includes an empty list. THE id "box-fill-4-square" is the one data value this spec names; the rule against assuming data does not apply to it.
5. THE Drill_Picker SHALL show no Book_Map, no rung, and no `<svg>` element.
6. THE first screen of Midnight_Code_Hunt at the First_Screen_Box SHALL show the heading, both sentences, the Try_Button, and the Spanish Book Terms switch with its three sentences, each with its whole box inside the first 800 CSS pixels from the top of the page. THE drill list may be below.
7. THE Guided_Screen of the Try_Drill at its first step, at the First_Screen_Box, SHALL show the question, the choices for the current step, the whole Strip, and the whole rung in view without scrolling: the bottom edge of the lowest of the four SHALL be at most 800 CSS pixels from the top of the page, and the top edge of the highest SHALL not be negative. THE Strip sits directly below the rung and is at most 96 CSS pixels tall (Requirement 3 criteria 3 and 6). THE founder measured the rung at 412 to 578 CSS pixels from the top on November 24, 2026; the build SHALL record its own numbers.
8. THE first screen of Dead_Circuit_Check at the First_Screen_Box, with the first Preset of the first Calculator loaded, SHALL show the app name, the new sentence of Requirement 5 criterion 4 directly under the app name, the choice controls (Theme, Mode, Calculator, the Preset buttons, and Method), the whole Strip, and the whole Rung_Band with its Meter, each with its whole box inside the first 800 CSS pixels from the top of the page. THE input grid, the Diagram, and the result list may be below. THE founder measured the rung at 494 to 684 CSS pixels from the top on November 24, 2026 (116 CSS pixels left); the build SHALL record its own numbers.
9. TO meet criterion 8, THE spacing of the control rows above the Rung_Band MAY be tightened. NO control SHALL lose its visible label, its accessible name, or its 44 by 44 CSS pixel target, and every control SHALL keep at least 8 CSS pixels to its neighbors (Requirement 3 criterion 12). THE Readout SHALL stay pinned and SHALL still overlap the Rung_Band by 0 px after `scrollIntoView` on the band (`instrument-panel` Requirement 6 criterion 8). BEYOND the tightening the design plans, THE two spare tightenings of design section 5.3 MAY be used only when a real-browser measurement shows the bottom edge of the Dead Circuit Check first screen over 800 CSS pixels at 1280 by 800, in the order written there and only as many as needed, with the measured number recorded before and after; with no real browser, neither SHALL be used (N3, answer 3).
10. THE numbers of `instrument-panel` Requirement 6 criterion 11 SHALL be measured again with the sentence and the Strip present: the whole Rung_Band within the first 800 CSS pixels at 1280 by 800 for the three cases of `instrument-panel` Requirement 6 criterion 11 (box fill with Index Keyword Lookup, conduit fill, and motor branch circuit with Index Keyword Lookup), and, at 390 CSS pixels wide, the Preset buttons before the Rung_Band with the band's top edge under 900 CSS pixels from the top, for every Calculator and Method. THE 900 CSS pixel number stays. THE column rung that box fill and the motor branch circuit draw with Table of Contents Lookup at 1280 by 800 is recorded as measured (band bottoms of 1432 and 1545 CSS pixels) and accepted by the founder (N5); the 800 CSS pixel number does not apply to it. IF a number is not met, including a band top of 900 or more at 390 wide, THE measured value SHALL be recorded and nothing SHALL be adjusted (Conflict 3, answer 10).
11. FROM 320 to 1920 CSS pixels wide, THE new pieces (the sentences, the Try_Button, the Strip, and its Markers) SHALL stack in reading order with no sideways scroll, no overflow, and no squeezed text: the document's `scrollWidth` less its `clientWidth` SHALL be 0 with a 17 CSS pixel scrollbar present; every box of the new pieces SHALL lie inside the viewport content width; no word SHALL break in the middle; a Marker value that has no whitespace character, or that is 10 characters long or shorter, SHALL never be broken across lines (N5); and no text SHALL be clipped. EVERY existing width, band, Readout, and placement rule SHALL still hold at the widths 320, 390, 1000, 1104, 1180, 1280, and 1920.
12. NO special phone layout SHALL be designed. THE targets of criteria 6 to 8 apply at the First_Screen_Box only.
13. THE committed tests SHALL check the order, the contract, and the classes of criteria 1 to 5 and 8 to 9 in jsdom. THE numbers of criteria 6, 7, 8, 10, and 11 SHALL be measured in a real browser on the built `dist` and recorded in the build report. NO test dependency SHALL be added (answer 7).

### Requirement 5: Copy (brief item E, decision D1)

**User Story:** As a founder, I want every new word stored once, exactly as I wrote it, and checked against the copy rules, so that the apps stay inside the content rules.

#### Acceptance Criteria

1. EACH string below SHALL be stored once, exactly as written (character for character, mixed case, ASCII), in the file `src/copy/strings.ts` of the app that shows it, in the group named in brackets: "Book map" (a label; FIXED) in both apps; "Each marker lights when you find that place in the book." (prose; PROSE) in both apps; "Guided needs no book. Timed is practice with your own book." (prose, two sentences, one string; PROSE) in Midnight_Code_Hunt, in the place of the old sentence, under the key `PROSE.pickerNecNote`, which keeps its name (answer 11); "Try a Guided drill" (a label; FIXED) in Midnight_Code_Hunt; and, in Dead_Circuit_Check, the sentence of criterion 4 (prose; PROSE).
2. THE sentence "You need a printed or digital copy of the 2026 NEC to use these drills." SHALL appear nowhere in either app after the build, and no other sentence SHALL state that the user needs a copy of the NEC. (Conflict 1.)
3. THE two sentences of the Spanish Book Terms control and the sentence "Drills that help you find answers in your own code book in less time." SHALL stay word for word.
4. THE sentence "Work a code calculation and see where its rule lives in the book." (prose; PROSE) SHALL be stored once in Dead_Circuit_Check and SHALL be shown directly under the app name on every screen of Dead_Circuit_Check (answer 9). NO other app SHALL show it.
5. THE label "Book map" and the sentence "Each marker lights when you find that place in the book." SHALL be shown with the Book_Map in both apps, on the one compact top row of the Strip (note N1). THE host SHALL pass both in, and the package SHALL draw them (answer 5). THE label SHALL be plain text and not a heading (Requirement 3 criterion 11).
6. THIS spec SHALL add no word to any on-screen string, no accessible-name word beyond the visible text of a control, no Spanish, and no code-book text. THE Book_Map_Package SHALL hold none of these strings.
7. EVERY string above SHALL pass, with no exemption: the banned-term list of the app (`test/support/bannedTerms.ts`, every rule, the Banned_Word_Rule included), the step-count and time-savings patterns of the app's copy-rules test, the Method-name and mode-word rules, the content scan, and the reading-level test of the app (each PROSE string at most 15 words per sentence on average, and the whole PROSE set at grade 7.0 or lower). THE `strings.ts` of Dead_Circuit_Check SHALL stay 7-bit ASCII. (Checked in a scratch copy: no string conflicts with a copy rule; see "Checked, no clash".)
8. THE pieces of the picture SHALL be called "markers" in every string, comment, class name, file name, and test title of this spec. NO file in either app, in the Book_Map_Package, or among the test files this spec adds SHALL name the banned word of the Banned_Word_Rule. THE banned word SHALL be written in no file outside `.kiro/specs/book-map/`.
9. IF a string of this requirement conflicts with a copy rule found later, THE conflict SHALL be recorded under Conflicts with the exact rule and file and SHALL NOT be decided here.

## Tier 2

### Requirement 6: The Meter Reading on One Line (brief item F, decision D9)

**User Story:** As a user of either app, I want the meter reading and its unit on one line, so that "29.25 cu in." never breaks after "cu".

#### Acceptance Criteria

1. IN both apps, AT every viewport width at which the rung uses the Row_Layout (the 62rem threshold for 0 to 4 contacts and the 73rem threshold for 5 contacts, read from `rung.css` at test time), THE Reading (the first line of the Meter: the number and its unit) SHALL stay on one line, for every reading that the shipped Data_Sets and drills can produce.
2. THE readings SHALL be read at test time: for Dead_Circuit_Check, the reading of every Preset of every Calculator, and the readings produced by inputs generated inside each input's declared range; for Midnight_Code_Hunt, the reading strings of the copy file. THE spec lists none of them.
3. THE change SHALL be inside the `.tr-meter` rules of `packages/trail-rung/src/rung.css` only (Gated Edit 4, approved), as small as it can be, with no markup change. IT SHALL change no reading text, no state word, and no wording. IT SHALL NOT be made by a rule in an app that selects a `.tr-` class (`dead-circuit-check/test/guards/noRungOverride.guard.test.ts` forbids it).
4. THE change SHALL keep: no sideways scroll at 320 to 1920 CSS pixels; every contact inside its rung; each contact at least 11rem wide and the light and meter cell at least 12rem wide in the Row_Layout; the rung's width `min(78rem, calc(100vw - 2rem))`; the State_Word free to wrap onto further lines; and the markup of the Meter (the reading, a line break, the State_Word) unchanged, with the State_Word on the line under the reading as today.
5. THE committed tests SHALL check criterion 1 for every reading of criterion 2 without a browser, by computing the width the Reading needs (its character count with the number font's advance and letter spacing, read from the stylesheet and the token at test time) against the width the Meter offers in the narrowest Row_Layout case. A real-browser measurement SHALL be recorded in the build report, with the lines counted for each Row_Layout case from 1104 to 1920 CSS pixels.
6. THE Meter box SHALL be measured in the build report at 1180 and 1280 CSS pixels for "29.25 cu in." as a before and after number (it is 94 CSS pixels tall today).
7. THE number of the Reading SHALL never be smaller than 1rem. THE change SHALL use the largest size of 1rem or more that keeps every shipped reading on one line in every Row_Layout case, and MAY also change the letter spacing of that first line if that allows a larger number. A size that the founder side measured to wrap (1.125rem with today's letter spacing, for "0.1197 SQ IN.") SHALL NOT be used. IF no size of 1rem or more does it, NOTHING SHALL be changed for this requirement and the case SHALL be listed under Blocked (answer 6).

### Requirement 7: Page Icons (brief item G, decision D10)

**User Story:** As a user, I want the browser's icon request answered by the app, so that no request fails on the first screen.

#### Acceptance Criteria

1. EACH app SHALL ship one Page_Icon: an original, plain SVG mark in that app's own colors, using values copied from that app's existing color tokens and no new color value. IT SHALL hold no text, no logo, no trademark, no publisher or edition name, and no code-book text. BOTH apps SHALL use the same mark, each file in its own app's colors (answer 13). THE mark SHALL be bold enough to stay crisp at 16 by 16 CSS pixels: one simple shape, no text, and no thin lines (note N2).
2. THE Page_Icon SHALL be one file in the app's own public folder (`midnight-code-hunt/public/` and `dead-circuit-check/public/`), linked from the app's `index.html` with one `<link rel="icon" type="image/svg+xml" href="...">` whose `href` is a path on the app's own host (Gated Edit 6, approved: the file form; the inline form of part (b) is not chosen).
3. THE `href` SHALL name a file that exists in the app's public folder. ON first load of each first screen, THE icon request SHALL be answered by the app with a success status, and THE page SHALL make no failed request and no request to another host (a real-browser check recorded in the build report).
4. THE Page_Icon SHALL pass each app's outside-request tests, content scan, token test, and static, bundle, and font checks unchanged: `test/content/external.test.ts`, `test/content/content-scan.test.ts`, `test/content/tokens.test.ts`, `npm run check:static`, `npm run check:bundle`, and `npm run check:fonts`. NO test SHALL be weakened or given an exemption for it.
5. THE Page_Icon SHALL be the one image this spec adds. THE repository SHALL hold exactly two image files after the build (one for each app), and none under `packages/book-map`, `packages/trail-rung`, or any `src` folder. (Guard G-D.)
6. THE Page_Icon SHALL name no Banned_Word_Rule word in its file or its file name.

## Tests

### Requirement 8: Property Tests (brief item H, part one)

**User Story:** As a maintainer, I want properties that hold for every rung, every frame, and every list, so that the picture can never disagree with the rung.

#### Acceptance Criteria

1. EVERY property file SHALL set `numRuns` to at least 100, as `dead-circuit-check/test/guards/numRuns.guard.test.ts` requires, in both apps and in the Book_Map_Package. NO property SHALL hold a count of the shipped data as a literal; every count is read at run time.
2. **P1, number, order, label, value.** FOR every generated rung (any mix of Lookup_Contacts and Check_Contacts in any order, any states, any labels and picks) and every Frame, THE Markers SHALL equal the Lookup_Contacts in number, in order, in label, and in value, and SHALL carry the contact's key.
3. **P2, lit if and only if closed, at every frame of a sweep.** FOR every generated rung and every tick from 0 to the last tick of the sweep (and for the static frames, powered and unpowered), a Marker SHALL be Lit if and only if its contact is drawn Closed in that Frame, including a Frame whose `drawn` list is shorter than the contact list (the fallback to the contact's own state).
4. **P3, a Check_Contact never yields a Marker.** FOR every generated rung, the number of Markers SHALL equal the number of Lookup_Contacts, and no Marker SHALL carry the key or label of a Check_Contact, in every state.
5. **P4, determinism.** FOR every input, the same input SHALL give the same Markers, and the input SHALL be unchanged afterward (checked on a deep-frozen input).
6. **P5, the package draws any list of 0 to 8.** FOR every generated list of 0 to 8 Markers with generated keys (unique), labels (any string, including empty-looking, long, accented, and markup-like text), optional values, and lit flags, THE Book_Map_Package SHALL render with no error, SHALL draw one Marker for each entry in the order given, SHALL show each label as text exactly, SHALL show a value if and only if one is given, SHALL mark exactly the lit entries as lit, SHALL show no word other than the supplied ones, and SHALL add no focusable element, no live region, and no heading. A generated list longer than 8 SHALL also render with no error (answer 2).
7. **P6, sweep monotone.** FOR every generated rung, the set of Lit Markers SHALL never lose a member from one tick to the next of a sweep.
8. **P7, the real models.** FOR Dead_Circuit_Check, FOR every Data_Set, every Method it offers (read at run time), and every generated combination of check statuses (including no result), the Markers built from the real `buildRungModel` and the real Frame SHALL equal the trail rows of the Method in number, order, label, and value. FOR Midnight_Code_Hunt, FOR every drill and Method, walking the correct path through the real step engine, the Markers built from the real `pendingContacts` SHALL equal the accepted picks followed by the one awaiting contact, all Lit except the last, and each Marker's value SHALL equal the English text of its pick with Spanish Book Terms on and off (answer 1).
9. THE arbitraries SHALL come from the app's `test/support` folder where they exist and SHALL use fixture data, never the shipped data, apart from P7 and Requirement 3 criterion 7.

### Requirement 9: Rendered Tests (brief item H, part two)

**User Story:** As a maintainer, I want rendered tests of both apps in every setting, so that the look and the rules stay true as the apps change.

#### Acceptance Criteria

1. THE tests SHALL render the Book_Map in both apps: Midnight_Code_Hunt on its Guided_Screen and Dead_Circuit_Check on its Live_Calculator, with the Markers equal to the Lookup_Contacts of the rung on the same screen.
2. THE tests SHALL render both themes: the dark theme of Midnight_Code_Hunt, and the dark and light themes of Dead_Circuit_Check (the theme changed with the Theme_Changer). THEY SHALL check that every Rung_Token the package stylesheet reads is set under each theme, that a theme change keeps the Calculator, the inputs, the Preset, and the mode, and that a theme change starts no sweep and changes no Marker.
3. THE tests SHALL render Reduced_Motion on: the Markers show the final state at once, with no interval started by the Book_Map or its host code. THE number of intervals started with the Book_Map present SHALL equal the number started without it (Midnight_Code_Hunt: none on the Guided_Screen; Dead_Circuit_Check: one for each sweep).
4. THE tests SHALL render the sweep with the injected tick source of each app, tick by tick: the Lit Markers equal the Closed contacts at every tick, on a Preset activation and on the first Preset loaded by default.
5. THE tests SHALL render each Method of each Data_Set in Dead_Circuit_Check (read at run time): the Markers equal the trail rows of the Method; a Method change updates them at once, with no sweep; a Check_Contact never appears; an invalid input keeps the Markers of the trail.
6. THE tests SHALL render the Guided_Screen of Midnight_Code_Hunt for fixture drills: a right pick lights its Marker in the same render in which the rung closes its contact; a wrong pick changes no Marker; the awaiting contact gives an Unlit Marker with no value; no Marker exists for a click not yet reached; and with Spanish Book Terms on, the Markers show the English text only, the Strip holds no `lang` element and no edition label, and the Spanish Book Terms tests pass with no assertion changed (answer 1).
7. THE tests SHALL render the first screens at the First_Screen_Box: the Drill_Picker order of Requirement 4 criterion 1 (with the Try_Drill present and absent), the Try_Button's text, class contract, and action (the Guided_Screen of the Try_Drill opens with Index Keyword Lookup selected), no Book_Map and no `<svg>` on the picker, and the order of the Dead_Circuit_Check first screen (the sentence directly under the app name, then the controls, then the Strip and the rung).
8. THE tests SHALL check the strip rule of Requirement 3 criteria 3 to 7 at 1104, 1180, and 1280 CSS pixels with the longest lookup list of each app read at run time: the layout of the rung at each width computed from the thresholds read from `rung.css`; the Strip's width rule equal to the rung's width rule; the Strip's height rule at most 96 CSS pixels; no element beside the rung; and the rung's own `data-steps`, layout, and width equal to the screen without the Book_Map. THEY SHALL also check 320, 390, 1000, and 1920.
9. THE tests SHALL check access: the Book_Map takes no focus and adds no focus stop (the list of focus stops of each screen equals the list without it); the number of polite live regions equals the number without it; the rung's ordered list holds each Lookup_Contact's label, pick, and state word exactly once; the Markers' texts are not announced a second time; one `<h1>` on each screen.
10. THE tests SHALL check that no Book_Map shows on the screens of Requirement 3 criteria 1 and 2 that must not show it (Midnight_Code_Hunt: Drill_Picker, Timed Drill_Screen, Result_Screen, Guided_End_Screen; Dead_Circuit_Check: the Step_By_Step screens and their end screen).
11. THE tests SHALL check the copy: every string of Requirement 5 equals its stored value character for character, is stored in the group named there, passes every rule of Requirement 5 criterion 7, and appears once in the copy file; the old sentence appears nowhere in either app.
12. THE tests SHALL check the meter reading of Requirement 6 for every reading read at run time, at 1104, 1180, 1280, and 1920 CSS pixels, for the Row_Layout cases computed from the thresholds, and SHALL check that the markup of the Meter and its text are unchanged.
13. THE tests SHALL check the Page_Icon of Requirement 7: the `<link rel="icon">` of each `index.html` names a file in that app's public folder; the file is a well-formed SVG; it holds no text element; and the repository holds the images of Requirement 7 criterion 5.
14. THE tests SHALL extend the contrast test of each app (`test/content/contrast.test.ts`) with every text and boundary pair that the Book_Map uses (the live token and the dead tokens for shapes, ink, muted, and dead text for text, on the page, panel, and plate colors of each theme), at 4.5:1 for text and 3:1 for shapes that carry state. THE existing pairs SHALL NOT change.
15. THE tests SHALL use fixture drills and fixture Data_Sets that no production file imports, and SHALL assume no count and no data state, except where a test reads the shipped data at run time as this spec says. THE new test files SHALL sit next to the files they test and in the test-only folders, as the existing tests do. NO existing test assertion SHALL change except the ones listed under Conflicts, and only after the founder approves the Gated Edit that lists it.

### Requirement 10: Guard Tests (brief item H, part three)

**User Story:** As a maintainer, I want guards that I have seen fail, so that the rules of this spec cannot erode without a failing test.

#### Acceptance Criteria

1. EVERY Guard_Test of this spec SHALL take its input (a text, an element, or a folder) as an argument, so that a paired test feeds it the Planted_Case and expects a failure that names the offender. IN ADDITION, the build report SHALL record, for each Guard_Test, one real-file proof: the one-line Planted_Case, the failing output, the restore of the file, and the clean `git status`. A guard counts only after it has been shown to fail.
2. THE Guard_Tests and how each is shown to fail are:
   - **G-A, the package holds no code-book name or number** (Requirement 1 criterion 6, answer 3). It reads at test time, from each app's own label and copy sources and from `test/support/bannedTerms.ts`, the level names, the Method names, the calculator names, the app names, and the existing forbidden words, and scans every non-test file of `packages/book-map/src` (comments included) for each of them as a whole word or phrase, case-insensitive. It also fails for a code-book number or a table value: a number token taken at test time from the citations, trail values, and table values of the shipped data that appears in the package source outside a drawing coordinate or a size. There is no scan of every Data_Set word and no allow-list. Planted_Case: a temporary package file holding one level name and one citation number, each read from the app at test time (so the test holds no literal of either). Real-file proof: add a level name to a comment in `packages/book-map/src`.
   - **G-B, the banned word is named nowhere outside `.kiro/specs/book-map/`** (Requirement 5 criterion 8). It scans every non-test text file of both apps (`src`, `public`, `index.html`, `docs`, `test/fixtures`, as the content scan does), every file of `packages/book-map`, the names of those files, and the test files this spec adds. Planted_Case: a temporary file whose text, and a temporary file whose name, hold the banned word, built at run time from parts so that no test file holds it. Real-file proof: add the word to a class name in the Book_Map_Package.
   - **G-C, no font and no outside request is added** (D4). It reads `packages/book-map` and each app's `index.html`, `public`, and `src`: no `@font-face`, no font file or license file, no font name, no `font-family` that is not a Rung_Token, no `url(` or `@import` that leaves the document, and no address that starts with `http` or `//` except the one that already exists (the Sentinel link) and the SVG namespace address inside the Page_Icon file; and it runs `check:fonts` on a built `dist`. Planted_Case: a temporary stylesheet with `@font-face { src: url(https://example.invalid/x.woff2) }`, and a temporary `dist` with a remote font address. Real-file proof: add that rule to the package stylesheet.
   - **G-D, the only image added is the Page_Icon of each app** (Requirement 7 criterion 5). It lists every file of the repository (tracked and untracked, `node_modules` and `dist` excluded) that has an image extension (`svg`, `png`, `jpg`, `jpeg`, `gif`, `webp`, `avif`, `ico`, `bmp`) and fails unless the list is exactly the two Page_Icons. Planted_Case: a temporary `.png` under `packages/book-map/src`, and a second `.svg` in an app's `public` folder. Real-file proof: add an empty `.svg` file to the package.
   - **G-E, the package boundary** (Requirement 1 criteria 4 and 5). The `check-boundary.mjs` of the package, run on a temporary package folder. Planted_Cases (one for each rule, as `packages/trail-rung/scripts/check-boundary.test.ts` does): a color literal, a font name, a token with a fallback, an import from each app and from the Core and from the Shared_Rung, a network word, browser storage, and an exported name with a forbidden word. Real-file proof: add a hex color to the package stylesheet.
   - **G-F, no second timer and no second sweep** (Requirement 2 criterion 5). It scans the Marker_Model_Function files and the Book_Map host components of both apps and the Book_Map_Package for `setInterval`, `setTimeout`, `requestAnimationFrame`, `useRungSweep`, `sweepFrame`, and `staticFrame` (the one call the rung adapter already makes is allowed by file). Planted_Case: a temporary model file that calls `setInterval`. Real-file proof: add the call to the marker function file.
   - **G-G, purity of the Marker_Model_Function** (Requirement 2 criterion 1), as `dead-circuit-check/test/guards/modelPurity.guard.test.ts` does for `rungModel.ts`: no React, no clock or store import, no `Date`, `Math.random`, storage, `document`, or `window`. Planted_Case: a temporary model file that calls `Date.now()`.
   - **G-H, no live region, focus stop, heading, or control in the Book_Map** (Requirement 1 criterion 14, Requirement 3 criteria 8, 9, and 11). It takes the rendered markup (an element) as its input. Planted_Case: markup with `aria-live="polite"` on the Strip, one with `tabindex="0"`, one with an `<h2>`. Real-file proof: add `aria-live` to the picture.
   - **G-I, no `.tr-` selector in the package, and no override of the rung** (Requirement 1 criterion 16, Requirement 3 criterion 4). It scans the package and the app source for `.tr-` selectors (the existing guard `noRungOverride.guard.test.ts` covers the Dead_Circuit_Check source and stays as it is). Planted_Case: a temporary package stylesheet with `.tr-step { padding: 0; }`.
   - **G-J, placement and room** (Requirement 3 criteria 3 to 5). It takes the rendered Live screen (and, for Midnight_Code_Hunt, the Guided screen) and fails when the Strip sits beside the rung, when an ancestor of the rung breaks the placement contract, or when the band's content box is narrower than `min(78rem, 100vw - 2rem)` at a width of the existing band guard. Planted_Case: markup that wraps the rung and the Strip in `<div class="flex">`, and a band with `max-w-3xl`.
   - **G-K, no 3D effect and no animation in the package** (Requirement 1 criteria 10 and 13). Planted_Case: a temporary stylesheet with `transform: perspective(40px) rotateX(10deg)` and one with `transition: fill 1s`. Real-file proof: add a `box-shadow` to the package stylesheet.
   - **G-L, only the screens of D5 show the Book_Map** (Requirement 3 criteria 1 and 2). It scans the imports of the app source and fails when any file other than the two named host screens imports the Book_Map host component or the package. Planted_Case: a temporary import in `ResultScreen.tsx` of Midnight_Code_Hunt.
   - **G-M, the Page_Icon link** (Requirement 7 criteria 2 and 3). It takes an `index.html` text and a public folder and fails when the `<link rel="icon">` is missing or names a file the folder does not hold. Planted_Case: a link to a missing file. Real-file proof: rename the icon file.
   - **G-N, the meter reading fits** (Requirement 6 criterion 5). It takes a list of readings and the stylesheet numbers and fails for a reading that needs more width than the Meter offers, and for a first-line font size below 1rem (answer 6). Planted_Case: a reading that is one character longer than the longest the Meter can hold, and a stylesheet whose first-line size is 0.9375rem.
   - **G-O, the new test files are listed** (as `dead-circuit-check/test/support/specFiles.ts` and `midnight-code-hunt/test/content/trailRung.gates.test.ts` do for the earlier specs): every new test file of this spec is in a literal list and passes the no-count-literal guard. Planted_Case: a temporary test file with a count literal against a Data_Set collection.
3. THE spec's guards SHALL hold no count of the shipped data as a literal, and SHALL name no file, export, prop, or test that does not exist after the build.

## Conflicts

Each conflict lists the exact existing text, its file and number, why it conflicts, and a numbered Gated Edit with the exact replacement text. No Gated Edit is carried out by this spec; each stays a build task. The founder decided every item on November 24, 2026; the decision is under "Founder status" in each conflict. The known six of the brief are Conflicts 1 to 6; Conflicts 7 to 10 were found.

### Conflict 1: The picker's NEC sentence, against D1 (known item 1)

**Existing text.**

- `.kiro/specs/midnight-code-hunt/requirements.md`, Requirement 5 criterion 7 (line 165): "7. THE Drill_Picker SHALL state that the user needs a printed or digital copy of the 2026 NEC to use the drills."
- `midnight-code-hunt/src/copy/strings.ts` line 21: `pickerNecNote: "You need a printed or digital copy of the 2026 NEC to use these drills.",`
- `midnight-code-hunt/src/ui/DrillPicker.test.tsx` line 57, in the test "lists the filtered drills by label in filter order, with the benefit and NEC copy": `expect(screen.getByText(PROSE.pickerNecNote)).toHaveTextContent("2026 NEC");`
- Other readers of the key `PROSE.pickerNecNote`: `midnight-code-hunt/src/ui/DrillPicker.tsx` line 38, `midnight-code-hunt/src/ui/SpanishTerms.test.tsx` lines 215 and 714.

**Why.** D1 replaces the sentence. Requirement 5.7 says the picker states the need for a printed or digital copy of the 2026 NEC; the new string says the opposite for Guided. In the scratch copy, with the text replaced under the same key, one test failed of 829: the assertion at `DrillPicker.test.tsx` line 57. The other readers of the key pass unchanged if the key keeps its name.

**Gated Edit 1 (approved).**

- (a) Requirement 5 criterion 7 becomes: "7. THE Drill_Picker SHALL show one string of two sentences, word for word: "Guided needs no book. Timed is practice with your own book.""
- (b) `DrillPicker.test.tsx` line 57 becomes: `expect(screen.getByText(PROSE.pickerNecNote)).toHaveTextContent("Guided needs no book.");` (the key keeps its name; the test title stays).
- (c) If the founder wants the key renamed (Open Question 11), the readers named above follow the new key and no assertion changes beyond (b).

**Founder status.** Gated Edit 1 approved as written by Edward Baxter on November 24, 2026. The key `PROSE.pickerNecNote` keeps its name (answer 11), so part (c) does not apply.

### Conflict 2: The order and content of the Drill_Picker, against D6 (known item 2)

**Existing text.**

- `.kiro/specs/midnight-code-hunt/requirements.md`, Requirement 5 criterion 6 (line 164), last two sentences: "The picker may also show the Spanish Book Terms control and its three founder prose lines (spanish-book-terms spec), placed after this line and the NEC note and before the list of drills. Those lines are not counted against this criterion."
- Same file, Requirement 22 criterion 11 (line 518): "11. THE existing Timed tests SHALL pass without any change to what they assert about Timed grading, the Timer, the change rule, the "Check my answer" rule, and best times. The only edits allowed to existing tests are the queries that open a drill from the picker, the single Tab step that Gated Edit 3 of the spanish-book-terms spec adds to the picker keyboard test in src/ui/accessibility.test.tsx, and the edits listed in Gated Edits 2, 6, 9, 11, 12, 13, 14, 16, and 17 of the trail-rung spec."
- `.kiro/specs/spanish-book-terms/requirements.md`, Requirement 9 criterion 3 (line 170): "3. THE three prose lines and the Feature_Control SHALL be the only change to the Drill_Picker, and SHALL show in both Feature_On and Feature_Off, so that a learner can read the note before turning the feature on."
- `.kiro/specs/spanish-book-terms/design.md` line 177 and its row D17 (line 383), and `.kiro/specs/spanish-book-terms/tasks.md` line 72: the Spanish control comes after `PROSE.pickerBenefit` and `PROSE.pickerNecNote`. These are history and stay as they are.
- Tests that fix the picker's order or content: `midnight-code-hunt/src/ui/SpanishTerms.test.tsx` lines 208 to 217 (the picker section without the control and its three lines is `["P", "P", "UL"]`, the second paragraph being `PROSE.pickerNecNote`), lines 543 and 712 to 730 (the control follows the two lines, the three lines follow the control, and the control is the first focus stop of the section); `midnight-code-hunt/src/ui/accessibility.test.tsx` lines 196 to 199 and 235 to 241 (the Sound switch, the Spanish checkbox, then the first drill's Guided and Timed buttons, in four key presses); `midnight-code-hunt/src/ui/DrillPicker.test.tsx` (button and listitem counts).

**Why.** D6 puts the Try_Button between the new sentence and the Spanish control, and makes it the first focus stop of the picker after the header. In the scratch copy, with the button shown only for the id "box-fill-4-square", no assertion above failed: every one of them renders fixture drills, and no fixture drill has that id. They stay true only for lists without the Try_Drill. Any test that renders a list with the id (the shipped list, or a fixture given that id) sees a different order, a different first focus stop, and one more `button`. The text of Requirement 5.6 and of Requirement 9.3 of the spanish-book-terms spec is no longer exact.

**Gated Edit 2 (approved with one change).**

- (a) Requirement 5 criterion 6, last two sentences, become: "The picker may also show the Spanish Book Terms control and its three founder prose lines (spanish-book-terms spec), placed after the sentence of criterion 7 and the button of criterion 11 (or after the sentence alone when the button is not shown) and before the list of drills. Those lines are not counted against this criterion."
- (b) Requirement 5 gains criterion 11: "11. WHEN the build's drill list holds the drill with id "box-fill-4-square", THE Drill_Picker SHALL show, after the sentence of criterion 7 and before the Spanish Book Terms control, one primary button with the visible text "Try a Guided drill". WHEN the user activates it, THE Midnight_Code_Hunt SHALL open the Guided_Screen for that drill with Index Keyword Lookup selected, exactly as the Guided button on that drill's card does. WHEN that drill is not in the list, THE button SHALL NOT be shown."
- (c) Requirement 22 criterion 11, last clause, becomes: "... and the edits listed in Gated Edits 2, 6, 9, 11, 12, 13, 14, 16, and 17 of the trail-rung spec and in Gated Edits 1, 2, 5, 6, and 9 of the book-map spec." (These are the Gated Edits of this spec that edit a Midnight_Code_Hunt test file.)
- (d) spanish-book-terms Requirement 9 criterion 3 becomes: "3. THE three prose lines and the Feature_Control SHALL be the only change that this spec makes to the Drill_Picker, and SHALL show in both Feature_On and Feature_Off, so that a learner can read the note before turning the feature on."
- (e) No existing assertion changes today. The new picker tests (Requirement 9 criterion 7) use a fixture list that holds the id. IF the build gives the id to a shared fixture list, the assertions at `SpanishTerms.test.tsx` lines 208 to 217, 543, and 712 to 730 and `accessibility.test.tsx` lines 196 to 199 and 235 to 241 must follow the new order, and that is then a further numbered edit under this Gated Edit.

**Founder status.** Gated Edit 2 approved by Edward Baxter on November 24, 2026, with one change: in part (c) the list of this spec's Gated Edits is "1, 2, 5, 6, and 9" (written in above). If the build has to give the id "box-fill-4-square" to a shared fixture list (part (e)), that is a new numbered edit: it is not carried out; it is reported.

### Conflict 3: The Trail_Panel and the first screen of Dead_Circuit_Check, against D5 and D7 (known item 3)

**Existing text.**

- `.kiro/specs/instrument-panel/requirements.md`, Requirement 2 criterion 1: "1. THE Trail_Panel of the Live_Calculator SHALL keep its heading "where this rule lives in the book", the "Unconfirmed trail" label where it shows today, and its Method choice. THE rung SHALL take the place of the list of trail rows, under the heading and the Method choice, and SHALL be drawn by the Shared_View. THE hint and the citation SHALL stay under the rung."
- Same file, Requirement 6 criterion 10: "... then the whole Trail_Panel, unchanged inside (its heading, the "Unconfirmed trail" label where it shows, the Method choice, the Rung_Band at full width, then the hint and the citation); ..."
- Same file, Requirement 6 criterion 11: "... THE whole Rung_Band, top edge to bottom edge, SHALL lie within the first 800 px of the page. AT 390 CSS pixels wide, THE Preset buttons SHALL come before the Rung_Band and the top edge of the band SHALL be less than 900 px from the top of the page."
- Same file, Requirement 6 criterion 2 and the guards G06 (`dead-circuit-check/test/guards/placement.guard.test.ts`) and G12 (`band.guard.test.ts`): no ancestor of the rung is a grid, a flex row, a width cap, or an inline padding; the band holds at least `min(78rem, 100vw - 2rem)`.
- `dead-circuit-check/src/ui/Readout.test.tsx` line 36: `for (const c of ["flex", "flex-wrap", "py-2"]) expect(box.className.split(/\s+/)).toContain(c);` and `dead-circuit-check/src/ui/CountGrid.test.tsx` line 99 (`gap-2`).

**Why.** Requirement 2.1 and 6.10 say the Trail_Panel is "unchanged inside" and that the rung takes the place of the rows; D5 and D7 put a Strip in the Rung_Band with the rung, a sentence under the app name, and a tightening of the control rows. The numbers of 6.11 hold only if the sentence and the Strip fit in the 116 CSS pixels the founder measured, and the 390-wide number (the band's top edge was 845 and 741 CSS pixels against the limit of 900 in the build report B05) has 55 CSS pixels of room that the sentence may use up. In the scratch copy, with a plain Strip in the band and the sentence under the app name, the whole Dead_Circuit_Check suite passed (1081 of 1081); a design that adds a list role, a heading, or a flex row, or that changes `py-2` of the Readout or `gap-2` of the Count_Grid, would break the assertions named above.

**Gated Edit 3 (approved).**

- (a) Requirement 2 criterion 1 gains, at its end: " THE Book Map of the book-map spec SHALL sit in the Rung_Band with the rung, as one strip directly above or directly below it."
- (b) Requirement 6 criterion 10, the parenthesis, becomes: "(its heading, the "Unconfirmed trail" label where it shows, the Method choice, the Rung_Band at full width, which holds the rung and the Book Map strip directly above or directly below it, then the hint and the citation)", and "unchanged inside" becomes "unchanged inside except for the Book Map strip".
- (c) Requirement 6 criterion 11 keeps its numbers. IF the build measures the 390-wide band top at 900 CSS pixels or more (Open Question 10), the measured value is recorded and the number is not adjusted, as the criterion already says.
- (d) No existing assertion changes today. IF the design changes the classes `py-2` of the Readout or `gap-2` of the Count_Grid, `Readout.test.tsx` line 36 and `CountGrid.test.tsx` line 99 change with it, as numbered further edits under this Gated Edit.

**Founder status.** Gated Edit 3 approved as written by Edward Baxter on November 24, 2026.

### Conflict 4: "No change to packages/trail-rung", against D9 (known item 4)

**Existing text.**

- `.kiro/specs/instrument-panel/requirements.md`, Founder Decision D11: "This spec changes no file in packages/trail-rung and no file in midnight-code-hunt. If you find the package must change, do not decide it: list it under Conflicts with the smallest change and why."
- Same file, Requirement 4 criterion 13 (part): "THIS spec SHALL change no file under `packages/trail-rung` and no file under `midnight-code-hunt`."
- Same file, Requirement 6 criterion 13: "[N4 F3] THE Meter reading SHALL stay on one line in the Row_Layout from 1104 to 1920 CSS pixels, with no sideways scroll and no contact pushed out of its rung. THIS SHALL be done only in the stylesheet of `dead-circuit-check` or by how the app composes the band, and SHALL change no file under `packages/trail-rung`. IF it cannot be done without changing `packages/trail-rung`, NOTHING SHALL be changed for this criterion and the case SHALL be listed under Blocked."
- Same file, Conflict 13, founder status: "Agreed by Edward Baxter on November 22, 2026. No change to `packages/trail-rung`." and `.kiro/specs/instrument-panel/build-report.md`, "F3: Blocked".
- The `trail-rung` spec says of itself only that it changes no file in `dead-circuit-check/` and `packages/skeleton-core`; it has no sentence that bars a later change to `packages/trail-rung`.

**Why.** Each sentence is scoped to the instrument-panel spec ("this spec"), so none bars the book-map spec. The build report shows why F3 was Blocked: the light and meter cell is a fixed `flex: 0 0 12rem` (192 CSS pixels), the Meter text area is 150 CSS pixels, and the readings "29.25 cu in." and "0.1197 sq in." need 182.4 and 197.6 CSS pixels at the first-line size of 1.5rem. The cell cannot grow: for the 5-contact rung at 1180 the narrowest contact is 177.6 against its minimum of 176. An app rule that selects `.tr-meter` is barred by `noRungOverride.guard.test.ts` and by instrument-panel Requirement 4 criterion 13. So the smallest fix is inside `packages/trail-rung`.

**Smallest change.** Inside the `.tr-meter` rules of `packages/trail-rung/src/rung.css`: the `.tr-meter::first-line` rule's `font-size: 1.5rem` becomes the largest size of 1rem or more at which every reading the data can produce fits the 150 CSS pixel text area at the narrowest Row_Layout case, and the letter spacing of that first line may change too (answer 6). The founder side measured that 1.125rem with today's letter spacing still wraps "0.1197 SQ IN.", so 1.125rem with today's letter spacing does not pass; the design picks the value. No markup changes. Rejected: widening the cell (no room at 1180 with 5 contacts); `white-space: nowrap` on `.tr-meter` (it would also stop the State_Word wrapping); a `<span>` around the reading (it changes the markup the test at `RungView.test.tsx` line 70 fixes).

**Gated Edit 4 (approved).**

- (a) instrument-panel Requirement 6 criterion 13 gains, at its end: " THE book-map spec (Requirement 6) carries out this criterion inside `packages/trail-rung`, and this criterion then holds."
- (b) The `rung.css` change above, under the hook `trail-rung-tests-on-save.json` and the package's `npm run verify`.
- (c) Tests that cover the change and need no edit: in the package, `src/rung.layout.test.ts` (it reads `rung.css`: layout, thresholds, widths, no animation) and `src/RungView.test.tsx` (the Meter text and its markup, line 70); `scripts/check-boundary.test.ts`; in Dead_Circuit_Check, `src/ui/layout.rung.test.tsx`, `test/guards/band.guard.test.ts`, `test/guards/rungTokens.guard.test.ts`, `test/guards/noRungOverride.guard.test.ts`, `test/support/placement.ts` (which reads `rung.css` with regular expressions on `@media (min-width: Nrem) {` and on `width: min(Nrem, calc(100vw - Nrem))`), and every test that reads the `.tr-meter` text (`LiveCalculator.first.test.tsx`, `LiveCalculator.invalid.test.tsx`, `LiveCalculator.motor.rung.test.tsx`, `LiveCalculator.sameTurn.test.tsx`, `RungPanel.states.test.tsx`, `RungPanel.sweep.test.tsx`, `RungPanel.table.test.tsx`, `instrumentPanel.access.test.tsx`); in Midnight_Code_Hunt, `test/content/trailRung.look.test.ts`, `src/ui/rung.classes.test.tsx`, and the rung screen tests that read the `.tr-meter` text (`DrillScreen.rung`, `GuidedScreen.rung`, `GuidedEndScreen.rung`, `ResultScreen.rung`, `ResultScreen.sweep`). A search found no test that reads the Meter's font size or `::first-line`, so none changes.

**Founder status.** Gated Edit 4 approved by Edward Baxter on November 24, 2026, in his words: "go ahead and change that one line in packages/trail-rung to fix the wrapped meter ... just keep the meter number readable and non-wrapping". This replaces, for the meter only, the Nov 22 agreement (instrument-panel Conflict 13) that the package would not change. The limits are answer 6 under Open Questions and Requirement 6 criteria 3, 4, and 7.

### Conflict 5: Where the --rung-* tokens may be read and set, against D4 (known item 5)

**Existing text.**

- `.kiro/steering/design-tokens.md`: "- packages/trail-rung holds no color or font value. Each app sets the tokens the rung reads."
- `.kiro/steering/structure.md`, Rules: "- `packages/trail-rung` holds the shared rung view only. It contains no electrical-code name, no app-specific name, and no color or font value. Each app sets the tokens it reads."
- `.kiro/specs/instrument-panel/requirements.md`, Glossary: "- **Rung_Tokens**: The eleven names the Shared_View stylesheet reads: ... The stylesheet reads them with no fallback value." and Requirement 4 criterion 4 (part): "EVERY Rung_Token the Shared_View stylesheet reads SHALL be set, found by reading `rung.css` at test time."
- `dead-circuit-check/test/guards/rungTokens.guard.test.ts` (G04): `rungNamesRead(rungCss)` reads only `packages/trail-rung/src/rung.css`. `midnight-code-hunt/test/content/trailRung.look.test.ts` ("maps the --rung names in index.css") lists the eleven names.
- `midnight-code-hunt/src/styles/theme.css` line 1 (asserted verbatim at `trailRung.look.test.ts` line 54) and `dead-circuit-check/src/styles/theme.css` line 2: "... The shared trail rung package defines none and reads these tokens." (Dead_Circuit_Check: "... reads --rung-* names that src/styles/index.css sets from these tokens.")

**Why.** No rule or test bars a second package from reading the `--rung-*` names, so D4 breaks no sentence. But the rules are written for the rung package only: the steering and the guards name `packages/trail-rung` and `rung.css`, so a Book_Map stylesheet that read a twelfth name, or a name an app did not set, would pass every existing check. The comments in both `theme.css` files stay true but incomplete.

**Gated Edit 5 (approved).**

- (a) `.kiro/steering/design-tokens.md` bullet becomes: "- packages/trail-rung and packages/book-map hold no color or font value. Each app sets the tokens they read. The Book Map reads only the eleven --rung-* names the rung reads."
- (b) instrument-panel Glossary, Rung_Tokens, gains at its end: " THE Book_Map stylesheet reads only names of this list."
- (c) Additive tests, no assertion changed: `rungTokens.guard.test.ts` also reads the names the Book_Map stylesheet reads and checks that each is among the eleven and is set; `trailRung.look.test.ts` keeps its list.
- (d) The two `theme.css` comments change with Gated Edit 6 (c), together with the Page_Icon.

**Founder status.** Gated Edit 5 approved as written by Edward Baxter on November 24, 2026.

### Conflict 6: Outside requests and the content scan, against D10 (known item 6)

**Existing text.**

- `midnight-code-hunt/test/content/external.test.ts` line 1: "// Requirements 13.8, 1.10: no external assets; the only absolute URL is the Sentinel link." Test 1, "index.html and css reference no remote assets, fonts, or scripts" (strips only `xmlns="..."` in double quotes, then matches `(?:https?:)?//...`); test 2, "the only absolute URL in source is the Sentinel link" (reads `index.html` and every `.ts`, `.tsx`, and `.css` file of `src` for `https?://...` and expects exactly the Sentinel URL).
- `dead-circuit-check/test/content/external.test.ts`: the tags of `index.html` have no `src`, `href`, or `srcset` that starts with `//`, `http:`, or `https:`; no `url(` or `@import` to an external origin.
- Both `test/content/content-scan.test.ts` (banned terms over `src`, `test/fixtures`, `public`, `docs`, `index.html`, and `README.md`, text files with `.svg` among them), `dead-circuit-check/test/content/tokens.test.ts` (no hex color, color function, or named color in `src` and `index.html`), `midnight-code-hunt/test/content/tokens.test.ts` (the values `#050607` and `oklch(0.83 0.185 88)` appear in exactly one file under `src/`).
- `midnight-code-hunt/src/styles/theme.css` line 1: "/* Sentinel dark theme tokens. This is the only file in this app that defines color values. The shared trail rung package defines none and reads these tokens. */"

**Why.** Known trap, confirmed: an SVG namespace address written in app source matches the outside-request pattern. In the scratch copy, an inline data address in `index.html` (`href="data:image/svg+xml,...xmlns='http://www.w3.org/2000/svg'..."`) failed both tests of Midnight_Code_Hunt's `external.test.ts`: "expected [ 'http://www.w3.org/2000/svg' ] to deeply equal []" and "expected [ 'http://www.w3.org/2000/svg', ... ] to deeply equal [ 'https://sentinellearning.com' ]". The same inline form passed Dead_Circuit_Check's tests (its `href` does not start with `//`). The standalone-file form (`public/icon.svg`, `<link rel="icon" type="image/svg+xml" href="/icon.svg" />`, the namespace address inside the file) passed unchanged in both apps: Midnight_Code_Hunt `test/content` and `scripts` (246 tests of 16 files), Dead_Circuit_Check `test/content` and `scripts` (290 tests of 16 files), `npm run build`, `check:static`, `check:bundle`, and `check:fonts` of each app, with the icon copied into `dist`. None of those tests reads `public/` except the content scan, which found no banned term in a file with no text. The one inexact sentence is the `theme.css` comment, because the icon file holds color values copied from the tokens.

**Gated Edit 6 (approved).**

- (a) No edit to any external-request test, content scan, or token test. The Page_Icon is the file form of Requirement 7. A test is not weakened.
- (b) IF the founder chooses the inline form instead, the smallest Gated Edit is to `midnight-code-hunt/test/content/external.test.ts` test 2 (ignore the namespace address `http://www.w3.org/2000/svg` inside a `data:image/svg+xml` link in `index.html`); this weakens a test and is NOT proposed.
- (c) The `theme.css` comments become exact. Midnight_Code_Hunt line 1 becomes: "/* Sentinel dark theme tokens. This is the only file under src that defines color values. The shared trail rung and Book Map packages define none and read these tokens. The page icon file in public holds copies of values from this file. */" and `trailRung.look.test.ts` line 54 expects that text. Dead_Circuit_Check line 2 of the comment becomes: "Sentinel theme tokens. This is the only file under src that defines color values. The shared trail rung and Book Map packages define none and read --rung-* names that src/styles/index.css sets from these tokens. The page icon file in public holds copies of values from this file." No Dead_Circuit_Check test asserts that comment.

**Founder status.** Gated Edit 6 approved as written by Edward Baxter on November 24, 2026. The page icon is the file form. Part (b), the inline form, is not chosen.

### Conflict 7: The Guided_Screen's contents, against D5 (a) (found)

**Existing text.** `.kiro/specs/midnight-code-hunt/requirements.md`, Requirement 19 criterion 1 (first sentence): "1. THE Guided_Screen SHALL show the drill `question`, the Method_Selector, the Guided step flow, and the rung of the trail-rung spec."

**Why.** D5 (a) adds the Book Map to the Guided_Screen. The sentence lists what the screen shows. In the scratch copy, with a Strip (label, sentence, markers with Spanish wording off) added after the rung, no test of the Guided screen failed except through the Spanish wording (Conflict 10).

**Gated Edit 7 (approved).** The first sentence of criterion 19.1 becomes: "1. THE Guided_Screen SHALL show the drill `question`, the Method_Selector, the Guided step flow, the rung of the trail-rung spec, and the Book Map of the book-map spec."

**Founder status.** Gated Edit 7 approved as written by Edward Baxter on November 24, 2026.

### Conflict 8: The workspace package list, the steering, and the hooks, against D2 (found)

**Existing text.**

- `.kiro/steering/structure.md`, the tree line of the rung package, whose comment reads "# Shared rung view (React), used by both apps" (the file draws the tree with box-drawing characters, not repeated here), and the sentence: "The repository is still **one shared core** (`packages/skeleton-core`), **one shared rung view** (`packages/trail-rung`), **two separate apps in two separate folders** (`midnight-code-hunt` and `dead-circuit-check`), and **one local developer tool that is not an app** (`packages/checked-facts-mcp`)." (In the file the tree uses box-drawing characters.)
- `.kiro/steering/tech.md`, Monorepo: "npm workspaces monorepo. Workspace packages: `packages/skeleton-core`, `packages/trail-rung`, `packages/checked-facts-mcp`, `midnight-code-hunt/`, `dead-circuit-check/`."
- `.kiro/steering/kiro-workflow.md`: "- .kiro/hooks/skeleton-core-tests-on-save.json and .kiro/hooks/trail-rung-tests-on-save.json: run the shared package checks when a file in that package is saved."
- `.kiro/hooks/trail-rung-tests-on-save.json`: the `matcher` `packages/trail-rung/.*\.(ts|tsx|css)$` runs `npm run verify --workspace @sentinel/trail-rung`.

**Why.** The lists name the existing packages and `packages/trail-rung` only; a new package is not listed, and no hook runs its checks on save.

**Gated Edit 8 (approved).**

- (a) `structure.md`: a tree line for `book-map/` with the comment "# Shared Book Map view (React), used by both apps"; the sentence gains "**one shared Book Map view** (`packages/book-map`)," after the rung view; Rules gain: "- `packages/book-map` holds the shared Book Map view only. It contains no electrical-code name, no app-specific name, no code-book word, and no color or font value. Each app sets the tokens it reads."
- (b) `tech.md`: "Workspace packages: `packages/skeleton-core`, `packages/trail-rung`, `packages/book-map`, `packages/checked-facts-mcp`, `midnight-code-hunt/`, `dead-circuit-check/`."
- (c) `kiro-workflow.md`: the bullet names `.kiro/hooks/book-map-tests-on-save.json` too.
- (d) A new file `.kiro/hooks/book-map-tests-on-save.json`, the same as `trail-rung-tests-on-save.json` with the matcher `packages/book-map/.*\.(ts|tsx|css)$` and the command `npm run verify --workspace @sentinel/book-map`.

**Founder status.** Gated Edit 8 approved as written by Edward Baxter on November 24, 2026.

### Conflict 9: No fourth workspace package, and the apps' wiring lists, against D2 (found)

**Existing text.**

- `.kiro/specs/dead-circuit-check/requirements.md` line 32, C7: "- **C7. Reuse across apps.** Copy the reusable pieces into `dead-circuit-check/`. No cross-app import, no change to Midnight Code Hunt. The deliberate exceptions are `packages/checked-facts-mcp`, which is allowed as an added workspace package and may import from `dead-circuit-check`, and `packages/trail-rung`, the shared rung view, which `dead-circuit-check` imports through its exported view, sweep, and types. (Q8)"
- Same file, Requirement 1 criterion 3 (line 140): "3. THE Dead_Circuit_Check `package.json` SHALL declare `@sentinel/skeleton-core`, `@sentinel/trail-rung`, `@fontsource/barlow-condensed` 5.3.0, and `@fontsource/ibm-plex-mono` 5.3.0 as dependencies, SHALL declare `vitest` and `fast-check` in `devDependencies` only, and SHALL use the same pinned versions of React, Vite, Tailwind, TypeScript, Vitest, and fast-check as `midnight-code-hunt`."
- Wiring that names the rung package only: `dead-circuit-check/vite.config.ts`, `midnight-code-hunt/vite.config.ts` and both `tsconfig.json` (aliases and paths for `@sentinel/skeleton-core` and `@sentinel/trail-rung`); `dead-circuit-check/scripts/packageDeps.test.ts` (it expects the rung package, the two fonts, the alias in `vite.config.ts` and `tsconfig.json`); both apps' `scripts/check-fonts.test.ts` (the test "holds no font file and no license file under any src folder" walks `src` of the app and `packages/trail-rung/src`); `midnight-code-hunt/test/content/trailRung.gates.test.ts` and `dead-circuit-check/test/support/specFiles.ts` (literal lists of the test files of the earlier specs).

**Why.** Both apps must depend on, alias, and import `@sentinel/book-map`. C7 and 1.3 list the exceptions and dependencies by name. The package lock changes when the workspace is added. No existing assertion fails when the new entries are added; each list-based test needs the new package or the new test files added, or it does not see them.

**Gated Edit 9 (approved).**

- (a) C7 gains, after "and `packages/trail-rung`, the shared rung view, which `dead-circuit-check` imports through its exported view, sweep, and types": ", and `packages/book-map`, the shared Book Map view, which `dead-circuit-check` imports through its exported view and types".
- (b) Requirement 1 criterion 3 becomes: "3. THE Dead_Circuit_Check `package.json` SHALL declare `@sentinel/skeleton-core`, `@sentinel/trail-rung`, `@sentinel/book-map`, `@fontsource/barlow-condensed` 5.3.0, and `@fontsource/ibm-plex-mono` 5.3.0 as dependencies, SHALL declare `vitest` and `fast-check` in `devDependencies` only, and SHALL use the same pinned versions of React, Vite, Tailwind, TypeScript, Vitest, and fast-check as `midnight-code-hunt`."
- (c) Additive edits, no assertion changed: both `vite.config.ts` and `tsconfig.json` gain the alias and path for `@sentinel/book-map`; both `package.json` files gain `"@sentinel/book-map": "0.1.0"`; each app gains an alias smoke test like `src/alias.smoke.test.ts`; `packageDeps.test.ts` gains the same expectations for the new package; both `check-fonts.test.ts` files add `packages/book-map/src` to the folders they walk; `specFiles.ts` and `trailRung.gates.test.ts` gain the new test files in their literal lists (or a new list file, as the earlier specs did).
- (d) `package-lock.json` changes once, by one `npm install` in the build (Open Question 12). No third-party package is added, so `THIRD_PARTY_LICENSES` does not change.

**Founder status.** Gated Edit 9 approved as written by Edward Baxter on November 24, 2026. The one `npm install` is allowed in the first build task (answer 12).

### Conflict 10: Spanish wording once for each place, against D3 (found)

**Existing text.**

- `.kiro/specs/spanish-book-terms/requirements.md`, Requirement 4 criterion 6 (line 99): "6. THE Midnight_Code_Hunt SHALL show the Pack_Wording once for each place the English text appears, and SHALL NOT merge, hide, or reuse a place." and criterion 4.2, last sentence, as the `trail-rung` Gated Edit 17 left it: "A trail step is a pick shown in a path, in a result row, or on a rung Contact, including the Keyword row and each Index click."
- Tests that count the places: `midnight-code-hunt/src/ui/SpanishTerms.test.tsx` line 277 (`expect(wordingEls()).toHaveLength(TERMS.length * 2);` in "renders on Guided options, on the accepted picks, and on the Guided end rows", lines 265 to 283) and the test at line 581, "adds the indicator, the wording, the labels, and the spaces between them, and nothing else" (it compares the feature-on screen with the feature-off screen); `midnight-code-hunt/src/ui/SpanishTerms.shipped.test.tsx` lines 78 and 82 (`expect(document.body.querySelectorAll("[lang]")).toHaveLength(withWording);` and `expect(labelEls).toHaveLength(withWording);`).

**Why.** D3 gives each marker "the same pick value the rung contact shows". On the Guided screen that value is the rung's pick node, which shows the Spanish wording and its edition label when Spanish Book Terms is on. A Marker that shows the same node is a further place for the English text, and the wording shows a third time. In the scratch copy, a Strip with the Spanish wording added after the rung on the Guided screen failed 16 tests: 14 cases of `SpanishTerms.shipped.test.tsx` (guided, one for each drill and Method), and `SpanishTerms.test.tsx` lines 265 and 581. A Marker with the English text only added nothing the feature-off screen did not hold. The wording also makes each Marker taller, which counts against the 96 CSS pixel Strip.

**Gated Edit 10 (not approved; only if the founder wants the wording on the Markers, Open Question 1).**

- (a) Requirement 4 criterion 2, last sentence, becomes: "A trail step is a pick shown in a path, in a result row, on a rung Contact, or on a Book Map marker, including the Keyword row and each Index click."
- (b) The counts at `SpanishTerms.test.tsx` line 277 become `TERMS.length * 3`; the test at line 581 treats the Book Map's value host as a feature host; and `SpanishTerms.shipped.test.tsx` `HOSTS` gains the selector for the Marker's value host so that lines 78 and 82 keep counting every host.
- (c) IF the founder answers "English only", the value of a Marker is the English text of the pick, requirement 2 criterion 3 reads "the English text of the pick the rung shows", and no assertion changes.

**Founder status.** Gated Edit 10 not approved and not needed (Edward Baxter, November 24, 2026). The answer is "English only" (answer 1): a Marker's value is the English text of the pick its contact shows, Requirement 2 criterion 3 says so, and no assertion of the Spanish Book Terms tests changes. Part (c) is what holds.

### Checked, no clash

- **Copy rules.** "Book map", "Each marker lights when you find that place in the book.", "Guided needs no book. Timed is practice with your own book.", "Try a Guided drill", and "Work a code calculation and see where its rule lives in the book." were stored in the copy files of the scratch copies and run through every rule of `test/support/bannedTerms.ts`, the step-count and time-savings patterns, the Method-name and mode-word rules, the content scan, and the reading-level tests. Midnight_Code_Hunt: 828 tests passed and one failed, the assertion of Conflict 1. Dead_Circuit_Check: 1081 of 1081 passed. No string conflicts with a copy rule. The word "marker" matches no rule.
- **The Try_Button against the existing picker tests.** With the button shown only for the id "box-fill-4-square", the counts of buttons and list items in `DrillPicker.test.tsx` and the order assertions of Conflict 2 passed, because no fixture drill has that id.
- **The Guided screen without a second timer.** `midnight-code-hunt/src/ui/GuidedScreen.rung.test.tsx` ("the whole Guided run starts no interval") and the trail-rung Requirement 10 criterion 11 stay true: the Book_Map starts none.
- **The picker draws no `<svg>`.** `midnight-code-hunt/test/content/trailRung.look.test.ts` ("draws no svg in the Shell on the picker") agrees with D6: the picker shows no Book_Map.
- **The art guards.** `dead-circuit-check/test/guards/art.guard.test.ts` and the steering line "Neither app draws moon, bat, cobweb, or pumpkin art" name those four motifs only; a book is not one of them.
- **No width script.** `dead-circuit-check/test/guards/noWidthScript.guard.test.ts` agrees with the CSS-only layout of Requirement 3.
- **Per-drill mode buttons.** Requirement 18 criterion 1 of the `midnight-code-hunt` spec is about the two buttons on each drill's card; the Try_Button is one picker-level button and adds none to a card.
- **Colors.** The Page_Icon uses values already in the apps' `theme.css`; `.kiro/steering/design-tokens.md` allows no new value, and none is added.

## Open Questions

Edward Baxter answered all 14 on November 24, 2026. Each answer is applied in the requirements above; none is pending.

1. **Does a Marker show the Spanish wording?** English only. A Marker's value is the English text of the pick its contact shows. The Spanish wording stays on the rung and is not shown on a Marker. No assertion of the Spanish Book Terms tests changes. (Requirement 2 criterion 3; Gated Edit 10 not approved and not needed.)
2. **What does the package do with more than 8 Markers?** As assumed. The package draws a list of any length. A test fails if any shipped lookup list is longer than 8 when the test runs. (Requirement 1 criteria 7 and 8; P5.)
3. **What does "no number and no Data_Set word" mean for the package scan?** No scan of every Data_Set word and no allow-list. The package scan bans the level names, the Method names, the calculator names, the app names, and the existing forbidden words, each list read at test time from the apps' own label and copy sources and from `test/support/bannedTerms.ts`, not typed into the test. "No number" means no code-book number and no table value; drawing coordinates and sizes are fine. (Requirement 1 criterion 6; Guard G-A.)
4. **Does the 96 CSS pixel ceiling count the label and the sentence, and where is it checked?** The Strip is the picture, its label, and its sentence together. The 96 CSS pixel ceiling is checked at 1280 wide. The rule that the Strip takes no width from the rung and does not change the rung's own size is checked at 1104, 1180, and 1280. (Requirement 3 criteria 5 and 6.)
5. **Who draws the one sentence?** The host passes the sentence in, and the package draws it inside the Strip. The package holds no on-screen word of its own. (Requirement 1 criterion 7; Requirement 5 criterion 5.)
6. **How is the meter reading fixed?** A smaller reading is accepted, inside these limits. The change is inside the `.tr-meter` rules of `packages/trail-rung/src/rung.css` only, as small as it can be, with no markup change. The reading and its unit stay on one line, with the state word on the line under it as today. The number is never smaller than 1rem. Measured by the founder side in Chrome on the live app on Nov 24, 2026, with only the first-line font size overridden, at 1180 and 1280 wide: at 1.125rem "29.25 CU IN." is on one line but "0.1197 SQ IN." still wraps; at 1.0625rem and at 1rem both are on one line. So 1.125rem does not pass. Design picks the largest size that keeps every shipped reading on one line in every Row_Layout case, and may also change the letter spacing of that first line if that allows a larger number. If no size of 1rem or more does it, change nothing for this and list it under Blocked. (Requirement 6 criteria 3, 4, and 7; Gated Edit 4 approved.)
7. **Real-browser measurements?** As assumed. Committed tests check the class and stylesheet contract and add no test dependency. Every number in pixels is a real-browser measurement recorded in the build report. (Requirement 3 criterion 13; Requirement 4 criterion 13; Requirement 6 criterion 5.)
8. **"Exactly one polite live region stays in each app."** As assumed. The Shell's region stays. This spec adds no live region and changes the count of none. (Requirement 3 criterion 9.)
9. **Where does the Dead Circuit Check sentence show?** Under the app name on every screen of Dead_Circuit_Check. (Requirement 5 criterion 4.)
10. **The 390 CSS pixel number.** The number stays 900. If the build measures 900 or more at 390 wide, record the measured value and adjust nothing. (Requirement 4 criterion 10.)
11. **Does the key `PROSE.pickerNecNote` keep its name?** The key keeps its name. (Requirement 5 criterion 1; Gated Edit 1.)
12. **May the build run `npm install` once?** Yes. One `npm install` in the first build task, then `npm ci`. (Gated Edit 9 (d).)
13. **Do the two Page_Icons differ?** The same mark in both apps, each file in its own app's colors. (Requirement 7 criterion 1.)
14. **Above or below the rung?** Below the rung, in both apps, so the rung does not move. (Requirement 3 criterion 3.)
