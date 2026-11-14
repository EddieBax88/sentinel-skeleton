# Requirements Document

## Introduction

Dead Circuit Check is App 2 of sentinel-skeleton, the Kiroween 2026 Skeleton Crew entry by Sentinel Learning Inc. It is a static React + Vite + Tailwind field tool in `dead-circuit-check/` for working electricians. It holds three calculators: box fill, conduit fill, and motor branch circuit. Its purpose in the entry is to show the skeleton at work: every calculator is a `CalcPlugin` made with `defineCalcPlugin`, held in a registry made with `createRegistry`, and tied to the place in the code book where its rule lives through a code trail.

The app has two modes, in this order:

- **Live calculator** (the main screen, shown first). The user changes inputs or taps a preset. A live SVG diagram updates right away, turns red when the result is over the limit, and says so in words as well as color. The screen shows the result, the code trail ("where this rule lives in the book"), and a link to sentinellearning.com.
- **Work it step by step** (the second mode). The user works one preset problem the way it is worked by hand: find the rule, look up the value, do the math, then pick the size that passes. The diagram fills in as each stage is accepted. There is no timer and no best time; Midnight Code Hunt owns the clock.

The three presets are labeled "4-inch square box", "#12 in 1/2-inch EMT", and "5 HP motor".

The app is built on `@sentinel/skeleton-core` and does not change it. Calculator logic, data files, and presets live in `dead-circuit-check/`, never in Core. Grading of the "where the rule lives" pick uses the Core `gradeTrail`, and the app grades the keyword itself, as Midnight Code Hunt does. Every trail is checked with `validateCodeTrail`. Every table value, and every limit or factor taken from a rule rather than a table, is built with `makeTableValue`.

**Data rule for this document.** This document contains no NEC table value, no rule percentage, no section number, no heading, no allowance count, no fraction, and no threshold. The founder supplies every one from the 2026 edition. The first release ships data files that hold the structure and nothing invented. Tests use clearly fictional fixtures that no production file imports. The list of values the founder must supply is in "Founder data needed".

**Open items.** All earlier conflicts and questions are settled and recorded under "Resolved decisions". Items that the founder's answers newly raised are listed under "Open items" and are left unresolved. Requirements that depend on one say so with the tag `[pending On]`.

## Resolved decisions

Each id keeps its earlier number. The founder's answers are the outcome.

- **C1. Preset names and count.** Three presets, labeled "4-inch square box", "#12 in 1/2-inch EMT", and "5 HP motor". `product.md` now lists all three. (Q2)
- **C2. Halloween styling on the light theme.** Halloween motifs on the Sentinel light theme, plus a red token distinct from the orange primary. The requirements demand a distinct red token and a motif treatment that meets contrast. The specific motifs and the red token value are proposed in design (Q9).
- **C3. Sentinel link timing.** The link stays visible on the Live calculator screen with the result, and also shows on the end screen of Work it step by step. (Q10)
- **C4. Table current versus nameplate current.** The motor view shows a standing note with no warning state. See Requirement 8 and Requirement 11. (Q5)
- **C5. Step counts and a mode built from stages.** "Work it step by step" is the accepted mode name. Stages are named by what the user does and show no ordinal, no total, and no "n of m" text. (Q1)
- **C6. Rule-sourced values and gating.** A limit or factor from a rule rather than a table is stored the same way as a table value, with its source naming the section. Each Calculator also carries a `founder_checked` flag for its trail, hint, and copy. (Q4, Q6)
- **C7. Reuse across apps.** Copy the reusable pieces into `dead-circuit-check/`. No cross-app import, no fourth workspace package, no change to Midnight Code Hunt. (Q8)
- **C8. Root workspaces list.** The root `package.json` adds `dead-circuit-check` to `workspaces`, so the root `verify` includes the new app.
- **C9. `runInvariants` not in the Core public entry.** Tests use app-owned fast-check properties that read `plugin.invariants` directly. No import of the `test-utils` subpath. (Q7)
- **C10. Core API facts that shape design.** `CalcPluginDef` has no table-value list, no checked flag, and no draft flag, so the app carries them in its own data. `TableValue` holds one number, so a table row is several entries in an app-owned structure. `CalcInput.type` is `number`, `string`, or `select`; `CalcOutput.type` is `number` or `string`; there is no boolean, list, unit, range, or default, and `defineCalcPlugin` validates nothing at run time. `RegistryEntry` is `CalcPlugin | CodeTrailDef`, so a typed Calculator may need a narrowing step on `lookup` and `list`. `validateCodeTrail` accepts a `CodeTrail` or an object with `trails`. The trail grammar has no `row` level. `gradeTrail` does not grade the keyword.
- **C11. Consistent with steering.** Calculators live in the app folder, not Core. Every Calculator ships property-based tests with `fast-check` as a dev dependency only. No backend, no runtime AI, static deploy. Footer text is word for word.
- **Q1. Mode names.** "Live calculator" and "Work it step by step".
- **Q2. Preset labels.** As in C1.
- **Q3. Box fill categories.** Conductors, clamps, devices, and equipment grounds all count from the first release, each with its own rule shape (Requirement 6). Every number and citation comes from the founder's data.
- **Q4. Source naming beyond tables.** Rule-sourced values are `TableValue`-style entries with a source naming the section. A Calculator also needs `founder_checked` true to show on a production build.
- **Q5. Motor checks and nameplate.** The conductor fails when smaller than the minimum, and the breaker fails when larger than the maximum. Each failure turns its own part of the Diagram red, with words. Nameplate current is optional, shown beside the table current with a founder-written standing note, never used in any output, and never a warning.
- **Q6. Trail confirmation flag.** Each Calculator carries `founder_checked`, separate from `nfpa_checked` on values.
- **Q7. Invariant runner.** App-owned properties. See C9.
- **Q8. UI reuse.** Copy. See C7.
- **Q9. Light-theme motifs and red token.** Proposed in design. See C2.
- **Q10. Link placement.** Visible on the Live calculator screen at all times and on the end screen. See C3.
- **Q11. Trail methods shown.** Both methods when the Calculator has an Index route, Index Keyword Lookup first and selected by default. Table of Contents Lookup alone when it has none.
- **Q12. Keyword.** The app grades the keyword.
- **Q13. Wrong options.** Drawn only from other entries in the founder's data, in every stage including Find the rule. Kiro invents none.
- **Q14. Do the math input.** The user types a number. It matches when both sides round to the precision the Data_Set sets for that stage, and "35", "35.0", and "35.00" are the same.
- **Q15. Switcher variable.** `VITE_MIDNIGHT_CODE_HUNT_URL`.
- **Q16. Production with nothing ready.** A "calculators are coming" message shows.
- **Q17. Units and ranges.** Each Data_Set states its input ranges.
- **Q18. End screen of Work it step by step.** Full path with each reason, the answer, the citation, the hint, the Sentinel link, and a button back to the Live calculator with the same Preset.

## Open items

Unresolved. Each item says what the requirements assume until the founder answers.

- **O1. Pick the size and Do the math targets per Calculator.** For box fill, the size pick is assumed to be the box; for conduit fill, the conduit trade size; for motor, the conductor size and the breaker rating, each accepted by its own direction check. The value typed in Do the math is assumed to be one value per Calculator, named in the Data_Set. Confirm or name different targets.
- **O2. Entry of per-device and per-ground sizes in box fill.** Core inputs have no list type. The requirements assume the user enters counts per conductor size for conductors and for grounds, a clamp choice, and a size choice for each device. Design may encode these differently. Confirm the entry model.
- **O3. Nameplate note when no nameplate is entered.** The requirements assume the standing note shows only while a nameplate current is entered. Confirm, or show the note at all times.
- **O4. Calculators needing a size order.** Clamp and device allowances use the largest conductor, so the Data_Set must state a size order for conductors. The requirements assume the founder supplies this order as data. Confirm.

## Glossary

- **Dead_Circuit_Check**: App 2, the static app in `dead-circuit-check/`.
- **Core**: The `@sentinel/skeleton-core` package (`packages/skeleton-core`). This spec makes no change to it.
- **Core_Public_Entry**: The main entry of the Core, `@sentinel/skeleton-core`.
- **Calculator**: One of the three field calculators, each a Core `CalcPlugin` made with `defineCalcPlugin`: Box_Fill_Calculator, Conduit_Fill_Calculator, or Motor_Calculator.
- **Box_Fill_Calculator**: The Calculator that compares the volume the box contents need with the volume of a chosen box.
- **Conduit_Fill_Calculator**: The Calculator that compares the cross-section area of the conductors with the allowed fill area of a chosen conduit.
- **Motor_Calculator**: The Calculator that finds the table current for a motor, then the minimum conductor ampacity and the maximum breaker rating from that table current, and checks any chosen sizes.
- **Registry**: The Core `PluginRegistry` made with `createRegistry`, holding every Calculator.
- **Data_Set**: The app-owned data file for one Calculator. It holds every value taken from an NEC table or rule, each as a Core `TableValue` built with `makeTableValue`, plus the preset definitions, trail definitions, stage precisions, founder sentences, and the `founder_checked` flag for that Calculator.
- **Rule_Value**: A limit, factor, count, fraction, or threshold taken from an NEC rule rather than a table, stored in a Data_Set as a `TableValue` whose `source` names the section.
- **founder_checked**: A boolean in a Data_Set that the founder sets to `true` after confirming the Calculator's trail, hint, and copy.
- **Calculator_Entry**: One record the app builds for a Calculator, holding the Calculator, its Data_Set, and the `draft` boolean.
- **Calculator_Filter**: The pure function that takes Calculator_Entry values and a build mode and returns the entries to show.
- **Draft**: The state of a Calculator in which `founder_checked` is not exactly `true`, or at least one `TableValue` (including each Rule_Value) in its Data_Set has `nfpa_checked` not exactly `true`, or its Data_Set has no entries.
- **Draft_Badge**: A visible "Draft" label shown on a Draft Calculator in development and test builds.
- **Production_Build**: A build made with the Vite production mode.
- **Build_Mode**: One of production, development, or test.
- **Live_Calculator**: The main screen and first mode, named "Live calculator" in the interface. Inputs, presets, live Diagram, result, Trail_Panel, and Sentinel link on one screen.
- **Step_By_Step**: The second mode, named "Work it step by step" in the interface. It runs one Preset through Stages.
- **Stage**: One part of Step_By_Step, named by what the user does: Find the rule, Look up the value, Do the math, Pick the size. A Stage has a name and no number.
- **Stage_Precision**: The rounding precision the Data_Set sets for the Do the math Stage of one Calculator, with its plain-words description.
- **Preset**: A saved set of inputs for one Calculator: Box_Preset ("4-inch square box"), Conduit_Preset ("#12 in 1/2-inch EMT"), or Motor_Preset ("5 HP motor").
- **Box_Category**: One kind of box contents that counts toward box fill: conductors, clamps, devices, or equipment grounds.
- **Allowance**: A volume the Data_Set assigns to one item at one conductor size.
- **Diagram**: The live SVG for a Calculator: a box with its contents (Box_Diagram), a conduit cross-section with wires and the fill limit (Conduit_Diagram), or the three-block drawing of motor, conductors, and breaker (Motor_Diagram).
- **Over_Limit_State**: The state of a Calculator result, or of one part of a result, that is over its limit. The Diagram, or that part of it, turns red and a text label states it.
- **Status_Label**: The visible text that names the result state, such as within the limit or over the limit, shown with the Diagram. The Motor_Diagram has one Status_Label for the conductors part and one for the breaker part.
- **Table_Nameplate_Panel**: The part of the Motor_Calculator view that shows table current and nameplate current side by side with the Standing_Note.
- **Standing_Note**: The founder-written note, with its citations, stating that table current sizes the wire and the breaker and that nameplate current is used for overload protection.
- **Trail_Panel**: The part of a screen that shows a Calculator's code trail under the heading "where this rule lives in the book".
- **Code_Trail**: A Core `CodeTrail` returned by a Calculator's `trails(input)`.
- **Index_Route**: A trail for Index Keyword Lookup that a Calculator's Data_Set holds.
- **Trail_Method**: Index Keyword Lookup (the main method, listed first and selected by default) or Table of Contents Lookup (the second method).
- **Why_Sentence**: An optional founder-written sentence of one line giving the reason a pick is right at one Stage of one Preset.
- **Sentinel_Light_Theme**: Background `oklch(0.985 0.003 260)`, primary `oklch(0.58 0.19 50)`.
- **Red_Token**: The single theme token for the Over_Limit_State color, distinct from the primary color.
- **Switcher_Link**: The link from Dead_Circuit_Check to App 1 (Midnight Code Hunt).
- **Footer_Disclaimer**: The footer text given word for word in `product.md` and Requirement 19.
- **Sentinel_Link**: A link to `https://sentinellearning.com`.
- **Content_Scan_Test**: An automated test that scans UI copy, data files, and docs in `dead-circuit-check/` for banned words and phrases.
- **Fixture_Data**: Clearly fictional data used only by tests, kept in a test-only folder that no production file imports.
- **Verify_Script**: The `verify` script of the `dead-circuit-check` package.

## Requirements

### Requirement 1: Workspace Setup and Build-on-Core Boundary

**User Story:** As a developer, I want Dead_Circuit_Check to be its own workspace package that depends on Core without changing it, so that both apps share one engine and Core stays free of app code.

#### Acceptance Criteria

1. THE Dead_Circuit_Check package SHALL live in the `dead-circuit-check/` folder at the repository root as a standalone Vite + React + Tailwind + TypeScript workspace package named `dead-circuit-check`.
2. THE repository root `package.json` SHALL list `dead-circuit-check` in its `workspaces` array alongside `packages/*` and `midnight-code-hunt`.
3. THE Dead_Circuit_Check `package.json` SHALL declare `@sentinel/skeleton-core` as a dependency, SHALL declare `vitest` and `fast-check` in `devDependencies` only, and SHALL use the same pinned versions of React, Vite, Tailwind, TypeScript, Vitest, and fast-check as `midnight-code-hunt`.
4. THE Dead_Circuit_Check source SHALL import Core only through the Core_Public_Entry, with zero imports that use a deep path into `packages/skeleton-core/` and zero imports of the `test-utils` subpath.
5. THE work for this spec SHALL make zero changes to any file under `packages/skeleton-core/` or `midnight-code-hunt/`.
6. THE Dead_Circuit_Check package SHALL hold all Calculators, Data_Set files, Presets, and trail definitions, and SHALL add zero table data or app code to Core.
7. WHEN `build` completes, THE Dead_Circuit_Check output SHALL consist of static files only, with no server code, no backend call, and no runtime AI call.
8. WHEN `build` completes, THE Dead_Circuit_Check production bundle SHALL contain zero imports or references to `fast-check`.
9. IF a static check finds `fetch`, `XMLHttpRequest`, `WebSocket`, or `sendBeacon` in any file under `dead-circuit-check/src`, THEN THE Verify_Script SHALL exit with a non-zero status and SHALL print the path of each offending file.
10. IF a static check finds an import of a test file or of Fixture_Data from a non-test source file, or an import of `fast-check` from a non-test source file, THEN THE Verify_Script SHALL exit with a non-zero status and SHALL print the path of each offending file.
11. THE Dead_Circuit_Check package SHALL hold its own copies of any piece reused from Midnight Code Hunt, and SHALL import nothing from the `midnight-code-hunt` folder.

---

### Requirement 2: Verify Standard and Root Verify

**User Story:** As a maintainer, I want one verify command that checks both apps to the same standard, so that a broken calculator cannot ship.

#### Acceptance Criteria

1. THE Dead_Circuit_Check package SHALL provide `dev`, `build`, `typecheck`, `check:static`, `check:bundle`, `test`, and `verify` scripts, where the `test` script runs once and exits without watch mode.
2. WHEN the Verify_Script runs, THE Verify_Script SHALL run the type check, the static check, the tests, the build, and the bundle check, in that order, matching the Verify_Script of `midnight-code-hunt`.
3. IF the type check, static check, tests, build, or bundle check fails, THEN THE Verify_Script SHALL exit with a non-zero status and SHALL NOT report success.
4. WHEN the root `npm run verify` command runs, THE root `verify` script SHALL invoke the Dead_Circuit_Check Verify_Script and SHALL exit with a non-zero status if that Verify_Script exits with a non-zero status.
5. THE Dead_Circuit_Check tests SHALL include a test of the root verify wiring that shows a failing Verify_Script in `dead-circuit-check` makes the root verify fail, matching the approach of `midnight-code-hunt/scripts/rootVerify.test.ts`.
6. THE Dead_Circuit_Check package SHALL resolve the Core in build, test, and type check the same way `midnight-code-hunt` does (Vite alias and tsconfig `paths` to the Core source for the Core_Public_Entry).

---

### Requirement 3: Calculators and the Registry

**User Story:** As a developer, I want every calculator to be a Core plug-in held in a registry, so that the app proves the skeleton works and a new calculator needs no change to Core.

#### Acceptance Criteria

1. THE Dead_Circuit_Check SHALL define the Box_Fill_Calculator, the Conduit_Fill_Calculator, and the Motor_Calculator each with `defineCalcPlugin`, each with a unique non-empty `id` of 1 to 100 characters, a `label` of 1 to 120 characters, at least one input descriptor, at least one output descriptor, a synchronous pure `calculate`, a `trails` function, and at least one `invariants` entry.
2. THE Dead_Circuit_Check SHALL register every Calculator in one Registry made with `createRegistry`.
3. THE Dead_Circuit_Check screens SHALL read Calculators only from the Registry (`list` or `lookup`), and SHALL import no Calculator module directly from a screen module.
4. WHEN the Registry returns an entry that is not a Calculator, THE Dead_Circuit_Check SHALL skip that entry and continue without error.
5. IF registering a Calculator throws because of a duplicate or invalid `id`, THEN THE Dead_Circuit_Check SHALL fail its startup test and SHALL report the `id`.
6. THE Dead_Circuit_Check SHALL build each Calculator from a Data_Set value passed to a builder function, so that tests build the same Calculator from Fixture_Data and production builds it from the shipped Data_Set.
7. THE `calculate` function of each Calculator SHALL return the same output for deeply equal inputs, SHALL perform no network call, no storage access, no clock read, and no random read, and SHALL read no table value or Rule_Value except from its Data_Set.
8. THE output of each `calculate` SHALL include the intermediate values that Step_By_Step checks (the table value used, the computed quantity, and the candidate size list), in addition to the final result.
9. IF a Calculator receives an input that is missing, not a finite number where a number is required, outside the range stated in its Data_Set, or names an entry its Data_Set does not hold, THEN THE Calculator SHALL return an output with a status of invalid input and a plain-language message, and SHALL NOT throw.

---

### Requirement 4: Table and Rule Data Files

**User Story:** As the founder, I want every NEC table value and every rule-sourced value in a data file with its source and my check flag, so that no unverified value is hidden inside calculator logic.

#### Acceptance Criteria

1. THE Dead_Circuit_Check SHALL store every value taken from an NEC table (box volumes, conductor allowances and areas, conduit areas, motor table currents, ampacities, standard breaker sizes) in a Data_Set file as a Core `TableValue`, built with `makeTableValue`, with a `source` naming the table and `nfpa_checked` set to `false` until the founder confirms it.
2. THE Dead_Circuit_Check SHALL store every Rule_Value (fill limits, sizing factors, allowance counts, the ground threshold and fraction, and any other limit or factor taken from a rule) in a Data_Set file as a `TableValue` built with `makeTableValue`, with a `source` naming the section and `nfpa_checked` set to `false` until the founder confirms it.
3. THE Dead_Circuit_Check SHALL hold no table value, Rule_Value, or standard size as a literal in calculator logic, in screen code, in copy, or in Diagram code.
4. THE first release SHALL ship Data_Set files that hold the structure and zero NEC values, and SHALL hold no value the founder did not supply.
5. WHEN the founder confirms a value against the founder's NFPA 2026 source, THE Dead_Circuit_Check SHALL treat that value as verified only if its `nfpa_checked` is changed to `true` in the Data_Set.
6. THE Dead_Circuit_Check SHALL keep the Data_Set scope small: only the box sizes, conductor sizes, conduit sizes, and motor ratings needed for the three Presets and the choices around them, as listed in "Founder data needed".
7. THE data test SHALL fail and name the Data_Set and the entry for each `TableValue` with an empty `source`, a non-finite `value`, or a missing `nfpa_checked`.
8. THE data test SHALL fail and name the Data_Set and the key for each Preset that refers to an entry the Data_Set does not hold.
9. THE data test SHALL fail and name the Data_Set for any duplicate key within it.
10. THE Dead_Circuit_Check SHALL keep Fixture_Data in a test-only folder, marked fictional in its content, and SHALL import it from no production file.
11. THE Fixture_Data values SHALL be obviously fictional (for example, a made-up box named "Fixture box A") and SHALL NOT match any NEC value.
12. THE Dead_Circuit_Check SHALL store the Standing_Note wording, its citations, each Why_Sentence, each hint, and each Stage_Precision in the Data_Set as founder-supplied data and not as literals in screen code.

---

### Requirement 5: Draft Gating (Founder-Checked Filter)

**User Story:** As the founder, I want only calculators whose trail, copy, and every value I have confirmed to reach the public site, and drafts clearly marked in my builds, so that no unverified content is published.

#### Acceptance Criteria

1. THE Calculator_Filter SHALL be a pure, deterministic function that takes a list of Calculator_Entry values and a Build_Mode and returns a new list of entries, each with a `draft` boolean, without modifying the input.
2. THE Dead_Circuit_Check SHALL set `draft` to `true` for a Calculator whose Data_Set has `founder_checked` not exactly `true`, or has any `TableValue` (including each Rule_Value) with `nfpa_checked` not exactly `true`, or has no `TableValue` entries.
3. WHILE the Build_Mode is production, THE Calculator_Filter SHALL return only entries with `draft` equal to `false`, in the input order.
4. WHILE the Build_Mode is development or test, THE Calculator_Filter SHALL return every entry in the input order, each with its `draft` value.
5. WHILE the Build_Mode is development or test and an entry has `draft` equal to `true`, THE Dead_Circuit_Check SHALL show the Draft_Badge with the visible text "Draft" on that Calculator, readable as text and not as color alone.
6. WHILE the Build_Mode is production, THE Dead_Circuit_Check SHALL show zero Draft_Badge elements and zero Draft Calculators.
7. WHILE the Build_Mode is production and the filter returns an empty list, THE Dead_Circuit_Check SHALL show a message of at most 120 characters stating that calculators are coming, and SHALL show zero Calculators.
8. WHILE the Calculator is Draft in a development or test build and its Data_Set has no entries, THE Dead_Circuit_Check SHALL show a message stating that the Calculator is waiting for founder data, SHALL throw no error, and SHALL show no Preset that depends on a missing entry.
9. FOR ALL lists of Calculator_Entry values, THE production result SHALL be a subset of the input in the same order with no Draft entry, and applying the filter to its own production result SHALL return the same result (verified with fast-check).
10. FOR ALL lists of Calculator_Entry values, THE development and test result SHALL equal the input in length and order, with `draft` true if and only if the Calculator is Draft (verified with fast-check).
11. FOR ALL Data_Set values, a Data_Set with `founder_checked` equal to `true`, at least one entry, and every `TableValue` having `nfpa_checked` equal to `true` SHALL NOT be Draft, and changing `founder_checked` or any one entry to a value other than `true` SHALL make it Draft (verified with fast-check).

---

### Requirement 6: Box Fill Calculator

**User Story:** As a working electrician, I want to see whether everything in a box fits, so that I can check a box before I pull wire.

#### Acceptance Criteria

1. THE Box_Fill_Calculator SHALL take as inputs a box choice from the Data_Set, the conductors in the box by conductor size and number, a clamp choice (internal clamps present or not), the devices in the box each with the size of the largest conductor connected to that device, and the equipment grounds in the box by conductor size and number. [pending O2]
2. THE Box_Fill_Calculator SHALL count the Box_Categories conductors, clamps, devices, and equipment grounds, each by its own rule shape stated in criteria 3 to 6, and SHALL take every Allowance, count, fraction, threshold, and citation from the Data_Set.
3. FOR the conductors Box_Category, THE Box_Fill_Calculator SHALL add one Allowance for each conductor, at that conductor's own size.
4. FOR the clamps Box_Category, WHEN the box has any internal clamps, THE Box_Fill_Calculator SHALL add a single Allowance in total, whatever the number of clamps, at the size of the largest conductor in the box, and WHEN the box has no internal clamps, THE Box_Fill_Calculator SHALL add nothing for clamps. [pending O4]
5. FOR the devices Box_Category, THE Box_Fill_Calculator SHALL add, for each device, the Data_Set number of Allowances, at the size of the largest conductor connected to that device.
6. FOR the equipment grounds Box_Category, THE Box_Fill_Calculator SHALL add a single Allowance in total for the grounds up to the Data_Set threshold count, at the size of the largest ground, and SHALL add the Data_Set fraction of an Allowance for each ground beyond that threshold count.
7. THE Box_Fill_Calculator SHALL output the volume the contents need, broken out by Box_Category, the volume of the chosen box from the Data_Set, the remaining volume, and a status of within the limit or over the limit.
8. WHEN the volume the contents need is greater than the volume of the chosen box, THE Box_Fill_Calculator SHALL return a status of over the limit.
9. WHEN the volume the contents need is less than or equal to the volume of the chosen box, THE Box_Fill_Calculator SHALL return a status of within the limit.
10. IF the box has internal clamps and holds no conductors, THEN THE Box_Fill_Calculator SHALL return an invalid-input status with a plain-language message, and SHALL NOT throw.
11. THE Box_Fill_Calculator SHALL declare invariants that include:
    - the volume needed is zero when every count is zero and no clamp is present;
    - the volume needed does not decrease when any count increases;
    - the total equals the sum of the four Box_Category amounts;
    - the conductors amount equals the sum of each conductor's own-size Allowance;
    - the clamps amount is unchanged by the number of clamps once any are present, and is zero when none are present;
    - the devices amount equals the device count times the Data_Set number of Allowances at each device's size, summed over the devices;
    - the equipment grounds amount is unchanged by adding a ground while the ground count is at or below the Data_Set threshold count, and rises by the Data_Set fraction of an Allowance at the largest ground's size for each ground added beyond it;
    - the status is over the limit if and only if the volume needed is greater than the box volume;
    - the output is unchanged when the order of item inputs changes.
12. FOR ALL valid inputs, THE Box_Fill_Calculator SHALL return output equal to the output of a second call with the same inputs (determinism, verified with fast-check).
13. FOR ALL valid inputs, THE equipment grounds amount SHALL be a non-decreasing function of the ground count, and the clamps amount SHALL be a function of clamp presence and largest conductor size only (verified with fast-check against Fixture_Data).

---

### Requirement 7: Conduit Fill Calculator

**User Story:** As a working electrician, I want to see whether the wires fit in a conduit, so that I can check a raceway before I pull wire.

#### Acceptance Criteria

1. THE Conduit_Fill_Calculator SHALL take as inputs a conduit type and trade size from the Data_Set, a conductor size choice from the Data_Set, and a conductor count.
2. THE Conduit_Fill_Calculator SHALL output the total conductor area, the allowed fill area (the conduit area times the fill limit that applies for the conductor count, both from the Data_Set), the fill as a share of the conduit area, and a status of within the limit or over the limit.
3. WHEN the total conductor area is greater than the allowed fill area, THE Conduit_Fill_Calculator SHALL return a status of over the limit.
4. WHEN the total conductor area is less than or equal to the allowed fill area, THE Conduit_Fill_Calculator SHALL return a status of within the limit.
5. THE Conduit_Fill_Calculator SHALL declare invariants that include: total conductor area is zero when the count is zero; total conductor area does not decrease when the count increases by one; total conductor area equals the count times the Data_Set area per conductor; the status is over the limit if and only if the total conductor area is greater than the allowed fill area; once the status is over the limit, a higher count with the same other inputs does not return to within the limit.
6. FOR ALL valid inputs, THE Conduit_Fill_Calculator SHALL return output equal to the output of a second call with the same inputs (determinism, verified with fast-check).

---

### Requirement 8: Motor Branch Circuit Calculator

**User Story:** As a working electrician, I want the conductor and breaker sizes for a motor worked from the table current, so that I do not size from the nameplate by mistake.

#### Acceptance Criteria

1. THE Motor_Calculator SHALL take as inputs a motor rating, a voltage choice, and a phase choice from the Data_Set, and SHALL accept as optional inputs a nameplate current, a chosen conductor size, and a chosen breaker rating.
2. THE Motor_Calculator SHALL look up the table current for the motor rating, voltage, and phase from the Data_Set, and SHALL compute the minimum conductor ampacity and the maximum breaker rating from that table current and the Data_Set Rule_Values.
3. THE Motor_Calculator SHALL output the table current, the minimum conductor ampacity, the smallest conductor size in the Data_Set that meets it, the maximum breaker rating, and the largest standard breaker size in the Data_Set that does not exceed it (or the size the Data_Set rule names).
4. WHEN a chosen conductor size is given, THE Motor_Calculator SHALL return a conductor status of over the limit if the chosen size is smaller than the smallest size that meets the minimum conductor ampacity, and a conductor status of within the limit otherwise.
5. WHEN a chosen breaker rating is given, THE Motor_Calculator SHALL return a breaker status of over the limit if the chosen rating is larger than the maximum breaker rating the Data_Set allows, and a breaker status of within the limit otherwise.
6. THE Motor_Calculator SHALL compute every output from the table current and the Data_Set, and SHALL use the nameplate current in no output.
7. THE Motor_Calculator SHALL return no status, warning, or message that depends on the nameplate current.
8. THE Motor_Calculator SHALL declare invariants that include: the outputs are identical for any two inputs that differ only in nameplate current; the table current output equals the Data_Set table value for the motor rating, voltage, and phase; the minimum conductor ampacity equals the table current times the Data_Set conductor factor; the maximum breaker rating equals the table current times the Data_Set breaker factor; every breaker size output is a member of the Data_Set standard size list; the conductor status is over the limit if and only if the chosen conductor is smaller than the minimum; the breaker status is over the limit if and only if the chosen breaker is larger than the maximum.
9. FOR ALL valid inputs, THE Motor_Calculator SHALL return output equal to the output of a second call with the same inputs (determinism, verified with fast-check).
10. IF the Data_Set holds no table current for the chosen motor rating, voltage, and phase, THEN THE Motor_Calculator SHALL return an invalid-input status with a plain-language message and SHALL NOT throw.
11. FOR ALL valid inputs, THE conductor status and the breaker status SHALL each be determined by its own chosen size only, so that changing the chosen breaker rating alone leaves the conductor status unchanged and changing the chosen conductor size alone leaves the breaker status unchanged (verified with fast-check).

---

### Requirement 9: Code Trails

**User Story:** As an electrician, I want to see where each rule lives in my code book, so that I learn to find it myself.

#### Acceptance Criteria

1. THE `trails(input)` function of each Calculator SHALL return at least one Core `CodeTrail` that names where the governing rule lives, and SHALL return trails that do not depend on any table value.
2. FOR ALL valid inputs of each Calculator, EVERY trail returned by `trails(input)` SHALL pass `validateCodeTrail` with `ok` equal to `true` (verified with fast-check).
3. THE data test SHALL run `validateCodeTrail` on every trail of every Calculator whatever its Draft state, and SHALL fail with the Calculator `id` and the Core failure `field` for each failing trail.
4. THE data test SHALL call `gradeTrail` with picks built from each declared trail and SHALL fail with the Calculator `id` and the trail index when `matched` is not `true`.
5. THE Trail_Panel SHALL show each Code_Trail under the heading "where this rule lives in the book", showing only the steps the trail holds, in trail order, each with its level name and value, and SHALL show the keyword first.
6. WHERE a trail has no part-level step, THE Trail_Panel SHALL show no part row, and THE Dead_Circuit_Check SHALL offer no `NO_PARTS` pick anywhere.
7. THE Trail_Panel SHALL show a trail value as the founder supplied it, SHALL show no NEC text quotation, and SHALL show a paraphrased hint where the Data_Set holds one.
8. WHERE a Calculator's Data_Set holds an Index_Route, THE Trail_Panel SHALL show both Trail_Methods, SHALL list Index Keyword Lookup first, SHALL list Table of Contents Lookup second, and SHALL select Index Keyword Lookup by default.
9. WHERE a Calculator's Data_Set holds no Index_Route, THE Trail_Panel SHALL show Table of Contents Lookup only, selected.
10. THE Trail_Panel SHALL name the Trail_Methods "Index Keyword Lookup" and "Table of Contents Lookup" only, and SHALL carry no step count in any name or copy.
11. WHILE the Calculator is Draft in a development or test build, THE Trail_Panel SHALL label its trail as unconfirmed with visible text.
12. THE Dead_Circuit_Check SHALL grade the keyword in the app and SHALL grade the other picks with the Core `gradeTrail`.

---

### Requirement 10: Live Calculator Screen

**User Story:** As an electrician in the field, I want to change a number and see the answer at once, so that I can try sizes quickly.

#### Acceptance Criteria

1. WHEN the app loads, THE Dead_Circuit_Check SHALL show the Live_Calculator first.
2. THE Live_Calculator SHALL show a Calculator choice listing every Calculator the Calculator_Filter returns, in Registry order.
3. THE Live_Calculator SHALL show, for the chosen Calculator, one control for each input descriptor and a visible label for each control.
4. WHEN the user changes an input value, THE Dead_Circuit_Check SHALL recompute the result and update the Diagram, the Status_Label, and the Trail_Panel within 100 milliseconds.
5. WHEN the user activates a Preset, THE Dead_Circuit_Check SHALL fill every input of that Calculator with the Preset values and update the result, the Diagram, and the Trail_Panel within 100 milliseconds.
6. THE Live_Calculator SHALL show, on one screen, the inputs, the Presets, the Diagram, the result, the Status_Label, the Trail_Panel, and the Sentinel_Link.
7. IF an input is invalid, THEN THE Live_Calculator SHALL show a plain-language message next to that input, SHALL keep the last valid result off the screen, and SHALL keep the other inputs unchanged.
8. THE Live_Calculator SHALL show the Sentinel_Link without the user scrolling past the result on a 320 CSS pixel wide screen.
9. THE Dead_Circuit_Check SHALL accept the Preset choice and the inputs as state only, and SHALL save nothing to `localStorage` or any other store.
10. THE Live_Calculator SHALL state in one line of at most 120 characters that the result is a study aid and that the user checks the code book.
11. THE Live_Calculator SHALL NOT state or imply that the result guarantees a pass of an inspection or an exam.

---

### Requirement 11: Diagrams and the Over-Limit State

**User Story:** As an electrician, I want a picture that shows the fill and warns me when it is over, so that I see the problem at a glance without relying on color.

#### Acceptance Criteria

1. THE Box_Diagram SHALL draw a box that fills with its contents, with the filled share equal to the volume needed divided by the box volume, capped at the full box for display, with the over-limit amount shown outside the box outline, and with the contribution of each Box_Category distinguishable by a label.
2. THE Conduit_Diagram SHALL draw a conduit cross-section with one circle for each conductor, and SHALL mark the fill limit on the drawing.
3. THE Motor_Diagram SHALL draw three blocks (motor, conductors, breaker), and SHALL label the conductors block and the breaker block with the table current as the source of their sizes.
4. WHILE a Calculator result is in the Over_Limit_State, THE Diagram SHALL be drawn in the Red_Token color and THE Status_Label SHALL state the over-limit result in words.
5. WHILE a Calculator result is within the limit, THE Diagram SHALL be drawn without red and THE Status_Label SHALL state the within-limit result in words.
6. WHILE the conductor status of the Motor_Calculator is over the limit, THE Motor_Diagram SHALL draw the conductors block in the Red_Token color with a text label that states the chosen conductor is smaller than the minimum, and THE breaker block SHALL keep its own state.
7. WHILE the breaker status of the Motor_Calculator is over the limit, THE Motor_Diagram SHALL draw the breaker block in the Red_Token color with a text label that states the chosen breaker is larger than the maximum, and THE conductors block SHALL keep its own state.
8. WHEN a nameplate current is entered, THE Motor_Calculator view SHALL show the Table_Nameplate_Panel with the table current and the nameplate current side by side and the Standing_Note from the Data_Set, with its citations. [pending O3]
9. THE Table_Nameplate_Panel SHALL show no warning, no red state, and no status for the nameplate current, and SHALL NOT use the nameplate current in any Diagram dimension, label, or color.
10. THE Diagram SHALL show the Over_Limit_State with a text label and a non-color marker (such as a pattern, an icon, or a heavier outline) in addition to red.
11. THE Diagram SHALL keep a contrast ratio of at least 3:1 for each meaningful shape and 4.5:1 for each label, against the Sentinel_Light_Theme background and surfaces, in both the red and non-red states.
12. THE Diagram SHALL have an accessible text name and a text description that states the Calculator, the key numbers, and each Status_Label, and THE decorative shapes SHALL be hidden from assistive technology.
13. WHEN the result changes between within the limit and over the limit, THE Dead_Circuit_Check SHALL announce the new state through a polite live region, and SHALL NOT announce on a change that leaves the state the same.
14. THE Diagram SHALL be an inline SVG with zero external image requests.
15. FOR ALL Calculator outputs, THE Diagram red state SHALL be on if and only if the Calculator status is over the limit, and for the Motor_Calculator the conductors block SHALL be red if and only if the conductor status is over the limit and the breaker block SHALL be red if and only if the breaker status is over the limit (verified with fast-check).
16. THE Red_Token SHALL be defined once as a theme token and SHALL differ from the primary color by hue.

---

### Requirement 12: Presets

**User Story:** As an electrician, I want one-tap presets, so that I can see a worked case before I enter my own numbers.

#### Acceptance Criteria

1. THE Dead_Circuit_Check SHALL provide one Box_Preset labeled "4-inch square box", one Conduit_Preset labeled "#12 in 1/2-inch EMT", and one Motor_Preset labeled "5 HP motor", each defined in its Data_Set by key references to Data_Set entries and not by literal NEC values.
2. THE Dead_Circuit_Check SHALL show the Presets for the chosen Calculator as buttons with visible labels.
3. WHEN the user activates a Preset, THE Dead_Circuit_Check SHALL mark that Preset as the active choice with a non-color indicator, and SHALL clear that mark when the user changes any input afterward.
4. IF a Preset refers to a Data_Set entry that does not exist, THEN THE Dead_Circuit_Check SHALL show no button for that Preset and the data test SHALL fail and name the Preset key.
5. THE Preset definitions SHALL hold no NEC table value and SHALL hold no value the founder did not supply.
6. THE Step_By_Step mode SHALL accept only a Preset as the problem it works.

---

### Requirement 13: Work It Step by Step

**User Story:** As an electrician who wants to learn the method, I want to work one problem the way it is worked by hand, with each stage checked, so that I can repeat it in the field.

#### Acceptance Criteria

1. WHEN the user chooses Step_By_Step for a Preset, THE Dead_Circuit_Check SHALL start with the Stage named "Find the rule" and SHALL show no later Stage before the earlier Stage is accepted.
2. THE Dead_Circuit_Check SHALL run the Stages in this order: Find the rule, Look up the value, Do the math, Pick the size.
3. IN the Find the rule Stage, THE Dead_Circuit_Check SHALL grade the user's code-trail picks with the Core `gradeTrail` called with the Calculator's trails for the Preset input, SHALL grade the keyword in the app, and SHALL add no grading rule of its own for the other picks.
4. IN the Look up the value Stage, THE Dead_Circuit_Check SHALL accept a pick only when it equals the table value that the Calculator's own `calculate` output used for the Preset.
5. IN the Do the math Stage, THE Dead_Circuit_Check SHALL let the user type a number, and SHALL accept it only when the typed number and the matching intermediate value in the Calculator's own `calculate` output are equal after both are rounded to the Stage_Precision for that Calculator in the Data_Set. [pending O1]
6. THE Do the math Stage SHALL treat a typed number as equal regardless of leading zeros, trailing zeros after the decimal point, or a missing decimal point, so that "35", "35.0", and "35.00" give the same result.
7. THE Do the math Stage SHALL show the Stage_Precision it expects in plain words, taken from the Data_Set.
8. IF the typed entry is empty or is not a finite number, THEN THE Do the math Stage SHALL reject it with a plain-language message, SHALL keep the user at the same Stage, and SHALL NOT throw.
9. IN the Pick the size Stage, THE Dead_Circuit_Check SHALL accept a pick only when the Calculator's own `calculate` marks that size as within the limit, and for the Motor_Calculator SHALL check the conductor size and the breaker rating each by its own direction rule. [pending O1]
10. WHEN a pick is wrong, THE Dead_Circuit_Check SHALL state that the pick is wrong in text, SHALL keep the user at the same Stage, SHALL let the user pick again, and SHALL keep earlier accepted Stages unchanged.
11. WHEN a pick is correct, THE Dead_Circuit_Check SHALL state that it is correct, SHALL fill in that part of the Diagram, and SHALL open the next Stage.
12. WHERE the Preset has a Why_Sentence for the accepted Stage, THE Dead_Circuit_Check SHALL show it after the correct pick, and SHALL show nothing generated by the app in its place when none exists.
13. THE Dead_Circuit_Check SHALL show no timer, no countdown, and no best time in Step_By_Step, and SHALL write no best time to any store.
14. THE Dead_Circuit_Check SHALL name each Stage by what the user does, SHALL show no Stage number, no count of Stages, and no "n of m" progress text in the interface, data, or docs, and SHALL show progress only by Stage name and a non-color marker of which Stages are accepted.
15. WHEN the last Stage is accepted, THE Dead_Circuit_Check SHALL show an end screen with the full path and each Why_Sentence that exists, the answer, the citation, the hint, the Sentinel_Link, and a button that returns to the Live_Calculator with the same Preset.
16. THE Dead_Circuit_Check SHALL draw the wrong options of every Stage, including Find the rule, only from other entries in the Data_Set, and SHALL invent no option or value.
17. IF the Data_Set holds no other entry that can serve as a wrong option for a pick, THEN THE data test SHALL fail and SHALL name the Calculator `id` and the Stage.
18. THE Dead_Circuit_Check SHALL let the user leave Step_By_Step for the Live_Calculator at any Stage, and SHALL drop the unaccepted picks without saving them.
19. FOR ALL Presets, picks built from the Calculator's own `calculate` output and trails SHALL be accepted at every Stage, and a pick that differs from them SHALL be rejected at that Stage (verified with fast-check against Fixture_Data).
20. FOR ALL values and Stage_Precision settings, the Do the math check SHALL return the same result for every text form of the same number that differs only by leading zeros, trailing decimal zeros, or a missing decimal point (verified with fast-check).
21. FOR ALL pick sequences, calling the Stage checker twice with the same arguments SHALL return equal results (determinism, verified with fast-check).
22. FOR ALL Stage option lists the app builds from Fixture_Data, EVERY wrong option SHALL be a member of the Data_Set and SHALL differ from the correct pick (verified with fast-check).

---

### Requirement 14: Mode Navigation

**User Story:** As an electrician, I want to move between the live calculator and the step-by-step work without losing my place, so that I can try a case and then learn it.

#### Acceptance Criteria

1. THE Dead_Circuit_Check SHALL list "Live calculator" first and "Work it step by step" second in the mode control.
2. THE mode control SHALL expose each mode as a radio-style choice with exactly one selected, with a selected state shown by a non-color indicator in addition to color.
3. WHEN the user chooses Work it step by step while a Preset is active, THE Dead_Circuit_Check SHALL start that Preset in Step_By_Step.
4. WHEN the user chooses Work it step by step and no Preset is active, THE Dead_Circuit_Check SHALL ask the user to choose a Preset and SHALL start no Stage until the user chooses one.
5. WHEN the user chooses the mode that is already selected, THE Dead_Circuit_Check SHALL keep the current state unchanged.
6. THE Dead_Circuit_Check SHALL use no word "Guided" or "Timed" as a mode name, so that Midnight Code Hunt mode names stay distinct.

---

### Requirement 15: Property-Based Tests for Calculators

**User Story:** As a maintainer, I want every calculator's rules checked over many generated inputs, so that a wrong formula is caught before it ships.

#### Acceptance Criteria

1. THE Dead_Circuit_Check SHALL include, for each Calculator, a fast-check property test for each invariant the Calculator declares in `invariants`, each run with at least 100 iterations, built from Fixture_Data.
2. THE Dead_Circuit_Check tests SHALL fail if any Calculator declares an invariant that no test runs, naming the Calculator `id` and the invariant `id`.
3. THE Dead_Circuit_Check tests SHALL run each invariant through an app-owned property that calls `plugin.invariants[i].check` on `plugin.calculate` output, and SHALL fail on any `fail` report with its counterexample.
4. THE Dead_Circuit_Check tests SHALL include a property test for each of Requirements 5, 6, 7, 8, 9, 11, and 13 that names a fast-check property.
5. THE Dead_Circuit_Check tests SHALL include a test that every Calculator's output for invalid input is a returned invalid-input status and not a thrown error, over generated invalid inputs.
6. THE Dead_Circuit_Check tests SHALL include the arbitraries for each Calculator in a test-only file, and SHALL keep `fast-check` out of the production bundle (Requirement 1 criterion 8).

---

### Requirement 16: Phone-First Layout and Sentinel Light Theme

**User Story:** As an electrician on a phone at a job site, I want a screen that works one-handed in daylight, so that I can use it in the field.

#### Acceptance Criteria

1. THE Dead_Circuit_Check SHALL render every screen without horizontal scrolling at every viewport width from 320 CSS pixels to 1920 CSS pixels, and SHALL reflow its layout to use the additional width above 320 CSS pixels.
2. THE Dead_Circuit_Check SHALL size every tappable control to at least 44 by 44 CSS pixels with at least 8 CSS pixels of spacing between adjacent tappable controls.
3. THE Dead_Circuit_Check SHALL include a viewport meta tag that sets the layout width to the device width and an initial scale of 1, and SHALL NOT disable user zoom.
4. THE Dead_Circuit_Check SHALL use the Sentinel_Light_Theme tokens, background `oklch(0.985 0.003 260)` and primary `oklch(0.58 0.19 50)`, each defined in exactly one place as a Tailwind theme token and referenced by token name everywhere else.
5. THE Dead_Circuit_Check SHALL show Halloween styling on the Live_Calculator, the Step_By_Step screens, and the end screen, drawn with inline SVG or CSS, using motifs that meet the contrast ratios of criteria 8 and 9 on the light background.
6. THE Dead_Circuit_Check SHALL make zero external image requests and zero external font requests at runtime.
7. WHERE the user's system setting asks for reduced motion, THE Dead_Circuit_Check SHALL stop all decorative animation within 100 milliseconds of page load, and SHALL keep the Diagram updates and the Status_Label.
8. THE Dead_Circuit_Check SHALL keep a contrast ratio of at least 4.5:1 for body text and at least 3:1 for large text and interface boundaries against the Sentinel_Light_Theme background and surfaces.
9. IF a decorative motif overlaps text or a tappable control, THEN THE Dead_Circuit_Check SHALL keep the motif behind the content, SHALL NOT let it intercept taps, and SHALL NOT lower contrast below the ratios in criterion 8.
10. THE Red_Token of the Over_Limit_State SHALL differ from the primary color by hue and by a text label, so that the over-limit state is not confused with the primary color.

---

### Requirement 17: Keyboard, Focus, and Screen Reader Support

**User Story:** As an electrician who uses a keyboard or a screen reader, I want every action to work without a pointer and to be announced, so that the app is usable for everyone.

#### Acceptance Criteria

1. THE Dead_Circuit_Check SHALL make every control (mode choice, Calculator choice, input, Preset button, Stage pick, action button, and link) reachable with the Tab key and Shift+Tab key and operable with the Enter key or the Space key as the control type requires, with no pointer input.
2. THE Dead_Circuit_Check SHALL keep the tab order identical to the visual left-to-right, top-to-bottom reading order on every screen.
3. WHILE a control has keyboard focus, THE Dead_Circuit_Check SHALL show a focus indicator with a contrast ratio of at least 3:1 against the adjacent background and a thickness of at least 2 CSS pixels.
4. WHEN an arrow key is pressed while a radio-style choice has focus, THE Dead_Circuit_Check SHALL move focus to and select the adjacent choice, wrapping at both ends.
5. WHEN a new Stage opens, THE Dead_Circuit_Check SHALL move keyboard focus to the heading of that Stage within 100 milliseconds.
6. WHEN the end screen opens, THE Dead_Circuit_Check SHALL move keyboard focus to its heading within 100 milliseconds.
7. WHEN a Stage pick is judged, THE Dead_Circuit_Check SHALL announce the verdict (correct or wrong) through a polite live region within 1 second.
8. THE Dead_Circuit_Check SHALL provide exactly one polite live region on every screen, rendered on first mount.
9. THE Dead_Circuit_Check SHALL give each button and link an accessible name that contains its complete visible text, in the same order.
10. THE Dead_Circuit_Check SHALL set the page language to English ("en") and SHALL render exactly one level-one heading on each screen.
11. IF a control is disabled or a Stage is not yet available, THEN THE Dead_Circuit_Check SHALL leave that control out of the tab order and SHALL expose its disabled state to assistive technology.
12. THE Dead_Circuit_Check SHALL associate each input with a visible label and SHALL associate each input error message with its input.
13. THE Dead_Circuit_Check SHALL show the precision text of the Do the math Stage so that it is associated with the number input for assistive technology.
14. THE Dead_Circuit_Check SHALL include automated accessibility tests that cover these criteria, in the style of `midnight-code-hunt/src/ui/accessibility.test.tsx`.

---

### Requirement 18: Switcher Link and Sentinel Link

**User Story:** As a visitor, I want to move to the other Sentinel app and reach Sentinel Learning, so that I can find more study help.

#### Acceptance Criteria

1. THE Dead_Circuit_Check SHALL read the App 1 address from the Vite build-time environment variable `VITE_MIDNIGHT_CODE_HUNT_URL`.
2. WHERE `VITE_MIDNIGHT_CODE_HUNT_URL` is set to a value of 1 to 2048 characters that starts with `https://`, `http://`, or `/`, THE Dead_Circuit_Check SHALL show a Switcher_Link with the visible text "Midnight Code Hunt" and an href equal to that value on every screen.
3. IF `VITE_MIDNIGHT_CODE_HUNT_URL` is unset, empty, whitespace only, longer than 2048 characters, or does not start with `https://`, `http://`, or `/`, THEN THE Dead_Circuit_Check SHALL render no Switcher_Link, SHALL render no link with an empty or invalid href, SHALL throw no runtime error, and SHALL render all other content unchanged.
4. THE Dead_Circuit_Check SHALL provide a `.env.example` listing `VITE_MIDNIGHT_CODE_HUNT_URL` with an empty value.
5. THE Live_Calculator SHALL show a Sentinel_Link with an href of `https://sentinellearning.com` next to the result, and THE Step_By_Step end screen SHALL show the same link.
6. THE Sentinel_Link SHALL remain visible and unchanged on the Live_Calculator while the user changes inputs.

---

### Requirement 19: Footer Disclaimer

**User Story:** As a visitor, I want to see who made the app and what it is not, so that I understand the context.

#### Acceptance Criteria

1. THE Dead_Circuit_Check SHALL show the Footer_Disclaimer on every screen, word for word: "Sentinel Learning is an independent study aid, not affiliated with the NFPA or any licensing board. NEC® is a registered trademark of the NFPA."
2. THE Dead_Circuit_Check SHALL render the Footer_Disclaimer with no character added, removed, substituted, or reordered, including the ® symbol (U+00AE).
3. THE Dead_Circuit_Check tests SHALL assert the Footer_Disclaimer text matches criterion 1 character for character.

---

### Requirement 20: Content Rules

**User Story:** As the founder, I want all copy to follow the Sentinel content rules, so that the app is honest, plain, and safe to publish.

#### Acceptance Criteria

1. THE Dead_Circuit_Check SHALL paraphrase every NEC rule and cite the article, section, or table, and SHALL contain no verbatim NEC text in UI copy, Data_Set files, code comments, or docs.
2. THE Dead_Circuit_Check SHALL treat every NEC citation and every table-sourced or rule-sourced value as unverified until the founder confirms it against the founder's NFPA 2026 source.
3. THE Dead_Circuit_Check SHALL NOT contain, in any UI copy, Data_Set file, code comment, or doc, in any letter case, any term banned by rules 3, 4, 8, and 9 of the nec-rules steering file.
4. THE Dead_Circuit_Check SHALL NOT state or imply that the user will pass an exam or achieve a score or outcome.
5. THE Dead_Circuit_Check SHALL use no gendered pronouns or gendered terms, except official credential names such as "Journeyman Electrician".
6. THE Dead_Circuit_Check SHALL contain no invented testimonials, quotes, reviews, endorsements, or user counts.
7. THE Dead_Circuit_Check SHALL put no step count in a method name, mode name, Stage name, or any UI copy, Data_Set file, or doc.
8. THE Dead_Circuit_Check SHALL name the two trail methods "Index Keyword Lookup" and "Table of Contents Lookup" in every place either is named.
9. THE Dead_Circuit_Check SHALL write UI copy in plain trade language with an average sentence length of 15 words or fewer, at a Flesch-Kincaid grade of 7.0 or lower, measured as `midnight-code-hunt` measures it.
10. IF UI source, Data_Set files, or docs in `dead-circuit-check/` contain a banned term, a gendered pronoun, a pass-guarantee phrase, a step-count phrase, or a network call, THEN THE Content_Scan_Test SHALL fail and report the file path and the matched phrase for each match.

---

### Requirement 21: Component and Data Tests

**User Story:** As a maintainer, I want automated tests across the screens and data, so that a broken flow or bad data is caught before publishing.

#### Acceptance Criteria

1. THE Dead_Circuit_Check SHALL include component tests for the Live_Calculator that cover the first screen being the Live_Calculator, input change updating the result, a Preset filling every input, the over-limit label in words, the Sentinel_Link, and the Trail_Panel.
2. THE Dead_Circuit_Check SHALL include component tests for each Diagram that cover the red state on over the limit, the non-red state within the limit, the text label in both states, and the accessible description.
3. THE Dead_Circuit_Check SHALL include component tests for the Motor_Diagram that cover the conductors block and the breaker block turning red independently, each with its own words, and the Table_Nameplate_Panel with the Standing_Note showing only when a nameplate current is entered, with no warning state.
4. THE Dead_Circuit_Check SHALL include component tests for Step_By_Step that cover each Stage accepting the correct pick, each Stage rejecting a wrong pick and allowing another try, the Do the math Stage accepting "35", "35.0", and "35.00" alike and showing its precision in words, the Diagram filling as each Stage is accepted, a Why_Sentence shown only when present, the absence of any timer or best time, and the end screen content.
5. THE Dead_Circuit_Check SHALL include tests for the Calculator_Filter and the Draft_Badge that cover the Draft badge in development and test builds and its absence in the production build, and cover a Calculator hidden in production when `founder_checked` is not `true` even though every value is checked.
6. THE Dead_Circuit_Check SHALL include component tests for the Trail_Panel that cover both Trail_Methods with Index Keyword Lookup first and selected when an Index_Route exists, and Table of Contents Lookup alone when none exists.
7. THE Dead_Circuit_Check SHALL include tests for the Switcher_Link that cover the set, unset, and invalid values of its configuration.
8. THE Dead_Circuit_Check SHALL include a Registry test that shows every Calculator is read from the Registry and that the Registry holds all three Calculators.
9. THE Dead_Circuit_Check tests SHALL use Fixture_Data marked fictional and SHALL keep it in a test-only folder that no production file imports.
10. WHILE the shipped Data_Set files hold no entries, THE data test SHALL pass with zero failures and SHALL still run its checks against Fixture_Data.

---

## Founder data needed

Fill-in list. Nothing here has a value; the founder supplies each from the 2026 edition. Every NEC value below becomes one `TableValue` entry with a `source` naming the table (or, for a Rule_Value, the section) and `nfpa_checked: false` until confirmed. Each Calculator also gets `founder_checked: false` until the founder confirms its trail, hint, and copy. "Around the preset" means the preset item plus the neighbors the founder wants as choices.

### A. All three Calculators

- [ ] For each Calculator: the keyword, the trail for Index Keyword Lookup where an Index route exists (Index entry path, the number the Index gives, then the heading steps down to the item), and the trail for Table of Contents Lookup (Chapter, Article, Part only if it has Parts, Section or Table). Each step has its level (`chapter`, `article`, `part`, `section`, `table`, `notes`, `index`) and value.
- [ ] For each Calculator: a one-line paraphrased hint and a citation naming the article, section, or table.
- [ ] For each Calculator: input ranges (for example a maximum count), the Stage_Precision with its plain-words description, and the name of the value typed in the Do the math Stage. (O1)
- [ ] For each Preset and each Stage: the optional Why_Sentence, or "none".
- [ ] Display names for the tables and headings shown in the Trail_Panel, with a flag for whether each printed name is confirmed (same idea as the checked-names files in `midnight-code-hunt`).
- [ ] The `founder_checked` flag for each Calculator, set only after the founder confirms its trail, hint, and copy.

### B. Box fill

- [ ] Boxes around the preset: for each, a label, the trade description, and the volume. Source table, check flag.
- [ ] Conductor sizes around the preset: for each, the Allowance. Source table, check flag. Also the size order from smallest to largest, used to find the largest conductor. (O4)
- [ ] Conductors rule: the section citation for one Allowance per conductor at its own size.
- [ ] Clamps rule: the section citation and the Allowance count for the total allowed when internal clamps are present.
- [ ] Devices rule: the section citation and the number of Allowances for each device.
- [ ] Equipment grounds rule: the section citation, the threshold ground count, the single-Allowance total up to that count, and the fraction of an Allowance for each ground beyond it.
- [ ] Preset values for "4-inch square box": box, conductors by size and number, clamp choice, devices with their largest connected conductor sizes, and equipment grounds by size and number. (O2)

### C. Conduit fill

- [ ] Conduit types in scope (the preset uses one type) and the trade sizes around the preset: for each, the internal area. Source table, check flag.
- [ ] Conductor sizes and the insulation type in scope: for each, the area per conductor. Source table, check flag.
- [ ] The fill limit for each conductor-count class that applies, with its section source (Rule_Value).
- [ ] Preset values for "#12 in 1/2-inch EMT": conduit type and size, conductor size and insulation type, conductor count.

### D. Motor branch circuit

- [ ] Motor ratings around the preset, voltages, and phases in scope: for each combination, the table current. Source table, check flag.
- [ ] Conductor ampacity entries for the sizes around the answer: size, material, temperature column, ampacity. Source table, check flag.
- [ ] The conductor sizing factor applied to the table current, with its section source (Rule_Value).
- [ ] The breaker maximum factor applied to the table current (and the breaker type it applies to), with its section source (Rule_Value).
- [ ] The standard breaker sizes around the answer, with the source, and the rule for when the computed rating falls between standard sizes.
- [ ] The Standing_Note wording (table current sizes the wire and breaker; nameplate current is used for overload protection) and its citations.
- [ ] Preset values for "5 HP motor": motor rating, voltage, phase, and a sample nameplate current to show beside the table current.

### E. Items needing a founder answer

- [ ] Answers to Open items O1 to O4.

## Reuse candidates from midnight-code-hunt

Copy into `dead-circuit-check/`. Nothing is imported across apps, and `midnight-code-hunt` is not changed. Each copied piece is adapted to the light theme, the new variable name, and the new mode names where it applies.

- **Theme shell**: `src/ui/Shell.tsx` (one `<h1>`, header, `<main>` landmark, footer, single polite live region), `src/ui/providers.tsx` (the `AnnouncerContext`), `src/ui/layout.ts` (44 px targets, 8 px gaps, reflow classes), `src/styles/theme.css` and `src/styles/index.css` (single-file theme tokens; light values and the Red_Token), and the motif components in `src/ui/motifs/` (`Moon`, `Bat`, `Cobweb`; light-background treatment proposed in design).
- **Footer**: `src/ui/Footer.tsx` and the `FOOTER_DISCLAIMER` string in `src/copy/strings.ts`, with `src/ui/Footer.test.tsx`.
- **Switcher link**: `src/ui/SwitcherLink.tsx`, `src/logic/switcher.ts` (`parseSwitcherUrl`), the environment read in `src/config.ts`, `.env.example`, and `src/ui/SwitcherLink.test.tsx` (variable name `VITE_MIDNIGHT_CODE_HUNT_URL`).
- **Trail display and keyword grading**: the per-step rows and printed-name fallback in `src/ui/ResultScreen.tsx` and `src/ui/GuidedEndScreen.tsx`, the keyword grading in the app logic, and `src/logic/displayName.ts` with the two checked-names files in `src/data/` as the model for confirmed headings.
- **Method selector**: `src/ui/MethodSelector.tsx` and `src/model/methods.ts` (radio choice, arrow-key wrap, non-color selected state) for the Trail_Method choice and the mode control.
- **Draft gating**: `src/logic/filterDrills.ts` (`getBuildMode`, the production/development/test filter and the `Draft_Badge`) as the pattern for the Calculator_Filter, extended with `founder_checked`, and its property tests.
- **Verify standard**: `package.json` scripts, `scripts/check-static.mjs`, `scripts/check-bundle.mjs`, `scripts/rootVerify.test.ts`, `vite.config.ts`, and `tsconfig.json` (Core alias and paths). The static check flags `skeleton-core/` in any import specifier, which suits the rule against deep and `test-utils` imports.
- **Content and accessibility tests**: `test/content/` (`content-scan.test.ts`, `copy-rules.test.ts`, `contrast.test.ts`, `external.test.ts`, `motion.test.ts`, `readingLevel.test.ts`, `tokens.test.ts`), `test/support/` (`bannedTerms.ts`, `contrast.ts`, `readingLevel.ts`, `setup.ts`), and `src/ui/accessibility.test.tsx`.
- **Copy conventions**: the `strings.ts` pattern of one copy file with fixed strings, prose, and announcements, so the content scan has one place to read.
