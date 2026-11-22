# Requirements Document

## Introduction

Trail Rung changes how Midnight Code Hunt (App 1, `midnight-code-hunt/`) shows a lookup trail. Today a result is a list of rows with the words "correct", "incorrect", and "not answered". This feature draws the trail as one ladder rung instead: a contact for each step, in series between an L1 rail and an L2 rail, ending at a pilot light that stands for the answer. A right step closes its contact. The first wrong step stays open and is the fault. Every step after it has no power. The light comes on only when every contact is closed.

The rung is drawn by one shared, domain-agnostic view that lives outside both app folders, so that Dead Circuit Check (App 2) can use it in the next spec. This spec changes no file in `dead-circuit-check/`.

This document holds requirements only. It has no design, no task list, and no code. It adds no grading rule: the rung is a different picture of the result that `gradeTrail` and the app's grading already produce, and it changes no input or output of either.

The founder's decisions of November 19 and 21, 2026 (D1 to D8) are recorded word for word in the section "Founder Decisions Recorded". The founder's answers to the Gated Edits and the Open Questions of November 21, 2026 are recorded in the section "Founder Decisions of November 21" and in the Conflicts and Open Questions sections. Every on-screen string below is given as the founder wrote it. This document adds no wording of its own to any on-screen string. Where a decision cannot be built without changing an existing requirement, steering rule, or test, the case is listed under Conflicts with a Gated Edit and its founder status. No Gated Edit is carried out by this spec; each stays a build task.

**Tiers.** The requirements are grouped so that later phases can order the work by tier.

| Tier | Requirements | What it holds |
|---|---|---|
| Tier 1 | 1 to 8 | The rung model, the shared view, the Timed Result_Screen, motion and sound, layout, access, look, and the Spanish Book Terms layout |
| Tier 2 | 9 | The same rung on the Guided_End_Screen |
| Tier 3 | 10 | The rung that builds as picks are made on the drill screens |
| Tests | 11 and 12 | Property tests for the model, and rendered, content, and boundary tests |

Each requirement names the item of the founder's brief it covers (A to K).

**Data.** This spec assumes nothing about how many drills exist or what the Drill_Library holds. Every test uses fixture drills, as Requirement 17 criterion 19 of the `midnight-code-hunt` spec requires. This document contains no Spanish and no code-book text. Every example string in the tests this spec describes is a Placeholder_String or a fictional fixture string.

**Out of scope.** `dead-circuit-check/`, `packages/checked-facts-mcp`, every data file, grading results, the countdown timer's behavior, best times, method names and order, and the footer text. See "Out of Scope".

## Glossary

- **Midnight_Code_Hunt**: App 1, the static app in `midnight-code-hunt/`.
- **Dead_Circuit_Check**: App 2, the static app in `dead-circuit-check/`. This spec changes nothing in it.
- **Core**: The `@sentinel/skeleton-core` package (`packages/skeleton-core`). This spec changes nothing in it.
- **Trail_Rung**: The lookup trail drawn as one ladder rung: L1 rail, one contact per step in series, the light, L2 rail. Also called the rung.
- **Rail**: One of the two end lines of the rung. The first is tagged "L1" and the second is tagged "L2".
- **Contact**: The element of the rung that stands for a single step of the trail. Its place on the rung, counted from 1, is its **Position** (`n`).
- **Contact_State**: One of four states of a Contact: **Closed**, **Open**, **Fault**, **No_Power**. The words shown are "Closed", "Open", "Open — fault" (the dash is U+2014, with one space on each side), and "No power". The word "Open" is used only for a Contact that has not been graded yet.
- **Light**: The pilot light at the end of the rung. It stands for the answer. Its label is "Answer". It is **lit** or **unlit**.
- **Meter**: The reading beside the Light: "120 V" with "Energized", "0 V" with "Open at step {n}", or "0 V" with no state word before grading.
- **Step_Label**: The existing label of a step row, as `ResultScreen.tsx` and `GuidedEndScreen.tsx` show it today (for example the labels in `FIXED.stepKeyword` and `FIXED.stepChapter`).
- **Graded_Result**: The `ResultModel` value of `midnight-code-hunt/src/logic/grading.ts`: an `overall` of "correct" or "incorrect", a `rows` list, `matched`, `matchedMovedFrom`, and the other fields listed there.
- **Graded_Row**: A row of a Graded_Result whose `kind` is `"keyword"`, `"step"`, or `"extra"`. Each has a verdict of "correct", "incorrect", or "unanswered". A `"step"` row for a synthetic Part entry is a Graded_Row.
- **Row_Line**: A row whose `kind` is `"row-line"`. It carries the Table_Walk, is display-only, and has no verdict.
- **Rung_Model**: The value that describes one rung: an ordered list of contacts (each with its Step_Label, its pick, and its Contact_State), whether the Light is lit, and, when a Fault exists, the Fault_Contact and its Position.
- **Rung_Model_Function**: The pure function of Requirement 1 that builds a Rung_Model from a Graded_Result.
- **Fault_Contact**: The one Contact in state Fault. A rung has at most one.
- **Right_Pick**: The one option the drill data marks as correct at the step of the Fault_Contact, given the correct picks before it, shown as the app displays that option.
- **Fix_Line**: The line under a broken rung on the Timed Result_Screen, with the label "Fix step {n} · {step label}" (the dot is U+00B7), then "Right pick: {text}." and the Why_Sentence of that option when it has one.
- **Shared_View**: The one implementation that draws a Trail_Rung. It lives in the Shared_Package.
- **Shared_Package**: A workspace package outside `midnight-code-hunt/`, outside `dead-circuit-check/`, and outside `packages/skeleton-core`, that holds the Shared_View. Its name and folder are a design decision.
- **Host_App**: An app that uses the Shared_View. Today that is Midnight_Code_Hunt only.
- **Sweep**: The one animation: power moving along the rung from L1, one Contact at a time, in ticks (Requirement 4). **Tick**: a single advance of the Sweep. Tick 0 is the unenergized start; the **final tick** ends the Sweep.
- **Sweep_Driver**: The code that advances the Sweep one tick at a time from the injected time source (Requirement 4).
- **Reduced_Motion**: The user setting `prefers-reduced-motion: reduce`.
- **Sound_Switch**: The control labeled "Sound" with the values "Off" and "On" (Requirement 4). There is one, and it is the last item of the Shell header.
- **Sound_State**: Whether Sound is Off or On for the current page session.
- **Sound_Cue**: One of three sounds: the **relay click** (a Contact closes), the **tone** (the Light comes on), the **drop** (a dull sound at a Fault).
- **Narrow_Layout**: The layout at viewport widths below the rung's row-layout threshold, checked at 390 CSS pixels. **Wide_Layout**: the layout at and above the threshold. The threshold depends on the Contact count: 62rem for up to four Contacts, 73rem for exactly five, and never for six or more (Open Question 7, answered on November 21, 2026).
- **Body_Text_Size**: The size of ordinary body text on the screen that shows the rung.
- **Result_Screen, Drill_Screen, Guided_Screen, Guided_End_Screen, Shell, Drill_Picker, Timed, Guided, Overall_Result, Why_Sentence, Drill_Record, Option, Table_Walk, Footer_Disclaimer, Switcher_Link**: As defined in the `midnight-code-hunt` spec.
- **Spanish_Book_Terms, Feature_On, Feature_Off, Pack_Wording, Edition_Label, Wording_Element, Label_Element, Wording_Result**: As defined in the `spanish-book-terms` spec.
- **State_Color_Tokens**: The theme tokens of D8 (live, fault, dead metal, dead text, panel, plate, hairline, ink, muted).
- **Placeholder_String**: A made-up string that is clearly not a code term in any language.

## Founder Decisions Recorded

Edward Baxter, November 19 and November 21, 2026. Written in as given.

**D1. On-screen words**, stored as written here and shown in capitals by styling:

- Result banner, correct: title "Energized"; sentence "Correct. Every step closed, so the answer lit."
- Result banner, incorrect: title "Open circuit"; sentence "Incorrect. The path broke at step {n}, the {step label}."
- Contact states: "Closed"; "Open — fault" (the dash is U+2014 with one space each side); "No power". A contact that has not been graded yet reads "Open".
- Meter beside the light: "120 V" with "Energized", or "0 V" with "Open at step {n}". Before grading: "0 V" and no state word.
- The light's label is "Answer". Under an unlit light: "Not reached".
- Fix line under a broken rung: label "Fix step {n} · {step label}" (the dot is U+00B7), then "Right pick: {the correct option as the app displays it}." followed by that option's existing why sentence when the data has one.
- Sound switch: label "Sound", values "Off" and "On". Rail tags: "L1" and "L2".
- {n} is the contact's place on this rung, counted from 1. {step label} is the existing step label for that row. The words "at step {n}" and "Fix step {n}" appear only on a Timed result.

**D2.** A Timed result shows the right pick at the broken step (the fix line). This is new behavior.

**D3.** State colors, the same in both apps: amber for live, crimson for the fault, cold slate for anything without power. Color is used for state only. No timer color change. A state is never shown by color alone: every state also has its word and its own shape.

**D4.** Fonts: Barlow Condensed for labels and headings, IBM Plex Mono for numbers. They ship inside the app build. The app makes no request to another host.

**D5.** Sound is behind the switch, Off on every fresh page load, nothing saved to browser storage, and kept in memory for the current page session, so toggling it On persists across screens and drills until reload. The switch is reachable before grading (in the app shell/header as well as visible from the result view) so a user can turn Sound On before clicking "Check my answer" and hear the sweep. Sounds are made with the Web Audio API only, no audio files: a relay click as each contact closes, one tone when the light comes on, one dull drop at a fault.

**D6.** The moon, bat, and cobweb art is removed from every screen of Midnight Code Hunt. The app name and the midnight wording stay.

**D7.** Spanish Book Terms: the Spanish wording sits on its own line under the English term, and the edition label stays "2023 Spanish edition" in full, as a pill that never wraps, on its own line.

**D8.** Starting color values from the approved mockup. The contrast test is the authority; change a value only if that test requires it and say so: live #f5c400, fault #ff4558, dead metal #434c5a, dead text #8d97a6, panel #11141a, plate #171b22, hairline #272d38, ink #eef0f2, muted #a6afbb. The page background stays the existing token.

(D5 originally says "current tab session". This document says "page session" because the content scan of `midnight-code-hunt` bans the whole word "tab" in app source and docs. The meaning is the same.)

## Founder Decisions of November 21

Edward Baxter, November 21, 2026. Each Gated Edit keeps its text in the Conflicts section, with its founder status. Each Open Question is answered in the Open Questions section. In short:

- Approved as written: Gated Edits 1 (a to f), 2 (a, b, d, e), 3 (a, b, c), 4, 5 (a to d), 6, 9, 10, 12, 13, 15, 16, and 17. The older `midnight-code-hunt` `design.md` and `tasks.md` stay as they are; they are history.
- Gated Edit 8 is approved: the package is `packages/trail-rung`, workspace name `@sentinel/trail-rung`.
- Gated Edit 2 (c) is changed: `PROSE.timeRanOut` becomes "Time ran out. Steps with no pick stay open."
- Gated Edit 5 gains (e): Requirement 19 criterion 16 of the `midnight-code-hunt` spec gains the sentence "A Position number on a rung Contact, shown with no total, is not a progress counter."
- Gated Edit 7 is approved, adapted to answer 15: its new test checks the built output.
- Gated Edit 11 is approved in principle, with its lines rewritten for answer 18.
- Gated Edit 14 is restated: `primary` stays for the focus ring, links, and the one primary action button, with dark ink text on it; headings and the app title use `ink`; `danger` takes the fault value; the green `ok` token goes; `surface` is replaced by `panel` and `plate`.
- Conflict 18 (the Sweep on the Guided end screen against Requirement 19 criterion 11) follows from answer 10. Gated Edit 18 is approved as worded (see "Founder Answers to the Design").
- The text says "page session", not "tab session".

## Founder Answers to the Design

Edward Baxter, November 21, 2026, on the design (commit 47694b1). These answers change the criteria named here, and they win over any earlier line of this document that disagrees.

- **Gated Edit 18** is approved as worded. Tier 2 is no longer blocked.
- **Reconciliation 1.** Gated Edit 12 (c) applies to the Guided end screen. The Guided end screen count of Gated Edit 17 (b) is dropped. Reconciliations 2, 3, and 4 are accepted. On Reconciliation 3: on a correct result the Meter reads "120 V" with "Energized" once the Sweep ends; before the last tick it reads "0 V" with no state word. A Meter that reads "0 V Energized" is not a state of this feature.
- **`THIRD_PARTY_LICENSES`** holds each font's copyright notice and its full license text, copied word for word from the `LICENSE` file inside each installed font package. Neither is written from memory. Addresses that are part of a notice or of the license text stay. Requirement 7 criterion 7 is changed to match, and the "no external address" check on this one file is removed. Every font check on `dist` stays. Nothing in `src` or `dist` may load from another host.
- **`danger`** stays as an alias of the fault value.
- **Elapsed and best-time lines** may take the number font as whole lines.
- **Selection is not a circuit state.** Selected options and the selected Method use `ink` (border and check mark).
- **The Light and Meter text** may wait for the last tick. Under Reduced_Motion the final Light and Meter text show at once, with no wait (Requirement 4 criterion 6).
- **The period of "Right pick: {text}."** sits inside the English line, before the Wording_Element and the pill (Requirement 8 criterion 10).
- **Weights and the `.woff` copies** are accepted. The build report states the added size of `dist`.
- **Vercel build root** is not a blocker: the live apps already build while importing `../packages/skeleton-core/src`. The founder checks the deployed preview after the build.
## Founder Decisions of November 21, 2026, on the built app

Edward Baxter, November 21, 2026, after checking the build in a real browser at 390 CSS pixels and 1280 CSS pixels. These decisions change the criteria named here, and they win over any earlier line of this document that disagrees.

- **The row layout depends on the Contact count.** Up to four Contacts: the row layout starts at a viewport of 62rem. Exactly five Contacts: at 73rem. Six or more Contacts: never; the rung uses the column layout at any width. In the row layout the rung is wider than the page column (`width: min(78rem, calc(100vw - 2rem))`), and each Contact is at least 11rem wide. Requirement 5 and Open Question 7 are changed to match. The earlier answer of 768 CSS pixels is replaced.
- **Contact labels are the step labels of the result screen on every screen that shows the rung** (Requirement 1 criterion 3, Requirement 10 criterion 2). The pick `250.66` on the Index Keyword Lookup is a Section, never an Index.


## Requirements

The requirements are numbered 1 to 12 and grouped by tier. A criterion in the Tests group names its tier in brackets.

## Tier 1

### Requirement 1: Rung Model (brief item A)

**User Story:** As a learner, I want the rung to show exactly where my path broke, so that I see the first wrong step and what has no power after it.

#### Acceptance Criteria

1. THE Rung_Model_Function SHALL be a pure, deterministic function. It SHALL take a Graded_Result and, optionally, the drill data of criterion 11, and return a Rung_Model. It SHALL read no clock, storage, or DOM, and SHALL NOT modify its input.
2. THE Rung_Model SHALL hold one Contact for each Graded_Row of the Graded_Result, in the same order as the rows. The Row_Line SHALL NOT produce a Contact. A synthetic Part row and an extra-pick row are Graded_Rows and SHALL each produce a Contact.
3. EACH Contact SHALL carry the Step_Label of its row, the pick text of its row (or no pick when the row has none), its Position `n`, and its Contact_State. The Step_Label SHALL be the label the result screen has always shown for that row, so it is the same on every screen that shows the rung (Requirement 10 criterion 2).
4. THE Rung_Model_Function SHALL set the Contact_State of every Contact before the first Graded_Row whose verdict is not "correct" to Closed.
5. THE Rung_Model_Function SHALL set the Contact_State of that first Graded_Row (verdict "incorrect" or "unanswered") to Fault, and SHALL set no other Contact to Fault.
6. THE Rung_Model_Function SHALL set the Contact_State of every Contact after the Fault_Contact to No_Power, whatever the verdict of that Contact's own row.
7. THE Rung_Model SHALL have the Light lit if and only if the `overall` of the Graded_Result is "correct" and the Rung_Model holds at least one Contact.
8. WHEN the Light is lit, every Contact SHALL be Closed and the Rung_Model SHALL have no Fault_Contact.
9. WHEN the `matchedMovedFrom` of the Graded_Result is true (the picks match the 2023 route of a moved drill), THE Rung_Model_Function SHALL leave the Light unlit, SHALL place the Fault_Contact at the first Graded_Row where the picked route leaves the 2026 route, SHALL set every earlier Contact to Closed, and SHALL set every later Contact to No_Power. The rows keep the verdicts that `gradeTrail` returned against the 2023 route; the Fault_Contact does not follow those verdicts.
10. IF, for a Graded_Result with `matchedMovedFrom` true, no Graded_Row exists where the picked route leaves the 2026 route, THEN THE Rung_Model_Function SHALL place the Fault_Contact at the last Contact (Open Question 4, answered: the last Contact).
11. THE Rung_Model_Function SHALL find the 2026 route only from the drill data it is given (the Drill_Record, the selected Method, and the checked-names index the screen already holds). It SHALL read no other source.
12. THE Rung_Model SHALL hold a Right_Pick for the Fault_Contact if and only if exactly one Option marked `correct` in the drill data is offered at that step, given the correct picks before it. The Right_Pick SHALL carry the text of that Option exactly as the app displays it under the printed-name rule of Requirement 3 of the `midnight-code-hunt` spec, and SHALL carry the Why_Sentence of that Option when the data has one.
13. IF the single correct Option at the fault cannot be determined from the drill data, THEN THE Rung_Model SHALL hold no Right_Pick and SHALL invent no text. This covers a Fault_Contact with no matching Option (an extra pick past the end of the path, a synthetic Part row), a step where more than one Option is marked `correct` (two valid trails that differ there), and a call made without drill data.
14. THE Rung_Model_Function SHALL add no grading rule. It SHALL NOT change the Overall_Result, any row verdict, `matched`, or `matchedMovedFrom`, SHALL NOT call `gradeTrail`, and SHALL change no input or output of `gradeTrail`, `gradeAttempt`, or `selectGradingInput`.
15. WHEN the Graded_Result holds no Graded_Row, THE Rung_Model SHALL hold no Contact, no Fault_Contact, and an unlit Light.
16. FOR ALL inputs, calling the Rung_Model_Function twice with the same arguments SHALL return equal results.
17. THE Rung_Model_Function SHALL import no module that reads a clock or a store, and its code SHALL NOT sit in `midnight-code-hunt/src/logic/guided.ts`, so that the source scan in `src/logic/guided.isolation.test.ts` (no `setTimeout`, `setInterval`, `localStorage`, or `sessionStorage`, and no import of a timer or best-times module) keeps its meaning.

### Requirement 2: One Shared, Domain-Agnostic View (brief item B)

**User Story:** As a developer, I want one rung implementation that both apps can use, so that Dead Circuit Check can adopt it in the next spec without a copy.

#### Acceptance Criteria

1. THE Trail_Rung SHALL be drawn by one implementation, the Shared_View, that lives in the Shared_Package. THE Shared_Package SHALL NOT be inside `midnight-code-hunt/`, SHALL NOT be inside `dead-circuit-check/`, and SHALL NOT be inside `packages/skeleton-core`, because Requirement 8 criterion 2 of the `skeleton-core` spec bars React components from the Core.
2. THE public props and types of the Shared_View SHALL use generic rung terms only (for example rung, step, contact, rail, light, meter, state, pick, label). THEY SHALL contain no electrical-code name and no app-specific name (no Chapter, Article, Drill, NEC, Midnight, Dead Circuit, or Spanish term).
3. THE Shared_View SHALL take as inputs: the ordered steps (each with a label, a pick, and a state), the rail tags, the Light (its label, its state, and its state word), and the Meter (its reading and its state word).
4. THE Shared_View SHALL hold no on-screen words and no accessible-name words of its own. Every word it shows SHALL come from the Host_App, so that Midnight_Code_Hunt stores the D1 words in its copy file and Dead_Circuit_Check can supply its own.
5. THE Shared_View SHALL let the Host_App supply the displayed content of each pick, so that Midnight_Code_Hunt can show Spanish Book Terms wording without the Shared_View knowing that feature exists.
6. THE Shared_View SHALL read every color and every font from tokens (CSS custom properties) that the Host_App sets, and SHALL contain no color literal (no hex, `rgb`, `hsl`, or `oklch` value) and no font file or font name literal.
7. WHEN the Host_App changes the values of those tokens while the page is open (as Dead_Circuit_Check does between its light and dark themes), THE Shared_View SHALL show the new values without a change to its code and without a remount.
8. THE Shared_View SHALL import from neither app folder, SHALL make no network call, and SHALL read or write no browser storage.
9. THE Shared_View SHALL show the four Contact_States Closed, Open, Fault, and No_Power, and the Light states lit and unlit, each with its own shape and its own word from the Host_App, as Requirement 7 states.
10. THE Shared_View SHALL choose between the Narrow_Layout and the Wide_Layout from the width available, as Requirement 5 states, without a prop from the Host_App.
11. THIS spec SHALL change no file in `dead-circuit-check/`, and SHALL change no file in `packages/skeleton-core`.
12. A scan test SHALL fail if the Shared_Package holds a color literal, imports from either app folder, uses a network word (`fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`), or exports a name that holds an electrical-code or app-specific term, and SHALL name each offending file. The app's own static check and token test read only `midnight-code-hunt/src`, so they do not see the Shared_Package (see Conflict 6 and Conflict 8).

### Requirement 3: Timed Result Screen (brief item C)

**User Story:** As an electrician who just checked an answer, I want the result as a rung with the broken step marked and the right pick shown, so that I see what to fix.

#### Acceptance Criteria

1. THE Timed Result_Screen SHALL show, in this order: the Spanish Book Terms indicator (while Feature_On); the banner; the elapsed-time line, the best-time and new-best lines, and the notes (the storage note and the time-ran-out message); the rung with the Meter; the Fix_Line; the three messages for a result that matches the 2023 route (when they apply); then the existing answer, citation, and hint; then the existing link and action buttons in their existing order; then the footer.
2. WHEN the Rung_Model has its Light lit, THE banner SHALL show the title "Energized" and the sentence "Correct. Every step closed, so the answer lit."
3. WHEN the Rung_Model has its Light unlit, THE banner SHALL show the title "Open circuit" and the sentence "Incorrect. The path broke at step {n}, the {step label}.", where `{n}` is the Position of the Fault_Contact and `{step label}` is the Step_Label of that Contact.
4. THE rung SHALL show each Contact with its Position number `n`, its Step_Label, its pick, and its state word: "Closed" for Closed, "Open — fault" for Fault, and "No power" for No_Power. A Contact with no pick SHALL show the existing text `FIXED.noPickText`. The Position number shows no total (Open Question 9).
5. THE rung SHALL show the Light with the label "Answer". WHEN the Light is unlit, THE words "Not reached" SHALL appear under it.
6. THE Meter SHALL read "120 V" with the word "Energized" when the Light is lit, and SHALL read "0 V" with the words "Open at step {n}" when the Light is unlit, where `{n}` is the Position of the Fault_Contact. Before the final tick of the Sweep the Meter SHALL read "0 V" with no state word. THE Meter reading and its state word SHALL sit in one element, so that the word "Energized" is the own text of the banner title only.
7. WHEN the Rung_Model holds a Right_Pick, THE Fix_Line SHALL show the label "Fix step {n} · {step label}" for the Fault_Contact, then "Right pick: {text}." where `{text}` is the Right_Pick text, then the Why_Sentence of that Option when the data has one, and nothing else.
8. WHEN the Light is lit, THE Result_Screen SHALL show no Fix_Line. WHEN the Light is unlit and the Rung_Model holds no Right_Pick, THE Result_Screen SHALL show no "Right pick" text and no Fix_Line (Open Question 3, answered: the whole line is left out and nothing is invented).
9. THE words "at step {n}" and "Fix step {n}" SHALL appear only on the Timed Result_Screen. THE Drill_Screen, the Guided_Screen, the Guided_End_Screen, and the Drill_Picker SHALL NOT show them.
10. THE Result_Screen SHALL show the Fix_Line only after the answer is checked or time has run out, and SHALL NOT show a Right_Pick on any screen before that moment.
11. WHEN the Result_Screen is rendered with the props it takes today (a Graded_Result and the two handlers, with no drill data), THE Result_Screen SHALL still render the banner, the rung, and the Meter, and SHALL show no Right_Pick (Requirement 1 criterion 13).
12. THE live-region announcement on the Result_Screen SHALL keep its existing text (`ANNOUNCE.result`), SHALL be posted as it is today, and no other announcement SHALL be added. THE banner, the rung, the Light, the Meter, and the Fix_Line SHALL NOT be live regions.
13. THE Result_Screen SHALL keep every existing element that this requirement does not replace, with its existing text, in the places that criterion 1 gives: the elapsed time, the best time and the new-best message, the storage note, the time-ran-out message, the three messages for a result that matches the 2023 route (the moved-article message, the sentence that says the marks compare against the 2026 route, and the `editionNote` when the drill has one), and the Spanish Book Terms indicator. EACH fork sentence SHALL sit inside the Contact of its step. THE Row_Line with the Table_Walk SHALL sit right after the last Contact, as a display-only item of the same list that is not a Contact. WHERE one of these texts conflicts with this spec, Conflicts 2 and 3 list it.
14. THE rung SHALL replace the per-step row list of the Result_Screen (Open Question 1, answered: yes). THE per-step verdict of each Contact SHALL be its state word, and the words "correct", "incorrect", and "not answered" SHALL NOT be shown as a step verdict on the Result_Screen.
15. THE Result_Screen SHALL keep these existing behaviors unchanged: focus moves to the `<h1>` on mount, the "Try again" and "Back to drills" actions, the best-time submit, and the grading of the Overall_Result.
16. THE Result_Screen SHALL be complete with no motion and no sound: the banner, every Contact word, and the Fix_Line SHALL be present in the DOM from the first render, and the Light and the Meter SHALL show their final text once the Sweep ends, or at once under Reduced_Motion (Requirement 4 criteria 6 and 7).

### Requirement 4: Motion and Sound (brief item D, decision D5)

**User Story:** As a learner, I want power to move down the rung when my result appears, and a sound if I choose one, so that the result is easy to follow. As a learner who does not want either, I want the screen to be complete without them.

#### Acceptance Criteria

1. WHEN a Timed Result_Screen or the Guided_End_Screen appears, THE Sweep SHALL move power from L1 through the Contacts in order, one Contact at a time, and THE Sweep SHALL advance one Contact each tick. Each tick SHALL take between 120 and 180 milliseconds, and every tick SHALL take the same time.
2. THE Sweep SHALL start unenergized at tick 0: the wire carries no power, every Contact shows no power, the Meter reads "0 V" with no state word, and the Light is unlit with "Not reached" under it.
3. ON each tick after tick 0 and before the final tick, THE Sweep SHALL energize the wire up to the next Closed Contact and snap that Contact shut, with a relay click when the Sound_State is On.
4. ON the final tick, THE Sweep SHALL do one of two things. WHEN the Light is lit, it SHALL light the Light, flip the Meter to "120 V" with "Energized", and play the tone when the Sound_State is On. WHEN a Fault_Contact exists, it SHALL halt at the Fault_Contact, show the Fault_Contact in its fault shape, flip the Meter to "0 V" with "Open at step {n}", and play the drop when the Sound_State is On, while every Contact after the Fault_Contact stays No_Power.
5. THE Sweep SHALL be the only animation in Midnight_Code_Hunt. IT SHALL NOT loop. THE Light, the Meter, and the Contacts SHALL show no other animation, and the countdown Timer SHALL show none.
6. WHERE Reduced_Motion is on, THE Result_Screen and the Guided_End_Screen SHALL show the final state at once, with no Sweep and no intermediate state. The final Light text and the final Meter text SHALL show at once, with no wait. THE existing rule in `src/styles/index.css` that sets `animation: none` and `transition: none` under Reduced_Motion SHALL stay.
7. THE banner, the Fix_Line, the Contact state words, the Contact picks, and the Contact labels SHALL be in the DOM from the first render with their final text, so that assistive technology and tests read them without waiting for the Sweep. The Sweep SHALL change how the Contacts and the wire look, and the text of the Light and the Meter only (criteria 2 and 4).
8. THE Sweep_Driver SHALL take its time source from the injected time source that the Timer uses (`ClockContext`), so that tests can advance it without waiting in real time. WHEN the user leaves the screen before the Sweep ends, THE Sweep_Driver SHALL stop and SHALL change no state after the screen is gone.
9. THE Sweep SHALL NOT delay the move of focus to the `<h1>`, the live-region announcement, or the use of the buttons on the screen.
10. THE Shell SHALL show one Sound_Switch on every screen: the Drill_Picker, the Drill_Screen, the Guided_Screen, the Result_Screen, and the Guided_End_Screen. THE Sound_Switch SHALL be the last item of the Shell header, after the Switcher_Link, in the DOM and in the Tab order, so that a user can turn Sound On before the answer is checked.
11. THE Sound_Switch SHALL show the label "Sound" and the value "Off" or "On".
12. THE Sound_State SHALL be Off on every fresh page load.
13. THE Sound_State SHALL be kept in memory for the page session, so that turning Sound On persists across screens and drills until the page is reloaded. THE Midnight_Code_Hunt SHALL write nothing about Sound to `localStorage`, `sessionStorage`, cookies, or any other browser storage, and SHALL read nothing about it from there.
14. WHERE no Sound state provider is mounted (as in a test that renders one screen alone), THE Sound_State SHALL be Off, and no screen SHALL throw.
15. THE Midnight_Code_Hunt SHALL make every Sound_Cue with the Web Audio API only. IT SHALL load no audio file and SHALL make no network request for sound.
16. WHILE the Sound_State is On, THE Midnight_Code_Hunt SHALL play one relay click as each Contact closes, one tone when the Light comes on, and one drop at a Fault. Each cue SHALL play at the moment its Contact or Light changes.
17. WHILE the Sound_State is Off, THE Midnight_Code_Hunt SHALL play no Sound_Cue.
18. THE Midnight_Code_Hunt SHALL play no Sound_Cue when a page loads, when a screen opens, or when a pick is made on the Timed Drill_Screen. On the Guided_Screen only, a right pick plays the relay click and a wrong pick plays the drop (Requirement 10).
19. IF the Web Audio API is missing, throws, or is blocked by the browser, THEN THE Midnight_Code_Hunt SHALL stay silent, SHALL throw nothing to the screen, and SHALL show every screen complete.
20. WHERE Reduced_Motion is on and the Sound_State is On, THE Midnight_Code_Hunt SHALL play no relay clicks, and SHALL play the final tone or drop once (Open Question 11, answered).
21. THE Sound_Switch SHALL meet Requirement 6 criterion 7.

### Requirement 5: Layout (brief item E)

**User Story:** As an electrician on a phone, I want the rung to run down the screen with nothing cut off, and on a wide screen I want it to run across, so that I can read it either way.

#### Acceptance Criteria

1. WHERE the row layout is not in effect (the Narrow_Layout, checked at 390 CSS pixels), THE rung SHALL run from top to bottom: the L1 Rail on top, then the Contacts in order, then the Light, then the L2 Rail at the bottom.
2. WHERE the row layout is in effect (the Wide_Layout), THE rung SHALL run from left to right: the L1 Rail at the left, then the Contacts in order, then the Light, then the L2 Rail at the right. THE row layout depends on the Contact count: for up to four Contacts it starts at a viewport of 62rem; for exactly five Contacts it starts at 73rem; for six or more Contacts the rung SHALL use the column layout at any width. The Contact count on the rung element SHALL be the only input to the threshold; no script SHALL measure width. EVERY row-layout rule SHALL be scoped to the Contact count, so a rung that stays a column keeps the column rules at every width. In the row layout the rung is wider than the page column: width `min(78rem, calc(100vw - 2rem))`, centered, and each Contact is at least 11rem wide, with the Light and Meter cell at least 12rem wide.
3. THE rung SHALL cause no sideways scroll at any viewport width from 320 to 1920 CSS pixels, on every screen that shows it.
4. NO pick text on the rung SHALL be smaller than the Body_Text_Size.
5. A long pick text SHALL wrap inside its Contact without breaking in the middle of a word (`overflow-wrap: break-word`, never `anywhere`), in both layouts. IT SHALL NOT be cut off, hidden, or run outside the screen; the Spanish Book Terms wording and the Edition_Label pill SHALL NOT be cut off at the Contact's edge.
6. EVERY control on a screen that shows the rung SHALL keep a target of at least 44 by 44 CSS pixels, with at least 8 CSS pixels between neighboring controls, as Requirement 13 criterion 2 of the `midnight-code-hunt` spec already says.
7. WHEN the viewport width changes while the page is open, THE rung SHALL change its direction at its row-layout threshold without a reload.
8. THE Rail tags "L1" and "L2" SHALL be visible in both layouts.
9. THE rung's layout rules SHALL hold for the rung on the Result_Screen, on the drill screens (Requirement 10), and on the Guided_End_Screen (Requirement 9).

### Requirement 6: Access (brief item F)

**User Story:** As a screen reader or keyboard user, I want the rung read as an ordered list with the state in words, so that I get the same information as a sighted user.

#### Acceptance Criteria

1. THE rung SHALL be an ordered list with one list item for each Contact, in the order of the Contacts.
2. EACH list item SHALL give, in this order, its Step_Label, its pick, and its state in words.
3. THE Light SHALL have text: its label "Answer", and "Not reached" under it while it is unlit. WHEN the Light is lit, its state word is the Meter's "Energized", which sits beside it. THE Meter SHALL have text: its reading and its state word.
4. NO state on the rung SHALL be shown by color alone (Requirement 7 criterion 2).
5. THE rung, the Light, the Meter, and the Fix_Line SHALL NOT use `role="status"`, `role="alert"`, or `aria-live`. THEY SHALL add no heading element, no button, no link, and no other control, and THEY SHALL NOT take keyboard focus or change the existing focus rules of Requirements 14 and 19 of the `midnight-code-hunt` spec.
6. THE screen SHALL keep exactly one `<h1>`, and the page language SHALL stay `en`.
7. THE Sound_Switch SHALL be a native checkbox input exposed with the role `switch`. IT SHALL NOT be a `button`, and it SHALL NOT have the role `checkbox`, so that it adds no element with the role `button`, `checkbox`, `list`, `listitem`, or `heading` to any screen. It SHALL be reachable with Tab and Shift+Tab, SHALL toggle with the Space key, SHALL keep the existing visible focus indicator (at least 3:1 contrast and at least 2 CSS pixels thick), SHALL expose its on or off state through its checked state, and SHALL have the accessible name "Sound" (its visible value "Off" or "On" is hidden from assistive technology, because the checked state says it). Its target SHALL be at least 44 by 44 CSS pixels.
8. THE tab order SHALL match the reading order on every screen. THE Sound_Switch SHALL be the last item of the Shell header, after the Switcher_Link, in the DOM and in the Tab order.
9. WHERE the rung shows Spanish Book Terms wording, THE accessible name of any control that holds it SHALL keep its complete visible text in the same order (Requirement 5 criterion 9 of the `spanish-book-terms` spec).

### Requirement 7: Look (brief item G, decisions D3, D4, D6, D8)

**User Story:** As a learner, I want the same state colors, fonts, and clean look on every screen, so that the app reads as one product with Dead Circuit Check.

#### Acceptance Criteria

1. THE Midnight_Code_Hunt SHALL use amber for a live state, crimson for the fault, and cold slate for anything without power, the same colors that Dead_Circuit_Check will use.
2. THE Midnight_Code_Hunt SHALL use color for state only. A state SHALL NEVER be shown by color alone: every state (Closed, Open, Fault, No_Power, the Light lit, the Light unlit) SHALL also have its word and a shape of its own that differs from the shape of every other state of the same kind.
3. THE countdown Timer SHALL NOT change color at any remaining time.
4. THE Midnight_Code_Hunt SHALL set labels and headings in Barlow Condensed and numbers in IBM Plex Mono. "Numbers" means the countdown time, the Meter reading, the Position numbers, and the elapsed-time and best-time lines (each line is one element, so its label takes the same font).
5. THE two fonts SHALL come from two packages pinned to exact versions, `@fontsource/barlow-condensed` 5.3.0 and `@fontsource/ibm-plex-mono` 5.3.0 (both licensed OFL-1.1), imported from the app entry, so that the build bundles the font files. THE build SHALL import only the weights and the Latin subset that the screens use. The Latin subset SHALL cover the Spanish accented letters and the two characters U+2014 and U+00B7.
6. THE Midnight_Code_Hunt SHALL make no request to another host for a font, and nothing in `src` or `dist` SHALL load from another host. The existing test `test/content/external.test.ts` SHALL keep passing without an exemption. THE repository SHALL hold no font file and no font license text under any `src` folder.
7. THE repository root SHALL hold one file named `THIRD_PARTY_LICENSES` that names both fonts and the version of each, and that holds, for each font, its copyright notice and the full license text (OFL-1.1), copied word for word from the `LICENSE` file inside the installed font package. NEITHER the notice nor the license text SHALL be written from memory. Addresses that are part of a notice or of the license text stay.
8. THE two font packages SHALL be the only new dependencies of this spec, apart from the workspace package `@sentinel/trail-rung` (Gated Edit 8). IF either font package cannot be installed during the build, THEN the build SHALL stop and report, and SHALL NOT load fonts from another host.
9. THE Midnight_Code_Hunt SHALL draw no moon, bat, or cobweb art on any screen, and SHALL keep no component or import for that art. THE app name "Midnight Code Hunt" (`FIXED.appTitle` and the page title) and the midnight wording SHALL stay.
10. THE State_Color_Tokens SHALL start from the values of D8, with one change: live `#f5c400`, fault `#ff4558`, dead metal `#5f6a7b` (D8 gave `#434c5a`), dead text `#8d97a6`, panel `#11141a`, plate `#171b22`, hairline `#272d38`, ink `#eef0f2`, muted `#a6afbb`. THE page background SHALL stay the existing token.
11. THE dead metal value changes because every shape that carries state must reach 3.0:1 against panel and against plate. By the formula in `test/support/contrast.ts`, `#434c5a` reaches 2.13 on panel and 1.99 on plate, and `#5f6a7b` reaches 3.37 on panel and 3.15 on plate. DEAD text SHALL sit only on panel or plate, never on dead metal. THE hairline is a decorative boundary that carries no information and is not held to 3.0:1. ANY boundary that carries state SHALL use a state color or dead metal.
12. THE contrast test (`test/content/contrast.test.ts`, extended as Requirement 12 states) is the authority. A value SHALL change only if that test requires it, and the change SHALL be reported with the value, the pair, and the ratio.
13. EVERY color value SHALL be defined once, in `src/styles/theme.css`, as a theme token, and referenced by token name everywhere else.
14. THE color `primary` SHALL stay for the focus ring, links, and the one primary action button of a screen. THE text on the primary button SHALL be the dark page-background color, because the light `ink` text does not reach 4.5:1 on an amber `primary`. HEADINGS and the app title SHALL use `ink`.
15. THE token `danger` SHALL take the fault value. THE green `ok` token SHALL be removed. THE Guided "correct" line SHALL use the live color together with its mark and its word. THE token `surface` SHALL be replaced by `panel` and `plate`.
16. THE D1 words SHALL be stored as written (mixed case, with the two characters U+2014 and U+00B7 where D1 has them) in the copy file, and SHALL be shown in capitals by styling only. THE stored text SHALL NOT be changed to capitals. THE capitals style SHALL cover labels and badges only: the two banner titles, the Contact state words, each Contact's step label, the rail tags, the Meter reading and its state word, the Light's label, "Not reached", the Sound label and its values, the Fix_Line label "Fix step {n} · {step label}", and the Label_Element pill. THE two banner sentences, "Right pick: ...", the Why_Sentence, every pick, every option, and the Pack_Wording SHALL stay in normal case.
17. THE rules of this requirement SHALL hold on every Midnight_Code_Hunt screen: the Drill_Picker, the Drill_Screen, the Guided_Screen, the Result_Screen, the Guided_End_Screen, and the message for an unavailable drill.
18. THE footer text and the Footer_Disclaimer SHALL NOT change. The footer SHALL meet the contrast ratios of Requirement 13 criterion 8 of the `midnight-code-hunt` spec on the new tokens.

### Requirement 8: Spanish Book Terms Layout (brief item H, decision D7)

**User Story:** As a learner who turns on Spanish Book Terms, I want the Spanish on its own line under the English, with the edition shown whole, so that I read both without clutter.

#### Acceptance Criteria

1. WHILE Feature_On and a Wording_Result exists for a displayed term, THE Midnight_Code_Hunt SHALL show the Pack_Wording on its own line directly under the English term, and SHALL show the Edition_Label on its own line directly under the Pack_Wording.
2. THE Label_Element SHALL be a pill. IT SHALL show the full Edition_Label as the pack gives it (today "2023 Spanish edition"), SHALL NOT abbreviate it, SHALL NOT truncate it, and SHALL NEVER wrap.
3. THE Pack_Wording SHALL wrap inside its container. THE pill SHALL NOT wrap, and no screen SHALL scroll sideways at any width from 320 to 1920 CSS pixels (Open Question 16, answered: the label stays short).
4. THIS requirement SHALL apply wherever a term is shown with Spanish: the Timed options, the Guided open options and accepted picks, the Timed Result_Screen rung, the Guided_End_Screen rows and rung, the rung on the drill screens, and the Right_Pick of the Fix_Line (Open Question 17, answered: yes).
5. THE English text SHALL stay unchanged and SHALL come first in reading order, then the Pack_Wording, then the Edition_Label, as Requirement 5 criteria 1 and 3 of the `spanish-book-terms` spec say.
6. THE `lang` attribute SHALL stay on the Wording_Element only. THE Pack_Wording and the Edition_Label SHALL come from the pack and the Wording_Result at run time, SHALL be plain text, and SHALL NOT be typed into any component, logic file, or copy file, as the `spanish-book-terms` spec says.
7. WHEN no Wording_Result exists, THE English text SHALL show alone with no empty element and no placeholder, and its DOM SHALL equal its DOM with Feature_Off.
8. THE pill SHALL NOT be a control: it SHALL NOT take focus. THE pill and the Pack_Wording SHALL meet the contrast ratios of Requirement 7 criterion 8 on the tokens they use.
9. WHILE Feature_Off, THE Midnight_Code_Hunt SHALL show none of this.
10. WHEN the Right_Pick of the Fix_Line is shown with a Wording_Result, THE period that closes "Right pick: {text}." SHALL sit in the English line, directly after the English text and before the Wording_Element and the Label_Element.

## Tier 2

### Requirement 9: Rung on the Guided End Screen (brief item I)

**User Story:** As a learner who finished a Guided run, I want the same rung showing the whole path closed and the answer lit, so that I see the finished path in the same picture I will meet in Timed.

#### Acceptance Criteria

1. THE Guided_End_Screen SHALL show the rung built by the Shared_View with one Contact for each accepted pick, the Keyword pick included, in click order. The two clicks of the Index step are two Contacts.
2. THE rung SHALL sit right under the screen's existing heading and intro line, above the path list.
3. EVERY Contact on that rung SHALL be Closed, and the Light SHALL be lit.
4. EACH Contact SHALL show the same Step_Label and the same pick text as the matching row of the existing path list.
5. THE Guided_End_Screen SHALL keep its existing path list with the Why_Sentences, the answer, the citation, the hint, the link, the two buttons, and the Table_Walk Row line. THE Row_Line SHALL NOT be a Contact.
6. THE Guided_End_Screen SHALL show no result banner (Requirement 21 criterion 7 as Gated Edit 16 words it), no Fix_Line, and none of the words "at step {n}" or "Fix step {n}".
7. THE Guided_End_Screen SHALL show the Light with its label "Answer" and the Meter ("120 V" with "Energized").
8. THE Guided_End_Screen SHALL play the same Sweep, and with the Sound_State On the same cues, as a correct Timed result, under the same Reduced_Motion rule (Requirement 4). THE Sweep on that screen SHALL start an interval from the injected time source, which Requirement 19 criterion 11 of the `midnight-code-hunt` spec does not allow today; Gated Edit 18 (Conflict 18, approved) makes this one exception.
9. THE Guided_End_Screen SHALL write nothing to `localStorage` and SHALL read no best time.
10. THE rung on the Guided_End_Screen SHALL meet Requirements 2, 5, 6, 7, and 8.

## Tier 3

### Requirement 10: The Rung Builds as Picks Are Made (brief item J)

**User Story:** As a learner working a drill, I want the rung to grow as I pick, so that I see my path take shape without being told whether it is right before I check it.

#### Acceptance Criteria

1. THE Timed Drill_Screen SHALL show the rung with one Contact for each pick made, the Keyword pick included, in click order. The two clicks of the Index step are two Contacts.
2. EACH Contact on the Timed Drill_Screen SHALL read "Open" and SHALL show the pick and its Step_Label. Its Step_Label SHALL be the label the result screen shows for the same pick, so the label of each Contact is the same on every screen that shows the rung. It SHALL show no verdict.
3. WHEN the user changes a pick or clears picks (including a change of Method), THE rung SHALL update at once to match the current picks, following the existing change rule of Requirement 8 criterion 10 of the `midnight-code-hunt` spec.
4. BEFORE the user activates "Check my answer", NO hint of right or wrong SHALL appear on the Timed Drill_Screen through the rung: the Contacts SHALL use the "Open" state only (never amber for live, never crimson), the Light SHALL be unlit with "Not reached" under it, the Meter SHALL read "0 V" with no state word, and no Sound_Cue SHALL play.
5. THE rung on the Timed Drill_Screen SHALL show no text of an option the user has not picked.
6. THE Guided_Screen SHALL show the rung. WHEN a pick is correct, THE Contact for that click SHALL close ("Closed") at the moment the pick is made, and a relay click SHALL play when the Sound_State is On.
7. WHEN a pick is wrong, THE Contact for that click SHALL stay unclosed ("Open") until a correct pick is made, and the drop SHALL play when the Sound_State is On. THE rung SHALL NOT show which Option is correct, SHALL show no Right_Pick, and SHALL show no word of the Fix_Line (Requirement 19 criterion 7 of the `midnight-code-hunt` spec still holds).
8. WHILE the Guided path has not ended, THE Guided rung SHALL show one Closed Contact for each accepted pick and one Open Contact, with no pick text, for the click that awaits a pick.
9. WHILE a Guided run has not reached its end screen, THE Light SHALL stay unlit with "Not reached" under it and the Meter SHALL read "0 V" with no state word (Open Question 9, answered).
10. THE rungs on the drill screens SHALL show no total, no "n of m" counter, and no progress count of any kind (Requirement 19 criterion 16 of the `midnight-code-hunt` spec, as Gated Edit 5 (e) words it: a Position number shown with no total is not a progress counter). THE words "at step {n}" and "Fix step {n}" SHALL NOT appear on them (Requirement 3 criterion 9).
11. THE rung on the Guided_Screen (not the Guided_End_Screen, see Requirement 9 criterion 8) SHALL start no timer or interval and SHALL write nothing to `localStorage`. THE rung SHALL NOT change the keyboard focus rules: focus SHALL still move to the next step heading after a correct pick and SHALL stay on the Option after a wrong pick.
12. THE rungs on the drill screens SHALL add no heading, no live region, and no control, and SHALL meet Requirements 2, 5, 6, 7, and 8.
13. THE rungs on the drill screens SHALL change no Timed behavior: the Timer, the step flow, the change rule, the "Check my answer" rule, grading, and best times SHALL work as before.

## Tests

### Requirement 11: Property Tests for the Rung Model (brief item K)

**User Story:** As a maintainer, I want property tests that pin the rung model to the rules, so that a later change cannot quietly light the lamp on a broken path.

#### Acceptance Criteria

1. EACH property test of this requirement SHALL run at least 100 generated cases, built from fixture drills and generated picks. NO test or requirement SHALL assume today's drill count or the state of any data file. A test that reads the Drill_Library SHALL read it at run time and SHALL NOT hold a count of drills as a literal.
2. THE tests SHALL include a property that, FOR ALL non-empty graded trails, the Light is lit if and only if every Contact is Closed. An empty trail SHALL never light the Light.
3. THE tests SHALL include a property that there is at most one Fault_Contact, and that for a non-empty graded trail there is a Fault_Contact if and only if the Light is unlit.
4. THE tests SHALL include a property that, WHEN a Fault_Contact exists at index `i`, every Contact before `i` is Closed and every Contact after `i` is No_Power, whatever the verdicts of their own rows.
5. THE tests SHALL include a property that the number and the order of the Contacts equal the number and order of the Graded_Rows, with the Row_Line excluded, and that each Contact carries the Step_Label and the pick text of its row.
6. THE tests SHALL include a property that the same input gives the same Rung_Model (determinism), and that the input value is unchanged after the call.
7. THE tests SHALL include a property that the Rung_Model_Function calls `gradeTrail` zero times and that the Graded_Result passed in equals a deep copy taken before the call (no grading rule added, nothing changed).
8. THE tests SHALL include a property for a drill with `movedFrom`: FOR ALL picks that match the 2023 route, the Light is unlit, the Fault_Contact is at the first row where the picked route leaves the 2026 route (checked against an independent oracle written in the test), earlier Contacts are Closed, and later Contacts are No_Power; and the three existing 2023 messages are still shown by the Result_Screen.
9. THE tests SHALL include a property that a Right_Pick is present if and only if exactly one Option marked `correct` is offered at the fault (checked against an independent oracle), that its text equals the text the step flow shows for that Option, that its Why_Sentence is present if and only if the Option has one, and that a Right_Pick is never present when the correct Option cannot be determined.
10. THE tests SHALL include the check that, FOR ALL Graded_Results from `gradeAttempt`, the Light is lit if and only if the `overall` is "correct" (the model never lights the Light on an incorrect Overall_Result, including a result that matches the 2023 route, and never leaves it unlit on a correct one).

### Requirement 12: Rendered, Content, and Boundary Tests (brief item K)

**User Story:** As a maintainer, I want rendered tests for each state and each setting, so that the look and the rules stay true as the app changes.

#### Acceptance Criteria

1. THE tests SHALL use fixture drills in the test-only folder that no production file imports, and SHALL assume no drill count and no data state. (Tier 1)
2. THE tests SHALL render each state: a Closed Contact, an Open Contact (before grading), a Fault Contact, a No_Power Contact, a lit Light with "120 V" and "Energized", and an unlit Light with "Not reached", and a Meter with "0 V" and "Open at step {n}". Each state SHALL be checked for its word and for a shape marker that differs from every other state. (Tier 1)
3. THE tests SHALL render both banners with the exact D1 title and sentence, the Fix_Line with the exact D1 label, "Right pick:" text, and Why_Sentence, the Fix_Line absent when the Light is lit, and the Fix_Line's right pick absent when the correct Option cannot be determined. THEY SHALL check that "at step" and "Fix step" appear only on the Timed Result_Screen. (Tier 1)
4. THE tests SHALL render both layouts and check the contract the design applies: in the Narrow_Layout the DOM and visual order is L1, the Contacts, the Light, L2, running top to bottom; in the Wide_Layout it runs left to right; no horizontal overflow rule is broken; pick text uses a size no smaller than the Body_Text_Size; each control keeps its 44 pixel target classes. This spec adds no browser test tool (Open Question 8, answered): the founder checks real widths on a phone and on a desktop. (Tier 1)
5. THE tests SHALL render the Sweep with the injected fake clock, tick by tick: tick 0 is unenergized (Meter "0 V" with no state word, Light unlit with "Not reached"); each later tick closes one more Closed Contact after a delay from 120 to 180 milliseconds; the final tick lights the Light and flips the Meter to "120 V" with "Energized", or halts at the Fault_Contact and flips the Meter to "0 V" with "Open at step {n}", with every Contact after the Fault_Contact still No_Power; no interval runs after the final tick or after unmount; and the banner, the Contact words, and the Fix_Line are in the DOM from the first render. THE same check SHALL run on the Guided_End_Screen. (Tier 1 for the Timed result, Tier 2 for the Guided_End_Screen)
6. THE tests SHALL render Reduced_Motion on: the final state shows at once, no interval starts, and with Sound On only the final tone or drop plays, once. (Tier 1)
7. THE tests SHALL check Sound: it is Off by default on a fresh mount; a counting storage and a spy on `sessionStorage` show no write and no read about Sound; after the switch is turned On it stays On across the picker, a drill, a result, a second drill, and Guided in the same mounted session; a fresh mount is Off again; with a fake Web Audio object, no call is made while Off, and while On one relay click is made for each Contact that closes, one tone when the Light comes on, and one drop at a Fault; on the Guided_Screen a right pick plays one relay click and a wrong pick plays one drop; a missing or throwing Web Audio object leaves every screen complete and throws nothing; no Sound_Cue plays on a Timed pick. (Tier 1, and Tier 3 for the Guided_Screen cues)
8. THE tests SHALL check the Sound_Switch: it is reachable by Tab, it toggles with Space, it has the role `switch` and the accessible name "Sound", it exposes its checked state, its visible values are "Off" and "On", it is the last item of the Shell header in the DOM and in the Tab order, and it adds no `button`, `checkbox`, `list`, `listitem`, or `heading` to any screen. (Tier 1)
9. THE tests SHALL check access: the rung is an ordered list; each item holds its Step_Label, its pick, and its state word in that order; the Light and the Meter have text; the rung adds no `status`, `alert`, `aria-live`, heading, or control; one `<h1>` per screen; the live-region text of every screen equals the existing `ANNOUNCE` text. (Tier 1)
10. THE tests SHALL check D7: with Feature_On and a fixture pack, the Wording_Element and the Label_Element each sit on their own line under the English term (checked through the design's class contract and the DOM order), the pill holds the full Edition_Label of the pack and never wraps, and the English text, the Pack_Wording, and the Edition_Label keep their order; with no Wording_Result, the DOM equals the Feature_Off DOM. THEY SHALL check this on an option button, a Timed result Contact, a Guided accepted pick, a Guided end row, a drill-screen Contact, and the Fix_Line. (Tier 1)
11. THE tests SHALL check the copy: every D1 string equals its stored value character for character (including U+2014 and U+00B7), is stored in mixed case as written, and is shown in capitals by a style only. THE content scan, the copy rules, and the reading-level tests SHALL run on the new strings and pass. (Tier 1)
12. THE tests SHALL extend `test/content/contrast.test.ts` with every text and boundary pair of the State_Color_Tokens that a screen uses, at 4.5:1 for text and 3:1 for interface boundaries and shapes that carry state, on the page background and on panel and plate. (Tier 1)
13. THE tests SHALL check D4 and D6: after the build, no file under `dist` holds a font address that starts with `http`, and the font files are present under `dist` (a check of the built output, Gated Edit 7; `test/content/external.test.ts` unchanged); no font file or license text sits under any `src` folder; the file `THIRD_PARTY_LICENSES` exists at the repository root and holds, for each font, the text of the `LICENSE` file of its installed package word for word; no moon, bat, or cobweb component or import remains; the app name and the page title stay; the Timer text keeps one color. (Tier 1)
14. THE tests SHALL include the scan of the Shared_Package of Requirement 2 criterion 12, and THE build report SHALL show that no file under `dead-circuit-check/` or `packages/skeleton-core` changed. (Tier 1)
15. THE tests SHALL check that the Result_Screen still renders with its props of today (a Graded_Result and two handlers) and with no provider. (Tier 1)
16. THE tests SHALL check the Guided_End_Screen: one Contact for each accepted pick in click order, every Contact Closed, the Light lit, the Meter "120 V" with "Energized", the rung right under the heading and intro line and above the path list, the existing path list and Why_Sentences unchanged, no banner, no Fix_Line, no "at step", and no write to storage. (Tier 2)
17. THE tests SHALL check the drill screens: on the Timed Drill_Screen each pick adds one Contact reading "Open"; changing or clearing a pick (and changing the Method) updates the rung to the current picks; before "Check my answer" the DOM holds no state word other than "Open", the Light is unlit, the Meter reads "0 V" with no state word, and no Sound_Cue plays; on the Guided_Screen a correct pick closes its Contact and plays a relay click when Sound is On, a wrong pick leaves it Open, plays the drop when Sound is On, and shows no correct option, the focus rules of Requirement 14 criterion 5 and Requirement 19 criterion 7 of the `midnight-code-hunt` spec still hold, and no timer or interval starts on the Guided_Screen. (Tier 3)
18. THE new test files SHALL live next to the files they test and in the test-only folders, as the existing tests do. NO existing test assertion SHALL change except the assertions listed under Conflicts, and only after the founder approves the Gated Edit that lists it.

## Out of Scope

- `dead-circuit-check/`. The next spec moves it to the Shared_View. This spec changes no file there.
- `packages/checked-facts-mcp`, `packages/skeleton-core`, and every data file.
- Grading results. The Overall_Result, every row verdict, `matched`, `matchedMovedFrom`, and `gradeTrail` stay as they are.
- The countdown Timer's behavior: its limit, its display text, its expiry, and its announcements. Only the font and the no-color-change rule of Requirement 7 reach it.
- Best times and their storage.
- Method names, labels, and order.
- The footer text and markup.
- Any Spanish wording and any code-book text.
- A browser test tool. This spec adds none.

## Conflicts

No Gated Edit below is made by this spec. Each item gives the existing text, the file and number, why it conflicts, the exact replacement text of its numbered Gated Edit, and its founder status. Every Gated Edit is a separate build task that changes only what it names. The founder (Edward Baxter) decided on November 21, 2026; each item records that decision. Item 18 was added after those decisions and was approved as worded on November 21, 2026, after the design.

Items 1 to 9 are the nine known conflicts. Items 10 to 17 were found while reading the code and tests. Item 18 follows from the founder's answer 10. A test edit named below changes only the assertion named and adds or removes nothing else.

### Conflict 1: Halloween art against D6 (known item 1)

**Existing text.**

- `.kiro/specs/midnight-code-hunt/requirements.md`, Requirement 13 title: "Phone-First Layout, Theme, and Halloween Styling".
- Same file, Requirement 13 criterion 5: "THE Midnight_Code_Hunt SHALL show at least one moon, one bat, and one cobweb motif, plus midnight-themed wording, on the home screen, the drill screen, and the results screen, drawn with inline SVG or CSS."
- Same file, Requirement 13 criterion 9: "IF a decorative motif overlaps text or a tappable control, THEN THE Midnight_Code_Hunt SHALL keep the motif behind the content, SHALL NOT let it intercept taps, and SHALL NOT let it lower the contrast below the ratios in criterion 8."
- Same file, Requirement 19 criterion 14: "THE Guided_Screen SHALL show the Draft_Badge under the same rule as the Drill_Screen, and SHALL be wrapped by the same Shell: one `<h1>`, the moon, bat, and cobweb motifs, the Switcher_Link rule of Requirement 15, and the Footer_Disclaimer word for word."
- Same file, Requirement 21 criterion 9: "THE Guided_End_Screen SHALL show the Footer_Disclaimer word for word, the Switcher_Link under the rule of Requirement 15, and the Halloween motifs, and SHALL meet Requirements 13 and 14."
- `.kiro/steering/product.md`, section "Both Apps": "- Halloween styling throughout."

**Why.** D6 removes the moon, bat, and cobweb art from every screen of Midnight Code Hunt (`Shell.tsx` renders `Cobweb`, `Moon`, and `Bat` from `src/ui/motifs/`). Criterion 13.5 and the two Guided criteria require the art. The product.md line also covers Dead Circuit Check, which keeps its art. I found no existing test that asserts the art in `midnight-code-hunt`, so no test assertion changes. The `midnight-code-hunt` `design.md` and `tasks.md` also describe the art (design lines 70, 82, 716, 724, and 765; tasks 9 and 9.3); the founder decides whether those follow.

**Gated Edit 1 (approved).**

- (a) Requirement 13 title becomes: "Requirement 13: Phone-First Layout and Theme".
- (b) Criterion 13.5 becomes: "THE Midnight_Code_Hunt SHALL draw no moon, bat, or cobweb art on any screen. The app name and the midnight-themed wording SHALL stay."
- (c) Criterion 13.9 becomes: "THE Midnight_Code_Hunt SHALL draw no decorative art behind or over text or a tappable control."
- (d) Criterion 19.14 becomes: "THE Guided_Screen SHALL show the Draft_Badge under the same rule as the Drill_Screen, and SHALL be wrapped by the same Shell: one `<h1>`, the Switcher_Link rule of Requirement 15, and the Footer_Disclaimer word for word."
- (e) Criterion 21.9 becomes: "THE Guided_End_Screen SHALL show the Footer_Disclaimer word for word and the Switcher_Link under the rule of Requirement 15, and SHALL meet Requirements 13 and 14."
- (f) The product.md line becomes: "- Halloween styling in Dead Circuit Check. Midnight Code Hunt keeps its app name and midnight wording and draws no moon, bat, or cobweb art."

**Founder status.** Gated Edit 1 (a to f) approved by Edward Baxter on November 21, 2026, as written. The older midnight-code-hunt design.md and tasks.md stay as they are; they are history.

### Conflict 2: The three verdict words against D1 (known item 2)

**Existing text.**

- `.kiro/specs/midnight-code-hunt/requirements.md`, Requirement 10 criterion 8: "THE Midnight_Code_Hunt SHALL show each verdict as exactly one of "correct", "incorrect", or "not answered", using visible text or an icon with an accessible text label in addition to color, and SHALL show a step with no pick as "not answered" (at Timer expiry the Keyword step and every other step with no pick), while the Overall_Result still follows criterion 11."
- Same file, Requirement 7 criterion 5 (part): "every step with no pick, the Keyword step included, is shown as "not answered"".
- Same file, Requirement 10 criterion 5 (part): "SHALL show the Keyword row as "not answered", SHALL show every step row as "not answered" (at expiry every step with no pick is shown as "not answered", never as "incorrect")".
- Same file, Requirement 11 criterion 2: "WHEN the Result_Screen is shown, THE Result_Screen SHALL show a Keyword row first, then one row per step in the order the Core returned them, each row containing the step's level, the pick the user made (or an indication that no pick was made if the step was left empty), and its verdict as defined in Requirement 10 ("not answered" for a step with no pick, including at Timer expiry)."
- Same file, Requirement 11 criterion 6 (part): "THE Result_Screen SHALL show it in the Chapter row ... THE Result_Screen SHALL show it in the Article row".
- Same file, Requirement 11 criterion 9 (part): "SHALL show every step with no pick as "not answered"".
- `midnight-code-hunt/src/copy/strings.ts`: `PROSE.timeRanOut` is "Time ran out. Steps with no pick are marked not answered." `FIXED.overallCorrect` is "Correct". `FIXED.overallIncorrect` is "Incorrect".

**Why.** D1 replaces the verdict words on the Result_Screen with "Closed", "Open — fault", and "No power", replaces the overall words with the banner titles "Energized" and "Open circuit", and the rung replaces the row list (Open Question 1). The sentence `PROSE.timeRanOut` would then say "marked not answered" while no such mark exists. The Guided_Screen keeps "correct" and "incorrect" (`FIXED.verdictCorrect`, `FIXED.verdictIncorrect`).

**Gated Edit 2 (approved).**

- (a) Criterion 10.8 becomes: "THE Midnight_Code_Hunt SHALL show each Contact of the Result_Screen as exactly one of "Closed", "Open — fault", or "No power", in words and with a shape of its own in addition to color, and SHALL show a step with no pick as "Open — fault" when it is the first step that is not correct and as "No power" when it follows the fault, while the Overall_Result still follows criterion 11. The Guided_Screen keeps the verdict words "correct" and "incorrect" of Requirement 19 criterion 4."
- (b) In criteria 7.5, 10.5, and 11.9, each phrase `"not answered"` becomes `"Open — fault" for the first step that is not correct and "No power" after it`. Criterion 11.2 becomes: "WHEN the Result_Screen is shown, THE Result_Screen SHALL show the rung of the trail-rung spec: one Contact for the Keyword and one Contact for each step in the order the Core returned them, each holding its Position, the step's level, the pick the user made (or an indication that no pick was made), and its state as defined in Requirement 10." Criterion 11.6 becomes: "... THE Result_Screen SHALL show it with the Chapter Contact ... THE Result_Screen SHALL show it with the Article Contact ...".
- (c) `PROSE.timeRanOut` becomes: "Time ran out. Steps with no pick stay open." (changed by the founder on November 21, 2026).
- (d) `FIXED.overallCorrect` becomes "Energized" and `FIXED.overallIncorrect` becomes "Open circuit". Every test that reads these constants then passes unchanged: `App.guided.test.tsx` lines 125 and 141; `DrillScreen.test.tsx` lines 93, 104, and 118; `DrillScreen.grading.test.tsx` lines 155, 169, 170, 185, 200, 215, 227, 245, 265, 296, and 308; `DrillScreen.twoTrails.test.tsx` lines 94, 106, and 121; `ResultScreen.test.tsx` lines 84, 101, 192, 199, and 220. The one exception is `GuidedEndScreen.test.tsx` lines 247 and 248 (see Conflict 16).
- (e) Test assertions that read the verdict words on result rows, with the replacement for each. The expected word follows Requirement 1: Closed before the first wrong row, "Open — fault" at it, "No power" after it, whatever a later row's own verdict. The constants named here are the stored D1 strings; their names are the design's choice.
  - `ResultScreen.test.tsx` line 82: `expect(within(li).getByText(FIXED.verdictCorrect, { exact: false })).toBeInTheDocument();` becomes the same line with the stored "Closed" word.
  - Lines 96 and 98: the Article row becomes "Open — fault" and the Section row becomes "No power" (it was `FIXED.verdictNotAnswered`). Line 100 (`FIXED.noPickText`) stays.
  - Line 107: the Keyword row at expiry with no pick becomes "Open — fault".
  - Line 173: `queryByText(FIXED.verdictCorrect, { exact: false })` on the Row_Line becomes `queryByText("Closed", { exact: false })` and stays null.
  - Line 222: the Keyword row of a wrong-trail pairing becomes "Closed".
  - `DrillScreen.grading.test.tsx` line 77 (the helper `verdictOf`) searches the three verdict constants; it searches "Open — fault", "No power", and "Closed". Lines 156, 157, 171, 172, 186, 228, 246, 247, 264, and 295 then expect the Contact word: 156 "Closed", 157 "Open — fault", 171 "Open — fault", 172 "No power", 186 "Closed", 228 "Open — fault", 246 "No power", 247 "Open — fault", 264 "Closed", 295 "Closed".
  - `DrillScreen.twoTrails.test.tsx` lines 96, 108, and 123: `FIXED.verdictCorrect` becomes "Closed".
  - `accessibility.test.tsx` line 282: `expect(li).toHaveTextContent(FIXED.verdictCorrect)` becomes "Closed". Line 290: `FIXED.verdictNotAnswered` becomes "Open — fault" for the first item and "No power" for the others.

**Founder status.** Gated Edit 2 (a, b, d, e) approved on November 21, 2026, as written. Part (c) was changed by the founder (text above).

### Conflict 3: Marks against the 2023 route (known item 3)

**Existing text.**

- `.kiro/specs/midnight-code-hunt/requirements.md`, Requirement 10 criterion 10 (first sentence): "WHEN `gradeTrail` returns `matched` false and `matchedMovedFrom` true, THE Result_Screen SHALL NOT show the correct-answer state, SHALL show the movedFrom message of Requirement 11 criterion 7, and SHALL label the per-step verdicts as verdicts against the 2023 route."
- `midnight-code-hunt/src/copy/strings.ts`: `PROSE.verdictsAgainst2023` is "These marks compare your picks to the 2023 route."
- `midnight-code-hunt/src/logic/grading.ts`: the `verdictsAgainst` field of `ResultModel` is documented "2023" when `matchedMovedFrom` (Req 10.10).

**Why.** Requirement 1 criterion 9 of this spec marks the fault where the picked route leaves the 2026 route, and keeps the light off. The marks on the rung compare against the 2026 route, so the sentence "These marks compare your picks to the 2023 route." would be false. The founder said the three existing 2023 messages stay, so the text is left as it is until the founder decides.

**Gated Edit 3 (approved).**

- (a) Criterion 10.10, first sentence, becomes: "WHEN `gradeTrail` returns `matched` false and `matchedMovedFrom` true, THE Result_Screen SHALL NOT show the correct-answer state, SHALL show the movedFrom message of Requirement 11 criterion 7, SHALL keep the Light unlit, and SHALL mark the fault at the first step where the picked route leaves the 2026 route (trail-rung Requirement 1 criterion 9)."
- (b) `PROSE.verdictsAgainst2023` becomes: "These marks compare your picks to the 2026 route." (one word changed). The other two 2023 messages keep their text.
- (c) `ResultModel.verdictsAgainst` and the grading output do not change. The tests that read `PROSE.verdictsAgainst2023` by constant pass unchanged (`ResultScreen.test.tsx` line 190; `DrillScreen.grading.test.tsx` lines 202 and 230).

**Founder status.** Gated Edit 3 (a, b, c) approved on November 21, 2026, as written.

### Conflict 4: Timed frozen, existing Timed tests unchanged (known item 4)

**Existing text.**

- `.kiro/specs/midnight-code-hunt/requirements.md`, Requirement 22 criterion 11: "THE existing Timed tests SHALL pass without any change to what they assert about Timed behavior. The only edits allowed to existing tests are the queries that open a drill from the picker, which now find the Timed button. One more edit is allowed: the single Tab step that Gated Edit 3 of the spanish-book-terms spec adds to the picker keyboard test in src/ui/accessibility.test.tsx, which changes no assertion."
- Same file, Requirement 18 criterion 5: "THE Midnight_Code_Hunt SHALL change no Timed behavior: the Timer, the step flow, the change rule, the "Check my answer" rule, grading, the Result_Screen, and best times SHALL behave exactly as Requirements 7 to 12 describe. The only code the Timed path may gain is the picker entry (criterion 1), an optional starting Method passed to the Drill_Screen (Requirement 21 criterion 6), and the Spanish Book Terms display path (spanish-book-terms spec). That display path changes no Timed behavior and renders nothing while the feature is off."

**Why.** Requirements 3 and 10 of this spec change the Timed Result_Screen and add a rung to the Timed Drill_Screen. Conflicts 2, 3, 11, 12, 13, and 16 need edits to existing Timed test assertions.

**Gated Edit 4 (approved).**

- (a) Criterion 22.11 becomes: "THE existing Timed tests SHALL pass without any change to what they assert about Timed grading, the Timer, the change rule, the "Check my answer" rule, and best times. The only edits allowed to existing tests are the queries that open a drill from the picker, the single Tab step that Gated Edit 3 of the spanish-book-terms spec adds to the picker keyboard test in src/ui/accessibility.test.tsx, and the edits listed in Gated Edits 2, 6, 9, 11, 12, 13, 14, 16, and 17 of the trail-rung spec."
- (b) Criterion 18.5, from "The only code the Timed path may gain", becomes: "The only code the Timed path may gain is the picker entry (criterion 1), an optional starting Method passed to the Drill_Screen (Requirement 21 criterion 6), the Spanish Book Terms display path (spanish-book-terms spec), and the display path of the trail-rung spec (the rung, the banner, the Meter, the Fix_Line, the Sound_Switch, and the look). Those display paths change no Timer, grading, change rule, "Check my answer" rule, or best time."

**Founder status.** Gated Edit 4 approved on November 21, 2026, as written.

### Conflict 5: Step numbers against the no-step-count rules (known item 5)

**Existing text.**

- `.kiro/specs/midnight-code-hunt/requirements.md`, Requirement 16 criterion 12: "THE Midnight_Code_Hunt SHALL put no step count in a method name or in any UI copy, drill data, or doc."
- Same file, Requirement 19 criterion 16 (part): "no step count and no progress counter of any kind (for example "2 of 5")".
- Same file, Requirement 22 criterion 10: "THE copy tests SHALL cover the Guided strings: the labels "Guided" and "Timed" are exact and are never used as a Method name; no Guided string holds a step count or a progress counter; the reading-level and content-scan tests include the Guided strings."
- `.kiro/steering/nec-rules.md`, rule 9: "Never name a method by a step count. Do not use "5-Step", "five steps", or "3 steps" (or any similar count) in method names, UI copy, drill data, or docs."
- `midnight-code-hunt/test/content/copy-rules.test.ts`: lines 21 to 24 (`STEP_COUNT` and `STEP_COUNT_ALT`), lines 43 to 48 (the test "contains no step count (16.12)"), and lines 112 to 121 (the Guided patterns, including `/\bsteps?\s+(?:\d+|one|two|three|four|five|six)\b/i` and `/\d+\s*\/\s*\d+/`).
- `midnight-code-hunt/test/support/bannedTerms.ts`: the rules "step count (rule 9)" and "step count, steps N of M (rule 9)" (lines 35 to 41), run by `test/content/content-scan.test.ts`.

**Why.** "at step {n}" and "Fix step {n}" put a step position in screen text. A position names one place on the rung and is not a count, but criterion 16.12 and rule 9 are written broadly. I read the patterns above against the stored templates. Templates that keep `{n}` as a placeholder match none of them, and the Guided strings do not use the words (Requirement 3 criterion 9). So no existing assertion needs to change. The risk is a literal count phrase like the examples in rule 9, written in source, in a comment, or in a test of rendered text, which the content scan bans.

**Gated Edit 5 (approved).**

- (a) Criterion 16.12 becomes: "THE Midnight_Code_Hunt SHALL put no step count in a method name or in any UI copy, drill data, or doc. The words "at step {n}" and "Fix step {n}" on the Timed Result_Screen name one place on the rung and state no count."
- (b) Criterion 22.10 gains at its end: "The position words of the trail-rung spec are not Guided strings and appear only on the Timed Result_Screen."
- (c) Rule 9 of nec-rules.md gains this sentence: "A position word that names one place on a rung, such as "at step 3", is not a step count."
- (d) A new test case, added to `copy-rules.test.ts` without changing any existing assertion: `for (const s of guidedStrings()) expect(s).not.toMatch(/\bat step\b|\bFix step\b/i);`.
- (e) Requirement 19 criterion 16 of `.kiro/specs/midnight-code-hunt/requirements.md` gains the sentence: "A Position number on a rung Contact, shown with no total, is not a progress counter."

**Founder status.** Gated Edit 5 (a to d) approved on November 21, 2026, as written. Part (e) was added by the founder.

### Conflict 6: The one-file color rule against a shared view and new tokens (known item 6)

**Existing text.**

- `midnight-code-hunt/src/styles/theme.css`, line 1: "/* Sentinel dark theme tokens. This is the only file that defines color values. */"
- `midnight-code-hunt/test/content/tokens.test.ts`, line 1: "// Requirements 13.4, 13.6: theme values are defined once, in src/styles/theme.css." and the test "appears in exactly one file under src/, styles/theme.css" (lines 8 to 14).
- `midnight-code-hunt/test/content/contrast.test.ts`: `const backgrounds = ["night", "surface"];` and `const textTokens = ["ink", "muted", "danger", "ok", "primary"];` (lines 14 and 15).
- `midnight-code-hunt/src/ui/SpanishTerms.test.tsx`, line 701: `expect(contrastTest).toMatch(/textTokens\s*=\s*\[[^\]]*"muted"/);` (it reads the source of `contrast.test.ts`).

**Why.** The Shared_View lives outside `src/` (Requirement 2). `sourceFiles()` in `test/support/files.ts` and the scan in `tokens.test.ts` read only `midnight-code-hunt/src`, so the one-file rule cannot see the Shared_Package. The Shared_View holds no color value (Requirement 2 criterion 6), so no sentence is false today, but the comment overstates the rule and nothing enforces it across the boundary. The D8 tokens are not in the contrast test's lists.

**Gated Edit 6 (approved).**

- (a) `theme.css` line 1 becomes: "/* Sentinel dark theme tokens. This is the only file in this app that defines color values. The shared trail rung package defines none and reads these tokens. */"
- (b) `tokens.test.ts` gains one test and changes no existing assertion: the Shared_Package holds no hex, `rgb`, `hsl`, or `oklch` literal (the scan of Requirement 2 criterion 12).
- (c) `contrast.test.ts` gains the D8 tokens in its lists and pairs (Requirement 12 criterion 12). The line that starts `const textTokens = [` keeps that shape, so the regex at `SpanishTerms.test.tsx` line 701 keeps matching.

**Founder status.** Gated Edit 6 approved on November 21, 2026, as written.

### Conflict 7: Fonts against the external-requests test (known item 7)

**Existing text.**

- `midnight-code-hunt/test/content/external.test.ts`, line 1: "// Requirements 13.8, 1.10: no external assets; the only absolute URL is the Sentinel link." The tests "index.html and css reference no remote assets, fonts, or scripts" (line 11) and "the only absolute URL in source is the Sentinel link" (line 19).
- `.kiro/specs/midnight-code-hunt/requirements.md`, Requirement 13 criterion 6: "THE Midnight_Code_Hunt SHALL make zero external image requests and zero external font requests at runtime."

**Why.** D4 ships both fonts inside the build, which agrees with the test. The test fails, as it should, for a remote font, a `@import` of a remote stylesheet, or any `url(//...)`. It also fails if a font stylesheet or license text kept under `src/` holds an absolute address (the test at line 19 reads `.ts`, `.tsx`, `.html`, and `.css` files), and `content-scan.test.ts` reads any `.txt` or `.md` file under `src/` for banned words. No existing assertion needs to change if the fonts and their license files sit as Open Question 15 describes.

**Gated Edit 7 (approved, adapted to answer 15).** No existing assertion changes. A new check of the built output is added: after the build, no file under `dist` holds a font address that starts with `http`, and the font files are present under `dist`. The check does not read `src`.

**Founder status.** Gated Edit 7 approved on November 21, 2026, adapted to answer 15.

### Conflict 8: The shared-core rule against a shared view (known item 8)

**Existing text.**

- `.kiro/steering/structure.md`, tree comment: "# Shared engine and extension contracts only" (on the `packages/skeleton-core/` line).
- Same file: "The repository is still **one shared core** (`packages/skeleton-core`), **two separate apps in two separate folders** (`midnight-code-hunt` and `dead-circuit-check`), and **one local developer tool that is not an app** (`packages/checked-facts-mcp`)."
- Same file, Rules: "`packages/skeleton-core` holds the shared engine and the `defineCalcPlugin` / `defineCodeTrail` / `defineTermPack` contracts only. No app-specific code belongs here."
- `.kiro/steering/tech.md`, section Monorepo: "npm workspaces monorepo. Workspace packages: `packages/skeleton-core`, `packages/checked-facts-mcp`, `midnight-code-hunt/`, `dead-circuit-check/`."
- `.kiro/specs/skeleton-core/requirements.md`, Requirement 8 criterion 2: "THE Core package SHALL NOT export any React components, Tailwind class strings, or Vite plugin configurations."

**Why.** The Shared_View is a React component that two apps share. It cannot live in the Core (criterion 8.2 and the structure rule), and it cannot live in either app. It needs a third workspace package, which the structure and tech files do not list. The `packages/*` workspace glob (root `package.json`) already covers a new folder under `packages/`. The build will also need the same alias and path entries that `midnight-code-hunt/vite.config.ts` and `tsconfig.json` hold for `@sentinel/skeleton-core`, and a dependency line in the app's `package.json`. The static check (`scripts/check-static.mjs`) and the content scan read only the app's `src`, so Requirement 2 criterion 12 adds a scan for the new package.

**Gated Edit 8 (approved).** The package is `packages/trail-rung`, and its workspace name is `@sentinel/trail-rung`.

- (a) structure.md gains a tree line for it, with the comment "# Shared rung view (React), used by both apps".
- (b) The structure.md sentence becomes: "The repository is still **one shared core** (`packages/skeleton-core`), **one shared rung view** (`packages/trail-rung`), **two separate apps in two separate folders** (`midnight-code-hunt` and `dead-circuit-check`), and **one local developer tool that is not an app** (`packages/checked-facts-mcp`)."
- (c) structure.md Rules gain: "- `packages/trail-rung` holds the shared rung view only. It contains no electrical-code name, no app-specific name, and no color or font value. Each app sets the tokens it reads."
- (d) tech.md becomes: "npm workspaces monorepo. Workspace packages: `packages/skeleton-core`, `packages/trail-rung`, `packages/checked-facts-mcp`, `midnight-code-hunt/`, `dead-circuit-check/`."

**Founder status.** Gated Edit 8 approved on November 21, 2026. The package is `packages/trail-rung`, workspace name `@sentinel/trail-rung`.

### Conflict 9: Spanish wording layout against D7 (known item 9)

**Existing text.**

- `.kiro/specs/spanish-book-terms/requirements.md`, Requirement 5 criterion 2: "THE Wording_Element SHALL be clearly secondary: it SHALL use an existing muted theme token, SHALL use a font size no larger than the English text, and SHALL define no new color token."
- Same file, Requirement 5 criterion 10: "THE Pack_Wording and the Edition_Label SHALL wrap inside their container, and every screen SHALL still render without horizontal scrolling from 320 to 1920 CSS pixels and keep every tappable control at least 44 by 44 CSS pixels."
- Same file, Requirement 11 criterion 5 (part): "THE Wording_Element, the Label_Element, and the Feature_Indicator SHALL use only theme tokens that the existing contrast tests cover, and the existing contrast tests SHALL keep passing unchanged."
- Same file, Requirement 14 criterion 2: "THE change set SHALL change no existing test assertion. WHERE an existing test cannot pass without a change, THE case SHALL be listed under Conflicts and SHALL NOT be decided by the build."
- `.kiro/specs/spanish-book-terms/design.md`, Judgment Call 11: "Wording stays on the same line as the English text. The separator is a space character in the DOM, not a line break and not a style."
- `midnight-code-hunt/src/ui/SpanishTerms.tsx`: `TermText` renders the wording and the label as inline `<span>` elements with the classes `text-muted text-sm`.

**Why.** D7 puts the wording on its own line and the label, as a pill that never wraps, on its own line. Criterion 5.10 says the label wraps. Criterion 5.2 allows no new color token, and a pill needs a border and a fill from the D8 tokens (hairline and plate). Judgment Call 11 says the opposite of D7. These existing assertions in `src/ui/SpanishTerms.test.tsx` would fail: line 683 (`expect(el.tagName).toBe("SPAN")`), line 684 (`expect(el.className.split(/\s+/).sort()).toEqual(["text-muted", "text-sm"])`), and, if the design wraps or moves the elements, line 687 (`expect(wording.parentElement!.parentElement!.tagName).toBe("BUTTON")`) and lines 741 to 753 (`expectStructure`: five child nodes, a single space between the parts). The test title at line 674 ("adds no wide or block element and no new color class") describes the opposite of D7.

**Gated Edit 9 (approved).**

- (a) Criterion 5.2 becomes: "THE Wording_Element SHALL be clearly secondary: it SHALL use an existing muted theme token and SHALL use a font size no larger than the English text, and it SHALL sit on its own line directly under the English text. THE Label_Element SHALL be a pill on its own line directly under the Wording_Element, SHALL hold the full Edition_Label, and SHALL NOT wrap."
- (b) Criterion 5.10 becomes: "THE Pack_Wording SHALL wrap inside its container. THE Label_Element SHALL NOT wrap. Every screen SHALL still render without horizontal scrolling from 320 to 1920 CSS pixels and keep every tappable control at least 44 by 44 CSS pixels."
- (c) Criterion 11.5 stays; the extended contrast test (Gated Edit 6c) covers the pill tokens.
- (d) Design Judgment Call 11 becomes: "Wording and label each sit on their own line. The English text, the wording, and the label keep a space character between them in the DOM, and the lines come from styles."
- (e) `SpanishTerms.test.tsx` line 684 becomes `expect(el.className.split(/\s+/)).toEqual(expect.arrayContaining(["text-muted"]))`; line 687 and lines 741 to 753 change only if the design moves the elements; the title at line 674 becomes "puts the wording and the label on their own lines and uses only theme tokens".

**Founder status.** Gated Edit 9 approved on November 21, 2026, as written.

The items from here on were found while reading the code and tests.

### Conflict 10: A right pick on a Timed result against the why-sentence rules (D2)

**Existing text.**

- `.kiro/specs/midnight-code-hunt/requirements.md`, Requirement 20 criterion 8 (last sentence): "The Result_Screen keeps showing fork sentences exactly as Requirement 11 criterion 6 says and SHALL NOT show a Why_Sentence."
- Same file, Requirement 20 criterion 11: "THE Guided mode SHALL show a Why_Sentence in two places and nowhere else: directly after the Guided_Verdict of the correct pick that accepted it (Requirement 19 criterion 6), and on that step's row of the Guided_End_Screen (Requirement 21 criterion 3). The Result_Screen, the Drill_Picker, and every Timed screen show none."
- Same file, Introduction: "Timed is the original drill: the app gives no beginner hand-holding and the user works against a 2-minute countdown."
- `.kiro/steering/product.md`, App 1: "**Timed** is the drill where the user works through the code-path trail against the clock. The audience is exam takers who already know electrical terms, so Timed gives no beginner hand-holding."
- `midnight-code-hunt/src/logic/guided.timedUnchanged.property.test.ts`, header: "Property 38: Why sentences never change Timed" ... "Validates: Requirements 18.5, 20.8".

**Why.** D2 shows the right pick, and that option's Why_Sentence, on the Timed Result_Screen. That contradicts 20.8, 20.11, and the Timed description. The property test reads grading, step-flow, and attempt outputs only. Those outputs do not change, so no assertion in it changes, but its title no longer describes the whole screen.

**Gated Edit 10 (approved).**

- (a) Criterion 20.8, last sentence, becomes: "The Result_Screen keeps showing fork sentences exactly as Requirement 11 criterion 6 says and SHALL show a Why_Sentence only in the Fix_Line of the trail-rung spec."
- (b) Criterion 20.11, last sentence, becomes: "The Timed Result_Screen shows a Why_Sentence only in its Fix_Line (trail-rung spec, Requirement 3). The Drill_Picker and every other Timed screen show none."
- (c) The Introduction sentence becomes: "Timed is the original drill: the app gives no beginner hand-holding while the user works, and the user works against a 2-minute countdown. After the answer is checked, the Result_Screen shows the right pick at the first wrong step."
- (d) The product.md Timed sentence becomes: "The audience is exam takers who already know electrical terms, so Timed gives no beginner hand-holding while the user works. After the answer is checked, the result shows the right pick at the first wrong step."
- (e) The header comment of `guided.timedUnchanged.property.test.ts` becomes "Property 38: Why sentences never change Timed grading or step-flow output". No assertion changes.

**Founder status.** Gated Edit 10 approved on November 21, 2026, as written.

### Conflict 11: The Sound switch in the header against tab-order tests

**Existing text.**

- `.kiro/specs/spanish-book-terms/requirements.md`, Gated Edit 3: "... add exactly one Tab step before the two existing ones, so the three Tab presses land on the checkbox, then the first drill's Guided button, then the first drill's Timed button. Change no assertion and nothing else in that file."
- `.kiro/specs/spanish-book-terms/requirements.md`, Requirement 11 criterion 2 (part): "keep a tab order that matches reading order on the Drill_Picker".
- `midnight-code-hunt/src/ui/accessibility.test.tsx`: lines 196 to 198 (`await user.tab(); // the Spanish Book Terms checkbox`, `// first drill's Guided button`, `// first drill's Timed button`); lines 234 to 239 ("tabs through result controls in reading order": the first `user.tab()` after the check expects the link); lines 487 to 490 (`expect(stops).toHaveLength(3); expect(stops[0]!.tagName).toBe("A");` and the two buttons).
- `midnight-code-hunt/src/ui/SpanishTerms.test.tsx`: lines 439 and 448 (the first `user.tab()` expects the checkbox); lines 723 and 724 (`expect(focusable[0]).toBe(checkbox()); await user.tab();` then the checkbox has focus).

**Why.** D5 puts the Sound_Switch in the Shell header, which comes before `<main>`. The first Tab from the top of any screen then lands on the switch. The Result_Screen and the Guided_End_Screen tests start with focus on the `<h1>`, so they are affected only if the switch follows the `<h1>` in the DOM (Open Question 18). The switch is a native checkbox with the role `switch` (Requirement 6 criterion 7), so the role counts that the picker tests read (`button`, `checkbox`, `list`, `listitem`, `heading` at `SpanishTerms.test.tsx` lines 604 to 618 and `DrillPicker.test.tsx`) do not change.

**Gated Edit 11 (approved in principle; lines rewritten for answer 18).** The Sound switch is the last item of the Shell header, after the Switcher_Link, in the DOM and in the Tab order. The only change to these tests is the added Tab step or stop for the switch.

- (a) Spanish Gated Edit 3 becomes: "... so the four Tab presses land on the Sound switch, then the checkbox, then the first drill's Guided button, then the first drill's Timed button."
- (b) `accessibility.test.tsx`: add `await user.tab(); // the Sound switch` before line 196.
- (c) `accessibility.test.tsx` line 234: add `await user.tab(); // the Sound switch` before the first `await user.tab();` of the test "tabs through result controls in reading order". The switch follows the `<h1>` in the DOM, and the Switcher_Link is absent in that test, so the first Tab from the focused `<h1>` lands on the switch.
- (d) `accessibility.test.tsx` lines 487 to 490 become: `expect(stops).toHaveLength(4); expect(stops[0]).toBe(screen.getByRole("switch", { name: "Sound" })); expect(stops[1]!.tagName).toBe("A"); expect(stops[2]).toBe(screen.getByRole("button", { name: FIXED.runTimedButton })); expect(stops[3]).toBe(screen.getByRole("button", { name: FIXED.backButton }));`
- (e) `SpanishTerms.test.tsx`: add one `await user.tab();` for the switch before line 439 and before line 724. Lines 448 and 452 stay: once the checkbox has focus, the next Tab still lands on the first drill's Guided button and Shift+Tab returns to the checkbox.

**Founder status.** Gated Edit 11 approved in principle on November 21, 2026. The lines are rewritten above for answer 18.

### Conflict 12: The rung's ordered list against list queries

**Existing text.**

- `midnight-code-hunt/src/ui/ResultScreen.test.tsx` line 48, `midnight-code-hunt/src/ui/DrillScreen.twoTrails.test.tsx` line 81, and `midnight-code-hunt/src/ui/GuidedEndScreen.test.tsx` line 51: `const rows = () => within(screen.getByRole("list")).getAllByRole("listitem");`
- `midnight-code-hunt/src/ui/accessibility.test.tsx` lines 280 and 289: `const items = within(screen.getByRole("list")).getAllByRole("listitem");`
- `midnight-code-hunt/src/ui/DrillScreen.grading.test.tsx` line 73: `.getAllByRole("listitem")`.
- `midnight-code-hunt/src/ui/SpanishTerms.test.tsx` line 166 and `src/ui/SpanishTerms.property.test.tsx` lines 131 and 486: the selector `ol > li > span:nth-child(2)` (and `ol > li` at line 486).

**Why.** Requirement 6 criterion 1 makes the rung an ordered list. On the Guided_End_Screen the existing path list stays (it holds the Why_Sentences), so the screen has two lists and `getByRole("list")` throws. On the Result_Screen the rung replaces the row list (Open Question 1), so there is one list, but the queries then read rung items, whose first child must be the step label for `li.firstElementChild?.textContent` to keep working (`ResultScreen.test.tsx` lines 50 and 74). The `ol > li` selectors would also match rung items wherever the markup has that shape.

**Gated Edit 12 (approved).**

- (a) On the Guided_End_Screen, the helper at `GuidedEndScreen.test.tsx` line 51 becomes: `const rows = () => within(screen.getAllByRole("list").find((l) => !l.hasAttribute("data-rung"))!).getAllByRole("listitem");` (the marker attribute name is the design's choice; the Shared_View sets it on its list).
- (b) On the Result_Screen, the helpers at `ResultScreen.test.tsx` line 48, `DrillScreen.twoTrails.test.tsx` line 81, and `accessibility.test.tsx` lines 280 and 289 stay as they are, because the rung is then the only list. If the design adds a second list to the Result_Screen, they use the helper in (a).
- (c) The selectors at `SpanishTerms.test.tsx` line 166 and `SpanishTerms.property.test.tsx` lines 131 and 486 become `ol:not([data-rung]) > li > span:nth-child(2)` and `ol:not([data-rung]) > li`, where those selectors mean the existing path list.

**Founder status.** Gated Edit 12 approved on November 21, 2026, as written.

### Conflict 13: The light's label "Answer" against the answer label

**Existing text.**

- `midnight-code-hunt/src/copy/strings.ts`: `FIXED.answerLabel` is "Answer" (the `<dt>` of the answer on the Result_Screen and the Guided_End_Screen).
- `midnight-code-hunt/src/ui/ResultScreen.test.tsx` line 120: `expect(screen.getByText(FIXED.answerLabel).nextElementSibling).toHaveTextContent(m.answer);`
- `midnight-code-hunt/src/ui/GuidedEndScreen.test.tsx` line 197: `expect(screen.getByText(FIXED.answerLabel)).toBeInTheDocument();`

**Why.** D1 names the light's label "Answer". A screen with the Light and the answer holds two elements with that text, and `getByText` throws when it finds two.

**Gated Edit 13 (approved).**

- (a) `ResultScreen.test.tsx` line 120 becomes: `expect(screen.getAllByText(FIXED.answerLabel).find((el) => el.tagName === "DT")!.nextElementSibling).toHaveTextContent(m.answer);`
- (b) `GuidedEndScreen.test.tsx` line 197 becomes: `expect(screen.getAllByText(FIXED.answerLabel).find((el) => el.tagName === "DT")).toBeInTheDocument();`

**Founder status.** Gated Edit 13 approved on November 21, 2026, as written.

### Conflict 14: "Color for state only" against the existing accent and verdict colors (D3, D8)

**Existing text.**

- `.kiro/specs/midnight-code-hunt/requirements.md`, Requirement 13 criterion 4: "THE Midnight_Code_Hunt SHALL use the Sentinel_Dark_Theme tokens, background `#050607` and primary `oklch(0.83 0.185 88)`, each defined in exactly one place as a Tailwind theme token and referenced by token name everywhere else."
- `.kiro/steering/product.md`, App 1: "Theme: Sentinel dark — background `#050607`, primary `oklch(0.83 0.185 88)`."
- `midnight-code-hunt/src/ui/ResultScreen.tsx`: `VERDICT_COLOR` uses `text-ok` and `text-danger` for the verdict words.
- `midnight-code-hunt/src/styles/index.css`: `:focus-visible { outline: 3px solid var(--color-primary); ... }`, asserted by `src/ui/SpanishTerms.test.tsx` line 459 (`/:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--color-primary\)/`).
- `midnight-code-hunt/src/styles/theme.css`: tokens `night`, `primary`, `surface`, `ink`, `muted`, `danger`, `ok`.

**Why.** D3 allows amber, crimson, and slate, and says color is used for state only. Today `primary` (an amber-yellow) colors the `<h1>`, the step headings, links, and button borders. `ok` (green) and `danger` color the verdict words. D8 gives new values for `ink` and `muted` and names `panel` and `plate`, but not `surface`, `primary`, `ok`, or `danger`. The founder decided which uses stay (Gated Edit 14 below, Open Question 14).

**Gated Edit 14 (restated by the founder on November 21, 2026).** `primary` stays for the focus ring, links, and the one primary action button of a screen, with dark ink text on the primary button (checked against `test/support/contrast.ts`). Headings and the app title use `ink`. `danger` takes the fault value. The green `ok` token goes: the Guided "correct" line uses the live color with its mark and word. `surface` is replaced by `panel` and `plate`.

- (a) Criterion 13.4 becomes: "THE Midnight_Code_Hunt SHALL use the Sentinel_Dark_Theme page background `#050607` and the State_Color_Tokens of the trail-rung spec (live, fault, dead metal, dead text, panel, plate, hairline, ink, muted), and SHALL keep primary `oklch(0.83 0.185 88)` for the focus ring, links, and the one primary action button of a screen, each defined in exactly one place as a Tailwind theme token and referenced by token name everywhere else."
- (b) The product.md line becomes: "Theme: Sentinel dark — background `#050607`, primary `oklch(0.83 0.185 88)` for focus, links, and the one primary action button, and state colors live `#f5c400`, fault `#ff4558`, and dead metal `#5f6a7b`."
- (c) `theme.css`: remove `--color-ok` and `--color-surface`; set `--color-ink` to `#eef0f2` and `--color-muted` to `#a6afbb`; set `--color-danger` to the fault value (the same token value, not a second literal); add `--color-live`, `--color-fault`, `--color-dead`, `--color-dead-text`, `--color-panel`, `--color-plate`, and `--color-hairline`.
- (d) Source uses (no test line): every `bg-surface` becomes `bg-panel` or `bg-plate`; every heading and the app title `text-primary` becomes `text-ink`; the primary action button uses `bg-primary` with `text-night`; the Guided "correct" mark and word use `text-live`; the verdict colors `text-ok` and `text-danger` leave with the per-step row list.
- (e) Every test line it touches: `test/content/contrast.test.ts` lines 8 to 12 (the `token` helper follows a `var(--color-x)` value once, because `danger` is the fault value), line 14 (`const backgrounds = ["night", "surface"];` becomes `const backgrounds = ["night", "panel", "plate"];`), and line 15 (`const textTokens = ["ink", "muted", "danger", "ok", "primary"];` becomes `const textTokens = ["ink", "muted", "danger", "primary", "live", "fault", "dead-text"];`); `src/ui/SpanishTerms.test.tsx` line 693 (the title ends "on night and surface"; it becomes "on night, panel, and plate") and line 696 (`for (const bg of ["night", "surface"])` becomes `for (const bg of ["night", "panel", "plate"])`). Line 459 of `SpanishTerms.test.tsx` and line 701 stay as they are: `primary` stays for the focus ring, and the `textTokens = [` line keeps its shape and still holds `"muted"`.
- (f) Contrast, computed with `test/support/contrast.ts`: dark text `night` (`#050607`) on `primary` is 11.95:1; `panel` on `primary` is 10.86:1; the light `ink` on `primary` is 1.49:1, so `ink` is not used on the primary button. `primary` on `live` is 1.03:1, so the two colors look the same.

**Founder status.** Gated Edit 14 restated and approved on November 21, 2026 (text above).

### Conflict 15: The Guided rung against the Guided screen sentences (brief item J)

**Existing text.**

- `.kiro/specs/midnight-code-hunt/requirements.md`, Requirement 19 criterion 1 (first sentence): "THE Guided_Screen SHALL show the drill `question`, the Method_Selector, and the Guided step flow."
- Same file, Requirement 19 criterion 4 (last sentence): "Only the newest pick has a verdict on screen."

**Why.** Requirement 10 puts a rung on the Guided_Screen. Each accepted pick shows its Contact as "Closed", which is a state word for a pick that is not the newest. `GuidedScreen.test.tsx` lines 153 and 207 read `within(main).queryByRole("status")` and `getByRole("status")`; they pass unchanged because the rung is not a status region (Requirement 6 criterion 5). `guided.isolation.test.ts` passes unchanged because the rung code is not in `guided.ts` (Requirement 1 criterion 17).

**Gated Edit 15 (approved).**

- (a) Criterion 19.1, first sentence, becomes: "THE Guided_Screen SHALL show the drill `question`, the Method_Selector, the Guided step flow, and the rung of the trail-rung spec."
- (b) Criterion 19.4, last sentence, becomes: "Only the newest pick has a Guided_Verdict line on screen. Every accepted pick also shows its Contact as "Closed" on the rung."

**Founder status.** Gated Edit 15 approved on November 21, 2026, as written.

### Conflict 16: The Guided end rung against "no overall result"

**Existing text.**

- `.kiro/specs/midnight-code-hunt/requirements.md`, Requirement 21 criterion 7: "THE Guided_End_Screen SHALL show no elapsed time, no overall "Correct" or "Incorrect" result, no score, no new-best message, no fork sentence, and no moved-article message (the only reasons shown are the Why_Sentences of criterion 3), and SHALL NOT state or imply that the user will pass any exam or reach any outcome."
- `midnight-code-hunt/src/ui/GuidedEndScreen.test.tsx` lines 247 and 248: `expect(screen.queryByText(FIXED.overallCorrect)).toBeNull(); expect(screen.queryByText(FIXED.overallIncorrect)).toBeNull();`

**Why.** The Guided end rung shows the Light lit and the Meter "120 V" with "Energized" (a state is never shown by color alone). If Gated Edit 2 changes `FIXED.overallCorrect` to "Energized", line 247 finds the Meter word and fails. The Meter is not the banner and is not "Correct", but the founder should confirm the screen may show it.

**Gated Edit 16 (approved).**

- (a) Criterion 21.7 becomes: "THE Guided_End_Screen SHALL show no elapsed time, no overall "Correct" or "Incorrect" result, no banner, no score, no new-best message, no fork sentence, and no moved-article message (the only reasons shown are the Why_Sentences of criterion 3), and SHALL NOT state or imply that the user will pass any exam or reach any outcome. The rung shows the finished path as Closed with the Light lit and the Meter reading "120 V" with "Energized"."
- (b) `GuidedEndScreen.test.tsx` lines 247 and 248 become: `expect(screen.queryByText(/^Correct\./)).toBeNull(); expect(screen.queryByText(/^Incorrect\./)).toBeNull();`

**Founder status.** Gated Edit 16 approved on November 21, 2026, as written.

### Conflict 17: Spanish wording on the rung against "once for each place"

**Existing text.**

- `.kiro/specs/spanish-book-terms/requirements.md`, Requirement 4 criterion 2 (last sentence): "A trail step is a pick shown in a path or in a result row, including the Keyword row and each Index click."
- Same file, Requirement 4 criterion 6: "THE Midnight_Code_Hunt SHALL show the Pack_Wording once for each place the English text appears, and SHALL NOT merge, hide, or reuse a place."
- `midnight-code-hunt/src/ui/SpanishTerms.test.tsx` lines 253, 258, 274, 279, and 679: `expect(wordingEls()).toHaveLength(TERMS.length);` and the matching `rows` counts.
- `midnight-code-hunt/src/ui/SpanishTerms.shipped.test.tsx` lines 78 and 82: the counts of `[lang]` elements and label elements against the hosts that the `HOSTS` selector finds.

**Why.** Each rung Contact shows a pick, so each is a new place for the English text (a trail step). Requirement 8 criterion 4 treats it that way (Open Question 17). A screen that shows an option and a Contact for the same pick then holds two wording elements for that pick, and a screen that shows the path list and the rung (the Guided_End_Screen) holds two.

**Gated Edit 17 (approved).**

- (a) Criterion 4.2, last sentence, becomes: "A trail step is a pick shown in a path, in a result row, or on a rung Contact, including the Keyword row and each Index click."
- (b) The counts at `SpanishTerms.test.tsx` lines 253, 258, 274, 279, and 679 are computed from the number of places each stage shows. For a Timed drill screen, which shows each picked option and its Contact, the expected count becomes `TERMS.length * 2`; for the Timed Result_Screen, where the rung replaces the row list, `TERMS.length`. The Guided_End_Screen count is dropped from this edit (founder answer of November 21, 2026): Gated Edit 12 (c) keeps the Guided end hosts to the path list, so line 279 stays as it is.
- (c) `SpanishTerms.shipped.test.tsx` `HOSTS` gains the selector for the rung's pick host, so that lines 78 and 82 keep counting every host. As written, this part said the existing selector `ol > li > span:nth-child(2)` needed no edit. That note was wrong: on the Guided drill screen, the contact that awaits a pick holds no pick span, so its state badge becomes the second span, and a badge is not the English text of a pick. The build stopped on this at task 22. Gated Edit 19 (Conflict 19) corrects the selector; the correction belongs to Gated Edit 19 and not to part (c).

**Founder status.** Gated Edit 17 approved on November 21, 2026, as written, except that the Guided_End_Screen count of part (b) is dropped (founder answer, Reconciliation 1). The note of part (c) that said the selector needed no edit is corrected (Gated Edit 19).

### Conflict 18: The Sweep on the Guided end screen against "no timer or interval" (answer 10)

**Existing text.**

- `.kiro/specs/midnight-code-hunt/requirements.md`, Requirement 19 criterion 11: "THE Guided mode SHALL save no best time, SHALL read and write no Best_Times_Store value, SHALL write no other `localStorage` item, and SHALL start no timer or interval."
- Same file, Requirement 21 criterion 8: "THE Guided_End_Screen SHALL save no best time and SHALL write nothing to `localStorage`." (kept as it is)

**Why.** The founder's answer 10 has the Guided_End_Screen play the same Sweep, and with Sound On the same cues, as a correct Timed result. The Sweep_Driver advances by an interval from the injected time source, so the Guided_End_Screen starts an interval. The test `src/logic/guided.isolation.test.ts` reads only `guided.ts`, so it keeps passing when the Sweep_Driver sits outside that file.

**Gated Edit 18 (approved as worded).** Criterion 19.11 becomes: "THE Guided mode SHALL save no best time, SHALL read and write no Best_Times_Store value, SHALL write no other `localStorage` item, and SHALL start no timer or interval, except the Sweep_Driver of the trail-rung spec on the Guided_End_Screen."

**Founder status.** Gated Edit 18 approved by Edward Baxter on November 21, 2026, as worded. The Tier 2 build is not blocked.

### Conflict 19: The shipped-pack audit against a Guided contact with no pick

**Existing text.**

- `midnight-code-hunt/src/ui/SpanishTerms.shipped.test.tsx`, line 37, in the `HOSTS` list: `"ol > li > span:nth-child(2)", // result row and Guided end row`.

**Why.** The audit reads every element that selector matches as the English text of a pick and expects it to hold exactly one child node. On the Guided drill screen the rung shows one contact with no pick text for the click that awaits a pick (Requirement 10 criterion 8). That contact holds a label span and a state badge span and no pick span, so the badge becomes the second span. The badge holds an icon and a word, which is two child nodes, so the audit failed. A state badge is never the English text of a pick, so reading it was wrong. Gated Edit 17 (c) had said this selector needed no edit; that note was wrong.

**Gated Edit 19 (approved).** Line 37 becomes: `"ol > li > span:nth-child(2):not(.tr-badge)", // result row, Guided end row, and rung pick; a state badge is not a pick host`. Nothing else in the file changes. The DOM of the open Guided contact stays, and no placeholder pick text is added.

**Founder status.** Gated Edit 19 approved by Edward Baxter on November 21, 2026, as worded. It is edit E93 of design.md section 9, made in task 22.

## Open Questions

Each question below is answered by Edward Baxter, November 21, 2026. The criteria they change are updated above.

1. **Does the rung replace the per-step row list on the Timed Result_Screen?** Answer: yes (Requirement 3 criterion 14).
2. **Where do the other result elements sit?** Answer: the order on the Timed result is the Spanish Book Terms indicator; the banner; the time, best-time, and note lines; the rung with the Meter; the Fix_Line; then the three 2023 messages; then the answer, the citation, and the hint. Each fork sentence sits inside its Contact. The Row_Line sits right after the last Contact (Requirement 3 criteria 1 and 13).
3. **What does the Fix_Line show when no right pick can be determined?** Answer: the whole Fix_Line is left out, and nothing is invented (Requirement 3 criterion 8).
4. **Where is the fault for a 2023-route result whose picked route never leaves the 2026 route in the rows shown?** Answer: the last Contact. Requirement 1 criterion 10 stands and is no longer provisional.
5. **Does "These marks compare your picks to the 2023 route." stay?** Answer: Gated Edit 3 (b) is approved: "These marks compare your picks to the 2026 route." The other two 2023 messages keep their text.
6. **Does `PROSE.timeRanOut` change?** Answer: yes, to "Time ran out. Steps with no pick stay open." (Gated Edit 2 (c)).
7. **Is 768 CSS pixels the desktop breakpoint?** Answer of November 21, 2026, on the built app: no. The row layout starts at 62rem for up to four Contacts, at 73rem for exactly five, and never for six or more (Requirement 5 criterion 2). The earlier answer ("yes") is replaced.
8. **Is a real-browser check of layout wanted?** Answer: no browser test tool in this spec. The tests check the DOM order and the class contract. The founder checks real widths on a phone and on a desktop (Requirement 12 criterion 4).
9. **Guided drill screen.** Answer: (a) the Light stays unlit until the Guided end screen; (b) with Sound On, a right pick plays the relay click and a wrong pick plays the fault drop, on the Guided drill screen only, and a Timed pick still plays nothing; (c) a Position number with no total shows on every rung (Requirement 10 criteria 6, 7, 9, and 10; Requirement 4 criterion 18).
10. **Guided_End_Screen.** Answer: it shows the Light and the Meter ("120 V", "Energized"). The rung sits right under that screen's existing heading and intro line, above the path list. There is no result banner (Requirement 21 criterion 7 as Gated Edit 16 words it). It plays the same Sweep and, with Sound On, the same cues as a correct Timed result, under the same Reduced_Motion rule (Requirement 9). This needs Gated Edit 18 (Conflict 18).
11. **Reduced_Motion with Sound On.** Answer: no relay clicks, and the one final tone or drop (Requirement 4 criterion 20).
12. **Which texts does "shown in capitals by styling" cover?** Answer: labels and badges only, as Requirement 7 criterion 16 lists them. The two banner sentences, "Right pick: ...", the Why_Sentence, every pick, every option, and the Pack_Wording stay in normal case.
13. **Contrast.** Answer: dead text sits only on panel or plate, never on dead metal. Contact shapes carry state, so dead metal must reach 3.0 on panel and on plate: its starting value changes from `#434c5a` to `#5f6a7b` (3.37 on panel and 3.15 on plate by the formula in `test/support/contrast.ts`; computed again for this record, and the same). The hairline is a decorative boundary that carries no information and is not held to 3.0. Any boundary that carries state uses a state color or dead metal (Requirement 7 criteria 10 and 11).
14. **"Color for state only" against the accent.** Answer: Gated Edit 14 as restated. The design says whether `live` and `primary` can be one token; if they stay two, they look the same, and the foreground on the primary button is confirmed with `test/support/contrast.ts`.
15. **Packaging of fonts and the shared package.** Answer: fonts come from two packages pinned exactly, `@fontsource/barlow-condensed` 5.3.0 and `@fontsource/ibm-plex-mono` 5.3.0 (both OFL-1.1). The build imports only the weights and the Latin subset the screens use, from the app entry. One file `THIRD_PARTY_LICENSES` at the repository root names both fonts and the version, and holds each font's copyright notice and full license text copied from its installed package (changed on November 21 by the answers to the design; see Requirement 7 criterion 7). No font file and no license text sits under any `src` folder. These two are the only new dependencies. The design phase installs nothing and edits no `package.json`. If either package cannot be installed during the build, the build stops and reports, and does not load fonts from another host. The shared package is `packages/trail-rung`, workspace name `@sentinel/trail-rung` (Requirement 7 criteria 5 to 8; Gated Edit 8).
16. **A pill longer than one line.** Answer: the pill never wraps and is never cut, and the label stays short (Requirement 8 criterion 3).
17. **Does Spanish Book Terms apply to the rung picks and to the Right_Pick?** Answer: yes (Requirement 8 criterion 4).
18. **Where does the Sound_Switch sit in the header?** Answer: it is the last item in the Shell header, after the Switcher_Link, in the DOM and in the Tab order. There is one switch. Its target is at least 44 by 44 CSS pixels (Requirement 4 criterion 10; Gated Edit 11).
