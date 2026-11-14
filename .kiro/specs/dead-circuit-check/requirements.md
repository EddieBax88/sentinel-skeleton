# Requirements Document

## Introduction

Dead Circuit Check is App 2 of sentinel-skeleton, the Kiroween 2026 Skeleton Crew entry by Sentinel Learning Inc. It is a static React + Vite + Tailwind field tool in `dead-circuit-check/` for working electricians. It holds three calculators: box fill, conduit fill, and motor branch circuit. Its purpose in the entry is to show the skeleton at work: every calculator is a `CalcPlugin` made with `defineCalcPlugin`, held in a registry made with `createRegistry`, and tied to the place in the code book where its rule lives through a code trail.

The app has two modes, in this order:

- **Sandbox** (the main screen, shown first). The user changes inputs or taps a preset. A live SVG diagram updates right away, turns red when the result is over the limit, and says so in words as well as color. The screen shows the result, the code trail ("where this rule lives in the book"), and a link to sentinellearning.com.
- **Work it step by step** (the second mode). The user works one preset problem the way it is worked by hand: pick where the rule lives, look up the table value, do the math, then pick the size that passes. The diagram fills in as each stage is accepted. There is no timer and no best time; Midnight Code Hunt owns the clock.

The app is built on `@sentinel/skeleton-core` and does not change it. Calculator logic, data files, and presets live in `dead-circuit-check/`, never in Core. Grading of the "where the rule lives" pick uses the Core `gradeTrail`; every trail is checked with `validateCodeTrail`; every table value is built with `makeTableValue`.

**Data rule for this document.** This document contains no NEC table value, no rule percentage, no section number, and no heading. The founder supplies every one from the 2026 edition. The first release ships data files that hold the structure and nothing invented. Tests use clearly fictional fixtures that no production file imports. The list of values the founder must supply is in "Founder data needed".

**Open items.** The sections "Conflicts with steering" and "Open questions" below are left unresolved on purpose. Requirements that depend on an open item say so with the tag `[pending Cn]` or `[pending Qn]`, and they follow the founder's brief until the founder answers. This document was checked against the built Core (`packages/skeleton-core/src/`), the Midnight Code Hunt spec, and the Midnight Code Hunt source, and the mismatches found are listed under "Conflicts with steering".

## Conflicts with steering

Unresolved. Each item names the steering rule or the Core fact, the other side of the conflict, and what the requirements do for now. The founder decides.

- **C1. Preset names and count.** `product.md` lists two presets: "#12 in 1/2-inch EMT" and "5 HP motor breaker". The founder's brief lists three: a 4-inch square box, "#12 in 1/2-inch EMT", and "a 5 HP motor". `product.md` has no box preset, and the motor preset name differs ("5 HP motor breaker" versus "5 HP motor"). The requirements use three presets and refer to them as Box_Preset, Conduit_Preset, and Motor_Preset. The visible labels are open (Q2).
- **C2. Halloween styling versus the Sentinel light theme.** `product.md` requires "Halloween styling throughout" and gives App 2 the light theme (background `oklch(0.985 0.003 260)`, primary `oklch(0.58 0.19 50)`). Midnight Code Hunt meets Halloween with a moon, bat, and cobweb on a dark background. On a light background those motifs need a different treatment. Also, the light-theme primary is an orange hue, so the "turns red" over-limit state must stay visibly different from the primary color. The requirements ask for Halloween motifs on the light theme and a red state with a word label; the motif look and the red token are open (Q9).
- **C3. Sentinel link "after each drill or calculation".** `product.md` says the link to sentinellearning.com is displayed after each drill or calculation. The Sandbox updates live, so no single "after" moment exists. The founder's brief puts the link on the Sandbox screen with the result. The requirements keep the link visible on the Sandbox screen at all times and also on the screen that ends a Work it step by step run. Whether that satisfies the steering line is open (Q10).
- **C4. "Flags use of table current" versus "makes plain".** `product.md` says the 3-block motor diagram "flags use of table current, not nameplate current". The founder's brief says it "makes plain the sizes come from the table current, not the nameplate current". A flag implies a warning when something is wrong; "makes plain" implies a standing explanation. The requirements show a standing label on the diagram. Whether a warning also appears, and under what condition, is open (Q5).
- **C5. Step counts and a mode built from stages.** `nec-rules.md` rule 9 and `product.md` ban step counts in method names and copy. Work it step by step is a sequence of stages, and its name contains the word "step". The name is not a count, but a progress label such as "stage 2 of 4" would be one, and many accessibility conventions use exactly that form. The requirements name stages by what they do, show no ordinal and no total, and avoid any count in copy and data. Whether the mode name itself is acceptable is open (Q1).
- **C6. Steering rule 2 versus the founder's gating rule.** Rule 2 says every NEC citation and every value from an NEC table is unverified until the founder confirms it. The founder's brief gates a calculator on `nfpa_checked` of its table values only. The Core has no checked flag on a trail, so the trail citations a calculator shows ("where this rule lives in the book") are citations under rule 2 but would not be gated. Also, the founder's brief mentions "rule percentage" values. A fill-limit percentage taken from a section rather than a table does not fit the `TableValue` description ("names the NEC table"). The requirements gate on table values only and store limits as `TableValue` data; whether to gate on trail citations too, and how to name a non-table source, are open (Q4, Q6).
- **C7. Reuse across apps versus the folder rules.** `structure.md` says Core holds the engine and the two contracts only, with no app-specific code, and `tech.md` lists exactly three workspace packages. No shared UI home exists. Reusing the theme shell, footer, switcher link, or trail display from Midnight Code Hunt therefore means copying into `dead-circuit-check/`, importing across apps (couples two standalone apps), or adding a fourth workspace package (changes the steering list). The requirements list reuse candidates only and take no position (Q8).
- **C8. Root workspaces list.** The root `package.json` lists `packages/*` and `midnight-code-hunt` as workspaces. `dead-circuit-check` is not listed, so the root `verify` script (which runs `--workspaces --if-present`) would skip the new app. The requirements add it. The work touches the root `package.json` only, and the founder's brief forbids changes to Core and Midnight Code Hunt only.
- **C9. `runInvariants` is not in the Core public entry.** The skeleton-core spec (Requirement 3 criterion 5) says Core exports `runInvariants`. The built Core does not export it from the main entry (`packages/skeleton-core/src/index.ts` carries a note saying so). It is exported from the subpath `@sentinel/skeleton-core/test-utils` (built to `dist-test-utils`). Three consequences: the founder's rule "imports the Core only through its public entry" excludes it unless the subpath counts as public; the Midnight Code Hunt static check flags any import whose specifier contains `skeleton-core/`, so a copy of that check would flag the subpath; and the Midnight Code Hunt build maps only the main entry to Core source (Vite alias and tsconfig `paths`), so the subpath would need its own mapping and a prior `build:test-utils`. The requirements let tests run invariants either through the subpath (if allowed) or through app-owned `fast-check` properties that read `plugin.invariants` directly (Q7).
- **C10. Core API facts that differ from the brief's assumptions.** Verified against `packages/skeleton-core/src`:
  - Names that exist in the main entry: `defineCalcPlugin`, `createRegistry`, `validateCodeTrail`, `makeTableValue`, `gradeTrail`, `defineCodeTrail`, `NO_PARTS`, `extractFirstNumber`, `ALLOWED_LEVELS`, and the types `CalcPlugin`, `CalcPluginDef`, `CalcInput`, `CalcOutput`, `Invariant`, `InvariantReport`, `CodeTrail`, `TrailStep`, `TableValue`, `PluginRegistry`, `RegistryEntry`, `GradeResult`, `DrillDef`, `UserPick`.
  - `CalcPluginDef` has no `tableValues`, no checked flag, and no draft flag (only `CodeTrailDef` has an optional `tableValues`). The app must carry checked status in its own data and filter on it.
  - `TableValue` holds one number. It has no row or column shape, so each table row the app needs is one or more `TableValue` entries in an app-owned structure.
  - `CalcInput.type` is `number`, `string`, or `select`, and `CalcOutput.type` is `number` or `string`. There is no boolean, unit, range, or default, and `defineCalcPlugin` is an identity function that validates nothing at run time. Pass-or-fail and any input checks are the app's job.
  - `RegistryEntry` is `CalcPlugin | CodeTrailDef` and `CalcPlugin` defaults to `CalcPluginDef<unknown, unknown>`. A typed calculator will likely need a narrowing step on `lookup` and `list` and may need a cast on `register`. Design confirms.
  - `validateCodeTrail` accepts a `CodeTrail` or an object with `trails`. A plug-in's `trails(input)` returns a list of `CodeTrail`, so the app checks each trail. The trail grammar has no `row` level, so a Chapter 9 style trail ends at its table; a row cannot be a graded pick (same as Midnight Code Hunt).
  - `gradeTrail` does not grade the keyword. Midnight Code Hunt grades it in the app.
- **C11. Consistent with steering (no conflict).** Calculators live in the app folder, not Core (`structure.md`). Every calculator ships property-based tests with `fast-check` as a dev dependency only (`tech.md`). No backend, no runtime AI, static deploy (`tech.md`). Footer text is word for word (`product.md`).

## Open questions

Unresolved. Each question says what the requirements assume until the founder answers.

- **Q1. Mode names.** The brief calls the modes "Sandbox" and "Work it step by step". Midnight Code Hunt already uses "Guided" and "Timed" as mode names, so the requirements avoid those two words here. Are "Sandbox" and "Work it step by step" the visible names? (See C5.)
- **Q2. Preset labels.** What are the visible labels of the three presets? The working labels from the brief and `product.md` are in C1.
- **Q3. Allowance categories in box fill.** Box fill depends on which items count toward the volume (for example conductors, devices, clamps, grounds, fittings). Which categories are in the first data set? The requirements assume conductors by size and count as the base, with any further category defined by the founder's data.
- **Q4. Source naming and gating beyond tables.** Does a fill limit or sizing factor taken from a rule rather than a table go in a `TableValue` with the source field naming the section? Does a calculator also stay in draft until its trail citations are confirmed? (See C6.)
- **Q5. Motor "over the limit" and the nameplate label.** Over the limit for a motor has no obvious meaning, because the calculator produces minimum sizes. The requirements assume the user can enter a chosen conductor size and a chosen breaker rating in the Sandbox, and the diagram turns red when a chosen size fails. Is that right? Also: does the nameplate current stay an optional Sandbox input shown as "not used for these sizes", and does a warning ever appear? (See C4.)
- **Q6. Trail confirmation flag.** Should each calculator carry a separate founder flag for its trail, as Midnight Code Hunt does with `founder_checked`, or does `nfpa_checked` on table values cover the whole calculator?
- **Q7. Invariant runner.** May tests import the `@sentinel/skeleton-core/test-utils` subpath for `runInvariants`? If not, the app runs its own `fast-check` properties against `plugin.invariants`. (See C9.)
- **Q8. How to reuse Midnight Code Hunt UI.** Copy, import across apps, or add a shared workspace package? (See C7.) The requirements assume copy into `dead-circuit-check/` with no change to Midnight Code Hunt.
- **Q9. Light-theme Halloween look and the red token.** Which motifs, and which red token value, on the light theme? (See C2.)
- **Q10. Link placement.** Is "visible on the Sandbox screen at all times, and on the end screen of Work it step by step" enough for the steering line? (See C3.)
- **Q11. Which trail methods the trail panel shows.** The brief says "the code trail". Midnight Code Hunt offers Index Keyword Lookup and Table of Contents Lookup. Does the trail panel show one trail per calculator, or both methods with Index Keyword Lookup first and selected by default? The requirements assume both methods, Index Keyword Lookup first, with only the steps taken shown.
- **Q12. Keyword in the "where the rule lives" pick.** Should the keyword be a graded pick (the app grades it, as Midnight Code Hunt does) and should each calculator carry one or several keywords? The requirements assume the keyword is graded by the app.
- **Q13. Wrong options in the step-by-step mode.** Midnight Code Hunt lets Kiro draft wrong options marked for founder review. Does the same apply to the picks in the table-lookup and size-pick stages? The requirements assume wrong options are drawn from the other entries in the founder's data, so Kiro invents none.
- **Q14. The "do the math" stage input.** Does the user type a number (with a founder-set rounding rule) or choose from candidates? The requirements assume a typed number compared to the calculator output after rounding to the precision the founder sets in the data file.
- **Q15. Switcher variable name.** Midnight Code Hunt reads `VITE_DEAD_CIRCUIT_CHECK_URL`. The requirements propose `VITE_MIDNIGHT_CODE_HUNT_URL` for this app. Confirm.
- **Q16. Production when nothing is checked.** The first release will have no checked calculators, so a production build shows none. The requirements show a "calculators are coming" message in that case. Confirm, or ship with a hand-picked exception.
- **Q17. Units and ranges.** What input ranges and units does each calculator accept (for example a maximum conductor count)? The requirements assume the founder's data file states each range.
- **Q18. End screen content of Work it step by step.** The requirements assume the end screen shows the full path with each reason, the answer, the citation, the hint, the link, and a button to return to the Sandbox with the same preset. Confirm.

## Glossary

- **Dead_Circuit_Check**: App 2, the static app in `dead-circuit-check/`.
- **Core**: The `@sentinel/skeleton-core` package (`packages/skeleton-core`). This spec makes no change to it.
- **Core_Public_Entry**: The main entry of the Core, `@sentinel/skeleton-core`.
- **Calculator**: One of the three field calculators, each a Core `CalcPlugin` built with `defineCalcPlugin`: Box_Fill_Calculator, Conduit_Fill_Calculator, or Motor_Calculator.
- **Box_Fill_Calculator**: The Calculator that compares the volume the conductors need with the volume of a chosen box.
- **Conduit_Fill_Calculator**: The Calculator that compares the cross-section area of the conductors with the allowed fill area of a chosen conduit.
- **Motor_Calculator**: The Calculator that finds the table current for a motor, then the minimum conductor size and the maximum breaker rating from that table current.
- **Registry**: The Core `PluginRegistry` made with `createRegistry`, holding every Calculator.
- **Data_Set**: The app-owned data file for one Calculator. It holds every value taken from an NEC table or rule, each as a Core `TableValue` built with `makeTableValue`, plus the preset definitions, trail definitions, and founder sentences for that Calculator.
- **Calculator_Entry**: One record the app builds for a Calculator, holding the Calculator, its Data_Set, and the `draft` boolean.
- **Calculator_Filter**: The pure function that takes Calculator_Entry values and a build mode and returns the entries to show.
- **Draft**: The state of a Calculator in which at least one `TableValue` in its Data_Set has `nfpa_checked` not exactly `true`, or its Data_Set has no entries.
- **Draft_Badge**: A visible "Draft" label shown on a Draft Calculator in development and test builds.
- **Production_Build**: A build made with the Vite production mode.
- **Build_Mode**: One of production, development, or test.
- **Sandbox**: The main screen and first mode. Inputs, presets, live Diagram, result, Trail_Panel, and Sentinel link on one screen.
- **Step_By_Step**: The second mode, named "Work it step by step" in the interface. It runs one Preset through Stages.
- **Stage**: One part of Step_By_Step, named by what the user does: Find the rule, Look up the value, Do the math, Pick the size. A Stage has a name and no number.
- **Preset**: A saved set of inputs for one Calculator: Box_Preset, Conduit_Preset, or Motor_Preset.
- **Diagram**: The live SVG for a Calculator: a box with conductors (Box_Diagram), a conduit cross-section with wires and the fill limit (Conduit_Diagram), or the three-block drawing of motor, conductors, and breaker (Motor_Diagram).
- **Over_Limit_State**: The state of a Calculator result that is over its limit. The Diagram turns red and a text label states it.
- **Status_Label**: The visible text that names the result state, such as within the limit or over the limit, shown with the Diagram.
- **Trail_Panel**: The part of a screen that shows a Calculator's code trail under the heading "where this rule lives in the book".
- **Code_Trail**: A Core `CodeTrail` returned by a Calculator's `trails(input)`.
- **Trail_Method**: Index Keyword Lookup (the main method, listed first and selected by default) or Table of Contents Lookup (the second method).
- **Why_Sentence**: An optional founder-written sentence of one line giving the reason a pick is right at one Stage of one Preset.
- **Sentinel_Light_Theme**: Background `oklch(0.985 0.003 260)`, primary `oklch(0.58 0.19 50)`.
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
4. THE Dead_Circuit_Check source SHALL import Core only through the Core_Public_Entry, with zero imports that use a deep path into `packages/skeleton-core/`. [pending Q7 for the test-utils subpath]
5. THE work for this spec SHALL make zero changes to any file under `packages/skeleton-core/` or `midnight-code-hunt/`.
6. THE Dead_Circuit_Check package SHALL hold all Calculators, Data_Set files, Presets, and trail definitions, and SHALL add zero table data or app code to Core.
7. WHEN `build` completes, THE Dead_Circuit_Check output SHALL consist of static files only, with no server code, no backend call, and no runtime AI call.
8. WHEN `build` completes, THE Dead_Circuit_Check production bundle SHALL contain zero imports or references to `fast-check`.
9. IF a static check finds `fetch`, `XMLHttpRequest`, `WebSocket`, or `sendBeacon` in any file under `dead-circuit-check/src`, THEN THE Verify_Script SHALL exit with a non-zero status and SHALL print the path of each offending file.
10. IF a static check finds an import of a test file or of Fixture_Data from a non-test source file, or an import of `fast-check` from a non-test source file, THEN THE Verify_Script SHALL exit with a non-zero status and SHALL print the path of each offending file.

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
7. THE `calculate` function of each Calculator SHALL return the same output for deeply equal inputs, SHALL perform no network call, no storage access, no clock read, and no random read, and SHALL read no table value except from its Data_Set.
8. THE output of each `calculate` SHALL include the intermediate values that Step_By_Step checks (the table value used, the computed quantity, and the candidate size list), in addition to the final result.
9. IF a Calculator receives an input that is missing, not a finite number where a number is required, outside the range stated in its Data_Set, or names an entry its Data_Set does not hold, THEN THE Calculator SHALL return an output with a status of invalid input and a plain-language message, and SHALL NOT throw.

---

### Requirement 4: Table Data Files

**User Story:** As the founder, I want every NEC table value in a data file with its source and my check flag, so that no unverified value is hidden inside calculator logic.

#### Acceptance Criteria

1. THE Dead_Circuit_Check SHALL store every value taken from an NEC table or rule (box volumes, conductor allowances and areas, conduit areas, fill limits, motor table currents, ampacities, sizing factors, standard breaker sizes) in a Data_Set file as a Core `TableValue`, built with `makeTableValue`, with a `source` naming the table or rule and `nfpa_checked` set to `false` until the founder confirms it.
2. THE Dead_Circuit_Check SHALL hold no table value, fill limit, sizing factor, or standard size as a literal in calculator logic, in screen code, in copy, or in Diagram code.
3. THE first release SHALL ship Data_Set files that hold the structure and zero NEC values, and SHALL hold no value the founder did not supply.
4. WHEN the founder confirms a value against the founder's NFPA 2026 source, THE Dead_Circuit_Check SHALL treat that value as verified only if its `nfpa_checked` is changed to `true` in the Data_Set.
5. THE Dead_Circuit_Check SHALL keep the Data_Set scope small: only the box sizes, conductor sizes, conduit sizes, and motor ratings needed for the three Presets and the choices around them, as listed in "Founder data needed".
6. THE data test SHALL fail and name the Data_Set and the entry for each `TableValue` with an empty `source`, a non-finite `value`, or a missing `nfpa_checked`.
7. THE data test SHALL fail and name the Data_Set and the key for each Preset that refers to an entry the Data_Set does not hold.
8. THE data test SHALL fail and name the Data_Set for any duplicate key within it.
9. THE Dead_Circuit_Check SHALL keep Fixture_Data in a test-only folder, marked fictional in its content, and SHALL import it from no production file.
10. THE Fixture_Data values SHALL be obviously fictional (for example, a made-up box named "Fixture box A") and SHALL NOT match any NEC value.

---

### Requirement 5: Draft Gating (Founder-Checked Filter)

**User Story:** As the founder, I want only calculators with fully confirmed table values to reach the public site, and drafts clearly marked in my builds, so that no unverified value is published.

#### Acceptance Criteria

1. THE Calculator_Filter SHALL be a pure, deterministic function that takes a list of Calculator_Entry values and a Build_Mode and returns a new list of entries, each with a `draft` boolean, without modifying the input.
2. THE Dead_Circuit_Check SHALL set `draft` to `true` for a Calculator whose Data_Set has any `TableValue` with `nfpa_checked` not exactly `true`, or has no `TableValue` entries.
3. WHILE the Build_Mode is production, THE Calculator_Filter SHALL return only entries with `draft` equal to `false`, in the input order.
4. WHILE the Build_Mode is development or test, THE Calculator_Filter SHALL return every entry in the input order, each with its `draft` value.
5. WHILE the Build_Mode is development or test and an entry has `draft` equal to `true`, THE Dead_Circuit_Check SHALL show the Draft_Badge with the visible text "Draft" on that Calculator, readable as text and not as color alone.
6. WHILE the Build_Mode is production, THE Dead_Circuit_Check SHALL show zero Draft_Badge elements and zero Draft Calculators.
7. WHILE the Build_Mode is production and the filter returns an empty list, THE Dead_Circuit_Check SHALL show a message of at most 120 characters stating that calculators are coming, and SHALL show zero Calculators. [pending Q16]
8. WHILE the Calculator is Draft in a development or test build and its Data_Set has no entries, THE Dead_Circuit_Check SHALL show a message stating that the Calculator is waiting for founder data, SHALL throw no error, and SHALL show no Preset that depends on a missing entry.
9. FOR ALL lists of Calculator_Entry values, THE production result SHALL be a subset of the input in the same order with no Draft entry, and applying the filter to its own production result SHALL return the same result (verified with fast-check).
10. FOR ALL lists of Calculator_Entry values, THE development and test result SHALL equal the input in length and order, with `draft` true if and only if the Calculator is Draft (verified with fast-check).
11. FOR ALL Data_Set values, THE Draft rule of criterion 2 SHALL hold: a Data_Set whose `TableValue` entries all have `nfpa_checked` equal to `true` and which holds at least one entry is not Draft, and changing any one entry to a value other than `true` makes it Draft (verified with fast-check).

---

### Requirement 6: Box Fill Calculator

**User Story:** As a working electrician, I want to see whether the conductors fit in a box, so that I can check a box before I pull wire.

#### Acceptance Criteria

1. THE Box_Fill_Calculator SHALL take as inputs a box choice from the Data_Set, a conductor size choice from the Data_Set, a conductor count, and any further item counts the Data_Set defines. [pending Q3]
2. THE Box_Fill_Calculator SHALL output the volume the items need, computed from Data_Set allowances, the volume of the chosen box from the Data_Set, the remaining volume, and a status of within the limit or over the limit.
3. WHEN the volume the items need is greater than the volume of the chosen box, THE Box_Fill_Calculator SHALL return a status of over the limit.
4. WHEN the volume the items need is less than or equal to the volume of the chosen box, THE Box_Fill_Calculator SHALL return a status of within the limit.
5. THE Box_Fill_Calculator SHALL declare invariants that include: the volume needed is zero when every count is zero; the volume needed does not decrease when any count increases by one; the volume needed equals the sum of each count times its Data_Set allowance; the status is over the limit if and only if the volume needed is greater than the box volume; the output is unchanged when the order of item inputs changes.
6. FOR ALL valid inputs, THE Box_Fill_Calculator SHALL return output equal to the output of a second call with the same inputs (determinism, verified with fast-check).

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

1. THE Motor_Calculator SHALL take as inputs a motor rating, a voltage choice, and a phase choice from the Data_Set, and an optional nameplate current, and MAY take a chosen conductor size and a chosen breaker rating. [pending Q5]
2. THE Motor_Calculator SHALL look up the table current for the motor rating, voltage, and phase from the Data_Set, and SHALL compute the minimum conductor ampacity and the maximum breaker rating from that table current and the Data_Set factors.
3. THE Motor_Calculator SHALL output the table current, the minimum conductor ampacity, the smallest conductor size in the Data_Set that meets it, the maximum breaker rating, the largest standard breaker size in the Data_Set that does not exceed it (or the size the Data_Set rule names), and a status for each chosen size when one is given.
4. THE Motor_Calculator SHALL compute every output from the table current and SHALL NOT use the nameplate current in any output.
5. WHEN a chosen conductor size is below the smallest size that meets the minimum conductor ampacity, or a chosen breaker rating is above the maximum the Data_Set allows, THE Motor_Calculator SHALL return a status of over the limit for that choice.
6. THE Motor_Calculator SHALL declare invariants that include: the outputs are the same for any two inputs that differ only in nameplate current; the table current output equals the Data_Set table value for the motor rating, voltage, and phase; the minimum conductor ampacity equals the table current times the Data_Set conductor factor; the maximum breaker rating equals the table current times the Data_Set breaker factor; every breaker size output is a member of the Data_Set standard size list.
7. FOR ALL valid inputs, THE Motor_Calculator SHALL return output equal to the output of a second call with the same inputs (determinism, verified with fast-check).
8. IF the Data_Set holds no table current for the chosen motor rating, voltage, and phase, THEN THE Motor_Calculator SHALL return an invalid-input status with a plain-language message and SHALL NOT throw.

---

### Requirement 9: Code Trails

**User Story:** As an electrician, I want to see where each rule lives in my code book, so that I learn to find it myself.

#### Acceptance Criteria

1. THE `trails(input)` function of each Calculator SHALL return at least one Core `CodeTrail` that names where the governing rule lives, and SHALL return trails that do not depend on any table value.
2. FOR ALL valid inputs of each Calculator, EVERY trail returned by `trails(input)` SHALL pass `validateCodeTrail` with `ok` equal to `true` (verified with fast-check).
3. THE data test SHALL run `validateCodeTrail` on every trail of every Calculator whatever its Draft state, and SHALL fail with the Calculator `id` and the Core failure `field` for each failing trail.
4. THE data test SHALL call `gradeTrail` with picks built from each declared trail and SHALL fail with the Calculator `id` and the trail index when `matched` is not `true`.
5. THE Trail_Panel SHALL show each Code_Trail under the heading "where this rule lives in the book", showing only the steps the trail holds, in trail order, each with its level name and value, and SHALL show the keyword first. [pending Q11, Q12]
6. WHERE a trail has no part-level step, THE Trail_Panel SHALL show no part row, and THE Dead_Circuit_Check SHALL offer no `NO_PARTS` pick anywhere.
7. THE Trail_Panel SHALL show a trail value as the founder supplied it, SHALL show no NEC text quotation, and SHALL show a paraphrased hint where the Data_Set holds one.
8. WHEN the Trail_Panel shows more than one Trail_Method, THE Trail_Panel SHALL list Index Keyword Lookup first and select it by default, and SHALL list Table of Contents Lookup second.
9. THE Trail_Panel SHALL name the Trail_Methods "Index Keyword Lookup" and "Table of Contents Lookup" only, and SHALL carry no step count in any name or copy.
10. WHILE the Calculator is Draft in a development or test build, THE Trail_Panel SHALL label its trail as unconfirmed with visible text. [pending Q6]

---

### Requirement 10: Sandbox Screen

**User Story:** As an electrician in the field, I want to change a number and see the answer at once, so that I can try sizes quickly.

#### Acceptance Criteria

1. WHEN the app loads, THE Dead_Circuit_Check SHALL show the Sandbox first.
2. THE Sandbox SHALL show a Calculator choice listing every Calculator the Calculator_Filter returns, in Registry order.
3. THE Sandbox SHALL show, for the chosen Calculator, one control for each input descriptor and a visible label for each control.
4. WHEN the user changes an input value, THE Dead_Circuit_Check SHALL recompute the result and update the Diagram, the Status_Label, and the Trail_Panel within 100 milliseconds.
5. WHEN the user activates a Preset, THE Dead_Circuit_Check SHALL fill every input of that Calculator with the Preset values and update the result, the Diagram, and the Trail_Panel within 100 milliseconds.
6. THE Sandbox SHALL show, on one screen, the inputs, the Presets, the Diagram, the result, the Status_Label, the Trail_Panel, and the Sentinel_Link.
7. IF an input is invalid, THEN THE Sandbox SHALL show a plain-language message next to that input, SHALL keep the last valid result off the screen, and SHALL keep the other inputs unchanged.
8. THE Sandbox SHALL show the Sentinel_Link without the user scrolling past the result on a 320 CSS pixel wide screen. [pending C3, Q10]
9. THE Dead_Circuit_Check SHALL accept the Preset choice and the inputs as state only, and SHALL save nothing to `localStorage` or any other store.
10. THE Sandbox SHALL state in one line of at most 120 characters that the result is a study aid and that the user checks the code book.
11. THE Sandbox SHALL NOT state or imply that the result guarantees a pass of an inspection or an exam.

---

### Requirement 11: Diagrams and the Over-Limit State

**User Story:** As an electrician, I want a picture that shows the fill and warns me when it is over, so that I see the problem at a glance without relying on color.

#### Acceptance Criteria

1. THE Box_Diagram SHALL draw a box that fills with the conductors, with the filled share equal to the volume needed divided by the box volume, capped at the full box for display, and with the over-limit amount shown outside the box outline.
2. THE Conduit_Diagram SHALL draw a conduit cross-section with one circle for each conductor, and SHALL mark the fill limit on the drawing.
3. THE Motor_Diagram SHALL draw three blocks (motor, conductors, breaker), SHALL label the conductors block and the breaker block with the table current as the source of their sizes, and SHALL label the nameplate current as not used for those sizes. [pending C4, Q5]
4. WHILE a Calculator result is in the Over_Limit_State, THE Diagram SHALL be drawn in red and THE Status_Label SHALL state the over-limit result in words.
5. WHILE a Calculator result is within the limit, THE Diagram SHALL be drawn without red and THE Status_Label SHALL state the within-limit result in words.
6. THE Diagram SHALL show the Over_Limit_State with a text label and a non-color marker (such as a pattern, an icon, or a heavier outline) in addition to red.
7. THE Diagram SHALL keep a contrast ratio of at least 3:1 for each meaningful shape and 4.5:1 for each label, against the Sentinel_Light_Theme background and surfaces, in both the red and non-red states.
8. THE Diagram SHALL have an accessible text name and a text description that states the Calculator, the key numbers, and the Status_Label, and THE decorative shapes SHALL be hidden from assistive technology.
9. WHEN the result changes between within the limit and over the limit, THE Dead_Circuit_Check SHALL announce the new state through a polite live region, and SHALL NOT announce on a change that leaves the state the same.
10. THE Diagram SHALL be an inline SVG with zero external image requests.
11. FOR ALL Calculator outputs, THE Diagram red state SHALL be on if and only if the Calculator status is over the limit (verified with fast-check).

---

### Requirement 12: Presets

**User Story:** As an electrician, I want one-tap presets, so that I can see a worked case before I enter my own numbers.

#### Acceptance Criteria

1. THE Dead_Circuit_Check SHALL provide one Box_Preset, one Conduit_Preset, and one Motor_Preset, each defined in its Data_Set by key references to Data_Set entries and not by literal NEC values. [pending C1, Q2]
2. THE Dead_Circuit_Check SHALL show the Presets for the chosen Calculator as buttons with visible labels.
3. WHEN the user activates a Preset, THE Dead_Circuit_Check SHALL mark that Preset as the active choice with a non-color indicator, and SHALL clear that mark when the user changes any input afterward.
4. IF a Preset refers to a Data_Set entry that does not exist, THEN THE Dead_Circuit_Check SHALL show no button for that Preset and the data test SHALL fail and name the Preset key.
5. THE Preset definitions SHALL hold no NEC table value and SHALL hold no value the founder did not supply.
6. THE Step_By_Step mode SHALL accept only a Preset as the problem it works.

---

### Requirement 13: Work It Step by Step

**User Story:** As an electrician who wants to learn the method, I want to work one problem the way it is worked by hand, with each stage checked, so that I can repeat it in the field.

#### Acceptance Criteria

1. WHEN the user chooses Step_By_Step for a Preset, THE Dead_Circuit_Check SHALL start with the stage named "Find the rule" and SHALL show no later Stage before the earlier Stage is accepted.
2. THE Dead_Circuit_Check SHALL run the Stages in this order: Find the rule, Look up the value, Do the math, Pick the size.
3. IN the Find the rule Stage, THE Dead_Circuit_Check SHALL grade the user's code-trail picks with the Core `gradeTrail` called with the Calculator's trails for the Preset input, SHALL grade the keyword in the app, and SHALL add no grading rule of its own for the other picks. [pending Q12]
4. IN the Look up the value Stage, THE Dead_Circuit_Check SHALL accept a pick only when it equals the table value that the Calculator's own `calculate` output used for the Preset.
5. IN the Do the math Stage, THE Dead_Circuit_Check SHALL accept a typed number only when it equals the matching intermediate value in the Calculator's own `calculate` output, after rounding to the precision stated in the Data_Set. [pending Q14]
6. IN the Pick the size Stage, THE Dead_Circuit_Check SHALL accept a pick only when the Calculator's own `calculate` marks that size as within the limit.
7. WHEN a pick is wrong, THE Dead_Circuit_Check SHALL state that the pick is wrong in text, SHALL keep the user at the same Stage, SHALL let the user pick again, and SHALL keep earlier accepted Stages unchanged.
8. WHEN a pick is correct, THE Dead_Circuit_Check SHALL state that it is correct, SHALL fill in that part of the Diagram, and SHALL open the next Stage.
9. WHERE the Preset has a Why_Sentence for the accepted Stage, THE Dead_Circuit_Check SHALL show it after the correct pick, and SHALL show nothing generated by the app in its place when none exists.
10. THE Dead_Circuit_Check SHALL show no timer, no countdown, and no best time in Step_By_Step, and SHALL write no best time to any store.
11. THE Dead_Circuit_Check SHALL name each Stage by what the user does, SHALL show no Stage number, no count of Stages, and no "n of m" progress text in the interface, data, or docs, and SHALL show progress only by Stage name and a non-color marker of which Stages are accepted.
12. WHEN the last Stage is accepted, THE Dead_Circuit_Check SHALL show an end screen with the full path and each Why_Sentence that exists, the answer, the citation, the hint, the Sentinel_Link, and a button that returns to the Sandbox with the same Preset. [pending Q18]
13. THE Dead_Circuit_Check SHALL build wrong options for the lookup and size Stages only from other entries in the Data_Set, and SHALL invent no value. [pending Q13]
14. THE Dead_Circuit_Check SHALL let the user leave Step_By_Step for the Sandbox at any Stage, and SHALL drop the unaccepted picks without saving them.
15. FOR ALL Presets, picks built from the Calculator's own `calculate` output and trails SHALL be accepted at every Stage, and a pick that differs from them SHALL be rejected at that Stage (verified with fast-check against Fixture_Data).
16. FOR ALL pick sequences, calling the Stage checker twice with the same arguments SHALL return equal results (determinism, verified with fast-check).

---

### Requirement 14: Mode Navigation

**User Story:** As an electrician, I want to move between the sandbox and the step-by-step work without losing my place, so that I can try a case and then learn it.

#### Acceptance Criteria

1. THE Dead_Circuit_Check SHALL list Sandbox first and Work it step by step second in the mode control.
2. THE mode control SHALL expose each mode as a radio-style choice with exactly one selected, with a selected state shown by a non-color indicator in addition to color.
3. WHEN the user chooses Work it step by step while a Preset is active, THE Dead_Circuit_Check SHALL start that Preset in Step_By_Step.
4. WHEN the user chooses Work it step by step and no Preset is active, THE Dead_Circuit_Check SHALL ask the user to choose a Preset and SHALL start no Stage until the user chooses one.
5. WHEN the user chooses the mode that is already selected, THE Dead_Circuit_Check SHALL keep the current state unchanged.
6. THE Dead_Circuit_Check SHALL use no word "Guided" or "Timed" as a mode name, so that Midnight Code Hunt mode names stay distinct. [pending Q1]

---

### Requirement 15: Property-Based Tests for Calculators

**User Story:** As a maintainer, I want every calculator's rules checked over many generated inputs, so that a wrong formula is caught before it ships.

#### Acceptance Criteria

1. THE Dead_Circuit_Check SHALL include, for each Calculator, a fast-check property test for each invariant the Calculator declares in `invariants`, each run with at least 100 iterations, built from Fixture_Data.
2. THE Dead_Circuit_Check tests SHALL fail if any Calculator declares an invariant that no test runs, naming the Calculator `id` and the invariant `id`.
3. THE Dead_Circuit_Check tests SHALL run each invariant either through the Core `runInvariants` or through an app-owned property that calls `plugin.invariants[i].check` on `plugin.calculate` output, and SHALL fail on any `fail` report with its counterexample. [pending Q7]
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
5. THE Dead_Circuit_Check SHALL show Halloween styling on the Sandbox, the Step_By_Step screens, and the end screen, drawn with inline SVG or CSS, using motifs that read on the light background. [pending C2, Q9]
6. THE Dead_Circuit_Check SHALL make zero external image requests and zero external font requests at runtime.
7. WHERE the user's system setting asks for reduced motion, THE Dead_Circuit_Check SHALL stop all decorative animation within 100 milliseconds of page load, and SHALL keep the Diagram updates and the Status_Label.
8. THE Dead_Circuit_Check SHALL keep a contrast ratio of at least 4.5:1 for body text and at least 3:1 for large text and interface boundaries against the Sentinel_Light_Theme background and surfaces.
9. IF a decorative motif overlaps text or a tappable control, THEN THE Dead_Circuit_Check SHALL keep the motif behind the content, SHALL NOT let it intercept taps, and SHALL NOT lower contrast below the ratios in criterion 8.
10. THE red of the Over_Limit_State SHALL differ from the primary color by a hue and a text label, so that the over-limit state is not confused with the primary color. [pending C2, Q9]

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
13. THE Dead_Circuit_Check SHALL include automated accessibility tests that cover these criteria, in the style of `midnight-code-hunt/src/ui/accessibility.test.tsx`.

---

### Requirement 18: Switcher Link and Sentinel Link

**User Story:** As a visitor, I want to move to the other Sentinel app and reach Sentinel Learning, so that I can find more study help.

#### Acceptance Criteria

1. THE Dead_Circuit_Check SHALL read the App 1 address from the Vite build-time environment variable `VITE_MIDNIGHT_CODE_HUNT_URL`. [pending Q15]
2. WHERE `VITE_MIDNIGHT_CODE_HUNT_URL` is set to a value of 1 to 2048 characters that starts with `https://`, `http://`, or `/`, THE Dead_Circuit_Check SHALL show a Switcher_Link with the visible text "Midnight Code Hunt" and an href equal to that value on every screen.
3. IF `VITE_MIDNIGHT_CODE_HUNT_URL` is unset, empty, whitespace only, longer than 2048 characters, or does not start with `https://`, `http://`, or `/`, THEN THE Dead_Circuit_Check SHALL render no Switcher_Link, SHALL render no link with an empty or invalid href, SHALL throw no runtime error, and SHALL render all other content unchanged.
4. THE Dead_Circuit_Check SHALL provide a `.env.example` listing `VITE_MIDNIGHT_CODE_HUNT_URL` with an empty value.
5. THE Sandbox SHALL show a Sentinel_Link with an href of `https://sentinellearning.com` next to the result, and THE Step_By_Step end screen SHALL show the same link. [pending C3, Q10]
6. THE Sentinel_Link SHALL remain visible and unchanged on the Sandbox while the user changes inputs.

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
2. THE Dead_Circuit_Check SHALL treat every NEC citation and every table-sourced value as unverified until the founder confirms it against the founder's NFPA 2026 source.
3. THE Dead_Circuit_Check SHALL NOT contain, in any UI copy, Data_Set file, code comment, or doc, in any letter case, any term banned by rules 3, 4, 8, and 9 of the nec-rules steering file.
4. THE Dead_Circuit_Check SHALL NOT state or imply that the user will pass an exam or achieve a score or outcome.
5. THE Dead_Circuit_Check SHALL use no gendered pronouns or gendered terms, except official credential names such as "Journeyman Electrician".
6. THE Dead_Circuit_Check SHALL contain no invented testimonials, quotes, reviews, endorsements, or user counts.
7. THE Dead_Circuit_Check SHALL put no step count in a method name, mode name, Stage name, or any UI copy, Data_Set file, or doc. [pending C5]
8. THE Dead_Circuit_Check SHALL name the two trail methods "Index Keyword Lookup" and "Table of Contents Lookup" in every place either is named.
9. THE Dead_Circuit_Check SHALL write UI copy in plain trade language with an average sentence length of 15 words or fewer, at a Flesch-Kincaid grade of 7.0 or lower, measured as `midnight-code-hunt` measures it.
10. IF UI source, Data_Set files, or docs in `dead-circuit-check/` contain a banned term, a gendered pronoun, a pass-guarantee phrase, a step-count phrase, or a network call, THEN THE Content_Scan_Test SHALL fail and report the file path and the matched phrase for each match.

---

### Requirement 21: Component and Data Tests

**User Story:** As a maintainer, I want automated tests across the screens and data, so that a broken flow or bad data is caught before publishing.

#### Acceptance Criteria

1. THE Dead_Circuit_Check SHALL include component tests for the Sandbox that cover the first screen being the Sandbox, input change updating the result, a Preset filling every input, the over-limit label in words, the Sentinel_Link, and the Trail_Panel.
2. THE Dead_Circuit_Check SHALL include component tests for each Diagram that cover the red state on over the limit, the non-red state within the limit, the text label in both states, and the accessible description.
3. THE Dead_Circuit_Check SHALL include component tests for Step_By_Step that cover each Stage accepting the correct pick, each Stage rejecting a wrong pick and allowing another try, the Diagram filling as each Stage is accepted, a Why_Sentence shown only when present, the absence of any timer or best time, and the end screen content.
4. THE Dead_Circuit_Check SHALL include tests for the Calculator_Filter and the Draft_Badge that cover the Draft badge in development and test builds and its absence in the production build.
5. THE Dead_Circuit_Check SHALL include tests for the Switcher_Link that cover the set, unset, and invalid values of its configuration.
6. THE Dead_Circuit_Check SHALL include a Registry test that shows every Calculator is read from the Registry and that the Registry holds all three Calculators.
7. THE Dead_Circuit_Check tests SHALL use Fixture_Data marked fictional and SHALL keep it in a test-only folder that no production file imports.
8. WHILE the shipped Data_Set files hold no entries, THE data test SHALL pass with zero failures and SHALL still run its checks against Fixture_Data.

---

## Founder data needed

Fill-in list. Nothing here has a value; the founder supplies each from the 2026 edition. Every value below becomes one `TableValue` entry with a `source` naming the table or rule and `nfpa_checked: false` until confirmed. "Around the preset" means the preset item plus the neighbors the founder wants as choices.

### A. All three Calculators

- [ ] Visible labels for the three Presets. (Q2)
- [ ] For each Calculator: the keyword, and the trail for Index Keyword Lookup (Index entry path, the number the Index gives, then the heading steps down to the item) and for Table of Contents Lookup (Chapter, Article, Part only if it has Parts, Section or Table), each step with its level (`chapter`, `article`, `part`, `section`, `table`, `notes`, `index`) and value. (Q11, Q12)
- [ ] For each Calculator: a one-line paraphrased hint and a citation naming the article, section, or table.
- [ ] For each Calculator: input ranges (for example a maximum count) and the rounding precision for the "Do the math" stage. (Q14, Q17)
- [ ] For each Preset and each of the four Stages: the optional Why_Sentence, or "none".
- [ ] Display names for the tables and headings shown in the Trail_Panel, with a flag for whether each printed name is confirmed (same idea as the checked-names files in `midnight-code-hunt`).

### B. Box fill

- [ ] Boxes around the preset: for each, a label, the trade description, and the volume. Source table, check flag.
- [ ] Conductor sizes around the preset: for each, the volume allowance per conductor. Source table, check flag.
- [ ] Which further item categories count toward box fill in the first data set (for example devices, clamps, grounds, fittings), and for each the allowance rule and its source. (Q3)
- [ ] Preset values: box, conductor size, conductor count, and any further item counts.

### C. Conduit fill

- [ ] Conduit types in scope (the preset uses one type) and the trade sizes around the preset: for each, the internal area. Source table, check flag.
- [ ] Conductor sizes and the insulation type in scope: for each, the area per conductor. Source table, check flag.
- [ ] The fill limit for each conductor-count class that applies, with the source. (Q4)
- [ ] Preset values: conduit type and size, conductor size and insulation type, conductor count.

### D. Motor branch circuit

- [ ] Motor ratings around the preset, voltages, and phases in scope: for each combination, the table current. Source table, check flag.
- [ ] Conductor ampacity entries for the sizes around the answer: size, material, temperature column, ampacity. Source table, check flag.
- [ ] The conductor sizing factor applied to the table current, with its source.
- [ ] The breaker maximum factor applied to the table current (and the breaker type it applies to), with its source.
- [ ] The standard breaker sizes around the answer, with the source, and the rule for when the computed rating falls between standard sizes.
- [ ] Preset values: motor rating, voltage, phase, and a sample nameplate current to show as "not used". (Q5)

### E. Decisions that need an answer before data entry

- [ ] Answers to the Open questions above, at least Q1 to Q6, Q11, Q12, and Q14.

## Reuse candidates from midnight-code-hunt

List only. No code moves in this spec. How to reuse (copy, import across apps, or a shared package) is open (C7, Q8).

- **Theme shell**: `src/ui/Shell.tsx` (one `<h1>`, header, `<main>` landmark, footer, single polite live region), `src/ui/providers.tsx` (the `AnnouncerContext`), `src/ui/layout.ts` (44 px targets, 8 px gaps, reflow classes), `src/styles/theme.css` and `src/styles/index.css` (single-file theme tokens; needs the light values), and the motif components in `src/ui/motifs/` (`Moon`, `Bat`, `Cobweb`; need a light-background treatment, C2).
- **Footer**: `src/ui/Footer.tsx` and the `FOOTER_DISCLAIMER` string in `src/copy/strings.ts`, with `src/ui/Footer.test.tsx`.
- **Switcher link**: `src/ui/SwitcherLink.tsx`, `src/logic/switcher.ts` (`parseSwitcherUrl`), the environment read in `src/config.ts`, `.env.example`, and `src/ui/SwitcherLink.test.tsx` (the variable name differs, Q15).
- **Trail display**: the per-step rows and printed-name fallback in `src/ui/ResultScreen.tsx` and `src/ui/GuidedEndScreen.tsx`, and `src/logic/displayName.ts` with the two checked-names files in `src/data/` (`checkedNames2023.ts`, `checkedNames2026.ts`) as the model for confirmed headings.
- **Method selector**: `src/ui/MethodSelector.tsx` and `src/model/methods.ts` (radio choice, arrow-key wrap, non-color selected state) for the Trail_Method choice and the mode control.
- **Draft gating**: `src/logic/filterDrills.ts` (`getBuildMode`, the production/development/test filter and the `Draft_Badge`) as the pattern for the Calculator_Filter, and its property tests.
- **Verify standard**: `package.json` scripts, `scripts/check-static.mjs`, `scripts/check-bundle.mjs`, and `scripts/rootVerify.test.ts`, `vite.config.ts`, and `tsconfig.json` (Core alias and paths). The static check flags `skeleton-core/` in any import specifier (C9).
- **Content and accessibility tests**: `test/content/` (`content-scan.test.ts`, `copy-rules.test.ts`, `contrast.test.ts`, `external.test.ts`, `motion.test.ts`, `readingLevel.test.ts`, `tokens.test.ts`), `test/support/` (`bannedTerms.ts`, `contrast.ts`, `readingLevel.ts`, `setup.ts`), and `src/ui/accessibility.test.tsx`.
- **Copy conventions**: the `strings.ts` pattern of one copy file with fixed strings, prose, and announcements, so the content scan has one place to read.
