# Requirements Document

## Introduction

Instrument Panel changes Dead Circuit Check (App 2, `dead-circuit-check/`) into an instrument panel. The app draws the lookup trail and the checks its calculator makes as one rung, using the shared rung view that Midnight Code Hunt already uses (`packages/trail-rung`, workspace name `@sentinel/trail-rung`). The idea on screen is "find the rule, then use the rule". The lookup trail is drawn as contacts on one rung. After the trail contacts comes one contact for each check the calculator makes. The pilot light at the end comes on only when every check passes. The result is always in view.

This document holds requirements only. It has no design, no task list, and no code. It adds no calculator rule: every state on the rung comes from a status the calculator already returns. It changes no table value, rule value, trail, hint, citation, or why sentence.

The founder's decisions of November 21 and November 22, 2026 (D1 to D11) are recorded in "Founder Decisions Recorded". Every on-screen string below is given as the founder wrote it. This document adds no wording of its own to any on-screen string. Where a decision cannot be built without changing an existing requirement, steering rule, or test, the case is listed under Conflicts with a numbered Gated Edit. No Gated Edit is carried out by this spec; each stays a build task. The founder decided every Gated Edit and answered every Open Question on November 22, 2026; the decisions are recorded under "Founder Decisions Recorded", under Conflicts, and under Open Questions, and are applied in the requirements.

**Tiers.** The requirements are grouped so that later phases can order the work by tier.

| Tier | Requirements | What it holds |
|---|---|---|
| Tier 1 | 1 to 7 | The rung model, the Live calculator rung, the readout, look and themes, presets and the first screen, layout, access |
| Tier 2 | 8 to 10 | The count grid, the desktop layout, the end screen rung and the sweep rules |
| Tests | 11 and 12 | Property tests for the model, and rendered, content, and guard tests |

Each requirement names the item of the founder's brief it covers (A to K). Requirement 2 shows the rung in its final state at once. The sweep of the shared rung belongs to Requirement 10.

**Data.** This spec assumes nothing about how many conductor sizes, trail steps, presets, or calculators the Data_Sets hold. Every test reads counts from the Data_Sets or from fixtures at run time. The Preset values of Requirement 5 are the founder's own values and are the one place where a key and a count are written down. This document contains no Spanish and no code-book text.

**How this document was checked.** The existing requirements, steering files, source, and tests were read in full for the files named in the brief. The new strings of D1 were run against `test/support/bannedTerms.ts`, the step-count and time-savings patterns of `test/content/copy-rules.test.ts`, and the reading-level measure. Experiments for the Conflicts section (the default Preset, the second Preset, removing the art, bundling the fonts) were made in a copy of the repository outside the repository folder. No file of the repository other than this one changed.

**Out of scope.** The Motor_Diagram redraw (token substitution is in scope; see Requirement 4 criterion 10); `packages/trail-rung`; `midnight-code-hunt/`; `packages/checked-facts-mcp`; `packages/skeleton-core`; every existing table value, rule value, trail, hint, citation, and why sentence; the calculators' math; method names and order; the footer; Spanish Book Terms. No Spanish and no code-book text is written here.

## Founder Decisions Recorded

Edward Baxter, Sentinel Learning Inc., November 21 and November 22, 2026. Written in as given.

**D1. On-screen words**, stored as written here and shown in capitals by styling where the rung does so:

- Contact states, the same strings as Midnight Code Hunt: "Closed"; "Open"; "Open — fault" (the dash is U+2014 with one space each side); "No power". Rail tags: "L1" and "L2".
- Check contact labels: "Fill check" (box fill and conduit fill); "Conductor check" and "Breaker check" (motor branch circuit), in that order.
- The light's label is "Result". Under an unlit light: "Open circuit" when a check failed; "No result yet" when there is no result. A lit light shows no word under it: the shared view has no such slot (`RungView.tsx` prints the unlit word only), and the meter carries the state word.
- Meter, box fill and conduit fill: the reading is the main number of the result with its unit, formatted as the result list formats it; the state word is the existing status word for the limit rule ("Within the limit" or "Over the limit").
- Meter, motor branch circuit: the reading is the table current with its unit. State word when the light is lit: "Both checks clear". When it is unlit: the existing status word of the first check that failed, conductor before breaker.
- Before there is a result: the meter shows "--" and no state word.
- The word "Energized" appears nowhere in Dead Circuit Check.
- New preset label: "Overfilled box".
- Every new string above is a label, not a sentence: it belongs with the FIXED or LABELS strings in `dead-circuit-check/src/copy/strings.ts`, not with PROSE. Check each one against `test/support/bannedTerms.ts` and the reading-level test. If a string conflicts with a copy rule, do not stop: record it in Conflicts with the exact rule and file.

Amended Nov 22, 2026: the word under an unlit light is "Open circuit" when a Fault_Contact exists, and "No result yet" in every other unlit case; the meter state word of an unlit light is the existing status word of the Fault_Contact's own check, and there is none when no Fault_Contact exists; the label "Undersized conductor" (decision N1) is a new string of the same kind and is stored once with the FIXED or LABELS strings.

Amended Nov 22, 2026: Change M1 (N2): when a motor Fault_Contact exists, the meter state word and the Readout state word are the Check label, a colon, one space, then that Check's existing status word ("Conductor check: Too small" or "Breaker check: Over the maximum"), built from the stored strings with no new literal; box fill and conduit fill keep "Over the limit", and "Both checks clear" is unchanged.

**D2. What the rung shows on the Live calculator.** One contact for each row of the selected Method's trail, in trail order, keyword first, each drawn Closed, with its level name as the label and its value as the pick. Then the check contacts, each with its label from D1 and its pick showing the calculator's existing formatted result value for that check (or "--" when there is no result yet; no invented prose). A check that passes is Closed. The first check that fails is the fault. A check after a fault reads "No power". A check with no result yet reads "Open". The light is lit if and only if there is a result and every check passed. The rung adds no rule: each check state comes only from the status the calculator already returns.

Amended Nov 22, 2026: the rung is a series circuit. Power stops at the first Check_Contact that is not Closed. While every check so far has the status "within", each of those contacts is Closed. The first check whose status is not "within" stops the power: its contact is the fault when its status is "over", and Open when it has no status or when there is no result. Every check contact after it reads "No power", whatever its own status is. A check keeps its value as its pick in every state ("--" when there is no result).

**D3.** The rung does not replace the words. Every existing Status_Label, the result list, the hint, and the citation stay. For the motor, the existing words and Diagram still state the conductor result and the breaker result each on its own, even when the rung shows "No power" on the breaker contact.

**D4. Readout.** One compact readout shows the same reading and state word as the meter (or "--" when there is no result yet). It stays pinned in view at all times on the Live calculator at every width from 320 to 1920 CSS pixels, including the first screen with the first preset active, without scrolling and without obscuring focused controls. It is not a second live region.

**D5. Inputs.** The box fill count inputs are shown as one grid built from the Data_Set: one row for each group (Conductors, Devices, Equipment grounds), one column for each conductor size. Every input keeps a visible label and an accessible name that holds its group and its size, and a target of at least 44 by 44 CSS pixels.

**D6. Presets.** Box fill gains a second preset, live calculator only: key "overfilled-box", label "Overfilled box", box "sq-4-1-1-2", clamps "none", conductors 13 of "12-awg", no devices, no grounds. It has no why sentences and is not offered in Work it step by step. On initial load of each calculator (and when switching to a calculator with no user edits yet), its first preset is loaded by default so the first screen shows a live result immediately. Clearing inputs still reaches the empty ("No result yet" / "--") state.

Amended Nov 22, 2026: "Clearing inputs still reaches the empty state" no longer holds as written. The form gets no new control and no change; the no-result state is reached by an invalid input. The sweep plays when a first preset loads by default, on first load and when the user switches Calculator. The motor Data_Set also gains a Live calculator only preset (decision N1).

**D7. Motion.** The sweep of the shared rung plays when a preset becomes active and when the end screen of Work it step by step opens. When the user changes an input, the rung shows its final state at once, inside the existing 100 millisecond rule. With the reduced-motion setting on, the final state always shows at once. No sound in Dead Circuit Check.

**D8.** End screen of Work it step by step: the same rung, every contact Closed and the light lit, above the existing full path.

Amended Nov 22, 2026: the end screen rung is built from the Calculator_Result that `calculate` returns for the Preset inputs plus the sizes the user accepted in the Pick the size Stage. Its check states come from that result and are not asserted.

**D9. Look.** The same state colors in both apps: amber for live, crimson for the fault and for over the limit, cold slate for no power. Color is used for state only; the green "ok" token goes, and every mark keeps its shape and its words. The bat, cobweb, moon, and pumpkin art is removed from every screen. The moon and sun icons inside the theme changer stay. The app name and the midnight wording stay. Fonts: Barlow Condensed for labels and headings, IBM Plex Mono for numbers, shipped inside the build from @fontsource/barlow-condensed and @fontsource/ibm-plex-mono 5.3.0, with the same font check Midnight Code Hunt has. No request to another host.

**D10. Themes.** Both themes stay, dark by default. Starting values for the dark theme, the same as Midnight Code Hunt: live #f5c400, fault #ff4558, dead metal #5f6a7b, dead text #8d97a6, panel #11141a, plate #171b22, hairline #272d38, ink #eef0f2, muted #a6afbb, page #050607. Light theme values are proposed in design. The contrast test is the authority in both themes: at least 3:1 for each shape that carries state and 4.5:1 for text.

**D11. The shared package.** Dead Circuit Check uses packages/trail-rung as it is, through its exported view, sweep, and types, and sets the --rung-* tokens for each theme. This spec changes no file in packages/trail-rung and no file in midnight-code-hunt. If you find the package must change, do not decide it: list it under Conflicts with the smallest change and why.

**N1. A second motor Preset.** The motor Data_Set gains a second Preset, Live calculator only: key "undersized-conductor", label "Undersized conductor", motor "5-hp", voltage "208-v", phase "three-phase", chosenConductor "14-awg", chosenBreaker "40-a". It has no why sentences, is a Live_Only_Preset, and follows "5 HP motor" in Data_Set order. The label is stored once with the FIXED or LABELS strings. Run through the motor Calculator on the shipped Data_Set it must return the conductors status "over" and the breaker status "within"; the test reads both from `calculate` at test time and holds no current as a literal. The "5 HP motor" Preset does not change: it keeps no chosen conductor and no chosen breaker, and `test/data/shipped.values.test.ts` keeps its assertions on it. "5 HP motor" stays the First_Preset of the motor Calculator.

**Gated Edit decisions.** Gated Edits 1, 2, 3, 4, 6, 7, 8, 9, 10, 11, and 12 are approved as written. Gated Edit 5 is approved and restated for five Presets (decision N1); its part (g), the `clearInputs` test helper, is approved as written. Conflict 13 is agreed: no change to `packages/trail-rung`. The older `dead-circuit-check` `design.md` and `tasks.md` stay as history.

**N2. Design answers, Nov 22, 2026.** Edward Baxter answered the three questions that the design (commit 387d5c5) put to him, and made Change M1.

1. Yes. The build may edit `dead-circuit-check/src/ui/diagrams/MotorDiagram.fit.test.tsx` line 90 from `fill-surface` to `fill-panel`. It is recorded as Gated Edit 2 (g), approved. No `surface` alias is kept.
2. Yes. The alias resolution lives in a new `resolveAliases` helper applied after the light-theme merge. Gated Edit 2 (d) is restated that way, approved.
3. Yes. The Rung_Model_Function takes no Data_Set. Requirement 1 criterion 1 is changed to match design section 2.4.

Design section 10.4 items 3 and 5 are accepted as the design describes them.

CHANGE M1 (the motor Meter word). When a motor Fault_Contact exists, the Meter state word and the Readout state word are the Check label, a colon, one space, then that Check's existing status word, built from the stored strings and holding no new literal: "Conductor check: Too small" or "Breaker check: Over the maximum". Reason: the motor reading is the table current, and a bare "Too small" next to it reads as if the current were too small. Box fill and conduit fill do not change: their state word stays "Over the limit". "Both checks clear" does not change. Update every place this touches: the recorded D1 (one "Amended Nov 22, 2026:" line), Requirement 1 criterion 7 and the table of criterion 14, design sections 2.4 and 7.3, the Readout height estimate of section 5.3 with the longest state word, and tests P09, P13, and D10. Run the transcript probe again for the "Undersized conductor" rung and for a 5 HP motor at 230 V with the conductor "14-awg" and the breaker "50-a", and print both in design section 7.3. If the Readout cannot hold its reading and state word in two lines at 320 CSS pixels, do not shorten the words: say so under Blocked.

**N3. Rules for tasks.md.** These sixteen rules govern `tasks.md`, word for word.

1. A builder who reads only tasks.md, design.md, and requirements.md can finish the build. Nothing may point to this chat.
2. Follow the build order of design section 12: Tier 1, Tier 2, then the end. Each task names its files, the criteria it covers, and the tests it adds or edits.
3. Every edit of design section 10.2, and Gated Edit 2 (g), appears in exactly one task. Give the count at the end of the file and say how you checked it.
4. Every test of design section 11 (each P, D, and G row) appears in exactly one task. Give that count at the end of the file too.
5. Task 1 is the one npm install of the build (the two font packages and the workspace dependency). If a package fails to install, stop and report.
6. One commit for each task, with the message "instrument-panel: task N, " followed by a few words. Push at each checkpoint and at the end.
7. Each tier ends with a checkpoint task: a fresh npm ci at the repository root, then npm run verify at the repository root, with the exit code and the test count of each workspace recorded. If it fails, stop and report. Do not start the next tier.
8. A guard test counts only after it has been shown to fail: for each guard of design section 11.3, the task that adds it also runs its Planted_Case, records the failing output, restores the file, and shows git status clean.
9. No test and no task may hold a count of the shipped data as a literal. Counts are read at run time.
10. No optional task. No task marked with an asterisk. Every task is required.
11. When a test, a rule, or a requirement rejects something, do not work around it, do not delete or weaken a requirement or a test, and do not change a file under packages/trail-rung, midnight-code-hunt, packages/skeleton-core, or packages/checked-facts-mcp. Stop, commit nothing more, and report which task and which rule.
12. Add no on-screen wording that requirements.md does not give, and no code-book text.
13. The last task writes .kiro/specs/instrument-panel/build-report.md: every task's commit hash; the test count of each workspace; the edit-list gate B04 printing RESULT: OK; the output of git diff --stat from commit 387d5c5 to HEAD for packages/trail-rung, midnight-code-hunt, packages/skeleton-core, and packages/checked-facts-mcp, which must print nothing; each guard's real-file proof (B02); the added size of dist; and the browser measurement B01. If no browser can start in the build session, write that plainly under B01 and record no measured number: an estimate is never written as a measurement.
14. The build delivers on the branch instrument-panel only. No merge to main and no pull request.
15. Tasks are checked off in tasks.md as they finish.
16. Tasks run one at a time, in the order written. Write each task so that it depends on the task before it, and say in the Build rules that no two tasks run at the same time.

**N4. Fix round 1, Nov 22, 2026.** Edward Baxter, after the founder side measured the build at commit 437ca27 in a real browser (headless Chrome, the built dist). This entry holds the measurement, the three defects, and decisions F1 to F4 in full.

What the founder side measured: everything functional passes. There is no sideways scroll, every contact is inside its rung, and every state word is correct, at 320, 390, 1000, 1104, 1180, 1280, and 1920 CSS pixels.

- Defect 1. The Rung_Band is far below the first screen. Its top edge, from the top of the page, with the first Preset loaded: 1132 px (box fill) and 1798 px (motor) at 1280 wide; 2064 px (box fill) and 3150 px (motor) at 390 wide. The rung is the idea of the app and nobody sees it without a long scroll.
- Defect 2. The open finding of task 23 in build-report.md is confirmed: when the page is scrolled to the Rung_Band, the Readout covers its first 45 px or so.
- Defect 3. In the row layout the Meter reading breaks onto two lines ("29.25 CU" then "IN." at 1280 wide).

FOUNDER DECISIONS FOR THIS ROUND

F1. Page order on the Live calculator, at every width, in the DOM and on screen: the Mode choice and the Calculator choice (as now); the Readout (as now); the Preset buttons, in the page column, no longer inside the controls column; then the whole Trail_Panel, unchanged inside (its heading, the Method choice, the Rung_Band at full width, then the hint and the citation); then the two columns (the controls without the Preset buttons on one side; the Diagram, status, and result list on the other, as now); then the footer. Tab order equals this order. Nothing else about the columns changes. The step mode and its end screen do not change. No string changes.

F2. The fix proposed with that finding in build-report.md is approved: the Rung_Band gets scroll-margin-top equal to the existing --readout-offset in dead-circuit-check/src/styles/index.css, so that scrolling or focusing to the band never puts its top under the Readout. Give the Trail_Panel heading the same margin.

F3. The Meter reading stays on one line in the row layout from 1104 to 1920 CSS pixels. Do it only in dead-circuit-check's own stylesheet or by how the app composes the band, with no sideways scroll and no contact pushed out of its rung. If it cannot be done without changing packages/trail-rung, change nothing for F3 and list it under Blocked.

F4. Acceptance, measured in a real browser on the built dist, with the first Preset loaded:
  - At 1280 wide by 800 tall: for box fill (Index Keyword Lookup), conduit fill, and motor (Index Keyword Lookup), the whole Rung_Band, top edge to bottom edge, lies within the first 800 px of the page.
  - At 390 wide: the Preset buttons come before the Rung_Band and the band's top edge is less than 900 px from the top of the page.
  - At 320, 390, 1000, 1104, 1180, 1280, and 1920: no sideways scroll; every contact inside its rung; after scrollIntoView on the Rung_Band the Readout overlaps it by 0 px; the Readout stays in view; a focused control is never under the Readout.

Scope of this round, as given with the decisions: the fence of N3 rule 11 holds (no file under packages/trail-rung, midnight-code-hunt, packages/skeleton-core, or packages/checked-facts-mcp; no dependency added; no npm install; npm ci is allowed). No on-screen wording and no code-book text is added. If an F4 number is not met, the measured value is recorded and the number is not adjusted. The existing tests that assert the old order are edited under "Gated Edit 13 (page order), approved" (design section 10.2); only assertions about the order or position of the Preset buttons, the Trail_Panel, and the Rung_Band may change under it.

## Glossary

- **Dead_Circuit_Check**: App 2, the static app in `dead-circuit-check/`.
- **Midnight_Code_Hunt**: App 1, the static app in `midnight-code-hunt/`. This spec changes nothing in it.
- **Shared_Rung**: The workspace package `packages/trail-rung` (`@sentinel/trail-rung`). This spec changes nothing in it.
- **Shared_View**: The `RungView` component that the Shared_Rung exports. It takes `steps`, `railTags`, `light`, `meter`, `meterPending`, `frame`, and an optional `trailing`, and draws every word from those props.
- **Shared_Sweep**: The sweep code that the Shared_Rung exports: `useRungSweep`, `sweepFrame`, `staticFrame`, `sweepLastTick`, and `SWEEP_TICK_MS`.
- **Rung_Tokens**: The eleven names the Shared_View stylesheet reads: `--rung-live`, `--rung-fault`, `--rung-dead`, `--rung-dead-text`, `--rung-plate`, `--rung-hairline`, `--rung-ink`, `--rung-muted`, `--rung-night`, `--rung-font-label`, and `--rung-font-number`. The stylesheet reads them with no fallback value. THE Book_Map stylesheet reads only names of this list.
- **Calculator, Data_Set, Preset, Live_Calculator, Step_By_Step, Stage, Trail_Panel, Method, Status_Label, Diagram, Theme_Changer, Sentinel_Link, Shell, Footer_Disclaimer, Red_Token**: As defined in the `dead-circuit-check` spec.
- **Selected_Method**: The Method chosen in the Trail_Panel on the Live_Calculator (Index Keyword Lookup or Table of Contents Lookup). On the Step_By_Step end screen it is the Method the user worked in the Find the rule Stage.
- **Trail_Row**: One row that `trailRows` returns for a trail: the keyword row first, then each step of the trail in order.
- **Calculator_Result**: The value a Calculator's `calculate` returns: an invalid-input result, or an ok result that holds `overall`, `parts`, `numbers`, `usedKeys`, and `candidates`.
- **Result_Present**: True when the Calculator_Result is an ok result. An invalid-input result is "no result".
- **Check**: One judgment a Calculator makes. Box fill and conduit fill each make one, the fill part. The motor branch circuit makes two, the conductors part and then the breaker part.
- **Check_Status**: The `status` of the part that stands for a Check: "within", "over", or null. Null means nothing was chosen to judge. Only the motor parts can be null.
- **Contact**: The element of the rung that stands for one Trail_Row or one Check. Its place on the rung, counted from 1, is its Position.
- **Trail_Contact, Check_Contact**: A Contact for a Trail_Row, and a Contact for a Check.
- **Contact_State**: One of four states shown with the words "Closed", "Open", "Open — fault" (the dash is U+2014 with one space on each side), and "No power". In the Shared_View they are the states `closed`, `open`, `fault`, and `unpowered`. "Fault" names the state "Open — fault".
- **Fault_Contact**: The one Contact in the Fault state. A rung has at most one. It exists if and only if the first Check whose Check_Status is not "within" has the Check_Status "over".
- **Light**: The pilot light at the end of the rung. Its label is "Result". It is lit or unlit.
- **Meter**: The reading beside the Light: a reading and an optional state word.
- **Readout**: The one compact element of Requirement 3. It shows the same reading and state word as the Meter.
- **Rung_Model**: The value that describes one rung: its ordered Contacts (label, pick, Contact_State), the Light (lit or not, and its unlit word), and the Meter (reading and state word).
- **Rung_Model_Function**: The pure function of Requirement 1 that builds a Rung_Model.
- **Contact_Count**: The number of Contacts on one rung. It is the number of Trail_Rows of the Selected_Method plus the number of Checks.
- **Row_Layout, Column_Layout**: The two layouts of the Shared_View. The Row_Layout starts at 62rem for a Contact_Count of 0 to 4 and at 73rem for a Contact_Count of 5. A Contact_Count of 6 or more never uses it (trail-rung Requirement 5 criterion 2).
- **Rung_Band**: A full-width part of the page that holds the Trail_Panel and sits outside every side-by-side column (Requirement 6).
- **Count_Grid**: The grid of box fill count inputs of Requirement 8.
- **Live_Only_Preset**: A Preset that the Data_Set marks as shown on the Live_Calculator only. It is not offered in Step_By_Step. The Presets "Overfilled box" and "Undersized conductor" are Live_Only_Presets.
- **First_Preset**: The first Preset of a Calculator, in Data_Set order, that has a button (it does not refer to a missing entry).
- **Accepted_Sizes**: The sizes the user accepted in the Pick the size Stage of Step_By_Step, one for each pick of that Stage, as the keys held in the Step_By_Step state.
- **End_Result**: The Calculator_Result that `calculate` returns for the Preset inputs together with the Accepted_Sizes written into the inputs they stand for (Requirement 10 criterion 2).
- **Check_Value**: The value a Check_Contact shows as its pick: for box fill the "Volume needed" value, for conduit fill the "Total conductor area" value, for the motor Conductor check the "Minimum conductor ampacity" value, and for the motor Breaker check the "Largest breaker allowed" value, each formatted as the result list formats it.
- **Tick_Source**: The one injected source of ticks the sweep reads, so that tests advance the sweep without real time.
- **Reduced_Motion**: The user setting `prefers-reduced-motion: reduce`.
- **State_Color_Tokens**: The theme tokens of D10: live, fault, dead metal, dead text, panel, plate, hairline, ink, muted, and page.
- **Guard_Test**: A test that scans files or styles for a rule. Every Guard_Test is paired with a Planted_Case.
- **Planted_Case**: A deliberately bad input (a text, a temporary folder, or a one-line change to a real file) on which a Guard_Test must fail, naming the offender.

## Requirements

The requirements are numbered 1 to 12 and grouped by tier.

## Tier 1

### Requirement 1: Rung Model for Dead Circuit Check (brief item A, decisions D1, D2, D3)

**User Story:** As an electrician, I want the rung to show which check failed and what that leaves without power, so that I see where the circuit breaks.

#### Acceptance Criteria

1. THE Rung_Model_Function SHALL be a pure, deterministic function. IT SHALL take the Trail_Rows of the Selected_Method, the Calculator kind (box fill, conduit fill, or motor branch circuit), and the Calculator_Result, and SHALL return a Rung_Model. IT SHALL take no Data_Set: every label comes from `copy/strings.ts` and every value from the Calculator_Result. IT SHALL read no clock, storage, DOM, or random source, SHALL NOT modify its input, and SHALL NOT call `calculate`.
2. THE Rung_Model SHALL hold one Trail_Contact for each Trail_Row, in trail order, keyword first. EACH Trail_Contact SHALL carry the level name of its row as its label (the name the Trail_Panel shows today for that level, "Keyword" for the keyword row), the value of its row as its pick, and the Contact_State Closed, whatever the Calculator_Result is.
3. AFTER the Trail_Contacts, THE Rung_Model SHALL hold one Check_Contact for each Check, in this order, with these labels stored as written: "Fill check" for the fill Check of box fill and of conduit fill; "Conductor check" and then "Breaker check" for the two Checks of the motor branch circuit.
4. THE Rung_Model_Function SHALL set the Contact_State of each Check_Contact as a series circuit, from the Check_Status alone, going through the Checks in order. WHILE every Check so far has the Check_Status "within", each of those Contacts is Closed. THE first Check whose Check_Status is not "within" stops the power: its Contact is the Fault_Contact when its Check_Status is "over", and it is Open when it has no status or when there is no result. EVERY Check_Contact after that Contact is "No power", whatever its own Check_Status is.
5. EACH Check_Contact SHALL carry its Check_Value as its pick, in every state, including "No power". WHEN there is no result, the pick SHALL be "--" and no other text.
6. THE Light SHALL be lit if and only if Result_Present is true and every Check has the Check_Status "within". THE Light label SHALL be "Result". THE word under an unlit Light SHALL be "Open circuit" when a Fault_Contact exists, and "No result yet" in every other unlit case. A lit Light SHALL show no word under it.
7. THE Meter reading SHALL be the "Volume needed" value with its unit for box fill, the "Total conductor area" value with its unit for conduit fill, and the "Table current" value with its unit for the motor branch circuit, each formatted as the result list formats it, and "--" when there is no result. THE reading SHALL NOT depend on any Contact_State. THE Meter state word SHALL be: "Within the limit" for box fill and conduit fill, and "Both checks clear" for the motor branch circuit, when the Light is lit; for box fill and conduit fill, the existing status word of the fill Check, "Over the limit", when a Fault_Contact exists; for the motor branch circuit, when a Fault_Contact exists, the label of the Fault_Contact's own Check, a colon, one space, then that Check's existing status word ("Conductor check: Too small" or "Breaker check: Over the maximum"), built from the stored strings with no new literal; and no state word in every other case. The Readout state word is the Meter state word.
8. THE Rung_Model SHALL hold one Readout value equal to the Meter reading and state word.
9. THE Rung_Model_Function SHALL add no rule. EACH Check_Contact state, the Light, and the Meter state word SHALL depend only on whether there is a result and on the Check_Status of each Check. THEY SHALL NOT depend on `numbers`, `usedKeys`, `candidates`, `breakdown`, or `overall`.
10. THE Rung_Model SHALL have at most one Fault_Contact. NO Contact after a Contact that is not Closed SHALL be Closed. A Fault_Contact SHALL exist if and only if the first Check whose Check_Status is not "within" has the Check_Status "over". WHEN the Light is lit, every Contact SHALL be Closed and there SHALL be no Fault_Contact.
11. THE Rung_Model SHALL hold the Shared_Sweep input for the rung (the list of Contact_States and the lit flag), built so that the Shared_Sweep ends lit if and only if the Rung_Model's Light is lit.
12. THE Rung_Model_Function SHALL live in `dead-circuit-check/src/logic/`, not in a React component file, and SHALL import no module that reads a clock or a store. THE words it uses SHALL come from `copy/strings.ts` (Requirement 4 criterion 12).
13. FOR ALL inputs, calling the Rung_Model_Function twice with the same arguments SHALL return equal results.
14. THE Rung_Model_Function SHALL give exactly the results of the following table, one row for each combination of Check statuses of each Calculator kind. In the table, "no status" is the Check_Status null, "Open", "Closed", and "No power" are Contact_States, and a Light that shows no word has an empty word. The Meter reading is "--" with no state word in the no-result rows and the value of criterion 7 in every other row.

| Calculator kind | No result, or Check statuses (first Check / second Check) | Check_Contact states (first, second) | Light | Word under the Light | Meter state word |
|---|---|---|---|---|---|
| Box fill, conduit fill | no result | Open | unlit | No result yet | none |
| Box fill, conduit fill | within | Closed | lit | none | Within the limit |
| Box fill, conduit fill | over | Open — fault | unlit | Open circuit | Over the limit |
| Motor | no result | Open, No power | unlit | No result yet | none |
| Motor | within / within | Closed, Closed | lit | none | Both checks clear |
| Motor | within / over | Closed, Open — fault | unlit | Open circuit | Breaker check: Over the maximum |
| Motor | within / no status | Closed, Open | unlit | No result yet | none |
| Motor | over / within | Open — fault, No power | unlit | Open circuit | Conductor check: Too small |
| Motor | over / over | Open — fault, No power | unlit | Open circuit | Conductor check: Too small |
| Motor | over / no status | Open — fault, No power | unlit | Open circuit | Conductor check: Too small |
| Motor | no status / within | Open, No power | unlit | No result yet | none |
| Motor | no status / over | Open, No power | unlit | No result yet | none |
| Motor | no status / no status | Open, No power | unlit | No result yet | none |

### Requirement 2: The Rung in the Live Calculator Trail_Panel (brief item B, decisions D2, D3)

**User Story:** As an electrician, I want the lookup trail and the checks drawn as one rung where the trail was, so that I see how the rule leads to the result.

#### Acceptance Criteria

1. THE Trail_Panel of the Live_Calculator SHALL keep its heading "where this rule lives in the book", the "Unconfirmed trail" label where it shows today, and its Method choice. THE rung SHALL take the place of the list of trail rows, under the heading and the Method choice, and SHALL be drawn by the Shared_View. THE hint and the citation SHALL stay under the rung. THE Book Map of the book-map spec SHALL sit in the Rung_Band with the rung, as one strip directly above or directly below it.
2. THE rung SHALL be built from the Rung_Model of Requirement 1 and shown with these words: rail tags "L1" and "L2", the Contact_State words of the Glossary, the Check_Contact labels of Requirement 1 criterion 3, the Light label "Result", and the unlit word and Meter text of Requirement 1 criteria 6, 7, and 14.
3. THE rung SHALL follow the Selected_Method. WHEN the user changes the Method, THE Trail_Contacts SHALL change at once to the rows of the new Method, and THE Check_Contacts SHALL not change.
4. WHEN the user changes an input, THE rung (every Contact_State, the Light, and the Meter) SHALL show its final state in the same event turn, inside the 100 millisecond rule of Requirement 10 criterion 4 of the `dead-circuit-check` spec.
5. WHEN a Calculator_Result is invalid, THE rung SHALL stay on screen and show the no-result state: Trail_Contacts Closed, the first Check_Contact Open and every later Check_Contact "No power", every Check_Contact pick "--", the Light unlit with "No result yet", and the Meter "--" with no state word.
6. THE rung SHALL NOT replace any existing words. EVERY existing Status_Label, the result list, the hint, the citation, the Standing_Note, and the Breaker_Explanation_Line SHALL stay with the text and in the places they have today, and THE Diagram SHALL stay.
7. FOR the motor branch circuit, THE existing words and the Motor_Diagram SHALL state the conductor result and the breaker result each on its own, from its own Check_Status, even when the rung shows "No power" on the breaker contact.
8. THE rung SHALL add no heading, no live region, no button, no link, and no other control (Requirement 7).
9. THE Dead_Circuit_Check SHALL pass the Shared_View only its documented props, and SHALL give each Contact a stable key and its Position.

### Requirement 3: The Readout (brief item C, decision D4)

**User Story:** As an electrician, I want the reading and its state word always in view, so that I never scroll to find the answer.

#### Acceptance Criteria

1. THE Live_Calculator SHALL show one Readout. IT SHALL show the same reading and the same state word as the Meter, and SHALL show "--" with no state word when there is no result.
2. THE Readout SHALL stay pinned in view at every scroll position on the Live_Calculator, at every viewport width from 320 to 1920 CSS pixels, including the first screen with the First_Preset active, without the user scrolling.
3. THE Readout SHALL stay pinned relative to the viewport. NO ancestor of the Readout SHALL clip or scroll its overflow in a way that makes the Readout stop at that ancestor. [Conflict 11]
4. THE Readout SHALL NOT hide a control that has keyboard focus. WHEN a control receives focus, THE page SHALL leave it fully visible below or beside the Readout (for example by a scroll padding or scroll margin equal to the height of the Readout).
5. THE Readout SHALL NOT be a live region: no `role="status"`, `role="alert"`, `role="log"`, `aria-live`, or `aria-atomic` on it or on any element inside it.
6. THE Readout SHALL have text. ITS text SHALL always equal the text of the reading and the state word of the Rung_Model Meter.
7. THE Readout SHALL update in the same event turn as the Calculator_Result, inside the 100 millisecond rule. IT SHALL NOT wait for the sweep (Requirement 10 criterion 8).
8. THE Readout SHALL be compact: the reading and the state word on one line when they fit, and on at most two lines when they do not. IT SHALL have no heading and no accessible name beyond its text. THE design states its height in CSS pixels at 320 wide and at 1280 wide.
9. THE Readout SHALL meet the text contrast of Requirement 4 criterion 2 in both themes. ITS number SHALL use the number font (Requirement 4 criterion 7).
10. THE Readout SHALL show only on the Live_Calculator. IT SHALL NOT show on the Step_By_Step screens, the production empty message, or the waiting message.

### Requirement 4: Look and Themes on Every Screen (brief item D, decisions D9, D10, D11)

**User Story:** As a learner who uses both apps, I want the same state colors, fonts, and clean look in Dead Circuit Check as in Midnight Code Hunt, so that the two read as one product.

#### Acceptance Criteria

1. THE Dead_Circuit_Check SHALL use amber for a live state, crimson for the fault and for over the limit, and cold slate for anything without power, the same colors Midnight_Code_Hunt uses. COLOR SHALL be used for state only. A state SHALL NEVER be shown by color alone: every mark keeps its shape and its words.
2. THE dark theme SHALL start from these values, the same as Midnight_Code_Hunt: live `#f5c400`, fault `#ff4558`, dead metal `#5f6a7b`, dead text `#8d97a6`, panel `#11141a`, plate `#171b22`, hairline `#272d38`, ink `#eef0f2`, muted `#a6afbb`, page `#050607`. THE light theme values SHALL be proposed in design and SHALL keep the same hue families (amber, crimson, slate). THE contrast test (`test/content/contrast.test.ts`, extended as Requirement 12 criterion 12 says) is the authority in both themes: at least 3:1 for each shape that carries state and at least 4.5:1 for text, on the page, panel, and plate colors of that theme. A value SHALL change only if that test requires it, and the change SHALL be reported with the value, the pair, and the ratio.
3. BOTH themes SHALL stay, dark by default, with the Theme_Changer as today. ITS moon and sun icons SHALL stay.
4. THE Dead_Circuit_Check SHALL set every Rung_Token under each theme as a reference to the theme tokens, with no color literal and no font name, so that a theme change restyles the rung without a remount. EVERY Rung_Token the Shared_View stylesheet reads SHALL be set, found by reading `rung.css` at test time.
5. THE green `ok` token SHALL be removed. NO class, style, or token reference in `dead-circuit-check/src` SHALL name a removed token (`ok`, `motif`, `motif-warm`, and `surface` once it is replaced by panel and plate).
6. THE bat, cobweb, moon, and pumpkin art SHALL be removed from every screen, and no component or import for it SHALL remain. THE app name "Dead Circuit Check", the page title, and the Switcher_Link text "Midnight Code Hunt" SHALL stay as they are.
7. THE fonts SHALL be Barlow Condensed for labels and headings and IBM Plex Mono for numbers, shipped inside the build from `@fontsource/barlow-condensed` 5.3.0 and `@fontsource/ibm-plex-mono` 5.3.0, pinned to those exact versions and imported from the app entry. THE build SHALL import only the weights and the Latin subset the screens use. "Numbers" means the Readout reading, the Meter reading, the Position numbers, and the values of the result list.
8. THE Dead_Circuit_Check SHALL make no request to another host for a font, an image, or a script. THE package SHALL have a `check:fonts` script that does what `midnight-code-hunt/scripts/check-fonts.mjs` does: it fails when a file under `dist` holds a font address that starts with `http` (inside a CSS `url(...)`, or any `http` address ending in `.woff2`, `.woff`, `.ttf`, or `.otf`), and fails when `dist` holds no `.woff2` file. THE `verify` script SHALL run it after `check:bundle`.
9. THE root file `THIRD_PARTY_LICENSES` already names both fonts at version 5.3.0 and SHALL stay as it is. NO font file and no license text SHALL sit under `dead-circuit-check/src`.
10. EVERY Diagram color SHALL come from a State_Color_Token. WHERE a Diagram or a chip showed the within-limit state in green, it SHALL use the live color. WHERE it showed the over-limit state in red, it SHALL use the fault color. THE box content bands that use `primary` today SHALL use `ink` at their present opacities. EVERY shape, word, hatch, dashed outline, and icon of Requirement 11 criterion 10 of the `dead-circuit-check` spec SHALL stay.
11. WHERE a color marks a selected choice, a heading, or a decoration, it SHALL NOT be a state color. THE color `primary` SHALL stay for the focus ring, links, and the one primary action button of a screen, with dark text on a primary button. HEADINGS, the app title, and the selected choice (border and check mark) SHALL use `ink`. THE light theme SHALL keep its present `primary` value.
12. EVERY new string of D1 and N1 (including the Preset labels "Overfilled box" and "Undersized conductor") SHALL be stored once in `copy/strings.ts`, in FIXED or LABELS and not in PROSE, exactly as written (mixed case, and U+2014 in "Open — fault"), and SHALL be shown in capitals by styling only where the Shared_View does so. THE word "Energized" SHALL appear nowhere in the Dead_Circuit_Check (source, data, copy, rendered text).
13. THE Dead_Circuit_Check SHALL use the Shared_Rung as it is, through its exported view, sweep, and types only. IT SHALL resolve `@sentinel/trail-rung` the way it resolves the Core (a package dependency, a Vite alias, and a `tsconfig` path to the package source), with a smoke test like `src/alias.smoke.test.ts`. THIS spec SHALL change no file under `packages/trail-rung` and no file under `midnight-code-hunt`. THE Dead_Circuit_Check SHALL add no rule that selects a `.tr-` class of the Shared_Rung. IF the package must change, THE change SHALL be listed under Conflicts and not made. [Conflict 10]
14. THE rules of this requirement SHALL hold on every screen: the Live_Calculator, each Step_By_Step screen, the end screen, the choose-a-Preset message, the cannot-start message, the production empty message, and the waiting message.

### Requirement 5: Presets and the First Screen (brief item E, decision D6)

**User Story:** As an electrician who opens the app, I want a live result on the first screen, and a preset that shows an overfilled box, so that I see both a passing and a failing circuit at once.

#### Acceptance Criteria

1. THE box fill Data_Set SHALL gain a second Preset: key `overfilled-box`, label "Overfilled box", box `sq-4-1-1-2`, clamps `none`, conductors 13 of `12-awg`, no devices, no grounds. IT SHALL be defined by key references to Data_Set entries, SHALL hold no why sentence, and SHALL follow the Preset labeled "4-inch square box" in Data_Set order.
2. THE Presets "Overfilled box" and "Undersized conductor" SHALL each be a Live_Only_Preset. THE Data_Set SHALL mark each as such, and the Step_By_Step Preset choice SHALL NOT offer either.
3. THE Preset "Overfilled box", run through the box fill Calculator on the shipped Data_Set, SHALL return a result whose status is "over", and the Preset "4-inch square box" SHALL return "within". THE Preset "Undersized conductor", run through the motor Calculator on the shipped Data_Set, SHALL return the conductors status "over" and the breaker status "within". THESE checks SHALL read the statuses from `calculate` at test time and SHALL hold no volume and no current as a literal.
4. EACH time a Calculator is shown (on first load, and when the user switches to it), THE Live_Calculator SHALL load its First_Preset: fill every input with the Preset values, mark that Preset as the active choice, and show its result, the rung, and the Readout at once. THE Step_By_Step mode SHALL keep its own Preset choice.
5. THE first screen SHALL show the first Calculator in Registry order with its First_Preset active and a live result, with the Readout in view without scrolling. [N4 F1] THE Preset buttons SHALL come before the Rung_Band (Requirement 6 criterion 10).
6. THE mark of the active Preset (a non-color indicator and `aria-pressed`) SHALL show for a Preset loaded by default, and SHALL clear when the user changes any input, as Requirement 12 criterion 3 of the `dead-circuit-check` spec says.
7. WHEN the Calculator_Result is invalid (for example a count below the range, or a total conduit count below 1), THE Live_Calculator SHALL show the no-result state: no result, the Meter and Readout "--" with no state word, the Light unlit with "No result yet". THIS spec SHALL add no control and SHALL change no form: the no-result state is reached by an invalid input.
8. WHEN a Preset refers to a Data_Set entry that does not exist, THE Dead_Circuit_Check SHALL load the next Preset that has a button as the First_Preset, and SHALL load none when no Preset has a button.
9. THE line "Choose a preset to fill in the inputs." (`PROSE.choosePreset`) SHALL NOT be shown while a Preset is active. THE string and its other uses SHALL stay as they are.
10. THE motor Data_Set SHALL gain a second Preset: key `undersized-conductor`, label "Undersized conductor", motor `5-hp`, voltage `208-v`, phase `three-phase`, chosenConductor `14-awg`, chosenBreaker `40-a`. IT SHALL be defined by key references to Data_Set entries, SHALL hold no why sentence, and SHALL follow the Preset labeled "5 HP motor" in Data_Set order.
11. THE Preset "5 HP motor" SHALL NOT change: it keeps no chosen conductor and no chosen breaker, it stays the First_Preset of the motor Calculator, and `test/data/shipped.values.test.ts` keeps its assertions on it.
12. THE five Presets, in the order of the Registry and of each Data_Set, SHALL be: "4-inch square box", "Overfilled box", "#12 in 1/2-inch EMT", "5 HP motor", "Undersized conductor". EACH label SHALL be stored once in `copy/strings.ts` with the FIXED or LABELS strings, and the Data_Set `label` field SHALL hold that constant and no second literal.

### Requirement 6: Layout (brief item F)

**User Story:** As an electrician on any screen from a phone to a wide monitor, I want the rung to fit with nothing cut off or squeezed, so that I can read every contact.

#### Acceptance Criteria

1. THE rung SHALL follow trail-rung Requirement 5 criterion 2: the layout depends on the Contact_Count. THE Row_Layout starts at 62rem for 0 to 4 Contacts and at 73rem for 5 Contacts, and a rung of 6 or more Contacts keeps the Column_Layout at every width. THE Dead_Circuit_Check SHALL NOT measure the width with a script and SHALL NOT override the Shared_Rung layout rules.
2. THE Row_Layout rung sets its own width to `min(78rem, 100vw - 2rem)` and centers itself on the viewport (`rung.css`). THEREFORE the Trail_Panel, with its rung, SHALL sit in the Rung_Band: a full-width, centered part of the page, outside every side-by-side column. NO ancestor of the rung SHALL be a flex row, a grid with more than one column, or an element with a width cap or inline padding that leaves its content box narrower than `min(78rem, 100vw - 2rem)`. A Row_Layout rung SHALL never sit in a column narrower than that width.
3. THE page SHALL cause no sideways scroll from 320 to 1920 CSS pixels. NO contact SHALL overflow its rung box, and no contact SHALL be squeezed narrower than its own minimum (11rem in the Row_Layout). THE rung box SHALL sit inside the viewport. THE `overflow-x: hidden` rule on `body` SHALL NOT be what hides an overflow: the checks of criterion 5 measure boxes.
4. A long pick SHALL wrap inside its contact without breaking in the middle of a word, as trail-rung Requirement 5 criterion 5 says.
5. THE tests SHALL check the layout with the real Contact_Counts of this app's Data_Sets, read at test time, for every Data_Set and every Method it offers, including the longest. THE Contact_Count of each is its Trail_Rows plus its Checks. THE widths SHALL include 390, 1000, 1104, 1180, and 1280 CSS pixels, and the extremes 320 and 1920. FOR each pair of Contact_Count and width, the test SHALL compute the expected layout from the thresholds read from `rung.css` at test time (62rem and 73rem converted to pixels, and the `data-steps` scope), and SHALL check the placement contract of criterion 2 for each Row_Layout case. THE committed tests check the class contract and the thresholds read from `rung.css`, and add no test dependency.
6. A real-browser measurement at the same widths SHALL confirm criterion 3 for the shipped Data_Sets, with a classic vertical scrollbar of up to 17 CSS pixels present, and its result SHALL be recorded in the build report. THIS measurement is a build-report step and not a committed test.
7. WHEN the Method changes the Contact_Count across a threshold while the page is open, THE layout SHALL change at once without a reload, with no script involved.
8. THE Rung_Band SHALL NOT sit under the Readout when the page is scrolled to the band, and SHALL leave the last line of the page reachable above the Footer_Disclaimer. [N4 F2] THE Rung_Band and the heading of the Trail_Panel SHALL each carry `scroll-margin-top` equal to the existing `--readout-offset` of `dead-circuit-check/src/styles/index.css`, so that scrolling or focusing to the band never puts its top under the Readout. AFTER `scrollIntoView` on the Rung_Band, THE Readout SHALL overlap the band by 0 px.
9. EVERY control on a screen that shows the rung SHALL keep the target and spacing of Requirement 16 criterion 2 of the `dead-circuit-check` spec.
10. [N4 F1] ON the Live_Calculator, at every width, in the DOM and on screen, THE parts SHALL come in this order: the Mode choice and the Calculator choice; the Readout; the Preset buttons (with the line `PROSE.choosePreset` when it shows), in the page column and not inside the controls column; then the whole Trail_Panel, unchanged inside except for the Book Map strip (its heading, the "Unconfirmed trail" label where it shows, the Method choice, the Rung_Band at full width, which holds the rung and the Book Map strip directly above or directly below it, then the hint and the citation); then the two columns (the controls without the Preset buttons on one side; the Diagram, status, and result list on the other); then the study-aid line and the Footer_Disclaimer. THE tab order SHALL equal this order. NOTHING else about the columns changes. THE step mode and its end screen SHALL NOT change. NO string changes.
11. [N4 F4] WITH the first Preset loaded, measured in a real browser on the built `dist`: at 1280 CSS pixels wide by 800 tall, for box fill (Index Keyword Lookup), conduit fill, and motor branch circuit (Index Keyword Lookup), THE whole Rung_Band, top edge to bottom edge, SHALL lie within the first 800 px of the page. AT 390 CSS pixels wide, THE Preset buttons SHALL come before the Rung_Band and the top edge of the band SHALL be less than 900 px from the top of the page. THIS measurement is a build-report step and not a committed test. IF a number is not met, THE measured value SHALL be recorded and the number SHALL NOT be adjusted.
12. [N4 F4] THE real-browser measurement of criterion 6 SHALL be repeated on the built `dist` with the first Preset loaded, at 320, 390, 1000, 1104, 1180, 1280, and 1920 CSS pixels, and SHALL show: no sideways scroll; every contact inside its rung; after `scrollIntoView` on the Rung_Band, the Readout overlapping it by 0 px; the Readout still in view; and a focused control never under the Readout.
13. [N4 F3] THE Meter reading SHALL stay on one line in the Row_Layout from 1104 to 1920 CSS pixels, with no sideways scroll and no contact pushed out of its rung. THIS SHALL be done only in the stylesheet of `dead-circuit-check` or by how the app composes the band, and SHALL change no file under `packages/trail-rung`. IF it cannot be done without changing `packages/trail-rung`, NOTHING SHALL be changed for this criterion and the case SHALL be listed under Blocked. THE book-map spec (Requirement 6) carries out this criterion inside `packages/trail-rung`, and this criterion then holds.

### Requirement 7: Access (brief item G)

**User Story:** As a keyboard or screen reader user, I want the rung read as an ordered list with every state in words, and one live region, so that I get the same information as a sighted user.

#### Acceptance Criteria

1. THE tab order SHALL equal the reading order on every screen, including the desktop layout of Requirement 9: the controls, in the document order that matches their visual left-to-right, top-to-bottom order. [N4 F1] ON the Live_Calculator that order is the one of Requirement 6 criterion 10.
2. EVERY screen SHALL have exactly one polite live region, the one the Shell renders on first mount. THE rung, the Light, the Meter, and the Readout SHALL NOT use `role="status"`, `role="alert"`, `role="log"`, or `aria-live`.
3. THE rung SHALL be an ordered list with one list item for each Contact, in order. EACH list item SHALL give its label, its pick, and its state in words, in that order. NO state SHALL be shown by color alone.
4. THE Light SHALL have text: its label "Result", and its unlit word while it is unlit. THE Meter and the Readout SHALL have text: a reading and a state word.
5. THE rung, the Light, the Meter, and the Readout SHALL add no heading, no button, no link, and no other control, SHALL NOT take keyboard focus, and SHALL NOT change the focus rules of Requirements 17.5 and 17.6 of the `dead-circuit-check` spec.
6. EACH screen SHALL keep exactly one level-one heading, and the page language SHALL stay "en".
7. THE announcements of Requirement 11 criterion 13 of the `dead-circuit-check` spec SHALL stay as they are, and the rung SHALL cause no announcement of its own.
8. THE focus indicator SHALL keep the contrast of Requirement 17 criterion 3 against the new backgrounds in both themes.
9. EVERY accessible name SHALL contain the complete visible text of its control, in the same order (Requirement 17 criterion 9 of the `dead-circuit-check` spec).

## Tier 2

### Requirement 8: The Count Grid (brief item H, decision D5)

**User Story:** As an electrician filling a box, I want the count inputs laid out as one grid of group by size, so that I see every count at once.

#### Acceptance Criteria

1. THE Live_Calculator for box fill SHALL show its count inputs as one grid built from the Data_Set: one row for each group (Conductors, Devices, Equipment grounds, as the form names them today) and one column for each conductor size the Data_Set lists, in the order the form lists them today.
2. THE grid SHALL be built from the Data_Set at run time. A Data_Set with more or fewer conductor sizes SHALL give more or fewer columns, with no size, group count, or size count written as a literal in the grid code.
3. EVERY input in the grid SHALL keep a visible label and an accessible name that holds its group and its size. THE accessible name SHALL keep the form it has today, the group label, a comma and a space, then the size label (for example the names that `boxMeta` in `LiveCalculator.tsx` builds), so that the existing label queries keep working.
4. EVERY input in the grid SHALL keep a target of at least 44 by 44 CSS pixels with at least 8 CSS pixels between neighbors (Requirement 16 criterion 2 of the `dead-circuit-check` spec).
5. EVERY input SHALL keep its unit text, its range, and its error association (`aria-describedby` and `aria-invalid`), and an error message SHALL still show next to its input.
6. THE grid SHALL cause no sideways scroll at 320 CSS pixels for any number of conductor sizes from 1 up to the largest the Data_Sets or fixtures hold at test time. WHEN the columns do not fit at 44 CSS pixel targets, THE size columns of a group SHALL wrap onto further lines inside that group's row, so a row stays one group.
7. THE tab order through the grid SHALL follow the reading order, row by row, then column by column.
8. THE conduit fill form and the motor form SHALL stay as they are.
9. THE number of controls in the form SHALL stay one control for each input descriptor of the Calculator (Requirement 10 criterion 3 of the `dead-circuit-check` spec).

### Requirement 9: The Desktop Layout (brief item I)

**User Story:** As an electrician at a desk, I want the controls on one side and the answer on the other, so that I change a number and see the answer without scrolling.

#### Acceptance Criteria

1. FROM a width that design sets, THE Live_Calculator SHALL use the extra width in two columns: the controls (the inputs; the Preset buttons sit above the columns, in the page column, Requirement 6 criterion 10) on one side, and the Readout, the Diagram, and the rest of the result (the Status_Labels, the result list, the Sentinel_Link, and the motor notes) on the other.
2. BELOW that width, THE Live_Calculator SHALL show one column, as it does today, with the Readout pinned at the top.
3. THE Trail_Panel with its rung SHALL stay in the Rung_Band, outside both columns, so that Requirement 6 holds at every width from 320 to 1920 CSS pixels without squeezing, without horizontal overflow, and without a Row_Layout rung in a column narrower than its own width.
4. THE Readout SHALL stay pinned in view in the two-column layout, at the top of the column that holds the Diagram, and SHALL meet Requirement 3.
5. THE tab order SHALL equal the reading order in the two-column layout: the controls column before the result column in the document and on the left, both after the Preset buttons and the Trail_Panel (Requirement 6 criterion 10).
6. THE Sentinel_Link SHALL stay next to the result, and the rule of Requirement 10 criterion 8 of the `dead-circuit-check` spec SHALL hold in the single-column layout. [Conflict 4]
7. THE layout SHALL reflow at 320 CSS pixels (400 percent zoom) with no loss of content or function.
8. THE columns SHALL be set by styles keyed on the viewport, with no script that measures width.

### Requirement 10: The End Screen Rung and the Sweep Rules (brief item J, decisions D7, D8)

**User Story:** As a learner who just finished a problem step by step, I want to see the whole rung close and the light come on, so that I see the finished path in the same picture as the Live calculator.

#### Acceptance Criteria

1. THE end screen of Work it step by step SHALL show the same rung, built from the same Rung_Model_Function, with every Contact Closed and the Light lit. THE rung SHALL sit above the existing full path: after the end screen heading and before the full path list. THE existing path list, the Why_Sentences, the answer, the citation, the hint, the Sentinel_Link, and the button back to the Live_Calculator SHALL stay as they are.
2. THE end screen rung SHALL be built from the End_Result and the Trail_Rows of the Method the user worked in the Find the rule Stage. THE End_Result SHALL be the Calculator_Result that `calculate` returns for the Preset inputs together with the Accepted_Sizes, each written into the input it stands for. THE Contact_States, the Light, and the Meter SHALL come from the Rung_Model_Function on the End_Result and SHALL NOT be asserted. BECAUSE the Pick the size Stage accepts only the Minimum_Answer, every Check of the End_Result has the Check_Status "within", so every Contact is Closed and the Light is lit.
3. THE sweep of the Shared_Sweep SHALL play when a Preset becomes active on the Live_Calculator (when the user activates a Preset, and when a First_Preset loads by default, on first load and when the user switches Calculator) and when the end screen of Work it step by step opens. IT SHALL NOT play under Reduced_Motion. THE tick length SHALL be the `SWEEP_TICK_MS` of the Shared_Rung, and the Dead_Circuit_Check SHALL define no tick length of its own.
4. WHEN the user changes an input, THE rung SHALL show its final state at once, inside the 100 millisecond rule, with no sweep. THE same SHALL hold when the user changes the Method, and when the theme changes. THE Dead_Circuit_Check SHALL use the Shared_Sweep `staticFrame` for these changes, so that a change in the Contact_States does not restart the sweep.
5. WHERE Reduced_Motion is on, THE final state SHALL always show at once: no sweep, no interval, no intermediate state, including when a Preset becomes active and when the end screen opens. A missing `matchMedia` SHALL mean no preference.
6. THE Dead_Circuit_Check SHALL make no sound: no Web Audio call, no audio file, no sound switch, and no cue handler. NO state of the rung SHALL be signaled by sound.
7. THE sweep SHALL NOT loop. IT SHALL start at most one interval, SHALL cancel it at the last tick and when the screen is left, and SHALL change no state after the screen is gone. THE sweep SHALL be the only animation the rung has, and the Dead_Circuit_Check SHALL add no other animation to it.
8. THE state words, the picks, and the labels of every Contact, and the Readout, SHALL be in the DOM from the first render with their final text. THE unlit word passed to the Shared_View SHALL be the final unlit word, or an empty string when the final Light is lit, and `meterPending` SHALL equal the final Meter, so the Light text and the Meter text never wait for the last tick and the Readout always equals the Meter. THE sweep SHALL change the drawing of the Contacts and the wire only.
9. THE sweep SHALL NOT delay the move of focus to the end screen heading (Requirement 17 criterion 6 of the `dead-circuit-check` spec), any announcement, or the use of any button.
10. THE Dead_Circuit_Check SHALL take the ticks of the sweep from one injected Tick_Source, a context that defaults to the browser clock, so that a test advances the sweep with a fake clock and no real time.
11. THE sweep SHALL NOT delay the update of the result, the Diagram, the Readout, and the text of the Trail_Panel beyond the 100 millisecond rule when a Preset is activated. [Conflict 9]

## Tests

### Requirement 11: Property Tests for the Rung Model (brief item K)

**User Story:** As a maintainer, I want property tests that pin the rung model to the calculator's own statuses, so that a later change cannot light the lamp on a broken circuit.

#### Acceptance Criteria

1. EACH property test of this requirement SHALL run at least 100 generated cases with `fast-check`, built from fixture Data_Sets and generated Calculator_Results. NO test or requirement SHALL assume today's data state or counts: every count is read from the Data_Set or fixture at run time. (Tier 1)
2. THE tests SHALL include a property that, FOR ALL Calculator_Results and trails, the Light is lit if and only if Result_Present is true and every Check_Status is "within". (Tier 1)
3. THE tests SHALL include a property that the Check_Contact states follow the series rule of Requirement 1 criterion 4, checked against an independent oracle written in the test: each Check_Contact before the first Check that is not "within" is Closed; that Check's Contact is the Fault_Contact when its Check_Status is "over" and Open when it has no status or there is no result; every Check_Contact after it is "No power". (Tier 1)
4. THE tests SHALL include a property that there is at most one Fault_Contact, and that a Fault_Contact exists if and only if the first Check whose Check_Status is not "within" has the Check_Status "over". (Tier 1)
5. THE tests SHALL include a property that no Contact after a Contact that is not Closed is Closed. (Tier 1)
6. THE tests SHALL include a property that the Trail_Contacts equal the Trail_Rows in number and in order, each with the level name of its row as its label, the value of its row as its pick, and the state Closed. (Tier 1)
7. THE tests SHALL include a property that the same input gives the same Rung_Model, and that the input is unchanged after the call (the input is frozen before the call). (Tier 1)
8. THE tests SHALL include a property that the Rung_Model_Function adds no rule: `calculate` is called zero times, and changing `numbers`, `usedKeys`, `candidates`, `breakdown`, or `overall` of a result without changing the `parts` statuses changes no Contact_State, no Light, and no Meter state word. (Tier 1)
9. THE tests SHALL include a property for the motor branch circuit that the breaker Contact is "No power" after a conductor Contact that is not Closed whatever the breaker's own Check_Status is, and that the Diagram model (`toDiagramVM`) for the same result is the same with or without the rung, so the breaker block keeps its own state (Requirement 2 criterion 7). (Tier 1)
10. THE tests SHALL include a property that the Readout value equals the Meter reading and state word, that the reading is "--" with no state word if and only if there is no result, that the word under an unlit Light is "Open circuit" if and only if a Fault_Contact exists and "No result yet" in every other unlit case, and that the Meter state word is the one of Requirement 1 criterion 7. (Tier 1)
11. THE tests SHALL include a property that the Contact_Count equals the Trail_Rows plus the Checks of the Calculator kind, and that the Check_Contact labels and their order are the D1 labels. (Tier 1)
12. THE tests SHALL include a property that the Shared_Sweep run to its last tick on the Rung_Model's sweep input ends with `lightLit` equal to the Rung_Model's Light. (Tier 1)
13. THE tests SHALL include a property for Requirement 8 that the Count_Grid for a Data_Set with any number of conductor sizes from 1 to the largest the fixtures hold has one row for each group and one column for each size, and one input for each cell with an accessible name that holds its group and its size. (Tier 2)
14. THE tests SHALL include a property that the table of Requirement 1 criterion 14 holds: for every row, the Rung_Model_Function on a result with those statuses gives that row's Contact_States, Light, word, and Meter state word. (Tier 1)
15. THE tests SHALL include a property that the End_Result is the Calculator_Result for the Preset inputs with the Accepted_Sizes written into the inputs they stand for, that it holds the Check_Status "within" for every Check when the Accepted_Sizes are the Minimum_Answers, and that the rung built from it has every Contact Closed and the Light lit. (Tier 2)

### Requirement 12: Rendered, Content, and Guard Tests (brief item K)

**User Story:** As a maintainer, I want rendered tests for each state and each setting, and guard tests that I have seen fail, so that the look and the rules stay true as the app changes.

#### Acceptance Criteria

1. THE tests SHALL use fixture Data_Sets in the test-only folder that no production file imports, and SHALL assume no count and no data state. WHERE a test uses the shipped Data_Sets, it SHALL read every count at run time. (Tier 1)
2. THE tests SHALL render each state of the rung and check its word and its shape marker: pass (every Check Closed, Light lit), fail (one Check "Open — fault", the Light unlit with "Open circuit"), no power (every Check_Contact after the first Contact that is not Closed reads "No power", including the motor breaker after a conductor fault), and no result (the first Check_Contact Open, later Check_Contacts "No power", picks "--", the Light unlit with "No result yet", Meter and Readout "--"). THEY SHALL also render the motor with no chosen size and the rows of the table of Requirement 1 criterion 14. THE no-result state SHALL be reached through an invalid value or through the `clearInputs` helper of Gated Edit 5 (g). (Tier 1)
3. THE tests SHALL render both themes (dark on load, then light after the Theme_Changer), and check that every Rung_Token is set under each theme and that a theme change keeps the Calculator, inputs, Preset, and mode. (Tier 1)
4. THE tests SHALL render both layouts by the class contract the Shared_View sets (`data-steps` and the order of the rung's parts), and SHALL check the placement contract of Requirement 6 criterion 2 for the Contact_Counts of Requirement 6 criterion 5. (Tier 1)
5. THE tests SHALL render the first screen: the first Calculator with its First_Preset active, a live result, the rung, and the Readout in the DOM with the pinned contract of Requirement 3. (Tier 1)
6. THE tests SHALL render Reduced_Motion on: the final state shows at once and no interval starts. (Tier 2)
7. THE tests SHALL render the sweep with the injected Tick_Source, tick by tick, on a Preset activation, on a First_Preset loaded by default (first load and a Calculator switch), and on the end screen; SHALL check that an input change, a Method change, and a theme change start no sweep; and SHALL check that the Readout and the word texts are final from the first render. (Tier 2)
8. THE tests SHALL check the Readout and the access rules: the Readout text equals the Meter text; the Readout and the rung hold no live region; every screen has exactly one polite live region; the rung is an ordered list whose items hold label, pick, and state word in that order; one `<h1>` on each screen; the tab order equals the reading order. (Tier 1)
9. THE tests SHALL check the copy: every D1 string equals its stored value character for character (including U+2014 in "Open — fault"), is stored in FIXED or LABELS and in no PROSE entry, and passes the content scan, the copy-rules test, and the reading-level test. THEY SHALL check that "Energized" appears nowhere in the app. (Tier 1)
10. THE tests SHALL check the five Presets, their labels and order (Requirement 5 criterion 12), the First_Preset default on each Calculator, the active mark, the no-result state, that the Live_Only_Presets are not offered in Step_By_Step, and the statuses of Requirement 5 criterion 3. (Tier 1)
11. THE tests SHALL check the Count_Grid on the shipped box fill Data_Set and on fixtures with different size counts. (Tier 2)
12. THE tests SHALL extend `test/content/contrast.test.ts` with every text and boundary pair of the State_Color_Tokens that a screen uses (live, fault, dead metal, dead text, ink, muted, and primary on the page, panel, and plate colors), in both themes, at 4.5:1 for text and 3:1 for shapes and boundaries that carry state, and the focus ring against those colors at 3:1. (Tier 1)
13. THE tests SHALL check the end screen rung (the End_Result, the Contacts, all Closed, the Light lit, above the path list, the path list unchanged). (Tier 2)
14. EVERY Guard_Test of this spec SHALL be shown to fail on a Planted_Case. THE guard function SHALL take its input (a text, or a folder) as an argument, so that a paired test feeds it the Planted_Case and expects a failure that names the offender. IN ADDITION, the build report SHALL record, for each Guard_Test, one real-file proof: the one-line Planted_Case, the failing output, and the restore of the file. THE Guard_Tests and their Planted_Cases are:
    - "Energized" appears nowhere: a temporary source file that holds the word.
    - A removed color token is never named: a temporary source file with `fill-ok`.
    - No moon, bat, cobweb, or pumpkin component or import remains: a temporary file that imports one.
    - Every Rung_Token that `rung.css` reads is set under each theme: a temporary theme stylesheet that leaves one out.
    - No rule selects a `.tr-` class of the Shared_Rung: a temporary stylesheet with `.tr-step { padding: 0; }`.
    - The placement contract of the rung (no side-by-side ancestor, no narrow width cap): a temporary markup that wraps the rung in a flex row.
    - The Readout pin contract (pinned relative to the viewport, scroll padding present, no clipping ancestor): the Shell root given `overflow-hidden` again.
    - The Readout and rung carry no live region: a temporary markup with `aria-live` on the Readout.
    - `check:fonts`: a temporary `dist` with a remote font address, and one with no `.woff2` file.
    - No sound code: a temporary source file that names `AudioContext`.
    - A Live_Only_Preset is never offered in Step_By_Step: a fixture Data_Set whose Live_Only_Preset shows there.
    - No sideways scroll and no squeezed contact at the widths of Requirement 6: a Planted_Case that gives the band a width cap below `min(78rem, 100vw - 2rem)`. (Tier 1)
    - The Rung_Band and the Trail_Panel heading keep `scroll-margin-top` equal to `--readout-offset`: a temporary stylesheet that leaves the rule out. (Fix round 1)
15. NO existing test assertion SHALL change except the ones listed under Conflicts, and only after the founder approves the Gated Edit that lists it. NEW test files SHALL sit next to the files they test and in the test-only folders, as the existing tests do. (Tier 1)
16. [N4 F1] THE tests SHALL render the Live_Calculator for each Calculator of the Registry, read at run time, and SHALL check the DOM order of Requirement 6 criterion 10, that the Preset buttons are not inside the controls column, and that the tab order equals the DOM order. (Fix round 1)

## Conflicts

No Gated Edit below is made by this spec. The founder decided each on November 22, 2026; each item records that decision. Each item gives the existing text, its file and number, why it conflicts, the exact replacement text of its numbered Gated Edit, and its founder status. Every Gated Edit is a separate build task that changes only what it names. A test edit named below changes only the assertion named and adds or removes nothing else. Items 1 to 8 are the eight known conflicts. Items 9 to 12 were found while reading the code and tests. Item 13 records that no change to the Shared_Rung was found necessary. The item "Checked, no clash" lists the copy rules and tests that I ran and found no conflict with.

Line numbers are the lines of the commit this spec starts from (79308b9). Test edits marked "tried" were run in a copy of the repository outside the repository folder, and the named tests passed with the edit.

### Conflict 1: The Halloween art against D9 (known item 1)

**Existing text.**

- `.kiro/specs/dead-circuit-check/requirements.md`, Requirement 16 criterion 5: "THE Dead_Circuit_Check SHALL show Halloween styling on the Live_Calculator, the Step_By_Step screens, and the end screen in both themes, drawn with inline SVG or CSS, using motifs that meet the contrast ratios of criteria 8 and 9 on the background of the Active_Theme."
- Same file, Requirement 16 criterion 9: "IF a decorative motif overlaps text or a tappable control, THEN THE Dead_Circuit_Check SHALL keep the motif behind the content, SHALL NOT let it intercept taps, and SHALL NOT lower contrast below the ratios in criterion 8."
- Same file, Resolved decision C2: "**C2. Halloween styling on both themes.** Halloween motifs on the dark default theme and on the light theme, plus a red token for each theme distinct from the primary color. The requirements demand a distinct red token and a motif treatment that meets contrast in both themes. The specific motifs, the token values, and a dark-mode over-limit red are proposed in design (Q9, Q21)."
- `.kiro/steering/product.md`, line 45, section "Both Apps": "- Halloween styling in Dead Circuit Check. Midnight Code Hunt keeps its app name and midnight wording and draws no moon, bat, or cobweb art."

**Why.** D9 removes the bat, cobweb, moon, and pumpkin art from every screen. `Shell.tsx` renders `Cobweb`, `Moon`, `Bat`, and `Pumpkin` from `src/ui/motifs/`. Criterion 16.5 requires the art, and criterion 16.9 and the product.md line assume it. One existing test asserts the art: `src/ui/Shell.test.tsx`. The Theme_Changer icons are separate inline SVGs in `ThemeChanger.tsx` and stay. `test/content/motion.test.ts` passes unchanged when the art goes (tried).

**Gated Edit 1 (approved).**

- (a) Criterion 16.5 becomes: "THE Dead_Circuit_Check SHALL draw no moon, bat, cobweb, or pumpkin art on any screen. The moon and sun icons inside the Theme_Changer stay. The app name and the midnight wording stay."
- (b) Criterion 16.9 becomes: "THE Dead_Circuit_Check SHALL draw no decorative art behind or over text or a tappable control."
- (c) C2 becomes: "**C2. Red token, no Halloween art.** Dead Circuit Check draws no moon, bat, cobweb, or pumpkin art. Each theme has a red token distinct from the primary color. The red token takes the fault value of the instrument-panel spec."
- (d) The product.md line becomes: "- Neither app draws moon, bat, cobweb, or pumpkin art. Both apps keep their app names and midnight wording."
- (e) `src/ui/Shell.test.tsx` line 55: the title "hides every motif from assistive technology and from taps" becomes "hides every icon from assistive technology and from taps". Line 58: `expect(motifs.length).toBeGreaterThanOrEqual(4);` becomes `expect(motifs.length).toBeGreaterThanOrEqual(2);` (the two Theme_Changer icons). Lines 59 to 61 stay. (Tried: with the art removed this assertion is the only one that fails for this edit.)
- (f) `test/content/contrast.test.ts` lines 87 and 104 name the `motif` token; Gated Edit 2 (d) removes it.

**Founder status.** Gated Edit 1 approved as written by Edward Baxter on November 22, 2026. The older `design.md` and `tasks.md` of the dead-circuit-check spec stay as history.

### Conflict 2: Colors in one place against the Rung_Tokens and D10 (known item 2)

**Existing text.**

- `.kiro/specs/dead-circuit-check/requirements.md`, Requirement 16 criterion 4: "THE Dead_Circuit_Check SHALL define the colors of each theme (Sentinel_Dark_Theme and Sentinel_Light_Theme) in exactly one place as Tailwind theme tokens and SHALL reference them by token name everywhere else, with the exact token values proposed in design. [pending O5]"
- Same file, Requirement 11 criterion 16: "THE Red_Token SHALL be defined once for each theme as a theme token and SHALL differ from the primary color of that theme by hue."
- `dead-circuit-check/src/styles/theme.css`, comment line 2: "Sentinel theme tokens. This is the only file that defines color values."
- `test/content/tokens.test.ts`, line 4: "tokens by name. The Red_Token (--color-over) is defined once per theme."

**Why.** The Shared_View reads eleven `--rung-*` names with no fallback. Dead_Circuit_Check must set them for each theme. They are set in `src/styles/index.css` as references to the theme tokens, as Midnight_Code_Hunt does, so they are not Tailwind theme tokens and they hold no color value. D10 gives the dark values as hex, and removes `ok`, `motif`, and `surface` from use (D9, D10). The tests below read those tokens by name and by oklch value.

**Gated Edit 2 (approved).**

- (a) Criterion 16.4 becomes: "THE Dead_Circuit_Check SHALL define the colors of each theme (Sentinel_Dark_Theme and Sentinel_Light_Theme) in exactly one place, `src/styles/theme.css`, as Tailwind theme tokens, and SHALL reference them by token name everywhere else. THE `--rung-*` names that the shared trail rung package reads SHALL be set under each theme in `src/styles/index.css` as references to those tokens, and SHALL hold no color value. THE dark values are the founder's values of November 22, 2026. THE light values are proposed in design."
- (b) Criterion 11.16 becomes: "THE Red_Token SHALL be the fault token, defined once for each theme as a theme token, and SHALL differ from the primary color of that theme by hue. THE token `over` SHALL stay as an alias of the fault value, written once."
- (c) The `theme.css` comment line becomes: "Sentinel theme tokens. This is the only file in this app that defines color values. The shared trail rung package defines none and reads --rung-* names that src/styles/index.css sets from these tokens." The `tokens.test.ts` line 4 comment becomes "tokens by name. The Red_Token (--color-fault) is defined once per theme."
- (d) `test/content/contrast.test.ts` (token names are the design's choice; these lines use the names this spec uses):
  - A new `resolveAliases` helper resolves one level of `var(--color-x)`, because `over` is an alias. It is applied after the light-theme merge: the dark tokens are resolved, and the dark block merged with the light block is resolved, so that `over` takes the light `fault` value in the light theme. `parseTokens` (lines 23 to 29) keeps returning the raw values.
  - Lines 85 to 88, the list of expected tokens, becomes `"bg", "panel", "plate", "ink", "muted", "primary", "primary-text", "on-primary", "over", "over-tint", "live", "fault", "dead", "dead-text", "hairline",`.
  - Line 96 becomes `const surfaces = ["bg", "panel", "plate"] as const;`.
  - Line 99 becomes `for (const text of ["ink", "muted", "primary-text", "over", "live", "fault", "dead-text"]) {`.
  - Line 104 becomes `for (const shape of ["primary", "over", "live", "fault", "dead"]) {`.
  - Lines 120 to 128, "dark red versus dark primary", take the hue of each token from its resolved sRGB value, because the fault value is a hex value and `parseOklch` returns null for it. The assertion of at least 30 degrees stays.
- (e) `test/content/tokens.test.ts`: lines 85 to 94 count `--color-fault` exactly once in the dark block and once in the light block, and count `--color-over` exactly once in the file. Lines 96 to 100 become `not.toMatch(/--color-(?:over|fault)\s*:/)` for every file other than `theme.css`.
- (f) `src/ui/diagrams/BoxDiagram.test.tsx` lines 30 and 48 and `src/ui/diagrams/ConduitDiagram.test.tsx` lines 57, 58, and 67 assert the class `stroke-over`. They need no edit while `over` stays as an alias. IF design renames `over`, those five lines follow the new class.

- (g) `src/ui/diagrams/MotorDiagram.fit.test.tsx` line 90, `expect(backing.getAttribute("class")).toContain("fill-surface");`, becomes `expect(backing.getAttribute("class")).toContain("fill-panel");`. No `surface` alias is kept.

**Founder status.** Gated Edit 2 approved by Edward Baxter on November 22, 2026: parts (a), (b), (c), (e), and (f) as written; part (d) restated as above and approved (N2 answer 2); part (g) added and approved (N2 answer 1). The `primary` token stays as answer 7 says.

### Conflict 3: How the Trail_Panel shows each step, against B (known item 3)

**Existing text.**

- `.kiro/specs/dead-circuit-check/requirements.md`, Requirement 9 criterion 5: "THE Trail_Panel SHALL show each Code_Trail under the heading "where this rule lives in the book", showing only the steps the trail holds, in trail order, each with its level name and value, and SHALL show the keyword first."
- Same file, Glossary: "**Trail_Panel**: The part of a screen that shows a Calculator's code trail under the heading "where this rule lives in the book"."

**Why.** B replaces the list of trail rows with a rung. `TrailPanel.tsx` renders an `<ol>` of `data-testid="trail-row"` items. The Shared_View sets no test id, so the existing tests cannot find the rows. `TrailPanel` also needs the Calculator_Result to draw the Check_Contacts, so its props change.

**Gated Edit 3 (approved).**

- (a) Criterion 9.5 becomes: "THE Trail_Panel SHALL show the Code_Trail of the selected Method under the heading "where this rule lives in the book" as the first Contacts of one rung (instrument-panel spec, Requirement 2): one Trail_Contact for each step the trail holds, in trail order, keyword first, each with its level name as its label and its value as its pick, drawn Closed. THE Trail_Panel SHALL show only the steps the trail holds."
- (b) The Glossary entry becomes: "**Trail_Panel**: The part of a screen that shows a Calculator's code trail under the heading "where this rule lives in the book", as the Trail_Contacts of one rung."
- (c) `src/ui/TrailPanel.test.tsx`: the helper at lines 63 to 67 becomes
  `function rowLevels(count: number): string[] { return Array.from(document.querySelectorAll("ol[data-rung] > li.tr-step")).slice(0, count).map((li) => li.querySelector("span")?.textContent ?? ""); }`.
  Each call (lines 82, 88, 103, 106) passes `trailRows(trailFor(set, method)).length` for its trail and Method. Each `<TrailPanel ... />` render (lines 74, 86, 92, 101, 105, 113, 117, 124, 132, and 141) adds the one prop that design names for the Calculator_Result. No other assertion of the file changes.
- (d) `src/ui/LiveCalculator.test.tsx` line 75: `expect(screen.getAllByTestId("trail-row").length).toBeGreaterThan(0);` becomes `expect(document.querySelectorAll("ol[data-rung] > li.tr-step").length).toBeGreaterThan(0);`.

**Founder status.** Gated Edit 3 approved as written by Edward Baxter on November 22, 2026.

### Conflict 4: What one screen shows, and the Sentinel link at 320 pixels, against C and I (known item 4)

**Existing text.**

- `.kiro/specs/dead-circuit-check/requirements.md`, Requirement 10 criterion 6: "THE Live_Calculator SHALL show, on one screen, the inputs, the Presets, the Diagram, the result, the Status_Label, the Trail_Panel, and the Sentinel_Link."
- Same file, Requirement 10 criterion 8: "THE Live_Calculator SHALL show the Sentinel_Link without the user scrolling past the result on a 320 CSS pixel wide screen."
- Same file, Glossary: "**Live_Calculator**: The main screen and first mode, named "Live calculator" in the interface. Inputs, presets, live Diagram, result, Trail_Panel, and Sentinel link on one screen."

**Why.** C adds the Readout to the Live_Calculator. I puts the controls and the answer in two columns at desktop width. The Readout is pinned, so it takes part of the 320 pixel screen at every scroll position and is not part of the result. Without a note, criterion 10.8 can be read as counting the Readout. The Trail_Panel with its rung sits in the Rung_Band, below the columns (changed by N4 F1: above the columns, after the Preset buttons).

**Gated Edit 4 (approved).**

- (a) Criterion 10.6 becomes: "THE Live_Calculator SHALL show, on one screen, the inputs, the Presets, the Readout, the Diagram, the result, the Status_Label, the Trail_Panel with its rung, and the Sentinel_Link. From the desktop width of the instrument-panel spec, the controls sit on one side and the Readout, the Diagram, and the result on the other."
- (b) Criterion 10.8 becomes: "THE Live_Calculator SHALL show the Sentinel_Link without the user scrolling past the result on a 320 CSS pixel wide screen. THE pinned Readout is not part of the result for this rule."
- (c) The Glossary entry becomes: "**Live_Calculator**: The main screen and first mode, named "Live calculator" in the interface. Inputs, presets, Readout, live Diagram, result, Trail_Panel with its rung, and Sentinel link on one screen."
- No existing test asserts criteria 10.6 or 10.8 as worded.

**Founder status.** Gated Edit 4 approved as written by Edward Baxter on November 22, 2026.

### Conflict 5: One Preset for each calculator, against D6 and N1 (known item 5)

**Existing text.**

- `.kiro/specs/dead-circuit-check/requirements.md`, Requirement 12 criterion 1: "THE Dead_Circuit_Check SHALL provide one Box_Preset labeled "4-inch square box", one Conduit_Preset labeled "#12 in 1/2-inch EMT", and one Motor_Preset labeled "5 HP motor", each defined in its Data_Set by key references to Data_Set entries and not by literal NEC values."
- Same file, Requirement 12 criterion 5: "THE Preset definitions SHALL hold no NEC table value and SHALL hold no value the founder did not supply."
- Same file, Requirement 12 criterion 6: "THE Step_By_Step mode SHALL accept only a Preset as the problem it works."
- Same file, Introduction: "The three presets are labeled "4-inch square box", "#12 in 1/2-inch EMT", and "5 HP motor"."
- Same file, Resolved decision C1: "**C1. Preset names and count.** Three presets, labeled "4-inch square box", "#12 in 1/2-inch EMT", and "5 HP motor". `product.md` now lists all three. (Q2)"
- Same file, Glossary: "**Preset**: A saved set of inputs for one Calculator: Box_Preset ("4-inch square box"), Conduit_Preset ("#12 in 1/2-inch EMT"), or Motor_Preset ("5 HP motor")."
- `.kiro/steering/product.md`, line 38: "- Presets: `"4-inch square box"`, `"#12 in 1/2-inch EMT"`, and `"5 HP motor"`."

**Why.** D6 adds a Preset, "Overfilled box", and N1 adds a Preset, "Undersized conductor", each for the Live_Calculator only, with values the founder gave in the decisions. D6 also loads the First_Preset on load, which changes what the Live_Calculator shows before the user does anything. The step mode must not offer a Live_Only_Preset.

**Gated Edit 5 (approved, restated for five Presets).** The five Presets, in this order, are "4-inch square box", "Overfilled box", "#12 in 1/2-inch EMT", "5 HP motor", and "Undersized conductor".

- (a) Criterion 12.1 becomes: "THE Dead_Circuit_Check SHALL provide one Box_Preset labeled "4-inch square box", one Box_Preset labeled "Overfilled box" that is shown on the Live_Calculator only, one Conduit_Preset labeled "#12 in 1/2-inch EMT", one Motor_Preset labeled "5 HP motor", and one Motor_Preset labeled "Undersized conductor" that is shown on the Live_Calculator only, each defined in its Data_Set by key references to Data_Set entries and not by literal NEC values."
- (b) Criterion 12.5 becomes: "THE Preset definitions SHALL hold no NEC table value and SHALL hold no value the founder did not supply. THE "Overfilled box" and "Undersized conductor" Presets hold the values the founder gave on November 22, 2026."
- (c) Criterion 12.6 becomes: "THE Step_By_Step mode SHALL accept only a Preset as the problem it works, and SHALL NOT offer a Preset that its Data_Set marks as shown on the Live_Calculator only."
- (d) A new criterion 12.7: "WHEN a Calculator is first shown, or is shown again with no user edits, THE Dead_Circuit_Check SHALL load its first Preset that has a button, fill every input with its values, mark it as the active choice, and show its result. WHEN an input is invalid, THE Live_Calculator SHALL show the no-result state."
- (e) The Introduction sentence becomes "The five presets are labeled "4-inch square box", "Overfilled box", "#12 in 1/2-inch EMT", "5 HP motor", and "Undersized conductor"."; C1 becomes "**C1. Preset names and count.** Five presets, labeled "4-inch square box", "Overfilled box", "#12 in 1/2-inch EMT", "5 HP motor", and "Undersized conductor". The "Overfilled box" and "Undersized conductor" presets are shown on the Live calculator only. (Q2)"; the Glossary entry becomes "**Preset**: A saved set of inputs for one Calculator: Box_Preset ("4-inch square box", or "Overfilled box" on the Live_Calculator only), Conduit_Preset ("#12 in 1/2-inch EMT"), or Motor_Preset ("5 HP motor", or "Undersized conductor" on the Live_Calculator only)."; the product.md line becomes "- Presets: `"4-inch square box"`, `"Overfilled box"` (Live calculator only), `"#12 in 1/2-inch EMT"`, `"5 HP motor"`, and `"Undersized conductor"` (Live calculator only)."
- (f) `test/data/shipped.test.ts`: line 18 becomes `const PRESET_LABELS = ["4-inch square box", "Overfilled box", "#12 in 1/2-inch EMT", "5 HP motor", "Undersized conductor"];`. Line 45, the title "$name holds entered data and one Preset", becomes "$name holds entered data and at least one Preset", and line 46 `expect(Object.keys(ds.presets)).toHaveLength(1);` becomes `expect(Object.keys(ds.presets).length).toBeGreaterThanOrEqual(1);`. Line 62, the title "Preset labels, when present, are exactly the three allowed labels", becomes "Preset labels, when present, are exactly the five allowed labels". `test/data/shipped.values.test.ts` keeps every assertion, including the tests "the Preset, 5 HP at 230 V" and "5 HP at 208 V".
- (g) Tests that start from the empty form. With the First_Preset loaded on load, nine tests that start from an empty form fail. They are in `src/ui/LiveCalculator.test.tsx` (line 66, "shows the Sentinel link with its href only once there is a result"), `src/ui/LiveCalculator.conduit.test.tsx` (line 58), `src/ui/LiveCalculator.display.test.tsx` (lines 97, 148, 200, 239, and 314), and `src/ui/LiveCalculator.motor.test.tsx` (lines 39 and 45). Each gets one added line, `clearInputs();`, right after its mount call, and one import of a new test-support helper `test/support/clearInputs.ts`, which sets every number input and every select to "" with `fireEvent.change`. No assertion changes.

**Founder status.** Gated Edit 5 approved by Edward Baxter on November 22, 2026, restated for five Presets (decision N1). Part (g), the `clearInputs` test helper, is approved as written.

### Conflict 6: No Stage number or count, against the position number on each contact (known item 6)

**Existing text.**

- `.kiro/specs/dead-circuit-check/requirements.md`, Requirement 13 criterion 14: "THE Dead_Circuit_Check SHALL name each Stage by what the user does, SHALL show no Stage number, no count of Stages, and no "n of m" progress text in the interface, data, or docs, and SHALL show progress only by Stage name and a non-color marker of which Stages are accepted."

**Why.** The Shared_View prints the Position of each contact (1, 2, 3, and so on) from the `data-n` attribute through generated CSS content, with no total. The end screen of Work it step by step shows the rung (D8). A position names one place on the rung. It is not a Stage number and not a count. Midnight_Code_Hunt records the same reading as trail-rung Gated Edit 5 (e). The generated content is not in `textContent`, so `src/ui/StepByStep.focus.test.tsx` "No Stage number or progress count" and the copy-rules test pass unchanged.

**Gated Edit 6 (approved).** Criterion 13.14 gains this sentence at its end: "A Position number on a rung Contact, shown with no total, is not a Stage number or a progress count."

**Founder status.** Gated Edit 6 approved as written by Edward Baxter on November 22, 2026.

### Conflict 7: Each motor part red if and only if its own status is over, against a breaker contact that reads "No power" (known item 7)

**Existing text.**

- `.kiro/specs/dead-circuit-check/requirements.md`, Requirement 11 criterion 15: "FOR ALL Calculator outputs, THE Diagram red state SHALL be on if and only if the Calculator status is over the limit, and for the Motor_Calculator the conductors block SHALL be red if and only if the conductor status is over the limit and the breaker block SHALL be red if and only if the breaker status is over the limit (verified with fast-check)."
- Same file, Requirement 11 criterion 7 (part): "THE conductors block SHALL keep its own state."

**Why.** After a conductor fault, D2 makes the breaker contact read "No power" (slate, not crimson) even when the breaker's own status is "over". Criterion 11.15 is about the Diagram blocks, and the Diagram keeps its own states (D3), so the sentence is true as written. But the rung is a second place where each motor part shows a state, and the rung does not follow the rule "red if and only if its own status is over". A reader can take 11.15 to cover every mark of a motor part. The words and the Diagram still state each part on its own (Requirement 2 criterion 7).

**Gated Edit 7 (approved).** Criterion 11.15 gains this sentence at its end: "THE rung of the instrument-panel spec is not a Diagram: its breaker contact reads "No power" after a conductor fault, and this criterion does not apply to the rung. THE words and the Diagram state the conductor result and the breaker result each on its own."

**Founder status.** Gated Edit 7 approved as written by Edward Baxter on November 22, 2026.

### Conflict 8: Zero external font requests, against bundled fonts (known item 8)

**Existing text.**

- `.kiro/specs/dead-circuit-check/requirements.md`, Requirement 16 criterion 6: "THE Dead_Circuit_Check SHALL make zero external image requests and zero external font requests at runtime."
- `test/content/external.test.ts`: the tests "has no external script, stylesheet, image, font, or preload reference" (index.html), "has no external url(), @import, or remote @font-face" (CSS), and "has no external src / srcset / image / font / script reference" (source).

**Why.** The two fonts ship inside the build, so the app makes no request to another host, and the sentence is true. No existing assertion needs to change: I added the two `@fontsource` packages, three font imports in `src/main.tsx`, and a copy of `check-fonts.mjs` in a copy of the repository outside the repository folder, ran the build, and ran every test under `test/content` and `scripts`. All 141 tests passed, `check-fonts.mjs` exited 0, and `dist` held six font files (about 110 kB). The sentence says nothing about the built output, and no test checks `dist` for font addresses. The edit below adds that check.

**Gated Edit 8 (approved).** Criterion 16.6 becomes: "THE Dead_Circuit_Check SHALL make zero external image requests and no request to another host for a font at runtime. THE two fonts SHALL ship inside the build from `@fontsource/barlow-condensed` 5.3.0 and `@fontsource/ibm-plex-mono` 5.3.0. After the build, no file under `dist` SHALL hold a font address that starts with `http`, and the font files SHALL be present under `dist`." No test assertion changes. A new `scripts/check-fonts.test.ts` and the `check:fonts` script are added (Requirement 4 criterion 8).

**Founder status.** Gated Edit 8 approved as written by Edward Baxter on November 22, 2026.

### Conflict 9: The 100 millisecond update of a Preset, against the sweep (found)

**Existing text.**

- `.kiro/specs/dead-circuit-check/requirements.md`, Requirement 10 criterion 5: "WHEN the user activates a Preset, THE Dead_Circuit_Check SHALL fill every input of that Calculator with the Preset values and update the result, the Diagram, and the Trail_Panel within 100 milliseconds."

**Why.** The Trail_Panel now holds the rung. D7 plays the sweep when a Preset becomes active. The Shared_Sweep takes `SWEEP_TICK_MS` (150 ms) for each tick, so the drawing of the rung, and any Light or Meter text that waits for the last tick, finish after more than 100 milliseconds. D7 limits the 100 millisecond rule to an input change.

**Gated Edit 9 (approved).** Criterion 10.5 becomes: "WHEN the user activates a Preset, THE Dead_Circuit_Check SHALL fill every input of that Calculator with the Preset values and update the result, the Diagram, the Readout, and the text of the Trail_Panel within 100 milliseconds. THE sweep of the rung then plays as the instrument-panel spec says, and the drawing of the rung follows the sweep."

**Founder status.** Gated Edit 9 approved as written by Edward Baxter on November 22, 2026. See answers 3 and 4 under Open Questions.

### Conflict 10: No fourth workspace package, against the shared rung (found)

**Existing text.**

- `.kiro/specs/dead-circuit-check/requirements.md`, Resolved decision C7: "**C7. Reuse across apps.** Copy the reusable pieces into `dead-circuit-check/`. No cross-app import, no fourth workspace package, no change to Midnight Code Hunt. The one deliberate exception is `packages/checked-facts-mcp`, which is allowed as an added workspace package and may import from `dead-circuit-check`. (Q8)"
- Same file, Requirement 1 criterion 3 (part): "THE Dead_Circuit_Check `package.json` SHALL declare `@sentinel/skeleton-core` as a dependency, SHALL declare `vitest` and `fast-check` in `devDependencies` only, and SHALL use the same pinned versions of React, Vite, Tailwind, TypeScript, Vitest, and fast-check as `midnight-code-hunt`."

**Why.** D11 makes Dead_Circuit_Check import the workspace package `@sentinel/trail-rung`, and D9 adds two runtime dependencies (the fonts). C7 says no fourth workspace package. The `package.json` of `dead-circuit-check` lists neither the package nor the fonts, and its `vite.config.ts` and `tsconfig.json` have no entry for `@sentinel/trail-rung`. `scripts/check-static.mjs` flags deep imports of the Core only, so an import of `@sentinel/trail-rung` passes it (read).

**Gated Edit 10 (approved).**

- (a) C7 becomes: "**C7. Reuse across apps.** Copy the reusable pieces into `dead-circuit-check/`. No cross-app import, no change to Midnight Code Hunt. The deliberate exceptions are `packages/checked-facts-mcp`, which is allowed as an added workspace package and may import from `dead-circuit-check`, and `packages/trail-rung`, the shared rung view, which `dead-circuit-check` imports through its exported view, sweep, and types. (Q8)"
- (b) Criterion 1.3, first sentence, becomes: "THE Dead_Circuit_Check `package.json` SHALL declare `@sentinel/skeleton-core`, `@sentinel/trail-rung`, `@fontsource/barlow-condensed` 5.3.0, and `@fontsource/ibm-plex-mono` 5.3.0 as dependencies, SHALL declare `vitest` and `fast-check` in `devDependencies` only, and SHALL use the same pinned versions of React, Vite, Tailwind, TypeScript, Vitest, and fast-check as `midnight-code-hunt`."
- No test assertion changes: `scripts/rootVerify.test.ts` reads the root workspace list, which already holds `packages/*`.

**Founder status.** Gated Edit 10 approved as written by Edward Baxter on November 22, 2026.

### Conflict 11: What the rung needs from the page, against the Shell (found)

**Existing text.** This is a constraint in the code, not in a sentence of a spec. `dead-circuit-check/src/ui/Shell.tsx`:

- line 32: `<div className="relative isolate flex min-h-screen flex-col overflow-hidden">`
- lines 38, 47, and 51: `max-w-3xl` on the header, the mode area, and `<main>` (48rem).
- `dead-circuit-check/src/styles/index.css`, line 14: `overflow-x: hidden;` on `body`.

**Why.** The Row_Layout rung is `min(78rem, 100vw - 2rem)` wide and centers itself with a margin computed from its parent's width (`rung.css`). A parent of 48rem, such as `<main>`, is narrower than the rung, which breaks D's rule that a row rung never sits in a column narrower than its own width. The `overflow-hidden` on the root makes the root, which does not scroll, the container of a pinned (sticky) Readout, so the Readout would not stay pinned to the viewport. `overflow-x: hidden` on `body` hides a sideways overflow instead of preventing it, and `100vw` includes the width of a classic vertical scrollbar, so a rung box can pass the visible page by that width without any scroll bar showing. No existing test asserts these classes (searched).

**Gated Edit 11 (approved).** No sentence changes. The build gives the Trail_Panel its own Rung_Band outside `<main>` and outside the two columns (Requirements 6 and 9), removes `overflow-hidden` from the Shell root once the art is gone (Requirement 3 criterion 3), and measures boxes rather than scroll bars (Requirement 6 criteria 3 and 6).

**Founder status.** Gated Edit 11 approved as written by Edward Baxter on November 22, 2026.

### Conflict 12: The App 2 theme line in product.md, against D10 (found)

**Existing text.**

- `.kiro/steering/product.md`, line 41, section "App 2": "Theme: Sentinel light - background `oklch(0.985 0.003 260)`, primary `oklch(0.58 0.19 50)`." (In the file, a long dash stands where this quote has a hyphen.)

**Why.** D10 keeps both themes and makes dark the default, with dark values the same as Midnight_Code_Hunt. The line names the light theme only, and is the open item O5 of the dead-circuit-check spec. The light values are still proposed in design.

**Gated Edit 12 (approved).** The line becomes: "Theme: Sentinel dark by default, with a light option. Dark: background `#050607`, primary `oklch(0.83 0.185 88)` for focus, links, and the one primary action button, and state colors live `#f5c400`, fault `#ff4558`, and dead metal `#5f6a7b`. Light: background `oklch(0.985 0.003 260)`, primary `oklch(0.58 0.19 50)`, and state colors proposed in design."

**Founder status.** Gated Edit 12 approved as written by Edward Baxter on November 22, 2026.

### Conflict 13: Changes to the Shared_Rung (D11)

I found no change to `packages/trail-rung` that D1 to D11 require. The three places where the package shapes the build, and the choice each leaves, are:

- The Shared_View prints the unlit word whenever the Light is not lit, and prints `meterPending` until the last tick. For a result whose final Light is lit, the unlit word and `meterPending` have no founder wording. The host can pass an empty unlit word and a `meterPending` equal to the final Meter; answer 3 under Open Questions sets both. No package change is needed for that.
- A Contact_Count of 6 or more never uses the Row_Layout (trail-rung Requirement 5 criterion 2), because 6 contacts of 11rem and a 12rem light cell already fill the 78rem cap. A long trail therefore draws as a tall column at every width. If the founder wants a row for 6 or more contacts, the smallest change is a third media block and a wider cap in `rung.css`, which this spec does not decide.
- The package sets no attribute that tells a Trail_Contact from a Check_Contact. The tests tell them apart by order and by label.

**Founder status.** Agreed by Edward Baxter on November 22, 2026. No change to `packages/trail-rung`.

### Conflict 14: The page order of the Live calculator, against one existing test (fix round 1)

**Existing text.** One test assertion of `dead-circuit-check` states the old order. `dead-circuit-check/src/ui/LiveCalculator.desktop.test.tsx` line 61, in the test "keeps the Rung_Band a sibling of the columns, not inside them": `expect(columns.compareDocumentPosition(band) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();`. It says the band follows the columns. Found by moving the Preset buttons and the Trail_Panel in a scratch copy of the repository and running the whole `dead-circuit-check` test suite: this was the only failing test (1 failed of 1066).

**Why.** N4 F1 puts the Preset buttons and the whole Trail_Panel before the two columns, so the band now comes before the columns in the DOM. The test's other assertions (the band is not inside the columns, it is inside `[data-live]`, and no ancestor of the band is the columns) stay true.

**Gated Edit 13 (page order), approved.** Design section 10.2 lists the edit as E77. It changes `DOCUMENT_POSITION_FOLLOWING` to `DOCUMENT_POSITION_PRECEDING` on that line. Only assertions about the order or position of the Preset buttons, the Trail_Panel, and the Rung_Band may change under it. If the build finds another existing test that fails for the same reason, it is listed in section 10.2 as a further numbered edit under Gated Edit 13 before it is changed.

**Founder status.** Gated Edit 13 approved by Edward Baxter in N4 (Nov 22, 2026).

### Checked, no clash

- **Copy rules.** Each string of D1 ("Closed", "Open", "Open — fault", "No power", "L1", "L2", "Fill check", "Conductor check", "Breaker check", "Result", "Open circuit", "No result yet", "Both checks clear", "--", "Overfilled box") and the two existing limit words was run against every rule of `test/support/bannedTerms.ts` (the whole list), the five step-count patterns and the time-savings pattern of `test/content/copy-rules.test.ts`, the "Guided" and "Timed" mode words, the Method-name pattern, and the reading-level measure. No rule matched. The reading-level test reads only PROSE and Data_Set sentences, and the new strings are labels in FIXED or LABELS, so it does not read them. Any later string that does clash is recorded here by exact rule and file, not decided.
- **Label queries.** The existing queries `getByLabelText(/^Conductors, Fixture wire 1/)` and similar in `src/ui/LiveCalculator.test.tsx` and `src/ui/LiveCalculator.display.test.tsx` keep working if the Count_Grid keeps the accessible name form of Requirement 8 criterion 3.
- **Accessibility tests.** The tab-order, live-region, name, and heading tests in `src/ui/accessibility.test.tsx` passed in the experiment with the First_Preset loaded, and the rung adds no control or live region.
- **The heading "Result".** The Live_Calculator already has an `h2` "Result". The Light label "Result" is not a heading, so the queries `getByRole("heading", { name: "Result" })` at `src/App.modes.test.tsx` lines 52 and 130 still find one heading.
- **Step mode.** `src/App.modes.test.tsx` expects the step mode to ask for a Preset when none was chosen in the step mode; this spec leaves that behavior as it is (answer 10 under Open Questions).

## Open Questions

Edward Baxter answered all 15 on November 22, 2026. Each answer is applied in the requirements above; none is pending.

1. **Which value does each Check_Contact show, and which number is the Meter reading?** As assumed. Box fill: the Check_Contact pick and the Meter reading are the "Volume needed" value. Conduit fill: the "Total conductor area" value. Motor: the "Conductor check" pick is the "Minimum conductor ampacity" value, the "Breaker check" pick is the "Largest breaker allowed" value, and the Meter reading is the "Table current" value. (Requirement 1 criteria 5 and 7; Check_Value)
2. **What do the rung and the Meter show when a motor Check has no status?** Changed: the rung is a series circuit. Power stops at the first Check_Contact that is not Closed. The first Check whose status is not "within" stops the power: its Contact is the Fault_Contact when its status is "over", and Open when it has no status or when there is no result. Every Check_Contact after it reads "No power", whatever its own status is. The Light is lit if and only if there is a result and every Check is "within". The word under an unlit Light is "Open circuit" when a Fault_Contact exists and "No result yet" in every other unlit case. The Meter state word is "Both checks clear" (motor) or "Within the limit" (box fill, conduit fill) when the Light is lit, the existing status word of the Fault_Contact's own Check when a Fault_Contact exists, and none in every other case. Amended Nov 22, 2026 (Change M1, N2): for the motor, that word is preceded by the Check label, a colon, and one space. The Meter reading does not depend on the Check states. The existing words and the Diagram still state each Check on its own (D3). (Requirement 1 criteria 4, 6, 7, 10, and 14; Requirement 11 criteria 3, 4, 5, and 10)
3. **What do the Light word and the Meter show while the sweep runs?** As assumed. The unlit word passed to the Shared_View is the final unlit word, or an empty string when the final Light is lit. `meterPending` equals the final Meter. The Readout always equals the Meter. (Requirement 10 criterion 8)
4. **Does the sweep play on the first screen, when the First_Preset loads by default?** Yes, on first load and when the user switches Calculator, and not under Reduced_Motion. (Requirement 10 criterion 3)
5. **Does a change of Method replay the sweep?** No. A Method change shows the final state at once. (Requirement 10 criterion 4)
6. **What do the Check_Contacts show on the end screen of Work it step by step?** The end screen rung is built from the Calculator_Result that `calculate` returns for the Preset inputs plus the sizes the user accepted in the Pick the size Stage (the End_Result). Its Check states come from that result and are not asserted. If the step mode cannot supply it, the design lists that under Blocked. (Requirement 10 criterion 2)
7. **Which uses of `primary` stay in Dead_Circuit_Check?** As assumed. `primary` is for the focus ring, links, and the one primary action button of a screen, with dark text on it. Headings, the app title, and selected choices use `ink`. The light theme keeps its present `primary` value. (Requirement 4 criterion 11)
8. **How does the Count_Grid reflow when the columns do not fit at 320 CSS pixels?** As assumed. The size columns of a group wrap onto further lines inside that group's row. (Requirement 8 criterion 6)
9. **How does a user reach the empty state?** No new control and no change to the form. The no-result state is reached by an invalid input. New tests reach it through an invalid value or through the `clearInputs` helper of Gated Edit 5 (g). (Requirement 5 criterion 7)
10. **What happens to a loaded Preset when the user switches Calculator or mode?** As assumed. The Live_Calculator loads the First_Preset each time a Calculator is shown. The step mode keeps its own Preset choice. (Requirement 5 criterion 4)
11. **Does `PROSE.choosePreset` stay when a Preset is loaded by default?** The line is not shown while a Preset is active. The string and its other uses stay as they are. (Requirement 5 criterion 9)
12. **How tall may the Readout be, and does it have a name?** At most two lines, no heading, and no accessible name beyond its text. The design states its height in CSS pixels at 320 wide and at 1280 wide. (Requirement 3 criterion 8)
13. **Is a browser measurement a committed test or a build-report step?** As assumed. The committed tests check the class contract and the thresholds read from `rung.css`. The real-browser measurement is a build-report step. No new test dependency. (Requirement 6 criteria 5 and 6)
14. **Which text counts as "numbers" for the number font?** As assumed: the Readout reading, the Meter reading, the Position numbers, and the values of the result list. (Requirement 4 criterion 7)
15. **What colors do the Diagram parts take when green and the art go?** As assumed: within-limit marks use the live color, over-limit shapes use the fault color, and the box content bands that use `primary` today use `ink` at their present opacities. (Requirement 4 criterion 10)
