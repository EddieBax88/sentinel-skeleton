# Requirements Document

## Introduction

Dead Circuit Check is App 2 of sentinel-skeleton, the Kiroween 2026 Skeleton Crew entry by Sentinel Learning Inc. It is a static React + Vite + Tailwind field tool in `dead-circuit-check/` for working electricians. It holds three calculators: box fill, conduit fill, and motor branch circuit. Its purpose in the entry is to show the skeleton at work: every calculator is a `CalcPlugin` made with `defineCalcPlugin`, held in a registry made with `createRegistry`, and tied to the place in the code book where its rule lives through a code trail.

The app has two modes, in this order:

- **Live calculator** (the main screen, shown first). The user changes inputs or taps a preset. A live SVG diagram updates right away, turns red when the result is over the limit, and says so in words as well as color. The screen shows the result, the code trail ("where this rule lives in the book"), and a link to sentinellearning.com.
- **Work it step by step** (the second mode). The user works one preset problem the way it is worked by hand: find the rule, look up the value, do the math, then pick the size that passes. The diagram fills in as each stage is accepted. There is no timer and no best time; Midnight Code Hunt owns the clock.

The five presets are labeled "4-inch square box", "Overfilled box", "#12 in 1/2-inch EMT", "5 HP motor", and "Undersized conductor".

The app is built on `@sentinel/skeleton-core` and does not change it. Calculator logic, data files, and presets live in `dead-circuit-check/`, never in Core. Grading of the "where the rule lives" pick uses the Core `gradeTrail`, and the app grades the keyword itself, as Midnight Code Hunt does. Every trail is checked with `validateCodeTrail`. Every table value, and every limit or factor taken from a rule rather than a table, is built with `makeTableValue`.

**Data rule for this document.** This document contains no NEC table value, no rule percentage, no section number, no heading, no allowance count, no fraction, and no threshold. The founder supplies every one from the 2026 edition. The first release ships data files that hold the structure and nothing invented. Tests use clearly fictional fixtures that no production file imports. The list of values the founder must supply is in "Founder data needed".

**Open items.** The founder's latest decisions closed the earlier open items O1 to O4 and the design questions N1 to N10. They are recorded under "Resolved decisions". Items that remain unresolved, including the theme conflict with the steering file, are listed under "Open items". Requirements that depend on one say so with the tag `[pending On]`.

**Theme.** The app is dark by default, in black and safety yellow like sentinellearning.com, with a theme changer to a light theme. The exact token values are proposals in design. This differs from the App 2 theme in the steering file `product.md`, which is recorded as unresolved open item O5.

## Resolved decisions

Each id keeps its earlier number. The founder's answers are the outcome.

- **C1. Preset names and count.** Five presets, labeled "4-inch square box", "Overfilled box", "#12 in 1/2-inch EMT", "5 HP motor", and "Undersized conductor". The "Overfilled box" and "Undersized conductor" presets are shown on the Live calculator only. (Q2)
- **C2. Red token, no Halloween art.** Dead Circuit Check draws no moon, bat, cobweb, or pumpkin art. Each theme has a red token distinct from the primary color. The red token takes the fault value of the instrument-panel spec.
- **C3. Sentinel link timing.** The link stays visible on the Live calculator screen with the result, and also shows on the end screen of Work it step by step. (Q10)
- **C4. Table current versus nameplate current.** The motor view shows a standing note with no warning state. See Requirement 8 and Requirement 11. (Q5)
- **C5. Step counts and a mode built from stages.** "Work it step by step" is the accepted mode name. Stages are named by what the user does and show no ordinal, no total, and no "n of m" text. (Q1)
- **C6. Rule-sourced values and gating.** A limit or factor from a rule rather than a table is stored the same way as a table value, with its source naming the section. Each Calculator also carries a `founder_checked` flag for its trail, hint, and copy. (Q4, Q6)
- **C7. Reuse across apps.** Copy the reusable pieces into `dead-circuit-check/`. No cross-app import, no change to Midnight Code Hunt. The deliberate exceptions are `packages/checked-facts-mcp`, which is allowed as an added workspace package and may import from `dead-circuit-check`, and `packages/trail-rung`, the shared rung view, which `dead-circuit-check` imports through its exported view, sweep, and types, and `packages/book-map`, the shared Book Map view, which `dead-circuit-check` imports through its exported view and types. (Q8)
- **C8. Root workspaces list.** The root `package.json` adds `dead-circuit-check` to `workspaces`, so the root `verify` includes the new app.
- **C9. `runInvariants` not in the Core public entry.** Tests use app-owned fast-check properties that read `plugin.invariants` directly. No import of the `test-utils` subpath. (Q7)
- **C10. Core API facts that shape design.** `CalcPluginDef` has no table-value list, no checked flag, and no draft flag, so the app carries them in its own data. `TableValue` holds one number, so a table row is several entries in an app-owned structure. `CalcInput.type` is `number`, `string`, or `select`; `CalcOutput.type` is `number` or `string`; there is no boolean, list, unit, range, or default, and `defineCalcPlugin` validates nothing at run time. `RegistryEntry` is `CalcPlugin | CodeTrailDef`, so a typed Calculator may need a narrowing step on `lookup` and `list`. `validateCodeTrail` accepts a `CodeTrail` or an object with `trails`. The trail grammar has no `row` level. `gradeTrail` does not grade the keyword.
- **C11. Consistent with steering.** Calculators live in the app folder, not Core. Every Calculator ships property-based tests with `fast-check` as a dev dependency only. No backend, no runtime AI, static deploy. Footer text is word for word.
- **Q1. Mode names.** "Live calculator" and "Work it step by step".
- **Q2. Preset labels.** As in C1.
- **Q3. Box fill categories.** Conductors, clamps, devices, and equipment grounds all count from the first release, each with its own rule shape (Requirement 6). Every number and citation comes from the founder's data.
- **Q4. Source naming beyond tables.** Rule-sourced values are `TableValue`-style entries with a source naming the section. A Calculator also needs `founder_checked` true to show on a production build.
- **Q5. Motor checks and nameplate.** The conductor fails when smaller than the minimum, and the breaker fails when larger than the maximum. Each failure turns its own part of the Diagram red, with words. Nameplate current is optional, shown beside the table current only when typed, never used in any output, and never a warning. The founder-written Standing_Note shows at all times (O3).
- **Q6. Trail confirmation flag.** Each Calculator carries `founder_checked`, separate from `nfpa_checked` on values.
- **Q7. Invariant runner.** App-owned properties. See C9.
- **Q8. UI reuse.** Copy. See C7.
- **Q9. Light-theme motifs and red token.** Proposed in design. See C2.
- **Q10. Link placement.** Visible on the Live calculator screen at all times and on the end screen. See C3.
- **Q11. Trail methods shown.** Both methods when the Calculator has an Index route, Index Keyword Lookup first and selected by default. Table of Contents Lookup alone when it has none.
- **Q12. Keyword.** The app grades the keyword.
- **Q13. Wrong options.** Drawn only from other entries in the founder's data, in every stage including Find the rule. Founder-written `extraOptions` entries count as data entries. At most three wrong options show for a pick. Kiro invents none.
- **Q14. Do the math input.** The user types a number. It matches when both sides round to the precision the Data_Set sets for that stage, and "35", "35.0", and "35.00" are the same.
- **Q15. Switcher variable.** `VITE_MIDNIGHT_CODE_HUNT_URL`.
- **Q16. Production with nothing ready.** A "calculators are coming" message shows.
- **Q17. Units and ranges.** Each Data_Set states its input ranges.
- **Q18. End screen of Work it step by step.** Full path with each reason, the answer, the citation, the hint, the Sentinel link, and a button back to the Live calculator with the same Preset.
- **O1. Targets (closed).** Pick the size asks for the minimum box (box fill), the minimum conduit trade size (conduit fill), and the minimum conductor size plus the maximum breaker rating (motor). Do the math types one value per Calculator, named in the Data_Set and rounded to the Data_Set precision.
- **O2. Entry model (closed).** Box fill takes a count per conductor size for conductors, devices, and equipment grounds, and a yes or no for clamps. Conduit fill takes a count per conductor size.
- **O3. Standing note (closed; replaces the earlier assumption).** The Standing_Note shows at all times in the motor view. The table and nameplate numbers show side by side only when a nameplate value is typed.
- **O4. Size order (closed).** The founder supplies a rank for each conductor size as data.
- **Q19. Pick the size answer rule.** In Work it step by step, a size that fits but is not the smallest passing size (for a breaker, not the largest allowed rating) does not advance and shows a helpful line. In Live calculator, any size that fits passes. See Requirement 23.
- **Q20. Conduit fill method.** The allowed fill area is the printed area from the Chapter 9 conduit table column for one wire, two wires, or over two wires, chosen by total count. No percent is multiplied by an area. Mixed sizes are allowed with a count per size. The minimum total count is 1. The founder-supplied round-up note applies only when every conductor is the same size, and its decimal threshold is a data field. With mixed sizes the app adds the conductor table areas and compares the total with the conduit table area. The earlier "once over, stays over as the count grows" invariant is dropped because the printed column changes with the count. See Requirement 7.
- **Q21. Theme.** Dark by default (black and safety yellow, same family as sentinellearning.com) with a theme changer to light. The change is built now. A dark-mode over-limit red is proposed in design. The hatch, dashed outline, icon, and words stay so color is never the only signal. The steering mismatch is open item O5.
- **Q22. Motor.** Sizes come from the table current. A chosen conductor is checked as at least the minimum and a chosen breaker as at most the maximum. The standard breaker list is founder data and its scope ends at 100 A. The Standing_Note and one line explaining why a small conductor can pass on a larger motor breaker are founder data.
- **Q23. Gating.** A Calculator shows in production only when `founder_checked` is `true` and every Checked_Item has `nfpa_checked` equal to `true`. Rule-sourced limits and non-number rule choices count as Checked_Items.
- **C12. Core typing limit (accepted from design).** Core `RegistryEntry` does not accept a typed Calculator. The app uses one erasing helper (`eraseCalc`) with no change to Core.
- **C13. Other design items accepted.** An app-owned `FieldMeta` map holds label, unit text, optional flag, and range per input. Text in Data_Set files is scanned by the content tests. The app owns its fast-check properties. Reusable pieces are copied from App 1.
- **C14. Cuts.** Input-variant trails (design item N6) and the per-Data_Set display names list (N10) are cut. Each Calculator has one trail set.

## Open items

Unresolved. Each item says what the requirements assume until the founder answers.

- **O5. Theme conflict with steering (unresolved).** The steering file `.kiro/steering/product.md` still lists the App 2 theme as "Sentinel light" with a specific background and primary value. The founder's decision (dark by default, light option) overrides that for the app. The steering file is not changed in this work because the founder did not authorize editing it. The founder resolves this by editing the steering file or by confirming the override. Until then, the requirements state the default as dark with a light option and treat the exact token values as proposals in design. [pending O5]
- **O6. Remembering the theme choice (unresolved).** The requirements assume the theme choice is not stored, so each load starts dark. Remembering the choice needs browser storage, which conflicts with Requirement 10 criterion 9 (nothing saved). The founder decides whether to allow storage for the theme only. [pending O6]
- **O7. Round-up note for same-size conduit fill (unresolved).** The requirements assume that, when every conductor is the same size, the note is applied to the number of that conductor the printed conduit area holds: a decimal part at or above the Data_Set threshold rounds up, and the count is compared with that whole number. The founder confirms this reading and supplies the note's wording and citation as data. [pending O7]

## Glossary

- **Dead_Circuit_Check**: App 2, the static app in `dead-circuit-check/`.
- **Core**: The `@sentinel/skeleton-core` package (`packages/skeleton-core`). This spec makes no change to it.
- **Core_Public_Entry**: The main entry of the Core, `@sentinel/skeleton-core`.
- **Calculator**: One of the three field calculators, each a Core `CalcPlugin` made with `defineCalcPlugin`: Box_Fill_Calculator, Conduit_Fill_Calculator, or Motor_Calculator.
- **Box_Fill_Calculator**: The Calculator that compares the volume the box contents need with the volume of a chosen box.
- **Conduit_Fill_Calculator**: The Calculator that adds the table areas of the conductors, counted per conductor size, and compares the total with the area printed in the conduit table for the chosen conduit.
- **Motor_Calculator**: The Calculator that finds the table current for a motor, then the minimum conductor ampacity and the maximum breaker rating from that table current, and checks any chosen sizes.
- **Registry**: The Core `PluginRegistry` made with `createRegistry`, holding every Calculator.
- **Data_Set**: The app-owned data file for one Calculator. It holds every value taken from an NEC table or rule, each as a Core `TableValue` built with `makeTableValue`, plus the preset definitions, trail definitions, stage precisions, founder sentences, and the `founder_checked` flag for that Calculator.
- **Rule_Value**: A limit, factor, count, fraction, or threshold taken from an NEC rule rather than a table, stored in a Data_Set as a `TableValue` whose `source` names the section.
- **founder_checked**: A boolean in a Data_Set that the founder sets to `true` after confirming the Calculator's trail, hint, and copy.
- **Calculator_Entry**: One record the app builds for a Calculator, holding the Calculator, its Data_Set, and the `draft` boolean.
- **Calculator_Filter**: The pure function that takes Calculator_Entry values and a build mode and returns the entries to show.
- **Checked_Item**: Any Data_Set entry that has a `source` and an `nfpa_checked` flag: a Core `TableValue` (including each Rule_Value) or an app-owned twin that holds a non-number rule choice.
- **Draft**: The state of a Calculator in which `founder_checked` is not exactly `true`, or at least one Checked_Item in its Data_Set has `nfpa_checked` not exactly `true`, or its Data_Set has no Checked_Item.
- **FieldMeta**: An app-owned map, read from the Data_Set, that holds label, unit text, optional flag, and range for each input, because Core input descriptors hold none of these.
- **Conduit_Area_Column**: One of the printed area columns of the conduit table in the Data_Set: one wire, two wires, or over two wires.
- **Round_Up_Threshold**: The decimal threshold in the Data_Set at or above which the founder-supplied round-up note rounds a decimal part up.
- **Draft_Badge**: A visible "Draft" label shown on a Draft Calculator in development and test builds.
- **Production_Build**: A build made with the Vite production mode.
- **Build_Mode**: One of production, development, or test.
- **Live_Calculator**: The main screen and first mode, named "Live calculator" in the interface. Inputs, presets, Readout, live Diagram, result, Trail_Panel with its rung, and Sentinel link on one screen.
- **Step_By_Step**: The second mode, named "Work it step by step" in the interface. It runs one Preset through Stages.
- **Stage**: One part of Step_By_Step, named by what the user does: Find the rule, Look up the value, Do the math, Pick the size. A Stage has a name and no number.
- **Stage_Precision**: The rounding precision the Data_Set sets for the Do the math Stage of one Calculator, with its plain-words description.
- **Preset**: A saved set of inputs for one Calculator: Box_Preset ("4-inch square box", or "Overfilled box" on the Live_Calculator only), Conduit_Preset ("#12 in 1/2-inch EMT"), or Motor_Preset ("5 HP motor", or "Undersized conductor" on the Live_Calculator only).
- **Box_Category**: One kind of box contents that counts toward box fill: conductors, clamps, devices, or equipment grounds.
- **Allowance**: A volume the Data_Set assigns to one item at one conductor size.
- **Diagram**: The live SVG for a Calculator: a box with its contents (Box_Diagram), a conduit cross-section with wires and the fill limit (Conduit_Diagram), or the three-block drawing of motor, conductors, and breaker (Motor_Diagram).
- **Over_Limit_State**: The state of a Calculator result, or of one part of a result, that is over its limit. The Diagram, or that part of it, turns red and a text label states it.
- **Status_Label**: The visible text that names the result state, shown with the Diagram. The words depend on the rule checked: within or over the limit (main fill result), meets the minimum or too small (conductor), within or over the maximum (breaker), fits or too small (size chip). See Requirement 11 criterion 19. The Motor_Diagram has one Status_Label for the conductors part and one for the breaker part.
- **Table_Nameplate_Panel**: The part of the Motor_Calculator view that shows table current and nameplate current side by side with the Standing_Note.
- **Standing_Note**: The founder-written note, with its citations, stating that table current sizes the wire and the breaker and that nameplate current is used for overload protection. The motor view shows it at all times.
- **Breaker_Explanation_Line**: The founder-written line, with its citations, that explains why a small conductor can pass on a larger motor breaker.
- **Trail_Panel**: The part of a screen that shows a Calculator's code trail under the heading "where this rule lives in the book", as the Trail_Contacts of one rung.
- **Code_Trail**: A Core `CodeTrail` returned by a Calculator's `trails(input)`.
- **Index_Route**: A trail for Index Keyword Lookup that a Calculator's Data_Set holds.
- **Trail_Method**: Index Keyword Lookup (the main method, listed first and selected by default) or Table of Contents Lookup (the second method).
- **Why_Sentence**: An optional founder-written sentence of one line giving the reason a pick is right at one Stage of one Preset.
- **Sentinel_Dark_Theme**: The default theme: black and safety yellow, in the same family as sentinellearning.com. The exact tokens are proposals in design.
- **Sentinel_Light_Theme**: The optional light theme. The exact tokens are proposals in design.
- **Active_Theme**: The theme in use, Sentinel_Dark_Theme on load.
- **Theme_Changer**: The control that switches the Active_Theme between dark and light.
- **Minimum_Answer**: In Pick the size, the smallest box, conduit trade size, or conductor size that passes, or for a breaker the largest rating that passes, in the order the Data_Set states.
- **Red_Token**: The theme token for the Over_Limit_State color, one value per theme, each distinct from the primary color of that theme.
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
3. THE Dead_Circuit_Check `package.json` SHALL declare `@sentinel/skeleton-core`, `@sentinel/trail-rung`, `@sentinel/book-map`, `@fontsource/barlow-condensed` 5.3.0, and `@fontsource/ibm-plex-mono` 5.3.0 as dependencies, SHALL declare `vitest` and `fast-check` in `devDependencies` only, and SHALL use the same pinned versions of React, Vite, Tailwind, TypeScript, Vitest, and fast-check as `midnight-code-hunt`.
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
10. THE Dead_Circuit_Check SHALL carry the label, unit text, optional flag, and range of each input in a FieldMeta map read from the Data_Set, because the Core input descriptors hold none of these.
11. THE Dead_Circuit_Check SHALL register each typed Calculator through one app-owned helper that erases its generic types, with no change to Core, because the Core registry entry type does not accept a typed Calculator.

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
12. THE Dead_Circuit_Check SHALL store the Standing_Note wording, the Breaker_Explanation_Line wording, their citations, each Why_Sentence, each hint, each Stage_Precision, and each `extraOptions` entry in the Data_Set as founder-supplied data and not as literals in screen code.
13. THE Conduit_Fill Data_Set SHALL hold, for each conduit, the printed area for each Conduit_Area_Column (one wire, two wires, over two wires) as a Checked_Item, and SHALL hold the Round_Up_Threshold as a Rule_Value, so that no percent of an area is stored or computed.
14. THE Data_Set for each Calculator SHALL hold a rank for each conductor size as a Checked_Item, so that "largest" and "smallest" are decided by rank.
15. THE Motor Data_Set SHALL hold the standard breaker list as founder data, with a scope that ends at 100 A.
16. THE Content_Scan_Test SHALL read the text held in Data_Set files, and SHALL apply the same banned-term, reading-level, and gendered-term checks to it as to the UI copy.

---

### Requirement 5: Draft Gating (Founder-Checked Filter)

**User Story:** As the founder, I want only calculators whose trail, copy, and every value I have confirmed to reach the public site, and drafts clearly marked in my builds, so that no unverified content is published.

#### Acceptance Criteria

1. THE Calculator_Filter SHALL be a pure, deterministic function that takes a list of Calculator_Entry values and a Build_Mode and returns a new list of entries, each with a `draft` boolean, without modifying the input.
2. THE Dead_Circuit_Check SHALL set `draft` to `true` for a Calculator whose Data_Set has `founder_checked` not exactly `true`, or has any Checked_Item (including each Rule_Value and each non-number rule choice) with `nfpa_checked` not exactly `true`, or has no Checked_Item.
3. WHILE the Build_Mode is production, THE Calculator_Filter SHALL return only entries with `draft` equal to `false`, in the input order.
4. WHILE the Build_Mode is development or test, THE Calculator_Filter SHALL return every entry in the input order, each with its `draft` value.
5. WHILE the Build_Mode is development or test and an entry has `draft` equal to `true`, THE Dead_Circuit_Check SHALL show the Draft_Badge with the visible text "Draft" on that Calculator, readable as text and not as color alone.
6. WHILE the Build_Mode is production, THE Dead_Circuit_Check SHALL show zero Draft_Badge elements and zero Draft Calculators.
7. WHILE the Build_Mode is production and the filter returns an empty list, THE Dead_Circuit_Check SHALL show a message of at most 120 characters stating that calculators are coming, and SHALL show zero Calculators.
8. WHILE the Calculator is Draft in a development or test build and its Data_Set has no entries, THE Dead_Circuit_Check SHALL show a message stating that the Calculator is waiting for founder data, SHALL throw no error, and SHALL show no Preset that depends on a missing entry.
9. FOR ALL lists of Calculator_Entry values, THE production result SHALL be a subset of the input in the same order with no Draft entry, and applying the filter to its own production result SHALL return the same result (verified with fast-check).
10. FOR ALL lists of Calculator_Entry values, THE development and test result SHALL equal the input in length and order, with `draft` true if and only if the Calculator is Draft (verified with fast-check).
11. FOR ALL Data_Set values, a Data_Set with `founder_checked` equal to `true`, at least one Checked_Item, and every Checked_Item having `nfpa_checked` equal to `true` SHALL NOT be Draft, and changing `founder_checked` or any one Checked_Item to a value other than `true` SHALL make it Draft (verified with fast-check).

---

### Requirement 6: Box Fill Calculator

**User Story:** As a working electrician, I want to see whether everything in a box fits, so that I can check a box before I pull wire.

#### Acceptance Criteria

1. THE Box_Fill_Calculator SHALL take as inputs a box choice from the Data_Set, a count of conductors for each conductor size, a yes or no clamp choice, a count of devices for each conductor size (the size of the largest conductor connected to the device), and a count of equipment grounds for each conductor size.
2. THE Box_Fill_Calculator SHALL count the Box_Categories conductors, clamps, devices, and equipment grounds, each by its own rule shape stated in criteria 3 to 6, and SHALL take every Allowance, count, fraction, threshold, and citation from the Data_Set.
3. FOR the conductors Box_Category, THE Box_Fill_Calculator SHALL add one Allowance for each conductor, at that conductor's own size.
4. FOR the clamps Box_Category, WHEN the clamp choice is yes, THE Box_Fill_Calculator SHALL add a single Allowance count in total from the Data_Set, at the size of the largest conductor, meaning the conductor size with the highest rank among conductor sizes that have a count above 0, and WHEN the clamp choice is no, THE Box_Fill_Calculator SHALL add nothing for clamps.
5. FOR the devices Box_Category, THE Box_Fill_Calculator SHALL add, for each device, the Data_Set number of Allowances, at the size of the largest conductor connected to that device.
6. FOR the equipment grounds Box_Category, THE Box_Fill_Calculator SHALL add nothing when the total ground count is 0, and otherwise SHALL add the Data_Set Allowance count for grounds up to the Data_Set threshold count at the size of the largest ground (the highest rank among ground sizes with a count above 0), plus the Data_Set fraction of an Allowance at that size for each ground beyond the threshold count.
7. THE Box_Fill_Calculator SHALL output the volume the contents need, broken out by Box_Category, the volume of the chosen box from the Data_Set, the remaining volume, and a status of within the limit or over the limit.
8. WHEN the volume the contents need is greater than the volume of the chosen box, THE Box_Fill_Calculator SHALL return a status of over the limit.
9. WHEN the volume the contents need is less than or equal to the volume of the chosen box, THE Box_Fill_Calculator SHALL return a status of within the limit.
10. IF the clamp choice is yes and no conductor size has a count above 0, THEN THE Box_Fill_Calculator SHALL return an invalid-input status with a plain-language message, and SHALL NOT throw.
11. THE Box_Fill_Calculator SHALL declare invariants that include:
    - the volume needed is zero when every count is zero and no clamp is present;
    - the volume needed does not decrease when any count increases;
    - the total equals the sum of the four Box_Category amounts;
    - the conductors amount equals the sum of each conductor's own-size Allowance;
    - the clamps amount is zero when the clamp choice is no, and depends only on the largest conductor's rank when the clamp choice is yes;
    - the devices amount equals, summed over conductor sizes, the device count at that size times the Data_Set number of Allowances times the Allowance at that size;
    - the equipment grounds amount is zero when the ground count is 0, is unchanged by adding a ground while the ground count stays at or below the Data_Set threshold count and the largest ground size is unchanged, and rises by the Data_Set fraction of an Allowance at the largest ground's size for each ground added beyond it;
    - the status is over the limit if and only if the volume needed is greater than the box volume;
    - the output is unchanged when the order of item inputs changes.
12. FOR ALL valid inputs, THE Box_Fill_Calculator SHALL return output equal to the output of a second call with the same inputs (determinism, verified with fast-check).
13. FOR ALL valid inputs, THE equipment grounds amount SHALL be a non-decreasing function of the ground count, and the clamps amount SHALL be a function of clamp presence and largest conductor size only (verified with fast-check against Fixture_Data).

---

### Requirement 7: Conduit Fill Calculator

**User Story:** As a working electrician, I want to see whether the wires fit in a conduit, so that I can check a raceway before I pull wire.

#### Acceptance Criteria

1. THE Conduit_Fill_Calculator SHALL take as inputs a conduit type and trade size from the Data_Set and a count of conductors for each conductor size the Data_Set lists, so that one run may mix conductor sizes.
2. THE Conduit_Fill_Calculator SHALL accept any total count of conductors from 1 up to the Data_Set maximum, so that one conductor and two conductors are allowed.
3. IF the total count of conductors across all sizes is less than 1, THEN THE Conduit_Fill_Calculator SHALL return an invalid-input status with a plain-language message, and SHALL NOT throw.
4. THE Conduit_Fill_Calculator SHALL take the allowed fill area from the printed area in the Data_Set Conduit_Area_Column for the chosen conduit that matches the total count (the one-wire column for a total of 1, the two-wire column for a total of 2, and the over-two column for a total above 2), and SHALL multiply no area by a percent.
5. WHERE every conductor is the same size, THE Conduit_Fill_Calculator SHALL apply the founder-supplied round-up note from the Data_Set, using the Round_Up_Threshold from the Data_Set, to decide how many conductors of that size the allowed fill area holds. [pending O7]
6. WHERE the conductors are of more than one size, THE Conduit_Fill_Calculator SHALL add the table area of each conductor (the count for each size times the Data_Set area at that size) and compare the total with the allowed fill area, and SHALL apply no round-up.
7. THE Conduit_Fill_Calculator SHALL output the total conductor area, the allowed fill area, the remaining area, the fill as a share of the allowed fill area, and a status of within the limit or over the limit.
8. WHEN the conductors are of more than one size and the total conductor area is greater than the allowed fill area, THE Conduit_Fill_Calculator SHALL return a status of over the limit, and WHEN the total conductor area is less than or equal to the allowed fill area, THE Conduit_Fill_Calculator SHALL return a status of within the limit.
9. WHERE every conductor is the same size, THE Conduit_Fill_Calculator SHALL return a status of over the limit if and only if the conductor count is greater than the count the round-up note gives, and SHALL output that count. [pending O7]
10. THE Conduit_Fill_Calculator SHALL declare invariants that include: the total conductor area equals the sum over sizes of the count times the Data_Set area at that size; the total conductor area does not decrease when the count of any size increases by one; the output is unchanged when the order of sizes in the input changes; the allowed fill area depends only on the conduit and the total count; for mixed sizes, the status is over the limit if and only if the total conductor area is greater than the allowed fill area.
11. FOR ALL valid inputs, THE Conduit_Fill_Calculator SHALL return output equal to the output of a second call with the same inputs (determinism, verified with fast-check).
12. FOR ALL inputs whose total count is below 1, THE Conduit_Fill_Calculator SHALL return an invalid-input status and SHALL NOT throw (verified with fast-check).
13. THE Conduit_Fill_Calculator SHALL offer Table of Contents Lookup only, with the tables the founder names in its Data_Set, and SHALL hold no Index_Route.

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
12. THE Motor_Calculator SHALL check a chosen conductor and a chosen breaker in opposite directions: the conductor passes when it is at least the minimum, and the breaker passes when it is at most the maximum.
13. THE Motor_Calculator SHALL treat the standard breaker list in its Data_Set as the only source of breaker sizes, with the list scope ending at 100 A.

---

### Requirement 9: Code Trails

**User Story:** As an electrician, I want to see where each rule lives in my code book, so that I learn to find it myself.

#### Acceptance Criteria

1. THE `trails(input)` function of each Calculator SHALL return at least one Core `CodeTrail` that names where the governing rule lives, and SHALL return trails that do not depend on any table value.
2. FOR ALL valid inputs of each Calculator, EVERY trail returned by `trails(input)` SHALL pass `validateCodeTrail` with `ok` equal to `true` (verified with fast-check).
3. THE data test SHALL run `validateCodeTrail` on every trail of every Calculator whatever its Draft state, and SHALL fail with the Calculator `id` and the Core failure `field` for each failing trail.
4. THE data test SHALL call `gradeTrail` with picks built from each declared trail and SHALL fail with the Calculator `id` and the trail index when `matched` is not `true`.
5. THE Trail_Panel SHALL show the Code_Trail of the selected Method under the heading "where this rule lives in the book" as the first Contacts of one rung (instrument-panel spec, Requirement 2): one Trail_Contact for each step the trail holds, in trail order, keyword first, each with its level name as its label and its value as its pick, drawn Closed. THE Trail_Panel SHALL show only the steps the trail holds.
6. WHERE a trail has no part-level step, THE Trail_Panel SHALL show no part row, and THE Dead_Circuit_Check SHALL offer no `NO_PARTS` pick anywhere.
7. THE Trail_Panel SHALL show a trail value as the founder supplied it, SHALL show no NEC text quotation, and SHALL show a paraphrased hint where the Data_Set holds one.
8. WHERE a Calculator's Data_Set holds an Index_Route, THE Trail_Panel SHALL show both Trail_Methods, SHALL list Index Keyword Lookup first, SHALL list Table of Contents Lookup second, and SHALL select Index Keyword Lookup by default.
9. WHERE a Calculator's Data_Set holds no Index_Route, THE Trail_Panel SHALL show Table of Contents Lookup only, selected.
10. THE Trail_Panel SHALL name the Trail_Methods "Index Keyword Lookup" and "Table of Contents Lookup" only, and SHALL carry no step count in any name or copy.
11. WHILE the Calculator is Draft in a development or test build, THE Trail_Panel SHALL label its trail as unconfirmed with visible text.
12. THE Dead_Circuit_Check SHALL grade the keyword in the app and SHALL grade the other picks with the Core `gradeTrail`.
13. THE `trails(input)` function of each Calculator SHALL return the same trails for every input, so that each Calculator has one trail set.

---

### Requirement 10: Live Calculator Screen

**User Story:** As an electrician in the field, I want to change a number and see the answer at once, so that I can try sizes quickly.

#### Acceptance Criteria

1. WHEN the app loads, THE Dead_Circuit_Check SHALL show the Live_Calculator first.
2. THE Live_Calculator SHALL show a Calculator choice listing every Calculator the Calculator_Filter returns, in Registry order.
3. THE Live_Calculator SHALL show, for the chosen Calculator, one control for each input descriptor and a visible label for each control.
4. WHEN the user changes an input value, THE Dead_Circuit_Check SHALL recompute the result and update the Diagram, the Status_Label, and the Trail_Panel within 100 milliseconds.
5. WHEN the user activates a Preset, THE Dead_Circuit_Check SHALL fill every input of that Calculator with the Preset values and update the result, the Diagram, the Readout, and the text of the Trail_Panel within 100 milliseconds. THE sweep of the rung then plays as the instrument-panel spec says, and the drawing of the rung follows the sweep.
6. THE Live_Calculator SHALL show, on one screen, the inputs, the Presets, the Readout, the Diagram, the result, the Status_Label, the Trail_Panel with its rung, and the Sentinel_Link. From the desktop width of the instrument-panel spec, the controls sit on one side and the Readout, the Diagram, and the result on the other.
7. IF an input is invalid, THEN THE Live_Calculator SHALL show a plain-language message next to that input, SHALL keep the last valid result off the screen, and SHALL keep the other inputs unchanged.
8. THE Live_Calculator SHALL show the Sentinel_Link without the user scrolling past the result on a 320 CSS pixel wide screen. THE pinned Readout is not part of the result for this rule.
9. THE Dead_Circuit_Check SHALL accept the Preset choice and the inputs as state only, and SHALL save nothing to `localStorage` or any other store.
10. THE Live_Calculator SHALL state in one line of at most 120 characters that the result is a study aid and that the user checks the code book.
11. THE Live_Calculator SHALL NOT state or imply that the result guarantees a pass of an inspection or an exam.

---

### Requirement 11: Diagrams and the Over-Limit State

**User Story:** As an electrician, I want a picture that shows the fill and warns me when it is over, so that I see the problem at a glance without relying on color.

#### Acceptance Criteria

1. THE Box_Diagram SHALL draw a box that fills with its contents, with the filled share equal to the volume needed divided by the box volume, capped at the full box for display, with the over-limit amount shown outside the box outline, and with the contribution of each Box_Category distinguishable by a label.
2. THE Conduit_Diagram SHALL draw a conduit cross-section with one circle for each conductor, and SHALL mark the fill limit on the drawing. The circles SHALL NOT overlap each other and SHALL sit inside the conduit outline. WHEN the count is too high to draw that way, THE Conduit_Diagram SHALL draw as many circles as fit cleanly and SHALL state in text how many it drew and the total count.
3. THE Motor_Diagram SHALL draw three blocks (motor, conductors, breaker), and SHALL label the conductors block and the breaker block with the table current as the source of their sizes.
4. WHILE a Calculator result is in the Over_Limit_State, THE Diagram SHALL be drawn in the Red_Token color and THE Status_Label SHALL state the over-limit result in words.
5. WHILE a Calculator result is within the limit, THE Diagram SHALL be drawn without red and THE Status_Label SHALL state the within-limit result in words. The words follow the rule that was checked, as criterion 19 sets out.
6. WHILE the conductor status of the Motor_Calculator is over the limit, THE Motor_Diagram SHALL draw the conductors block in the Red_Token color with a text label that states the chosen conductor is smaller than the minimum, and THE breaker block SHALL keep its own state.
7. WHILE the breaker status of the Motor_Calculator is over the limit, THE Motor_Diagram SHALL draw the breaker block in the Red_Token color with a text label that states the chosen breaker is larger than the maximum, and THE conductors block SHALL keep its own state.
8. WHILE the motor view is shown, THE Motor_Calculator view SHALL show the Standing_Note from the Data_Set, with its citations, at all times, whether or not a nameplate current is entered.
9. THE Table_Nameplate_Panel SHALL show no warning, no red state, and no status for the nameplate current, and SHALL NOT use the nameplate current in any Diagram dimension, label, or color.
10. THE Diagram SHALL show the Over_Limit_State with a text label, a hatch pattern, a dashed outline, and an icon in addition to red, in both themes.
11. THE Diagram SHALL keep a contrast ratio of at least 3:1 for each meaningful shape and 4.5:1 for each label, against the Active_Theme background and surfaces, in both themes and in both the red and non-red states.
12. THE Diagram SHALL have an accessible text name and a text description that states the Calculator, the key numbers, and each Status_Label, and THE decorative shapes SHALL be hidden from assistive technology.
13. WHEN the result changes between within the limit and over the limit, THE Dead_Circuit_Check SHALL announce the new state through a polite live region, using the status words of the rule that was checked (criterion 19), and SHALL NOT announce on a change that leaves the state the same.
14. THE Diagram SHALL be an inline SVG with zero external image requests.
15. FOR ALL Calculator outputs, THE Diagram red state SHALL be on if and only if the Calculator status is over the limit, and for the Motor_Calculator the conductors block SHALL be red if and only if the conductor status is over the limit and the breaker block SHALL be red if and only if the breaker status is over the limit (verified with fast-check). THE rung of the instrument-panel spec is not a Diagram: its breaker contact reads "No power" after a conductor fault, and this criterion does not apply to the rung. THE words and the Diagram state the conductor result and the breaker result each on its own.
16. THE Red_Token SHALL be the fault token, defined once for each theme as a theme token, and SHALL differ from the primary color of that theme by hue. THE token `over` SHALL stay as an alias of the fault value, written once.
17. WHEN a nameplate current is typed, THE Motor_Calculator view SHALL show the Table_Nameplate_Panel with the table current and the nameplate current side by side.
18. WHILE the motor view is shown, THE Motor_Calculator view SHALL show the Breaker_Explanation_Line from the Data_Set, with its citations.
19. THE Dead_Circuit_Check SHALL pick status words by the rule that was checked, all from `copy/strings.ts`: the main box and conduit fill result uses "Within the limit" and "Over the limit"; a conductor checked against a minimum ampacity (motor) uses "Meets the minimum" and "Too small"; a breaker checked against a maximum uses "Within the maximum" and "Over the maximum"; a box or conduit size chip uses "Fits" and "Too small". These words apply to the result line, the size chips, the Motor_Diagram blocks, and the announcement. The icon, text, hatch, and dashed outline stay as in criterion 10.
20. THE Live_Calculator result list SHALL show no output name from the code and no rank number. Box fill uses "Volume needed", "Box volume", "Room left", and "Largest conductor" (the size label). Conduit fill uses "Total conductor area", "Allowed area", "Room left", "Used", "Conductors", and "Most this conduit holds" (only when every conductor is the same size). Motor uses "Table current", "Minimum conductor ampacity", "Smallest conductor" (the size label), "Calculated maximum", and "Largest breaker allowed". The size sections are headed "Box sizes", "Conduit sizes", "Conductor sizes", and "Breaker sizes". A row whose value does not apply is left out. A size value with no listed size that passes shows the "No listed size fits" wording.
21. THE Dead_Circuit_Check SHALL round every displayed number to at most 4 decimal places with trailing zeros removed, SHALL show "cu in." beside box volumes, "sq in." beside conduit areas, and "A" beside currents, ampacities, and breaker ratings, and SHALL show the conduit fill share as a whole-number percent of the allowed area. The same formatting applies in Work it step by step.
22. THE Live_Calculator SHALL NOT show a negative "Room left" and SHALL NOT show "Used" above 100%. WHEN the fill is over, THE Live_Calculator SHALL show "Over by" with the amount in place of "Room left" and "Used".
23. WHEN every conductor is the same size and the count is within the limit only because of the round-up rule, THE Live_Calculator SHALL leave out the "Room left" and "Used" rows (not render them), SHALL show "Most this conduit holds" with the count, and SHALL show the line "Round-up rule applied" followed by the round-up citation from the Data_Set, and the founder's round-up note when the Data_Set holds one.
24. THE Motor_Diagram SHALL wrap the small text inside and under each block so every line fits inside its block at desktop and phone width.
25. THE Motor_Diagram SHALL draw the text inside each block on a solid surface backing, so that text inside a failing (hatched) block is readable in both themes and keeps the contrast ratios of criterion 11.
26. THE Motor_Calculator view SHALL show the Standing_Note and the Breaker_Explanation_Line together in one framed callout headed "Motor circuit notes", each followed by its citations. The callout is always visible when the motor view is shown and is not collapsible.
27. THE Box_Diagram SHALL show the unit "cu in." beside each Box_Category amount, formatted as the result list formats numbers.
28. WHEN the same-size round-up applies, THE Live_Calculator SHALL show "Round-up rule applied", then the round-up citation from the Data_Set, then the round-up note from the Data_Set directly after it.
29. THE shipped Data_Sets for box fill, conduit fill, and motor SHALL carry `founder_checked` true, as the founder has checked all three. The production gate is unchanged: a Data_Set with `founder_checked` not true, or with any Checked_Item whose `nfpa_checked` is not true, is Draft and is left out of a production build.

---

### Requirement 12: Presets

**User Story:** As an electrician, I want one-tap presets, so that I can see a worked case before I enter my own numbers.

#### Acceptance Criteria

1. THE Dead_Circuit_Check SHALL provide one Box_Preset labeled "4-inch square box", one Box_Preset labeled "Overfilled box" that is shown on the Live_Calculator only, one Conduit_Preset labeled "#12 in 1/2-inch EMT", one Motor_Preset labeled "5 HP motor", and one Motor_Preset labeled "Undersized conductor" that is shown on the Live_Calculator only, each defined in its Data_Set by key references to Data_Set entries and not by literal NEC values.
2. THE Dead_Circuit_Check SHALL show the Presets for the chosen Calculator as buttons with visible labels.
3. WHEN the user activates a Preset, THE Dead_Circuit_Check SHALL mark that Preset as the active choice with a non-color indicator, and SHALL clear that mark when the user changes any input afterward.
4. IF a Preset refers to a Data_Set entry that does not exist, THEN THE Dead_Circuit_Check SHALL show no button for that Preset and the data test SHALL fail and name the Preset key.
5. THE Preset definitions SHALL hold no NEC table value and SHALL hold no value the founder did not supply. THE "Overfilled box" and "Undersized conductor" Presets hold the values the founder gave on November 22, 2026.
6. THE Step_By_Step mode SHALL accept only a Preset as the problem it works, and SHALL NOT offer a Preset that its Data_Set marks as shown on the Live_Calculator only.
7. WHEN a Calculator is first shown, or is shown again with no user edits, THE Dead_Circuit_Check SHALL load its first Preset that has a button, fill every input with its values, mark it as the active choice, and show its result. WHEN an input is invalid, THE Live_Calculator SHALL show the no-result state.

---

### Requirement 13: Work It Step by Step

**User Story:** As an electrician who wants to learn the method, I want to work one problem the way it is worked by hand, with each stage checked, so that I can repeat it in the field.

#### Acceptance Criteria

1. WHEN the user chooses Step_By_Step for a Preset, THE Dead_Circuit_Check SHALL start with the Stage named "Find the rule" and SHALL show no later Stage before the earlier Stage is accepted.
2. THE Dead_Circuit_Check SHALL run the Stages in this order: Find the rule, Look up the value, Do the math, Pick the size.
3. IN the Find the rule Stage, THE Dead_Circuit_Check SHALL grade the user's code-trail picks with the Core `gradeTrail` called with the Calculator's trails for the Preset input, SHALL grade the keyword in the app, and SHALL add no grading rule of its own for the other picks.
4. IN the Look up the value Stage, THE Dead_Circuit_Check SHALL accept a pick only when it equals the table value that the Calculator's own `calculate` output used for the Preset.
5. IN the Do the math Stage, THE Dead_Circuit_Check SHALL let the user type a number, and SHALL accept it only when the typed number and the matching intermediate value in the Calculator's own `calculate` output are equal after both are rounded to the Stage_Precision for that Calculator in the Data_Set.
6. THE Do the math Stage SHALL treat a typed number as equal regardless of leading zeros, trailing zeros after the decimal point, or a missing decimal point, so that "35", "35.0", and "35.00" give the same result.
7. THE Do the math Stage SHALL show the Stage_Precision it expects in plain words, taken from the Data_Set.
8. IF the typed entry is empty or is not a finite number, THEN THE Do the math Stage SHALL reject it with a plain-language message, SHALL keep the user at the same Stage, and SHALL NOT throw.
9. IN the Pick the size Stage, THE Dead_Circuit_Check SHALL apply the rule of Requirement 23.
10. WHEN a pick is wrong, THE Dead_Circuit_Check SHALL state that the pick is wrong in text, SHALL keep the user at the same Stage, SHALL let the user pick again, and SHALL keep earlier accepted Stages unchanged. One short playful line from the founder's fixed list MAY show under that text, in a smaller size, inside the same verdict element and the same announcement, and it SHALL NOT change the plain statement, the Stage, or the choice to pick again.
11. WHEN a pick is correct, THE Dead_Circuit_Check SHALL state that it is correct, SHALL fill in that part of the Diagram, and SHALL open the next Stage.
12. WHERE the Preset has a Why_Sentence for the accepted Stage, THE Dead_Circuit_Check SHALL show it after the correct pick, and SHALL show nothing generated by the app in its place when none exists.
13. THE Dead_Circuit_Check SHALL show no timer, no countdown, and no best time in Step_By_Step, and SHALL write no best time to any store.
14. THE Dead_Circuit_Check SHALL name each Stage by what the user does, SHALL show no Stage number, no count of Stages, and no "n of m" progress text in the interface, data, or docs, and SHALL show progress only by Stage name and a non-color marker of which Stages are accepted. A Position number on a rung Contact, shown with no total, is not a Stage number or a progress count.
15. WHEN the last Stage is accepted, THE Dead_Circuit_Check SHALL show an end screen with the full path and each Why_Sentence that exists, the answer, the citation, the hint, the Sentinel_Link, and a button that returns to the Live_Calculator with the same Preset.
16. THE Dead_Circuit_Check SHALL draw the wrong options of every Stage, including Find the rule, only from other entries in the Data_Set (including the founder-written `extraOptions` entries), SHALL show at most three wrong options for a pick, and SHALL invent no option or value.
17. IF the Data_Set holds no other entry that can serve as a wrong option for a pick, THEN THE data test SHALL fail and SHALL name the Calculator `id` and the Stage.
18. THE Dead_Circuit_Check SHALL let the user leave Step_By_Step for the Live_Calculator at any Stage, and SHALL drop the unaccepted picks without saving them.
19. FOR ALL Presets, picks built from the Calculator's own `calculate` output and trails SHALL be accepted at every Stage, and a pick that differs from them SHALL be rejected at that Stage (verified with fast-check against Fixture_Data).
20. FOR ALL values and Stage_Precision settings, the Do the math check SHALL return the same result for every text form of the same number that differs only by leading zeros, trailing decimal zeros, or a missing decimal point (verified with fast-check).
21. FOR ALL pick sequences, calling the Stage checker twice with the same arguments SHALL return equal results (determinism, verified with fast-check).
23. THE Dead_Circuit_Check SHALL show the Data_Set label, never the entry key, on every choice button and every path entry in Look up the value and Pick the size, in both modes. A motor table row has no label of its own and SHALL show its motor, voltage, and phase labels joined with commas. No Data_Set key and no "|" from a joined key SHALL appear anywhere on screen.
24. IN the Look up the value Stage of the motor calculator, THE Dead_Circuit_Check SHALL offer the correct table row and up to three other rows of the same Data_Set `tableCurrents` as wrong choices, each differing from the correct row by voltage or by motor rating, in an order that stays fixed for that run.
25. IN the Find the rule Stage, wrong keyword choices SHALL come only from the keywords of the other Data_Sets on the same lookup method (Index route or Table of Contents route) plus founder `extraOptions` for the keyword, SHALL be at most three, and SHALL never include a keyword that is correct for the same calculator on its other route.
26. ON the end screen, THE answer line SHALL show each unit once beside its number (not again in the label), SHALL show the Do the math number with its unit formatted like the Live result list, and SHALL use plain labels for the size lines: "Smallest box that fits", "Smallest trade size that fits", "Smallest conductor that passes", and "Largest breaker allowed".
22. FOR ALL Stage option lists the app builds from Fixture_Data, EVERY wrong option SHALL be a member of the Data_Set and SHALL differ from the correct pick, and the list SHALL hold at most three wrong options (verified with fast-check).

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
4. THE Dead_Circuit_Check SHALL define the colors of each theme (Sentinel_Dark_Theme and Sentinel_Light_Theme) in exactly one place, `src/styles/theme.css`, as Tailwind theme tokens, and SHALL reference them by token name everywhere else. THE `--rung-*` names that the shared trail rung package reads SHALL be set under each theme in `src/styles/index.css` as references to those tokens, and SHALL hold no color value. THE dark values are the founder's values of November 22, 2026. THE light values are proposed in design.
5. THE Dead_Circuit_Check SHALL draw no moon, bat, cobweb, or pumpkin art on any screen. The moon and sun icons inside the Theme_Changer stay. The app name and the midnight wording stay.
6. THE Dead_Circuit_Check SHALL make zero external image requests and no request to another host for a font at runtime. THE two fonts SHALL ship inside the build from `@fontsource/barlow-condensed` 5.3.0 and `@fontsource/ibm-plex-mono` 5.3.0. After the build, no file under `dist` SHALL hold a font address that starts with `http`, and the font files SHALL be present under `dist`.
7. WHERE the user's system setting asks for reduced motion, THE Dead_Circuit_Check SHALL stop all decorative animation within 100 milliseconds of page load, and SHALL keep the Diagram updates and the Status_Label.
8. THE Dead_Circuit_Check SHALL keep a contrast ratio of at least 4.5:1 for body text and at least 3:1 for large text and interface boundaries against the Active_Theme background and surfaces, in both themes.
9. THE Dead_Circuit_Check SHALL draw no decorative art behind or over text or a tappable control.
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
3. THE Dead_Circuit_Check SHALL include component tests for the Motor_Diagram that cover the conductors block and the breaker block turning red independently, each with its own words, the Standing_Note and the Breaker_Explanation_Line showing at all times, and the Table_Nameplate_Panel showing only when a nameplate current is typed, with no warning state.
4. THE Dead_Circuit_Check SHALL include component tests for Step_By_Step that cover each Stage accepting the correct pick, each Stage rejecting a wrong pick and allowing another try, the Do the math Stage accepting "35", "35.0", and "35.00" alike and showing its precision in words, the Diagram filling as each Stage is accepted, a Why_Sentence shown only when present, the absence of any timer or best time, and the end screen content.
5. THE Dead_Circuit_Check SHALL include tests for the Calculator_Filter and the Draft_Badge that cover the Draft badge in development and test builds and its absence in the production build, and cover a Calculator hidden in production when `founder_checked` is not `true` even though every value is checked.
6. THE Dead_Circuit_Check SHALL include component tests for the Trail_Panel that cover both Trail_Methods with Index Keyword Lookup first and selected when an Index_Route exists, and Table of Contents Lookup alone when none exists.
7. THE Dead_Circuit_Check SHALL include tests for the Switcher_Link that cover the set, unset, and invalid values of its configuration.
8. THE Dead_Circuit_Check SHALL include a Registry test that shows every Calculator is read from the Registry and that the Registry holds all three Calculators.
9. THE Dead_Circuit_Check tests SHALL use Fixture_Data marked fictional and SHALL keep it in a test-only folder that no production file imports.
10. WHILE the shipped Data_Set files hold no entries, THE data test SHALL pass with zero failures and SHALL still run its checks against Fixture_Data. ONCE the founder has entered values, THE data test SHALL require zero issues from the conduit fill Data_Set, SHALL require zero issues from the box fill Data_Set, whose Index Section step takes its wrong options from the founder's `extraOptions` entry, and SHALL require zero issues from the motor Data_Set; a values test SHALL run the real Calculators on the shipped Data_Sets and check the arithmetic of the three Presets and the conduit and motor rules.
11. THE Dead_Circuit_Check SHALL include tests for the Conduit_Fill_Calculator that cover mixed conductor sizes, a total count of 1 and of 2 accepted, a total count below 1 rejected, the printed column chosen by total count, and the round-up note applied only when every conductor is the same size.
12. THE Dead_Circuit_Check SHALL include tests for the Pick the size rule of Requirement 23, covering the helpful line for a size that fits but is not the Minimum_Answer, and the any-fit result in the Live_Calculator.
13. THE Dead_Circuit_Check SHALL include component tests for the Theme_Changer that cover the dark default, keyboard operation, the announcement, no storage write, and an unchanged calculator state after a theme change.

---

### Requirement 22: Theme and Theme Changer

**User Story:** As an electrician, I want a dark screen by default and a way to switch to light, so that I can read the app at night and in daylight.

#### Acceptance Criteria

1. WHEN the app loads, THE Dead_Circuit_Check SHALL show the Sentinel_Dark_Theme as the Active_Theme, whatever the system color setting.
2. THE Dead_Circuit_Check SHALL provide a Theme_Changer that lists the Sentinel_Dark_Theme and the Sentinel_Light_Theme as a radio-style choice with exactly one selected and a non-color indicator of the selected choice. Each choice SHALL show an inline SVG icon (a moon for dark, a sun for light) hidden from assistive technology, SHALL keep its accessible name ("Dark theme", "Light theme") through `aria-label` and a `title` tooltip, and SHALL use no emoji, external image, or external font.
3. THE Theme_Changer SHALL be reachable with the Tab key and Shift+Tab key, SHALL move focus to and select the adjacent choice on an arrow key with wrapping, and SHALL be at least 44 by 44 CSS pixels per choice.
4. WHEN the user chooses a theme, THE Dead_Circuit_Check SHALL apply it within 100 milliseconds and SHALL announce the new theme through the polite live region.
5. WHEN the user chooses a theme, THE Dead_Circuit_Check SHALL keep the chosen mode, Calculator, inputs, Preset, and Stage progress unchanged.
6. THE Dead_Circuit_Check SHALL write the theme choice to no storage, so that each load starts in the Sentinel_Dark_Theme. [pending O6]
7. THE Dead_Circuit_Check SHALL show the Over_Limit_State in both themes with the Red_Token of that theme, a text label, a hatch pattern, a dashed outline, and an icon, so that color is never the only signal.
8. THE Dead_Circuit_Check SHALL keep the contrast ratios of Requirement 16 criterion 8 and Requirement 11 criterion 11 in both themes, with the dark-mode over-limit red proposed in design.

---

### Requirement 23: Pick the Size Answer Rule

**User Story:** As a Texas journeyman exam candidate, I want Work it step by step to ask for the smallest size that passes, so that I practice the answer the exam asks for, while the Live calculator tells me whether any size I try fits.

#### Acceptance Criteria

1. IN the Pick the size Stage, THE Dead_Circuit_Check SHALL ask for the minimum box (box fill), the minimum conduit trade size (conduit fill), and for the Motor_Calculator the minimum conductor size and the maximum breaker rating.
2. WHEN the user picks the Minimum_Answer in the Pick the size Stage, THE Dead_Circuit_Check SHALL accept the pick and open the next Stage or the end screen.
3. IF a pick in the Pick the size Stage fits but is not the Minimum_Answer, THEN THE Dead_Circuit_Check SHALL keep the user at the same Stage, SHALL NOT advance, and SHALL show a helpful line in text, for example "That size fits, but the exam asks for the smallest size that passes. Try a smaller one."
4. IF a pick in the Pick the size Stage does not fit, THEN THE Dead_Circuit_Check SHALL treat it as a wrong pick under Requirement 13 criterion 10.
5. THE Dead_Circuit_Check SHALL decide the Minimum_Answer from the size order in the Data_Set and the Calculator's own `calculate` output, and SHALL hold no size as a literal.
6. WHEN the Pick the size line is shown, THE Dead_Circuit_Check SHALL announce it through the polite live region.
7. WHILE the Live_Calculator is shown, THE Dead_Circuit_Check SHALL mark every size that fits with the word for its rule (requirement 11 criterion 19), and SHALL apply no Minimum_Answer rule.
8. FOR ALL Presets built from Fixture_Data, the Minimum_Answer SHALL be accepted, every other size that fits SHALL be rejected with the helpful line, and every size that does not fit SHALL be rejected as wrong (verified with fast-check).
9. FOR ALL inputs built from Fixture_Data, THE Live_Calculator status for a size SHALL equal the `calculate` status for that size whether or not that size is the Minimum_Answer (verified with fast-check).

---

### Requirement 24: The Shared Guide, One Audio Switch, the Two-App Pill, and the Blueprint Page

**User Story:** As a Texas journeyman exam candidate, I want one Audio switch, a guide that reacts to my picks, and a page that matches the other Sentinel app, so that both apps feel like one study aid and the sound is under my control.

#### Acceptance Criteria

1. THE Dead_Circuit_Check SHALL take Ghost Voltage, its speech bubble row, the Audio state, the Audio switch and the two-app pill from the workspace package `@sentinel/ghost-voltage`, and SHALL hold no drawing, no sound code and no copy of those pieces; the words it passes in come from `src/copy/strings.ts`.
2. THE header SHALL show, after the h1 and the lead line, the Audio switch, then the Theme_Changer, then the two-app pill, so that the Audio switch is the first Tab stop on every screen.
3. THE Audio switch SHALL be named "Audio", SHALL be On at every load, SHALL keep its state in memory only (nothing is stored on the device), and WHEN Off SHALL mute both the sound cues and the voice.
4. THE two-app pill SHALL show this app's name as the current app (aria-current "page") and "Midnight Code Hunt" as a link only for a valid address, so that Requirement 18 criterion 3 holds.
5. THE Dead_Circuit_Check SHALL define the four blueprint tokens `--color-deep`, `--color-glass`, `--color-edge` and `--color-grid` in `src/styles/theme.css` in both themes, SHALL draw the page in `--color-deep` with the grid, and SHALL set the app name in the stencil display face; `--color-bg` SHALL stay `#050607`.
6. THE Dead_Circuit_Check SHALL show no Book map strip on any screen, and SHALL name the Live-screen section "Where this rule lives in the book".
7. WHILE "Work it step by step" is open and no pick has been judged, Ghost Voltage SHALL be idle and its bubble SHALL hold the text of `PROSE.ghostIntro`.
8. WHEN the user makes a right pick, Ghost Voltage SHALL be happy, and WHILE Audio is On it SHALL say "Correct.".
9. WHEN the user makes a wrong pick, Ghost Voltage SHALL be sassy with the wrong-pick line in its bubble, and WHILE Audio is On it SHALL say that line; an unreadable number SHALL say nothing.
10. WHEN the user finishes "Work it step by step", THE rung SHALL sweep and light with every contact Closed, the sound cues SHALL play while Audio is On (relay as each contact closes, one tone when the Light comes on), THE page's lights SHALL come on (`data-lights` "on"), and Ghost Voltage SHALL show, proud, with `PROSE.ghostEnd` in its bubble and say it while Audio is On.
11. WHEN the user chooses "Replay full path", THE page's lights SHALL go out and the rung SHALL play again; UNDER reduced motion the rung SHALL rest lit at once and no Replay button SHALL show.
12. WHEN the end screen goes away, THE page's lights SHALL go out.
13. THE Live_Calculator SHALL play no sound cue.
14. THE tests DU-A1, DU-A2 and DU-A3 in `src/ui/ghostVoltage.step.test.tsx`, the pill test `src/ui/AppSwitcher.test.tsx` (T2), the alias test `src/alias.ghost-voltage.smoke.test.ts` (T3), and the edited tests named in the section "Founder change of Nov 30, 2026 (job A2b)" SHALL check this Requirement.

---

### Requirement 25: The Readable Box Picture, the Count Inputs in Do the Math, the Spoken Why Lines, and the Step Link

**User Story:** As a Texas journeyman exam candidate, I want the box picture to read against numbers, the Preset's counts beside the number I type, the founder's why lines spoken, and a link that opens Work it step by step, so that I can read the picture, check my math, hear the reason and share the screen.

#### Acceptance Criteria

1. WHILE a Box_Fill result is within the limit, THE BoxDiagram SHALL draw its bands and legend swatches in the live color and SHALL draw one level line across the box at the top of the fill, WHEN the fill is above zero and below the full box.
2. WHILE a Box_Fill result is over the limit, THE BoxDiagram SHALL keep its bands and legend swatches in ink under the hatch and SHALL draw no level line.
3. THE BoxDiagram SHALL show under the legend one line "Box volume" with its number and unit, and, WHILE within the limit, one line "Room left" with its number and unit, using `LABELS.boxVolume` and `LABELS.roomLeft`; IF a number is missing, THEN THE BoxDiagram SHALL leave that line out.
4. THE state words and the over marker SHALL sit below those lines, and each line SHALL fit inside the drawing.
5. WHEN the Do the math Stage is open, THE StepStage SHALL show, before the number box and inside the same form, a list named by the Preset label, holding the Preset's inputs that are numbers above zero, each with the label the Live_Calculator gives it and its value; IF the Preset has none, THEN THE list SHALL not show, and no list SHALL show in any other Stage.
6. WHEN a Stage is finished and has a why line, Ghost Voltage SHALL say "Correct." with that why line while Audio is On, and WHEN the last Stage is finished it SHALL say "Correct." only, because the end screen says its own line.
7. WHEN the page opens with "mode=step" in its query string, THE App SHALL open Work it step by step on the first Calculator with its first step Preset chosen; WHEN the query string holds anything else, THE App SHALL open the Live_Calculator as before.
8. THE tests DU-L2 (`src/logic/deepLink.test.ts`, `src/App.deepLink.test.tsx`), DU-L3 and DU-L4 (`src/ui/stepMath.inputs.test.tsx`), and the edited tests `src/ui/diagrams/BoxDiagram.test.tsx` and `src/ui/diagrams/colors.test.tsx` SHALL check this Requirement.

---

## Founder data needed

Fill-in list. Nothing here has a value; the founder supplies each from the 2026 edition. Every NEC value below becomes one `TableValue` entry with a `source` naming the table (or, for a Rule_Value, the section) and `nfpa_checked: false` until confirmed. Each Calculator also gets `founder_checked: false` until the founder confirms its trail, hint, and copy. "Around the preset" means the preset item plus the neighbors the founder wants as choices.

### A. All three Calculators

- [ ] For each Calculator: the keyword, the trail for Index Keyword Lookup where an Index route exists (Index entry path, the number the Index gives, then the heading steps down to the item), and the trail for Table of Contents Lookup (Chapter, Article, Part only if it has Parts, Section or Table). Each step has its level (`chapter`, `article`, `part`, `section`, `table`, `notes`, `index`) and value.
- [ ] For each Calculator: a one-line paraphrased hint and a citation naming the article, section, or table.
- [ ] For each Calculator: input ranges (for example a maximum count), the unit text, the Stage_Precision with its plain-words description, and the name of the value typed in the Do the math Stage.
- [ ] For each Preset and each Stage: the optional Why_Sentence, or "none".
- [ ] For each Calculator: the optional `extraOptions` entries that can serve as wrong options where the other Data_Set entries are too few.
- [ ] The `founder_checked` flag for each Calculator, set only after the founder confirms its trail, hint, and copy.

### B. Box fill

- [ ] Boxes around the preset: for each, a label, the trade description, and the volume. Source table, check flag.
- [ ] Conductor sizes around the preset: for each, the Allowance and the rank (smallest to largest). Source table, check flag.
- [ ] Conductors rule: the section citation for one Allowance per conductor at its own size.
- [ ] Clamps rule: the section citation and the Allowance count for the total allowed when the clamp choice is yes.
- [ ] Devices rule: the section citation and the number of Allowances for each device.
- [ ] Equipment grounds rule: the section citation, the threshold ground count, the Allowance count up to that count, and the fraction of an Allowance for each ground beyond it.
- [ ] Preset values for "4-inch square box": box, count of conductors per size, clamp choice, count of devices per size, and count of equipment grounds per size.

### C. Conduit fill

- [ ] Conduit types in scope (the preset uses one type) and the trade sizes around the preset: for each, the printed area for one wire, two wires, and over two wires. Source table, check flag.
- [ ] Conductor sizes and the insulation type in scope: for each, the table area per conductor and the rank. Source table, check flag.
- [ ] The Round_Up_Threshold, the round-up note wording, and its citation (Rule_Value).
- [ ] The trail for Table of Contents Lookup, with the three tables the founder names. Conduit fill has no Index route.
- [ ] Preset values for "#12 in 1/2-inch EMT": conduit type and size, and the count per conductor size (total at least 1).

### D. Motor branch circuit

- [ ] Motor ratings around the preset, voltages, and phases in scope: for each combination, the table current. Source table, check flag.
- [ ] Conductor ampacity entries for the sizes around the answer: size, rank, material, temperature column, ampacity. Source table, check flag.
- [ ] The conductor sizing factor applied to the table current, with its section source (Rule_Value).
- [ ] The breaker maximum factor applied to the table current (and the breaker type it applies to), with its section source (Rule_Value).
- [ ] The standard breaker list through 100 A, with the source, and the rule for when the computed rating falls between standard sizes.
- [ ] The Standing_Note wording (table current sizes the wire and breaker; nameplate current is used for overload protection) and its citations.
- [ ] The Breaker_Explanation_Line wording (why a small conductor can pass on a larger motor breaker) and its citations.
- [ ] Preset values for "5 HP motor": motor rating, voltage, phase, and a sample nameplate current to show beside the table current when typed.

### E. Items needing a founder answer

- [ ] Answers to Open items O5 to O7.

## Reuse candidates from midnight-code-hunt

Copy into `dead-circuit-check/`. Nothing is imported across apps, and `midnight-code-hunt` is not changed. Each copied piece is adapted to the dark default theme with a light option, the new variable name, and the new mode names where it applies.

- **Theme shell**: `src/ui/Shell.tsx` (one `<h1>`, header, `<main>` landmark, footer, single polite live region), `src/ui/providers.tsx` (the `AnnouncerContext`), `src/ui/layout.ts` (44 px targets, 8 px gaps, reflow classes), `src/styles/theme.css` and `src/styles/index.css` (single-file theme tokens; dark and light values and the Red_Token for each), and the motif components in `src/ui/motifs/` (`Moon`, `Bat`, `Cobweb`; treatment for both themes proposed in design).
- **Footer**: `src/ui/Footer.tsx` and the `FOOTER_DISCLAIMER` string in `src/copy/strings.ts`, with `src/ui/Footer.test.tsx`.
- **Switcher link**: `src/ui/SwitcherLink.tsx`, `src/logic/switcher.ts` (`parseSwitcherUrl`), the environment read in `src/config.ts`, `.env.example`, and `src/ui/SwitcherLink.test.tsx` (variable name `VITE_MIDNIGHT_CODE_HUNT_URL`).
- **Trail display and keyword grading**: the per-step rows and printed-name fallback in `src/ui/ResultScreen.tsx` and `src/ui/GuidedEndScreen.tsx`, the keyword grading in the app logic. The per-Data_Set display names list is not used.
- **Method selector**: `src/ui/MethodSelector.tsx` and `src/model/methods.ts` (radio choice, arrow-key wrap, non-color selected state) for the Trail_Method choice and the mode control.
- **Draft gating**: `src/logic/filterDrills.ts` (`getBuildMode`, the production/development/test filter and the `Draft_Badge`) as the pattern for the Calculator_Filter, extended with `founder_checked`, and its property tests.
- **Verify standard**: `package.json` scripts, `scripts/check-static.mjs`, `scripts/check-bundle.mjs`, `scripts/rootVerify.test.ts`, `vite.config.ts`, and `tsconfig.json` (Core alias and paths). The static check flags `skeleton-core/` in any import specifier, which suits the rule against deep and `test-utils` imports.
- **Content and accessibility tests**: `test/content/` (`content-scan.test.ts`, `copy-rules.test.ts`, `contrast.test.ts`, `external.test.ts`, `motion.test.ts`, `readingLevel.test.ts`, `tokens.test.ts`), `test/support/` (`bannedTerms.ts`, `contrast.ts`, `readingLevel.ts`, `setup.ts`), and `src/ui/accessibility.test.tsx`.
- **Copy conventions**: the `strings.ts` pattern of one copy file with fixed strings, prose, and announcements, so the content scan has one place to read.

## Founder change of Nov 30, 2026 (job A2b): conflicts with earlier requirements

The founder approved items 3, 5, 6, 7, 8 and 9 on Nov 30, 2026, and each one conflicts with a requirement written earlier; this table records how the change resolves each conflict.

| # | Earlier requirement | Conflict | Resolution |
|---|---|---|---|
| 1 | Requirement 10 criterion 6 of the instrument-panel spec, and its decision D7 | No sound in Dead Circuit Check. | The cues and the voice come from the shared package, only at the end of "Work it step by step" and in the stages, under the one Audio switch. Guard G10 still holds because no file of the app names sound code. |
| 2 | Requirement 18 criterion 2 | A Switcher_Link with the visible text "Midnight Code Hunt". | The two-app pill holds that same link beside this app's name. Criterion 3 holds. Tests: `AppSwitcher.test.tsx` replaces `SwitcherLink.test.tsx` (git mv, same cases through the pill). |
| 3 | Requirement 3 criterion 2 of the book-map spec | The Live calculator shows the Book_Map in the Rung_Band. | No screen shows it (item 9). Tests DU-D2, DU-D5, DU-D9 and DU-G6 now check that it is absent (`TrailPanel.bookMap.test.tsx`, `bookMap.screens.test.tsx`, `bookMapHosts.guard.test.ts`). DU-D3, DU-D4, DU-D7, DU-G3 and DU-G5 are retired because nothing in the app draws the Strip: `RungPanel.bookMap.reduced.test.tsx`, `RungPanel.bookMap.sweep.test.tsx`, `bookMap.access.test.tsx`, `bookMapPlacement.guard.test.ts` and `bookMapRegion.guard.test.ts` are deleted. The book-map package keeps its own tests. |
| 4 | Requirement 9 criterion 5, and its Glossary entry | The heading "where this rule lives in the book". | The heading is "Where this rule lives in the book" (item 8). |
| 5 | Requirement 13 criterion 15 | What the end screen shows. | The end screen also shows Ghost Voltage and the Replay button once the rung lights. |
| 6 | Requirement 22 and Requirement 16 criterion 4 | The themes and the colors in one place. | The four blueprint tokens sit in `theme.css` in both themes, the light values were chosen and checked for contrast in `contrast.test.ts`, and `--color-bg` stays `#050607`. |
| 7 | Requirement 4 criterion 12 of the instrument-panel spec | The word "Energized" nowhere. | It still holds. The page state is called lights. |
| 8 | Requirement 12 criterion 15 of the instrument-panel spec | No existing test assertion changes. | Edited: `scripts/check-fonts.test.ts` (the stencil font joins the list, the import order and the pins), `test/content/contrast.test.ts` (four new tokens and the blueprint surface pairs), `src/ui/targets.rung.test.tsx` (the shared Audio switch and pill take their 44 pixel target from the package stylesheet), `src/ui/Shell.lead.test.tsx` (the Audio switch joins the order, the Strip entry goes), `src/ui/TrailPanel.bookMap.test.tsx`, `src/ui/bookMap.screens.test.tsx` and `test/guards/bookMapHosts.guard.test.ts` (now check that the Strip is absent). Retired: the five files named in row 3, and `SwitcherLink.tsx` with its test (renamed in row 2). |

The founder's call of Nov 30, 2026 (items 3, 5, 6, 7, 8 and 9, approved with "yes to all 18") removes no earlier requirement.

## Founder change of Dec 1, 2026 (job L2): conflicts with earlier requirements

The founder approved items 15 and 16 on Nov 30, 2026 and asked on Dec 1, 2026 for the spoken why lines and a link into Work it step by step; each conflicts with a requirement written earlier, and this table records how the change resolves each conflict.

| # | Earlier requirement | Conflict | Resolution |
|---|---|---|---|
| 1 | Requirement 24 criterion 8 | A right pick says "Correct." only. | A finished Stage also says its why line, except the last Stage, whose end screen says its own line. |
| 2 | The colors test "box content bands use ink, not primary" (decision D31 of the instrument-panel spec, R4.1 and R4.10) | Box bands were ink. | Within the limit they are live, like every other within mark under D31; over the limit they stay ink. The test is replaced by "box content bands use live within the limit and ink over it, never primary". |
| 3 | Requirement 14 criterion 4 | Work it step by step asks for a Preset first. | The mode=step link opens the first step Preset; choosing the mode by hand still asks. |
| 4 | Requirement 21 criterion 1 | The first screen is the Live_Calculator. | It still is without the link. |
| 5 | Requirement 12 criterion 15 of the instrument-panel spec | No existing test assertion changes. | Edited: `src/ui/diagrams/colors.test.tsx` (the band test is replaced as in row 2); `src/ui/diagrams/BoxDiagram.test.tsx` only gains tests. No other existing test file changes. |
| 6 | The Requirement 24 test DU-A2 in `src/ui/ghostVoltage.step.test.tsx` | It expects the first right pick to say "Correct." only. | It still holds, because a pick that does not finish a Stage has no why line; the file is not edited. |

The founder's calls of Nov 30, 2026 and Dec 1, 2026 remove no earlier requirement.
