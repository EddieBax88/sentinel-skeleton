# Design Document

## Overview

Dead Circuit Check is App 2 of sentinel-skeleton: a static React + Vite + Tailwind app in `dead-circuit-check/` with three field calculators (box fill, conduit fill, motor branch circuit). It builds on `@sentinel/skeleton-core` and changes nothing in Core or Midnight Code Hunt.

The design rests on four ideas.

1. **Every calculator is a Core `CalcPluginDef`** built by a builder function from a Data_Set value. Production builds it from the shipped Data_Set (structure only, no NEC values). Tests build the same calculator from clearly fictional fixtures in `test/fixtures/`, which no production file imports.
2. **All NEC-derived values live in data files** as checked items (`TableValue` or the app-owned `Checked<T>` twin), each with a `source` and `nfpa_checked: false`. Calculator logic reads them by key and holds no literal.
3. **Everything that decides right or wrong is a pure function**: `calculate`, the Calculator_Filter, the stage checker, the number comparison, the option builder, the diagram view model, and the announcement rule. The React layer only renders their results. This is also what makes property-based testing fit.
4. **The step-by-step mode asks the calculator, not a second rulebook.** Each stage compares the user's pick with the calculator's own `calculate` output and the Core `gradeTrail`, so the two modes cannot disagree.

This document is the founder's data guide as well as the design. Section "Data Models" shows the exact shape of every data file with a fictional example of every field. Every number, name, and citation in those examples is made up. Nothing here is NEC content, and the examples are not to be copied into production files.

## New conflicts and open questions (unresolved, for the founder)

These are left open on purpose. Each states the assumption the design makes until the founder answers. Items O1 to O4 come from `requirements.md`. Items N1 to N10 are new.

### From requirements.md

- **O1. Targets for Look up, Do the math, and Pick the size.** Design assumes the targets are named in each Data_Set (`stages` block, see "Data Models") and that Pick the size accepts any size the calculator marks within the limit, not only the smallest. For motor, conductor and breaker are two separate picks in that Stage. Confirm or name different targets.
- **O2. Entry model for per-device and per-ground sizes.** Core has no list input type. Design assumes one number field per conductor size for conductors (`conductors.<sizeKey>`), one per size for equipment grounds (`grounds.<sizeKey>`), and one per size for devices (`devices.<sizeKey>`, meaning the number of devices whose largest connected conductor is that size). This carries the same information as a per-device list. Confirm.
- **O3. Nameplate note when no nameplate is entered.** Design assumes the Standing_Note shows only while a nameplate current is entered (Requirement 11.8). Confirm, or show it always.
- **O4. Conductor size order.** Design assumes the founder supplies a `rank` per conductor size, built as a checked item. Confirm.

### New from design work

- **N1. Core `RegistryEntry` rejects typed calculators.** `RegistryEntry` is `CalcPlugin | CodeTrailDef` and `CalcPlugin` is `CalcPluginDef<unknown, unknown>`. A `CalcPluginDef<{a:number},{b:number}>` fails to register with TS2345, because `calculate` takes `unknown`. This was reproduced with `tsc` against the Core source. Design handles it with one app-owned erasing helper (`eraseCalc`) and a shared input/output type for all three calculators. No Core change. Confirm this is acceptable, or ask for a Core change in a separate spec.
- **N2. `CalcInput` and `CalcOutput` are too thin to drive the UI.** There is no boolean, no optional flag, no unit, no min or max, no default, no list, and output descriptors cannot describe nested data. Design keeps the Core descriptors flat and honest, and adds an app-owned `FieldMeta` map (label, unit text, optional, range) read from the Data_Set. Confirm the Data_Set may carry input ranges and unit text (Requirement 17 of the Q list calls for ranges).
- **N3. Where plain-language notes live.** The Standing_Note, hints, and Why_Sentences live in the Data_Set (Requirement 4.12), so the founder writes them with the numbers. Design places reading-level scanning on them through a test that reads the Data_Set files as well as `copy/strings.ts`. The shipped files hold empty text until the founder writes it. Confirm that data-file text is scanned, not exempt.
- **N4. What "largest conductor" means for clamps.** Requirement 6.4 says "the largest conductor in the box". Design assumes this means the largest by `rank` among entries in the conductors Box_Category with a count above zero, and not the grounds or device-connected conductors. This matches Requirement 6.10 (clamps with no conductors is invalid). Confirm.
- **N5. Requirement 5.2 counts only `TableValue`.** Some rule choices are not numbers (for example, whether a computed breaker rating rounds down or up to a standard size). Design stores these as `Checked<"down" | "up">`, an app-owned twin of `TableValue`, and extends the Draft test to every `Checked<T>` item. Confirm this reading of "every value".
- **N6. Trails that vary by input.** `trails(input)` receives the input, so a conduit type could live in a different article than another. Design supports an optional `variants` map keyed by one select input. Confirm whether any calculator needs it. If not, the field stays unused.
- **N7. Wrong-option shortage.** With three calculators, some trail levels may have only one distinct value across the whole app, so the Find the rule Stage could have too few wrong options. Design adds an optional founder-supplied `extraOptions` pool per Data_Set. Requirement 13.16 says wrong options come only from "other entries in the Data_Set". Confirm that founder-written entries in `extraOptions` count as Data_Set entries. If not, the data test will fail for the starved level and the founder adds a trail step or drops the level.
- **N8. Option count shown.** Design shows at most three wrong options plus the correct one per pick (`WRONG_OPTION_CAP = 3`) in a deterministic order. Midnight caps at six. Confirm.
- **N9. Conduit count of zero.** Requirement 7.5 lets the count reach zero, but a fill limit class needs a count. Design requires the founder's fill limit classes to cover every count from the lowest allowed count to the maximum, including zero if zero is allowed. A class may start at zero. Confirm.
- **N10. Trail-panel names file.** Requirement 9.7 says trail values show as the founder supplied them. The requirements' reuse list also names a checked-names pattern. Design includes a small per-Data_Set `names` list (short description, optional printed wording, `checked` flag) used for the hover or secondary line only, never to replace the founder's trail text. Confirm, or drop it.

## Mismatch report: Core and Midnight facts versus the requirements text

Read from `packages/skeleton-core/src` and `midnight-code-hunt/`. These are facts the design uses.

| # | Fact | Effect on the design |
|---|------|----------------------|
| M1 | Midnight's `.env.example` holds `VITE_DEAD_CIRCUIT_CHECK_URL=`. This app needs `VITE_MIDNIGHT_CODE_HUNT_URL=`. | Copy files, rename the variable in `config.ts`, `.env.example`, and the switcher test. |
| M2 | Midnight's `config.ts` already reads `import.meta.env.PROD` and `MODE` once via `getBuildMode` in `filterDrills.ts`. | Reuse the same `getBuildMode` as a copy. |
| M3 | Root `package.json` `workspaces` is `["packages/*", "midnight-code-hunt"]` and `verify` is `npm run verify --workspaces --if-present`. | Add `"dead-circuit-check"` to `workspaces`. The `verify` script needs no change. The root wiring test reads `../../package.json`, so it sits at the same depth in the new app. |
| M4 | `check-static.mjs` scans only `src/`. It flags `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon` even in comments, `skeleton-core/` or `packages/skeleton-core` in any specifier, and imports into a `test` or `fixtures` path segment from non-test files. | Keep fixtures and arbitraries under `test/`, outside `src/`. Never write the banned network words in comments. A non-relative specifier with a `test` or `fixtures` segment is also flagged. |
| M5 | `check-bundle.mjs` fails if `fast-check` appears in `dist/`. | Copy as is. |
| M6 | `gradeTrail` normalizes picks with trim and lower case, flattens all legs of a trail, ignores the keyword, and removes part-level picks when the trail has no part step (a non-`NONE` part pick is a misfire). | The app grades the keyword with the same normalization. The part row is never offered when the trail has no part. |
| M7 | The trail grammar has no `row` level. Levels are `chapter`, `article`, `part`, `section`, `table`, `notes`, `annex`, `index`. A chapter step must contain a digit from 1 to 9 as its first number. | Fixtures need a digit in the fixture chapter value. That digit is a validator syntax artifact, not a claim about any real chapter. |
| M8 | `validateCodeTrail` takes a `CodeTrail` or `{ trails, movedFrom?, editionNote? }`. | The data test passes each trail on its own. |
| M9 | `defineCalcPlugin` is a typed identity and validates nothing. `trails` and `inputs`, `outputs`, `invariants` are non-empty tuples. | The data test checks id and label lengths, non-empty tuples, and descriptor names. |
| M10 | `runInvariants` exists only in `skeleton-core/src-test-utils` and the `./test-utils` export. Invariant `check` is `(input, output) => boolean`. | App-owned runner (see Testing Strategy). |
| M11 | Midnight's `Shell.tsx` renders the single `<h1>`, motifs, `SwitcherLink`, `<main>`, `Footer`, and one `role="status" aria-live="polite"` region, with `AnnouncerContext` from `providers.tsx`. | Copy, then swap motifs and tokens. |
| M12 | Midnight's tests use `vitest` with `jsdom`, `setupFiles: test/support/setup.ts`, and include `src/**`, `test/**`, `scripts/**` test files. Fixture names say "FICTIONAL FIXTURES" at the top. | Copy `vite.config.ts` and the setup file. Mark every fixture file the same way. |

## Architecture

```mermaid
flowchart TD
  subgraph Data["src/data (founder-owned, structure only)"]
    DS1[boxFill.data.ts]
    DS2[conduitFill.data.ts]
    DS3[motor.data.ts]
    DSC[common types, names]
  end
  subgraph Logic["src/logic (pure)"]
    B1[buildBoxFill]
    B2[buildConduitFill]
    B3[buildMotor]
    REG[registry.ts: createRegistry + eraseCalc]
    FIL[filterCalculators]
    ST[stageEngine]
    NUM[numberCompare]
    OPT[optionBuilder]
    DVM[diagramModel]
    ANN[announce]
    TR[trailPanelModel]
  end
  subgraph UI["src/ui (React)"]
    SH[Shell: h1, motifs, switcher, footer, live region]
    LIVE[LiveCalculator]
    STEP[StepByStep]
    DIA[Box / Conduit / Motor Diagram]
    TP[TrailPanel]
  end
  subgraph Core["@sentinel/skeleton-core (unchanged)"]
    C1[defineCalcPlugin]
    C2[createRegistry]
    C3[makeTableValue]
    C4[gradeTrail / validateCodeTrail]
  end
  DS1 --> B1 --> C1
  DS2 --> B2 --> C1
  DS3 --> B3 --> C1
  B1 & B2 & B3 --> REG --> C2
  REG --> FIL --> LIVE & STEP
  LIVE --> DVM --> DIA
  STEP --> ST --> C4
  ST --> NUM
  ST --> OPT
  LIVE --> TR --> TP
  LIVE --> ANN --> SH
```

### File layout

```
dead-circuit-check/
├── .env.example                      # VITE_MIDNIGHT_CODE_HUNT_URL=
├── index.html                        # lang="en", viewport meta, no zoom lock
├── package.json  tsconfig.json  vite.config.ts   # copied from midnight-code-hunt
├── scripts/  check-static.mjs  check-bundle.mjs  rootVerify.test.ts  (+ their tests)
├── src/
│   ├── main.tsx  App.tsx  config.ts
│   ├── copy/strings.ts               # FOOTER_DISCLAIMER, PROSE, FIXED
│   ├── styles/ index.css  theme.css  # single place for color tokens
│   ├── data/                         # PRODUCTION data: structure only, zero NEC values
│   │   ├── types.ts                  # all data types (below)
│   │   ├── boxFill.data.ts  conduitFill.data.ts  motor.data.ts
│   │   └── validateDataSet.ts        # pure validator used by tests only
│   ├── logic/
│   │   ├── fields.ts                 # Fields type, parse helpers, FieldMeta
│   │   ├── calc/ boxFill.ts  conduitFill.ts  motor.ts  result.ts
│   │   ├── registry.ts               # createCalcRegistry, eraseCalc, listCalculators
│   │   ├── filterCalculators.ts      # getBuildMode, isDraft, filterCalculators
│   │   ├── trailSets.ts              # method availability, grading input
│   │   ├── numberCompare.ts          # parseTypedNumber, roundTo, sameNumber
│   │   ├── options.ts                # pools, wrong options, deterministic order
│   │   ├── stageEngine.ts            # reducer and checkers
│   │   ├── diagramModel.ts           # view models, fill share, description text
│   │   ├── announce.ts               # state-change announcement rule
│   │   └── switcher.ts               # parseSwitcherUrl (copy)
│   └── ui/                           # Shell, Footer, SwitcherLink, MethodSelector (copies)
│       ├── LiveCalculator.tsx  StepByStep.tsx  ModeControl.tsx  CalculatorPicker.tsx
│       ├── InputForm.tsx  PresetButtons.tsx  TrailPanel.tsx  NameplatePanel.tsx
│       ├── diagrams/ BoxDiagram.tsx  ConduitDiagram.tsx  MotorDiagram.tsx  Hatch.tsx
│       └── motifs/ Pumpkin.tsx  Bat.tsx  Cobweb.tsx
└── test/                             # TEST ONLY: never imported from src
    ├── fixtures/ fictionalBoxFill.ts  fictionalConduit.ts  fictionalMotor.ts  brokenData.ts
    ├── support/ arbitraries.ts  runInvariants.ts  contrast.ts  bannedTerms.ts  readingLevel.ts  setup.ts
    ├── content/  data/  (content, contrast, token, data tests)
```

### Registry wiring

Core's `RegistryEntry` will not accept a typed calculator (N1). To keep one cast in one place, all three calculators share the same Core generics:

```ts
export type Fields = Readonly<Record<string, string | number>>; // what the form holds
export type CalcPluginFor = CalcPluginDef<Fields, CalcResult>;

// registry.ts — the only cast in the app
export function eraseCalc(p: CalcPluginFor): CalcPlugin {
  return p as unknown as CalcPlugin;
}
export function createCalcRegistry(entries: readonly CalculatorEntry[]): PluginRegistry {
  const registry = createRegistry();
  for (const e of entries) registry.register(eraseCalc(e.plugin)); // duplicate id throws, startup test reports the id
  return registry;
}
// Narrowing on read: skip anything that is not a calculator (Requirement 3.4).
export function listCalculators(registry: PluginRegistry): CalcPluginFor[] {
  return registry.list().filter((e): e is CalcPlugin => "calculate" in e).map((p) => p as unknown as CalcPluginFor);
}
```

A `CalculatorEntry` is `{ plugin, dataSet, draft }`. The registry holds plug-ins. The entries list (plug-in, Data_Set, `draft`) is kept beside the registry in a `Map` keyed by `plugin.id`, because the Core plug-in has no field for a Data_Set or draft flag (C10). Screens receive both only through `listCalculators(registry)` plus a `dataSetFor(id)` lookup, and never import a calculator module (Requirement 3.3).

### Calculator filter and Draft

```ts
export type BuildMode = "production" | "development" | "test"; // copy of Midnight
export type CalculatorEntry = { plugin: CalcPluginFor; dataSet: AnyDataSet };
export type FilteredEntry = { entry: CalculatorEntry; draft: boolean };

export function isDraft(ds: AnyDataSet): boolean {
  return ds.founder_checked !== true
      || checkedItems(ds).length === 0
      || checkedItems(ds).some((c) => c.nfpa_checked !== true);
}
export function filterCalculators(entries: readonly CalculatorEntry[], mode: BuildMode): FilteredEntry[] {
  const all = entries.map((entry) => ({ entry, draft: isDraft(entry.dataSet) }));
  return mode === "production" ? all.filter((e) => !e.draft).map((e) => ({ ...e, draft: false })) : all;
}
```

`checkedItems(ds)` walks the Data_Set and returns every `TableValue` and `Checked<T>` (see Data Models). Both are recognized by the shape `{ value, source, nfpa_checked }`. The result is a new array and the inputs are not changed. Production with an empty result shows the "calculators are coming" message (Requirement 5.7). A Draft calculator whose tables are empty shows the "waiting for founder data" message (Requirement 5.8), because its builder returns an invalid result with that message when a needed entry is absent.

### Calculate output shape

All three calculators return the same `CalcResult`, so the diagram models, the live screen, and the step engine are written once.

```ts
export type Status = "within" | "over";
export type Candidate = { key: string; label: string; status: Status };
export type PartResult = { id: string; label: string; status: Status | null }; // null: nothing chosen to judge

export type CalcResult =
  | { kind: "invalid"; message: string; field?: string }   // plain language, never thrown
  | {
      kind: "ok";
      calcId: string;
      overall: Status | null;                       // motor: over if any chosen part is over
      parts: readonly PartResult[];                 // box and conduit: [fill]; motor: [conductors, breaker]
      numbers: Readonly<Record<string, number>>;    // every intermediate, named (see per-calculator list)
      usedKeys: Readonly<Record<string, string>>;   // data entries the math read, e.g. { box: "fixture-box-a" }
      breakdown?: Readonly<Record<string, number>>; // box: four category amounts
      candidates: Readonly<Record<string, readonly Candidate[]>>; // choices for Pick the size
    };
```

Core `outputs` descriptors cannot describe this nesting (N2). Each plug-in lists flat scalar descriptors (for example `overall`, `needed`, `boxVolume`, `remaining`) that match keys in `numbers`, plus string descriptors for statuses. The typed `CalcResult` carries the rest.

Named intermediates per calculator (keys in `numbers`):

| Calculator | `numbers` keys | `usedKeys` keys | `candidates` keys |
|------------|----------------|-----------------|-------------------|
| Box fill | `needed`, `boxVolume`, `remaining`, `largestConductorRank`, plus `breakdown.conductors/clamps/devices/grounds` | `box`, one per conductor size read (`conductor:<key>`) | `box` |
| Conduit fill | `areaPerConductor`, `totalArea`, `conduitArea`, `limit`, `allowedArea`, `fillShare` | `conduit`, `conductor`, `limitClass` | `conduit` |
| Motor | `tableCurrent`, `minAmpacity`, `maxBreaker`, `smallestConductorRank`, `allowedBreaker` | `tableRow`, `smallestConductor`, `allowedBreakerSize` | `conductor`, `breaker` |

### Builders

```ts
export function buildBoxFill(ds: BoxFillDataSet): CalcPluginFor;
export function buildConduitFill(ds: ConduitFillDataSet): CalcPluginFor;
export function buildMotor(ds: MotorDataSet): CalcPluginFor;
```

Each builder derives `inputs` descriptors from the Data_Set (for box fill: one `select` for the box with `options` equal to the Data_Set box keys, one `select` for clamps, and one `number` per conductor size for `conductors.<key>`, `devices.<key>`, `grounds.<key>`). `calculate(fields)` first parses fields into a typed input. Parse failures, missing entries, out-of-range numbers, and non-finite numbers return `{ kind: "invalid", message }`. It then reads only the Data_Set closed over by the builder. The same builder with `test/fixtures` data gives the test calculators.

Calculation rules (all numbers come from the Data_Set; the formulas hold no value):

- **Box fill.** `breakdown.conductors = Σ count[k] × allowance[k] × rules.conductors.allowancesEach`. Let `L` be the largest conductor by `rank` among conductors with count above zero. `breakdown.clamps = clamps === "present" ? rules.clamps.allowancesTotal × allowance[L] : 0` (a total, so the number of clamps is not an input). `breakdown.devices = Σ count[k] × rules.devices.allowancesEach × allowance[k]`. For grounds with total count `g` and largest ground `G` by rank: `g = 0 → 0`; otherwise `rules.grounds.allowancesUpToThreshold × allowance[G] + max(0, g − threshold) × rules.grounds.fractionPerExtra × allowance[G]`. `needed` is the sum of the four. `overall = needed > boxVolume ? "over" : "within"`. Clamps present with no conductors returns invalid (Requirement 6.10).
- **Conduit fill.** `totalArea = count × areaPerConductor`. The limit class is the one whose `fromCount ≤ count ≤ toCount` (open ended when `toCount` is absent). `allowedArea = conduitArea × limit`. `fillShare = totalArea / conduitArea`. A gap or an overlap in the classes returns invalid with a data message.
- **Motor.** `tableCurrent` is looked up by the motor, voltage, and phase keys. `minAmpacity = tableCurrent × rules.conductorFactor`. `maxBreaker = tableCurrent × rules.breakerFactor`. The smallest conductor is the entry with the lowest `rank` among entries with `ampacity ≥ minAmpacity`. `allowedBreaker` is picked from `breakerSizes` by `rules.betweenSizes` (`down`: the largest rating that does not exceed `maxBreaker`; `up`: the smallest rating that is at least `maxBreaker`). A chosen conductor is over when its `rank` is below `smallestConductorRank`. A chosen breaker is over when its rating is above `allowedBreaker`. The nameplate current is parsed and carried to the view only, never read by `calculate`'s math (Requirement 8.6): the parsed input type has no code path from `nameplate` to `numbers`, `parts`, or `candidates`.

### Step engine

The engine is a pure reducer plus pure checkers. No timer, no clock, no storage.

```ts
export type StageId = "findRule" | "lookUp" | "doMath" | "pickSize";
export const STAGE_ORDER: readonly StageId[] = ["findRule", "lookUp", "doMath", "pickSize"];
export const STAGE_NAMES: Record<StageId, string> = {
  findRule: "Find the rule", lookUp: "Look up the value", doMath: "Do the math", pickSize: "Pick the size",
};

export type StepState = {
  calcId: string; presetKey: string; method: "index" | "toc";
  stage: StageId | "done";
  accepted: Partial<Record<StageId, readonly string[]>>;  // accepted picks per stage
  within: readonly string[];                               // picks accepted so far in the open stage
  feedback: { kind: "none" | "correct" | "wrong" | "rejected"; message?: string };
};
export type StepEvent =
  | { type: "pick"; pickId: string; value: string }
  | { type: "submitNumber"; text: string }
  | { type: "setMethod"; method: "index" | "toc" }
  | { type: "leave" };

export function stepReducer(s: StepState, e: StepEvent, ctx: StepContext): StepState;
```

`StepContext` holds the calculator result for the preset's fields, the trail set, the Data_Set stage block, and the pools. Stage checks:

- **Find the rule.** Each pick is one trail step in order, preceded by the keyword. The keyword is graded in the app: `norm(pick) === norm(trail.keyword)` with `norm = trim + lower case`, the same normalization as `gradeTrail`. A later pick is graded by calling `gradeTrail({ trails: [chosenTrail] }, picks)` and accepting the pick when `stepResults[n − 1].verdict === "correct"` and all earlier results are correct. This is the approach of Midnight's `judgePick`. When the trail has no `part` step the part row is not offered and no `NONE` value is offered.
- **Look up the value.** One pick per `stages.lookUp.picks[i]`. It accepts when the picked key equals `result.usedKeys[pick.usedKeyOutput]`.
- **Do the math.** The typed text goes through `parseTypedNumber`, then `sameNumber(typed, result.numbers[stages.doMath.targetOutput], precision.decimals)`.
- **Pick the size.** One pick per `stages.pickSize.picks[i]`. It accepts when `result.candidates[pick.candidatesOutput]` has the picked key with `status === "within"`.

A wrong pick returns the same state with `feedback.kind = "wrong"`, so accepted stages stay unchanged (Requirement 13.10). A correct last pick in a stage sets `stage` to the next one. After `pickSize` is accepted the stage is `done` and the end screen opens. `leave` returns the Live state without keeping `within`.

**Number comparison** (`numberCompare.ts`):

```ts
const NUMBER_TEXT = /^\s*[+-]?(?:\d+\.?\d*|\.\d+)\s*$/;       // no exponent, no "Infinity", no ","
export function parseTypedNumber(text: string): { ok: true; value: number } | { ok: false; message: string };
export function roundTo(x: number, decimals: number): number {  // decimals is an integer from 0 to 6
  const scaled = Number((Math.abs(x) * 10 ** decimals).toPrecision(15));
  return Math.sign(x) * Math.round(scaled) / 10 ** decimals;
}
export function sameNumber(typed: number, expected: number, decimals: number): boolean {
  return roundTo(typed, decimals) === roundTo(expected, decimals);
}
```

`Number("35")`, `Number("35.0")`, and `Number("35.00")` are all `35`, so the three forms compare equal. Leading zeros and a missing decimal point are handled by `Number` as well. Empty or non-matching text returns `{ ok: false }` and the stage stays put.

**Wrong options** (`options.ts`):

```ts
export const WRONG_OPTION_CAP = 3;
export function buildOptions(correct: string, pool: readonly string[], seed: string): { values: string[]; short: boolean }
```

`pool` is built only from Data_Set entries: for Find the rule, the same-level steps and the keywords of every trail of every Data_Set plus `extraOptions` (N7); for Look up the value, the other keys of the same entry group; for Pick the size, the other candidates (over-limit ones are the wrong ones). The builder removes entries equal to `correct` (compared with `norm`) and duplicates, keeps the first `WRONG_OPTION_CAP` of a seeded deterministic order (hash of `seed`, no random read), and inserts the correct pick at a position derived from the same hash. `short` is true when the pool had no wrong option. The data test fails for any `short` pick (Requirement 13.17).

### Trail panel

`trailSets.ts` holds the one copy of the method rule:

```ts
export type TrailSet = { index?: CodeTrail; toc: CodeTrail };
export function availableMethods(ts: TrailSet): readonly ("index" | "toc")[] { return ts.index ? ["index", "toc"] : ["toc"]; }
export function defaultMethod(ts: TrailSet) { return availableMethods(ts)[0]; }   // index first when present
export const METHOD_LABELS = { index: "Index Keyword Lookup", toc: "Table of Contents Lookup" } as const;
```

The panel heading is "where this rule lives in the book". It shows the keyword first, then the steps of the selected trail in order, each with a level label and the founder's value. It shows no part row when the trail has none. `MethodSelector` is a copy of Midnight's radio group with arrow-key wrap. When only Table of Contents Lookup exists it is shown selected and alone. A Draft calculator in development or test shows the text "Unconfirmed trail". The hint and citation from the Data_Set are shown under the trail.

The `trails(input)` function of each plug-in returns `[ts.index, ts.toc].filter(Boolean)` (or the `variants` entry, N6). It reads nothing from table values (Requirement 9.1).

### Diagram view models

`diagramModel.ts` turns a `CalcResult` into a drawing-ready model, so the red rule and the text are testable without a DOM.

```ts
export type PartVM = { id: string; label: string; state: "within" | "over" | "idle"; stateText: string; marker: "check" | "hatch" | "none" };
export type DiagramVM = {
  kind: "box" | "conduit" | "motor";
  parts: PartVM[];                  // box and conduit: one; motor: motor, conductors, breaker (motor block is always idle)
  fillShare?: number;               // 0..1, capped for display
  overflowText?: string;            // shown outside the outline when over
  title: string; description: string;    // accessible name and long description
};
export function toDiagramVM(result: CalcOk, view: ViewContext): DiagramVM;
export function fillShareOf(needed: number, capacity: number): number; // min(1, max(0, needed/capacity)); capacity <= 0 returns 1
```

A part is `over` exactly when its `PartResult.status === "over"`. The nameplate current is not in `ViewContext` for the diagram. It is passed only to `NameplatePanel` (Requirement 11.9). `description` contains the calculator name, the key numbers, and each part's `stateText`.

Components: `BoxDiagram` (box outline, a fill rectangle sized by `fillShare`, four labeled bands for the categories, an outside overflow tab), `ConduitDiagram` (circle for the conduit, one small circle per conductor placed by a deterministic packing loop, a dashed ring at the fill limit), `MotorDiagram` (three blocks joined by arrows; the conductors and breaker blocks each carry their own label "sized from table current" and their own state). All are inline SVG with `role="img"`, `<title>`, `<desc>`, and `aria-hidden` on decorative shapes. A shared `Hatch` pattern is the non-color marker (see "Theme proposal").

### Live announcements

`announce.ts` is a pure rule:

```ts
export function announcement(prev: PartState[] | null, next: PartState[]): string | null
```

It returns `null` for the first render and for any change that leaves every part's `within`/`over` state the same. When a state changes it returns one sentence, for example "Box fill is now over the limit." Step verdicts use the same `AnnouncerContext` with "Correct." or "That pick is wrong. Try again." The single polite live region is rendered by `Shell` on first mount (Requirement 17.8).

### Theme, switcher, footer, Sentinel link, layout

- `theme.css` is the only file with color values (Tailwind `@theme`). Tokens are in "Theme proposal".
- `config.ts` reads `import.meta.env.VITE_MIDNIGHT_CODE_HUNT_URL` once and passes it to `parseSwitcherUrl` (a copy of Midnight's, unchanged in logic). The switcher link text is "Midnight Code Hunt" (`FIXED.switcherLinkText`).
- `Footer` renders `FOOTER_DISCLAIMER` from `copy/strings.ts`, word for word, including `\u00AE`.
- The Sentinel link (`https://sentinellearning.com`) sits in the result card of the Live screen, above the Trail panel, so it shows without scrolling past the result at 320 px. It also shows on the end screen.
- Layout copies `layout.ts` (`min-h-[44px] min-w-[44px]`, `gap-2`). The live screen is a single column at 320 px and becomes two columns (inputs on the left, diagram and result on the right) from `md:`. `index.html` has `<meta name="viewport" content="width=device-width, initial-scale=1">` with no zoom lock.
- Motion: `index.css` copies the `prefers-reduced-motion` block. Decorative motifs never animate by default beyond a slow CSS float that the block turns off.

### Static checks and root verify

- `scripts/check-static.mjs` and `check-bundle.mjs` are copied unchanged. `check-static` already covers Requirement 1.9 and 1.10 (network words, deep Core imports including the `test-utils` subpath, test or fixture imports, and `fast-check` imports from non-test files).
- `package.json` scripts match Midnight: `dev`, `build`, `typecheck`, `check:static`, `check:bundle`, `test` (`vitest --run`), and `verify` = `typecheck && check:static && test && build && check:bundle`.
- Root `package.json`: add `"dead-circuit-check"` to `workspaces`. `verify` stays `npm run verify --workspaces --if-present`.
- `scripts/rootVerify.test.ts` is copied. The first test asserts the workspace list contains `dead-circuit-check`.

## Components and Interfaces

| Module | Responsibility | Key exports |
|--------|----------------|-------------|
| `logic/calc/*` | Builders, parse, calculate, trails, invariants | `buildBoxFill`, `buildConduitFill`, `buildMotor` |
| `logic/registry.ts` | Registry creation, erasing cast, narrowing read | `createCalcRegistry`, `eraseCalc`, `listCalculators` |
| `logic/filterCalculators.ts` | Build mode, draft predicate, filter | `getBuildMode`, `isDraft`, `filterCalculators` |
| `logic/numberCompare.ts` | Typed number parse and rounding compare | `parseTypedNumber`, `roundTo`, `sameNumber` |
| `logic/options.ts` | Pools and deterministic option lists | `buildPools`, `buildOptions`, `WRONG_OPTION_CAP` |
| `logic/stageEngine.ts` | Stage reducer and checkers | `stepReducer`, `STAGE_ORDER`, `checkPick` |
| `logic/diagramModel.ts` | View models and fill share | `toDiagramVM`, `fillShareOf` |
| `logic/announce.ts` | State-change message | `announcement` |
| `logic/trailSets.ts` | Method availability, grading input | `availableMethods`, `defaultMethod`, `gradingInput` |
| `data/validateDataSet.ts` | Data test validator (tests import it; no production code does) | `validateDataSet` returning `DataIssue[]` |
| `ui/*` | Rendering only | `Shell`, `LiveCalculator`, `StepByStep`, `ModeControl`, `TrailPanel`, `NameplatePanel`, diagrams |

Modes: `ModeControl` is a radio group with "Live calculator" first and "Work it step by step" second, arrow-key wrap, and a check mark as the non-color selected state. Choosing Step by step with no active preset shows "Choose a preset to start." and starts no stage.

Presets: three buttons per calculator from `dataSet.presets`. The active one shows a check mark and clears when any input changes. Preset keys are checked against the Data_Set by the data test; a preset that points to a missing entry renders no button.

## Data Models

All data types are in `src/data/types.ts`. The production files `boxFill.data.ts`, `conduitFill.data.ts`, and `motor.data.ts` ship with the structure and empty maps. The founder fills them. **Every example below is fictional.** Fixture names and numbers are made up and match no NEC value. The same examples live in `test/fixtures/` (each file starts with "FICTIONAL FIXTURES. Not real NEC content.") and no production file imports them.

### Common types

```ts
import type { CodeTrail, TableValue } from "@sentinel/skeleton-core";
import { makeTableValue } from "@sentinel/skeleton-core";

/** Same shape as TableValue, for non-numeric rule choices. App-owned (makeTableValue is numeric only). */
export type Checked<T> = { readonly value: T; readonly source: string; readonly nfpa_checked: boolean };
export function makeChecked<T>(value: T, source: string, nfpa_checked = false): Checked<T>; // throws on empty source

export type Key = string;                 // 1-80 chars, [a-z0-9-], unique within its map

export type Labeled = { readonly label: string };          // text the user sees, 1-80 chars

export type TrailSet = { readonly index?: CodeTrail; readonly toc: CodeTrail };

export type Precision = {
  readonly decimals: number;              // integer 0..6; both sides rounded to this before comparing
  readonly words: string;                 // plain words shown at the Do the math Stage
};

export type NameEntry = {                 // N10: optional secondary line in the Trail panel
  readonly key: string;                   // `${level}:${lowercased trail value}`
  readonly shortDescription: string;      // 1-80 chars [a-z0-9 ,-]
  readonly printed?: string;              // word for word, only when checked is true
  readonly checked: boolean;
};

export type FieldRange = { readonly min: number; readonly max: number };

export type StageBlock = {                // O1: data-driven targets for the step-by-step stages
  readonly lookUp: readonly { id: string; prompt: string; group: string; usedKeyOutput: string }[];
  readonly doMath: { targetOutput: string; targetLabel: string; precision: Precision };
  readonly pickSize: readonly { id: string; prompt: string; candidatesOutput: string }[];
};

export type PresetCommon = {
  readonly label: string;                 // exact text, see Requirement 12.1
  readonly why?: Partial<Record<"findRule" | "lookUp" | "doMath" | "pickSize", string>>; // one sentence each
};

export type DataSetCommon = {
  readonly calcId: string;                // plug-in id, 1-100 chars
  readonly calcLabel: string;             // 1-120 chars
  readonly founder_checked: boolean;      // trail, hint, copy confirmed by the founder
  readonly trails: TrailSet;
  readonly variants?: { readonly byInput: string; readonly sets: Readonly<Record<Key, TrailSet>> }; // N6
  readonly hint: string;                  // 1-500 chars, paraphrased, no NEC text
  readonly citation: string;              // names article, section, or table
  readonly names: readonly NameEntry[];   // N10
  readonly ranges: Readonly<Record<string, FieldRange>>;       // by input name; N2
  readonly fieldUnits?: Readonly<Record<string, string>>;      // by input name, e.g. "fixture units"
  readonly stages: StageBlock;
  readonly extraOptions?: Readonly<Record<string, readonly string[]>>; // N7; key is a trail level or "keyword"
};
```

### Box fill data (`boxFill.data.ts`)

```ts
export type BoxEntry   = Labeled & { readonly volume: TableValue };                       // 4 rule shapes below
export type ConductorSizeEntry = Labeled & {
  readonly allowance: TableValue;        // volume allowance at this conductor size
  readonly rank: TableValue;             // order from smallest to largest; value is the rank number (O4)
};

export type BoxFillRules = {
  /** Shape 1: each conductor adds allowancesEach allowances, at its own size. */
  readonly conductors: { readonly allowancesEach: TableValue; readonly citation: string };
  /** Shape 2: when internal clamps are present, one total of allowancesTotal allowances, at the largest conductor size. */
  readonly clamps:     { readonly allowancesTotal: TableValue; readonly citation: string };
  /** Shape 3: each device adds allowancesEach allowances at the largest conductor connected to that device. */
  readonly devices:    { readonly allowancesEach: TableValue; readonly citation: string };
  /** Shape 4: grounds up to thresholdCount share allowancesUpToThreshold allowances at the largest ground size;
   *  each ground beyond the count adds fractionPerExtra of an allowance at that size. */
  readonly grounds: {
    readonly thresholdCount: TableValue;
    readonly allowancesUpToThreshold: TableValue;
    readonly fractionPerExtra: TableValue;
    readonly citation: string;
  };
};

export type BoxFillPreset = PresetCommon & {
  readonly box: Key;                                     // key into boxes
  readonly clamps: "none" | "present";
  readonly conductors: Readonly<Record<Key, number>>;    // by conductor size key: how many
  readonly devices:    Readonly<Record<Key, number>>;    // by conductor size key: devices whose largest connected conductor is that size
  readonly grounds:    Readonly<Record<Key, number>>;    // by conductor size key: how many grounds
};

export type BoxFillDataSet = DataSetCommon & {
  readonly boxes: Readonly<Record<Key, BoxEntry>>;
  readonly conductorSizes: Readonly<Record<Key, ConductorSizeEntry>>;
  readonly rules?: BoxFillRules;                         // absent in the shipped file until supplied
  readonly presets: Readonly<Record<Key, BoxFillPreset>>;
};
```

**Fictional example (do not copy into production):**

```ts
// FICTIONAL. Made-up names, made-up numbers, made-up sources.
export const fictionalBoxFill: BoxFillDataSet = {
  calcId: "fixture-box-fill",
  calcLabel: "Fixture box fill",
  founder_checked: false,
  trails: {
    index: {                                            // Index Keyword Lookup route (optional)
      keyword: "fixture gizmo fill",
      legs: [[{ level: "index", value: "Fixture index: gizmo, fill" },
              { level: "section", value: "Fixture Section F.1" }]],
    },
    toc: {                                              // Table of Contents Lookup route (required)
      keyword: "fixture gizmo fill",
      legs: [[{ level: "chapter", value: "Fixture Chapter 1" },   // digit 1-9 required by the validator
              { level: "article", value: "Fixture Article F" },
              { level: "part",    value: "Fixture Part F.I" },   // leave out when the Article has no Parts
              { level: "section", value: "Fixture Section F.1" }]],
    },
  },
  hint: "Fixture hint: count each kind of item on its own, then compare to the box.",
  citation: "Fixture Section F.1",
  names: [{ key: "article:fixture article f", shortDescription: "made-up gizmo boxes", checked: false }],
  ranges: { "conductors.fixture-size-1": { min: 0, max: 20 } },
  fieldUnits: { "conductors.fixture-size-1": "wires" },
  stages: {
    lookUp:   [{ id: "box",  prompt: "Pick the box volume.", group: "boxes", usedKeyOutput: "box" }],
    doMath:   { targetOutput: "needed", targetLabel: "Volume the contents need",
                precision: { decimals: 1, words: "Round to one decimal place." } },
    pickSize: [{ id: "box", prompt: "Pick a box that fits.", candidatesOutput: "box" }],
  },
  boxes: {
    "fixture-box-a": { label: "Fixture box A", volume: makeTableValue(111.1, "Fixture Table F-1 (fictional)") },
    "fixture-box-b": { label: "Fixture box B", volume: makeTableValue(222.2, "Fixture Table F-1 (fictional)") },
  },
  conductorSizes: {
    "fixture-size-1": { label: "Fixture size 1",
      allowance: makeTableValue(1.5, "Fixture Table F-2 (fictional)"),
      rank:      makeTableValue(1,   "Fixture Table F-2 order (fictional)") },
    "fixture-size-2": { label: "Fixture size 2",
      allowance: makeTableValue(2.5, "Fixture Table F-2 (fictional)"),
      rank:      makeTableValue(2,   "Fixture Table F-2 order (fictional)") },
  },
  rules: {
    conductors: { allowancesEach: makeTableValue(1,   "Fixture Section F.1(a) (fictional)"), citation: "Fixture Section F.1(a)" },
    clamps:     { allowancesTotal: makeTableValue(1,  "Fixture Section F.1(b) (fictional)"), citation: "Fixture Section F.1(b)" },
    devices:    { allowancesEach: makeTableValue(2,   "Fixture Section F.1(c) (fictional)"), citation: "Fixture Section F.1(c)" },
    grounds: {
      thresholdCount:          makeTableValue(4,    "Fixture Section F.1(d) (fictional)"),
      allowancesUpToThreshold: makeTableValue(1,    "Fixture Section F.1(d) (fictional)"),
      fractionPerExtra:        makeTableValue(0.25, "Fixture Section F.1(d) (fictional)"),
      citation: "Fixture Section F.1(d)",
    },
  },
  presets: {
    "fixture-preset": {
      label: "Fixture preset",                          // shipped label is "4-inch square box"
      box: "fixture-box-a", clamps: "present",
      conductors: { "fixture-size-1": 3, "fixture-size-2": 1 },
      devices:    { "fixture-size-1": 1 },
      grounds:    { "fixture-size-1": 2 },
      why: { findRule: "Fixture reason: this rule counts everything in the box." },
    },
  },
};
```

The numbers above (for example an allowance of `1` or a threshold of `4`) are fixture numbers chosen to be easy to follow. They are not rule values.

### Conduit fill data (`conduitFill.data.ts`)

```ts
export type ConduitEntry = Labeled & {
  readonly conduitType: string;        // e.g. fixture type name; used to group the trade sizes
  readonly tradeSize: string;
  readonly area: TableValue;           // internal area
};
export type ConduitConductorEntry = Labeled & { readonly area: TableValue };   // area per conductor (size and insulation in the label)
export type FillLimitClass = Labeled & {
  readonly fromCount: TableValue;      // first conductor count this class covers (may be 0)
  readonly toCount?: TableValue;       // last count; absent means no upper end
  readonly limit: TableValue;          // share of the conduit area allowed, 0..1 (source names the section)
};
export type ConduitPreset = PresetCommon & {
  readonly conduit: Key; readonly conductor: Key; readonly count: number;
};
export type ConduitFillDataSet = DataSetCommon & {
  readonly conduits: Readonly<Record<Key, ConduitEntry>>;
  readonly conductors: Readonly<Record<Key, ConduitConductorEntry>>;
  readonly fillLimits: Readonly<Record<Key, FillLimitClass>>;
  readonly presets: Readonly<Record<Key, ConduitPreset>>;
};
```

**Fictional example (additions only; common fields as in the box example):**

```ts
conduits: {
  "fixture-conduit-a": { label: "Fixture conduit A", conduitType: "fixture pipe", tradeSize: "fixture size A",
                         area: makeTableValue(333.3, "Fixture Table F-3 (fictional)") },
},
conductors: {
  "fixture-wire-1": { label: "Fixture wire 1, fixture insulation",
                      area: makeTableValue(4.4, "Fixture Table F-4 (fictional)") },
},
fillLimits: {
  "fixture-limit-small": { label: "Few wires", fromCount: makeTableValue(0, "Fixture Section F.2 (fictional)"),
                           toCount: makeTableValue(2, "Fixture Section F.2 (fictional)"),
                           limit: makeTableValue(0.5, "Fixture Section F.2 (fictional)") },
  "fixture-limit-many":  { label: "More wires", fromCount: makeTableValue(3, "Fixture Section F.2 (fictional)"),
                           limit: makeTableValue(0.4, "Fixture Section F.2 (fictional)") },
},
presets: { "fixture-preset": { label: "Fixture preset", conduit: "fixture-conduit-a", conductor: "fixture-wire-1", count: 3 } },
```

The fixture fractions are fictional. The shipped preset label is "#12 in 1/2-inch EMT".

### Motor data (`motor.data.ts`)

```ts
export type MotorChoice = Labeled;                       // motor rating, voltage, or phase choice (label only)
export type TableCurrentRow = {
  readonly motor: Key; readonly voltage: Key; readonly phase: Key;
  readonly current: TableValue;                          // table current, source names the table
};
export type MotorConductorEntry = Labeled & {
  readonly ampacity: TableValue;                         // source names table and temperature column
  readonly rank: TableValue;                             // order smallest to largest (O4)
};
export type BreakerSizeEntry = Labeled & { readonly rating: TableValue };
export type MotorRules = {
  readonly conductorFactor: TableValue;                  // times table current = minimum conductor ampacity
  readonly breakerFactor: TableValue;                    // times table current = maximum breaker rating
  readonly breakerType: string;                          // plain label of the breaker type the factor applies to
  readonly betweenSizes: Checked<"down" | "up">;         // N5: how a computed rating maps to a standard size
};
export type StandingNote = {
  readonly text: string;                                 // founder-written, paraphrased, one or two short sentences
  readonly citations: readonly string[];                 // each names an article, section, or table
};
export type MotorPreset = PresetCommon & {
  readonly motor: Key; readonly voltage: Key; readonly phase: Key;
  readonly sampleNameplate?: number;                     // shown beside table current, never used in math
  readonly chosenConductor?: Key; readonly chosenBreaker?: Key;
};
export type MotorDataSet = DataSetCommon & {
  readonly motors: Readonly<Record<Key, MotorChoice>>;
  readonly voltages: Readonly<Record<Key, MotorChoice>>;
  readonly phases: Readonly<Record<Key, MotorChoice>>;
  readonly tableCurrents: readonly TableCurrentRow[];
  readonly conductors: Readonly<Record<Key, MotorConductorEntry>>;
  readonly breakerSizes: Readonly<Record<Key, BreakerSizeEntry>>;
  readonly rules?: MotorRules;
  readonly standingNote?: StandingNote;
  readonly presets: Readonly<Record<Key, MotorPreset>>;
};
```

**Fictional example (additions only):**

```ts
motors:   { "fixture-motor-a": { label: "Fixture motor A" } },
voltages: { "fixture-volt-a":  { label: "Fixture voltage A" } },
phases:   { "fixture-phase-a": { label: "Fixture phase A" } },
tableCurrents: [
  { motor: "fixture-motor-a", voltage: "fixture-volt-a", phase: "fixture-phase-a",
    current: makeTableValue(55.5, "Fixture Table F-5 (fictional)") },
],
conductors: {
  "fixture-cond-1": { label: "Fixture conductor 1", ampacity: makeTableValue(66, "Fixture Table F-6, fixture column (fictional)"),
                      rank: makeTableValue(1, "Fixture Table F-6 order (fictional)") },
  "fixture-cond-2": { label: "Fixture conductor 2", ampacity: makeTableValue(99, "Fixture Table F-6, fixture column (fictional)"),
                      rank: makeTableValue(2, "Fixture Table F-6 order (fictional)") },
},
breakerSizes: {
  "fixture-brk-1": { label: "Fixture breaker 1", rating: makeTableValue(70,  "Fixture Table F-7 (fictional)") },
  "fixture-brk-2": { label: "Fixture breaker 2", rating: makeTableValue(100, "Fixture Table F-7 (fictional)") },
},
rules: {
  conductorFactor: makeTableValue(1.5, "Fixture Section F.3(a) (fictional)"),
  breakerFactor:   makeTableValue(2,   "Fixture Section F.3(b) (fictional)"),
  breakerType:     "fixture breaker type",
  betweenSizes:    makeChecked<"down" | "up">("down", "Fixture Section F.3(c) (fictional)"),
},
standingNote: {
  text: "Fixture note: table current sizes the wire and breaker. Nameplate current is for overload protection.",
  citations: ["Fixture Section F.3(d)"],
},
presets: { "fixture-preset": { label: "Fixture preset", motor: "fixture-motor-a", voltage: "fixture-volt-a", phase: "fixture-phase-a",
                               sampleNameplate: 77.7, chosenConductor: "fixture-cond-1", chosenBreaker: "fixture-brk-2" } },
```

The shipped preset label is "5 HP motor".

### Rules about every data file

- Every `TableValue` is built with `makeTableValue(value, source, false)`. Every rule-sourced number uses the same function with a `source` naming the section. Every non-numeric rule choice uses `makeChecked`. A value is trusted only after the founder changes `nfpa_checked` to `true`.
- A calculator is Draft until `founder_checked` is `true`, at least one checked item exists, and every `TableValue` and `Checked<T>` has `nfpa_checked === true`.
- Preset fields refer to Data_Set entries by key only. A preset holds counts, which are inputs, not NEC values.
- The shipped files hold empty maps and `rules` absent. A calculator whose rules or entries are missing returns `{ kind: "invalid", message: "Waiting for founder data." }` and is Draft.
- Fixtures live in `test/fixtures/` only. `brokenData.ts` holds copies of the fictional data with one defect each (empty source, `NaN` value, dangling preset key, duplicate key, class gap) for the data test.

### Where wrong options come from

| Stage | Pool (only from Data_Sets) | Correct pick |
|-------|----------------------------|--------------|
| Find the rule, keyword | Keywords of every trail of every Data_Set, plus `extraOptions.keyword` | `trail.keyword` |
| Find the rule, each step | Values at the same level in every trail of every Data_Set, plus `extraOptions[level]` | The trail step |
| Look up the value | Other keys of the entry group named by `lookUp[i].group` (for example the other boxes) | `result.usedKeys[usedKeyOutput]` |
| Do the math | No options. The user types a number. | `numbers[targetOutput]` at the Data_Set precision |
| Pick the size | Other `candidates[candidatesOutput]` entries | Any candidate with `status === "within"` |

## Theme proposal (Q9, a proposal for the founder)

**This is a proposal.** The founder decides the final values. Required: background `oklch(0.985 0.003 260)` and primary `oklch(0.58 0.19 50)` stay exactly as in `product.md`. The Red_Token is new and differs from the orange primary by hue and by a non-color marker.

Contrast ratios below were computed from the OKLCH values converted to sRGB and clamped to the gamut, using the WCAG relative-luminance formula. They are close estimates. The app's `contrast.test.ts` (copied from Midnight, using `test/support/contrast.ts`) recomputes them and is the authority.

| Token | Value | Hex (approx.) | On background | On surface `oklch(0.955 0.006 260)` | Use |
|-------|-------|---------------|---------------|-------------------------------------|-----|
| `--color-paper` (background) | `oklch(0.985 0.003 260)` | `#f9fafc` | n/a | 1.09:1 | Page |
| `--color-surface` | `oklch(0.955 0.006 260)` | `#eef0f4` | 1.09:1 | n/a | Cards |
| `--color-ink` | `oklch(0.22 0.03 290)` | `#1a1828` | 16.7:1 | 15.3:1 | Body text |
| `--color-muted` | `oklch(0.45 0.02 280)` | `#535461` | 7.2:1 | 6.6:1 | Secondary text |
| `--color-primary` | `oklch(0.58 0.19 50)` | `#cd4b00` (slightly outside sRGB, clamped) | 4.4:1 | 4.0:1 | Buttons, borders, large text, focus ring (needs 3:1) |
| `--color-primary-strong` | `oklch(0.50 0.17 50)` | `#aa3900` | 6.1:1 | 5.6:1 | Small link text (needs 4.5:1) |
| `--color-on-primary` | `oklch(1 0 0)` | `#ffffff` | n/a | n/a | Label on a primary button: about 4.6:1 |
| `--color-over` (**Red_Token**) | `oklch(0.46 0.18 12)` | `#a4083c` (in gamut) | 7.5:1 | 6.9:1 | Over-limit shapes and text |
| `--color-over-tint` | `oklch(0.96 0.03 10)` | `#ffeaed` | n/a | n/a | Over-limit fill behind text; ink on it is about 15:1, over-limit text on it about 6.6:1 |
| `--color-ok` | `oklch(0.45 0.12 150)` | `#09672e` | 6.7:1 | 6.2:1 | Within-limit text and check mark |
| `--color-motif` | `oklch(0.42 0.10 300)` | `#563e7b` | 8.4:1 | 7.7:1 | Halloween line art |

**Why the Red_Token stays distinct from the primary.** Hue is 12 against 50, a gap of 38 degrees, and the red is a cooler crimson against a warm orange. Its lightness is lower (0.46 against 0.58) and it is fully inside sRGB. A hue gap alone is not enough for people with red-orange color confusion, and the luminance gap is small (about 1.7:1 between the two colors), so the design never relies on color. The rule below is mandatory, not decorative.

**Non-color markers (Requirement 11.10).** An over-limit shape has all three of these:

1. A heavier outline (4 px against 2 px) with a dash pattern (`stroke-dasharray: 8 4`).
2. A diagonal hatch fill from an SVG `<pattern>` in `--color-over`, over `--color-over-tint`.
3. A triangle icon with an exclamation mark, placed beside the Status_Label, and the words "Over the limit".

A within-limit shape has a solid thin outline, no hatch, a check icon, and the words "Within the limit".

**Mock (ASCII, not to scale):**

```
 WITHIN THE LIMIT                         OVER THE LIMIT
 ┌──────────────────────┐                 ╔══════════════════════╗  <- heavy dashed outline
 │ ░░░░░░░░             │                 ║ ////////////////////// ║  <- diagonal hatch
 │ ░ contents ░         │   (check)       ║ ///// contents //////  ║   (triangle !)
 │ ░░░░░░░░             │                 ║ ////////////////////// ║
 └──────────────────────┘                 ╚══════════════════════╝
   ✓ Within the limit  62%                  ⚠ Over the limit  +14 over, shown outside the box
 stroke: --color-ok, 2 px, solid           stroke: --color-over, 4 px, dashed 8 4
```

**Hatch pattern snippet (SVG, proposal):**

```svg
<svg role="img" aria-labelledby="t d" viewBox="0 0 120 80">
  <title id="t">Box fill, over the limit</title>
  <desc id="d">Contents need more room than the box holds. Over the limit.</desc>
  <defs>
    <pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="8" height="8" fill="oklch(0.96 0.03 10)"/>
      <line x1="0" y1="0" x2="0" y2="8" stroke="oklch(0.46 0.18 12)" stroke-width="2.5"/>
    </pattern>
  </defs>
  <rect x="6" y="6" width="108" height="68" fill="url(#hatch)"
        stroke="oklch(0.46 0.18 12)" stroke-width="4" stroke-dasharray="8 4"/>
</svg>
```

**Halloween motifs on the light theme (proposal).** Dark-on-light line art in `--color-motif`, at least 3:1 against the page (about 8.4:1), drawn as inline SVG with `aria-hidden="true"`, `pointer-events: none`, and a negative z-index so they sit behind content. They sit in reserved corner and header gutters, never behind body text, so text contrast is never lowered (Requirement 16.9). Set:

- `Pumpkin` (jack-o'-lantern, filled with a light tint of the primary `oklch(0.93 0.06 70)` and outlined in `--color-motif`) replaces Midnight's `Moon`, top right.
- `Bat` and `Cobweb` are the Midnight shapes redrawn with `--color-motif` strokes.
- A thin row of small bats or a cobweb strip may run along the footer top edge. No animation. A slow wing flap on the bat is allowed only under `prefers-reduced-motion: no-preference`.

The Red_Token is never used by a motif, so red on screen always means "over the limit".

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Reflection done before writing: the box invariants in 6.11 and 6.13 are folded into Properties 3 and 4. Determinism for the three calculators (6.12, 7.6, 8.9) is Property 1. The motor conductor and breaker independence (8.11) stays apart from the nameplate property (Properties 8 and 7) because they fail for different reasons. Diagram red state and per-part red are one property (15), and nameplate independence is covered by Property 7. UI-only criteria (layout, focus, tap size, motion, footer text, reading level, content scan) are example tests, not properties, and are in the Testing Strategy. All generators use fixtures from `test/fixtures/`.

### Property 1: Calculators are deterministic

*For any* of the three calculators and any valid fields, two calls to `calculate` with deeply equal fields return deeply equal results.

**Validates: Requirements 3.7, 6.12, 7.6, 8.9**

### Property 2: Invalid input returns an invalid result and never throws

*For any* of the three calculators and any fields that are missing, non-finite, outside the Data_Set range, or name an entry the Data_Set lacks (including clamps present with no conductors), `calculate` returns `kind: "invalid"` with a non-empty message and does not throw.

**Validates: Requirements 3.9, 6.10, 8.10, 15.5**

### Property 3: Box category amounts match a reference model

*For any* valid box fill fields, `breakdown.conductors` equals the sum over sizes of count × allowance × the conductor rule; `breakdown.clamps` is zero without clamps and otherwise equals the clamp rule times the allowance of the largest conductor, whatever the count of clamps; `breakdown.devices` equals the sum over sizes of device count × the device rule × allowance; `breakdown.grounds` is zero for no grounds, flat at the threshold amount up to the threshold count, and rises by the fraction times the largest ground allowance for each ground beyond it; and `needed` equals the sum of the four.

**Validates: Requirements 6.3, 6.4, 6.5, 6.6, 6.7, 6.11, 6.13**

### Property 4: Box status, monotonic need, and order insensitivity

*For any* valid box fill fields, `overall` is `over` if and only if `needed > boxVolume`; raising any count by one does not lower `needed`; with all counts zero and no clamps `needed` is zero; and reordering the entries of the count maps leaves the result unchanged.

**Validates: Requirements 6.7, 6.8, 6.9, 6.11**

### Property 5: Conduit fill totals and status

*For any* valid conduit fields, `totalArea` equals count × area per conductor; `allowedArea` equals conduit area × the limit of the one class covering the count; `fillShare` equals `totalArea / conduitArea`; `overall` is `over` if and only if `totalArea > allowedArea`; `totalArea` is zero when count is zero and does not fall when count rises by one; and once `over`, a higher count with the other fields unchanged is still `over`.

**Validates: Requirements 7.2, 7.3, 7.4, 7.5**

### Property 6: Motor outputs come from table current and the Data_Set

*For any* valid motor fields, `tableCurrent` equals the Data_Set row for the motor, voltage, and phase; `minAmpacity` equals table current × the conductor factor; `maxBreaker` equals table current × the breaker factor; the smallest conductor is the lowest-rank entry with ampacity at least `minAmpacity`; the allowed breaker is a member of the standard size list and follows the `betweenSizes` choice; and `kind: "ok"` results contain no field computed from the nameplate current.

**Validates: Requirements 8.2, 8.3, 8.6, 8.8**

### Property 7: Nameplate current changes nothing but the nameplate panel

*For any* valid motor fields and any two nameplate values (including none), the `CalcResult` and the `DiagramVM` for the two inputs are deeply equal, and the nameplate panel is shown if and only if a nameplate value is entered.

**Validates: Requirements 8.6, 8.7, 8.8, 11.8, 11.9**

### Property 8: Motor conductor and breaker statuses are independent

*For any* valid motor fields, the conductor status is `over` if and only if the chosen conductor's rank is below the smallest passing rank, the breaker status is `over` if and only if the chosen rating exceeds the allowed breaker, changing only the chosen breaker leaves the conductor status unchanged, and changing only the chosen conductor leaves the breaker status unchanged.

**Validates: Requirements 8.4, 8.5, 8.11**

### Property 9: Every trail validates and grades itself correct

*For any* calculator and any valid fields, every trail returned by `trails(input)` passes `validateCodeTrail` with `ok: true`, and picks built from each trail's own steps make `gradeTrail` return `matched: true` for the DrillDef holding that trail.

**Validates: Requirements 9.1, 9.2, 9.4**

### Property 10: Trail method availability and rows

*For any* `TrailSet`, `availableMethods` is `["index", "toc"]` if the set has an Index route and `["toc"]` otherwise; the default is the first element; and the trail-panel row model lists the keyword first, then exactly the steps of the selected trail in order, with a part row if and only if the trail has a part step.

**Validates: Requirements 9.5, 9.6, 9.8, 9.9**

### Property 11: Draft predicate

*For any* Data_Set, `isDraft` is false if and only if `founder_checked === true`, at least one checked item exists, and every `TableValue` and `Checked<T>` has `nfpa_checked === true`; flipping any one of these makes it true.

**Validates: Requirements 5.2, 5.11**

### Property 12: Production filter

*For any* list of calculator entries, the production result is a subsequence of the input in input order with no Draft entry, contains every non-Draft entry, does not change the input, and applying the filter to its own result returns the same result.

**Validates: Requirements 5.1, 5.3, 5.6, 5.9**

### Property 13: Development and test filter

*For any* list of calculator entries and a mode of development or test, the result has the input's length and order, and each `draft` flag equals `isDraft` of that entry's Data_Set.

**Validates: Requirements 5.4, 5.10**

### Property 14: Data validator reports every injected defect

*For any* valid fixture Data_Set and any single injected defect (empty `source`, non-finite value, missing `nfpa_checked`, duplicate key, preset pointing to a missing key, fill-limit class gap or overlap, a pick with no wrong option, a trail that fails `validateCodeTrail`), `validateDataSet` returns at least one issue naming the Data_Set and the offending entry, and for the unmodified fixture returns none.

**Validates: Requirements 4.7, 4.8, 4.9, 9.3, 12.4, 13.17**

### Property 15: Diagram red state follows the status, per part

*For any* valid `CalcResult`, the `DiagramVM` part is `over` if and only if the matching `PartResult.status` is `over`; for motor, the conductors part and the breaker part are `over` independently; an `over` part has the hatch marker and text containing "over", and a `within` part has the check marker and text containing "within".

**Validates: Requirements 11.4, 11.5, 11.6, 11.7, 11.10, 11.15**

### Property 16: Fill share is capped and proportional

*For any* non-negative `needed` and positive `capacity`, `fillShareOf(needed, capacity)` lies in 0 to 1, equals `needed / capacity` when that is at most 1, and is 1 otherwise.

**Validates: Requirements 11.1**

### Property 17: Diagram description names the key numbers and every state

*For any* valid `CalcResult`, `DiagramVM.description` contains the calculator label, the formatted key numbers of that calculator, and the `stateText` of every part, and `title` is non-empty.

**Validates: Requirements 11.12**

### Property 18: Announcements only on a state change

*For any* previous part states and next part states, `announcement` returns `null` when the previous list is `null` or every part's `within`/`over` state is equal, and returns a non-empty sentence naming the changed part otherwise.

**Validates: Requirements 11.13**

### Property 19: Typed number forms compare equal

*For any* finite number and any text form of it that differs only by leading zeros, trailing decimal zeros, or a missing decimal point, `parseTypedNumber` succeeds and `sameNumber` against the original returns true at any precision from 0 to 6 decimals; and `sameNumber` is false when the values differ after rounding.

**Validates: Requirements 13.5, 13.6, 13.20**

### Property 20: Bad number text is rejected without throwing

*For any* string that is empty, whitespace, non-numeric, or non-finite text (for example "NaN", "Infinity", "1e5", "1,5"), `parseTypedNumber` returns `ok: false` with a message, never throws, and the reducer keeps the stage unchanged.

**Validates: Requirements 13.8**

### Property 21: Stage checker accepts the calculator's answers and nothing else

*For any* fixture preset and stage, picks built from the calculator's own `calculate` result and trails (the used key, the target number at the Data_Set precision, each within-limit candidate, each trail step) are accepted, and a pick that equals none of them (a different key, an over-limit candidate, a number that differs after rounding, a wrong trail step) is rejected.

**Validates: Requirements 13.3, 13.4, 13.5, 13.9, 13.19**

### Property 22: Reducer keeps state on a wrong pick and advances on a correct one

*For any* step state and any wrong pick, the new state has the same `stage`, the same `accepted`, and `feedback.kind === "wrong"`; for any correct final pick of a stage, `stage` becomes the next stage in `STAGE_ORDER` (or `done` after the last), and earlier accepted picks are unchanged.

**Validates: Requirements 13.2, 13.10, 13.11**

### Property 23: Wrong options come from the Data_Sets and differ from the correct pick

*For any* fixture preset, stage, and pick, every wrong option in `buildOptions` is a member of the pool built from the Data_Sets (and `extraOptions`), differs from the correct pick after `norm`, appears once, and there are at most `WRONG_OPTION_CAP` of them; the correct pick is present exactly once.

**Validates: Requirements 13.16, 13.22**

### Property 24: Stage checking and option building are deterministic

*For any* arguments, calling `checkPick` or `buildOptions` twice with the same arguments returns deeply equal results.

**Validates: Requirements 13.21**

### Property 25: Switcher URL parsing

*For any* string, `parseSwitcherUrl` returns the string unchanged if it is 1 to 2048 characters and starts with `https://`, `http://`, or `/`, and returns `null` for every other string and every non-string.

**Validates: Requirements 18.2, 18.3**

### Property 26: Field parsing round trip

*For any* valid typed input of each calculator, `parseFields(toFields(input))` equals the input, and every preset key reference in a fixture resolves to the typed input its fields describe.

**Validates: Requirements 6.1, 7.1, 8.1, 12.1, 12.6**

### Property 27: Static check flags exactly the forbidden patterns

*For any* generated source text, `checkStatic` reports `network-call` if and only if the text contains `fetch`, `XMLHttpRequest`, `WebSocket`, or `sendBeacon` as a whole word; reports `deep-core-import` if and only if an import specifier contains `skeleton-core/` or `packages/skeleton-core`; and for non-test files reports `test-import` and `fast-check-import` only for matching specifiers.

**Validates: Requirements 1.4, 1.9, 1.10**

## Error Handling

| Situation | Behavior |
|-----------|----------|
| Missing, non-finite, out-of-range, or unknown-key field | `calculate` returns `{ kind: "invalid", message, field }`. The form shows the message next to the field with `aria-describedby`. The last valid result is not shown (Requirement 10.7). |
| Shipped Data_Set is empty | Builders return invalid "Waiting for founder data." The Calculator is Draft. Production hides it. Development shows the Draft badge and the waiting message. |
| Production filter returns nothing | One message of at most 120 characters: "Calculators are coming." Zero calculators, zero badges. |
| Fill limit classes leave a gap or overlap | Invalid result with a data message. The data test fails. |
| No conductor size meets the minimum ampacity, or no standard breaker size fits the `betweenSizes` choice | Invalid result with a data message. The data test fails for the fixture only if the fixture hides it. |
| Number text in Do the math is empty or not a plain decimal | Rejected with a plain message. Stage stays. No throw. |
| Registry duplicate or empty id | `createRegistry` throws. The startup test catches it and reports the id. Nothing in the UI catches it, since it is a build-time defect. |
| Registry entry that is not a calculator | `listCalculators` skips it. |
| `VITE_MIDNIGHT_CODE_HUNT_URL` missing or invalid | `parseSwitcherUrl` returns `null`. No link renders, no throw. |
| A preset points at a missing entry | No button renders for it. The data test fails and names the key. |
| Pick with no wrong option available | Options builder returns `short: true`. The UI still renders the correct pick. The data test fails and names the calculator and stage. |
| `localStorage` | Not used. Preset and inputs are state only (Requirement 10.9). |

## Testing Strategy

**Why both kinds of tests.** Unit and component tests cover concrete screens and examples. Property tests cover the pure logic across many generated inputs. Both are needed.

**Library and settings.** `vitest` with `jsdom` and `fast-check` 4.10.2, both in `devDependencies` only. Each correctness property is implemented by one `fc.assert(fc.property(...))` with at least 100 runs (`numRuns: 100` or more). Each test file carries a comment `Feature: dead-circuit-check, Property N: <title>` and `Validates: Requirements ...`. No property test code is written from scratch beyond arbitraries.

**Arbitraries** are in `test/support/arbitraries.ts`. They build fields from the fictional fixtures (valid, boundary, and invalid variants), random fixture Data_Sets with random `nfpa_checked` and `founder_checked` flags, random calculator entry lists, random typed number text forms, and random source text for the static check. Generators hit the edge cases named in the prework: clamps with no conductors, zero counts, ground counts at and across the threshold, counts at class edges, empty and non-numeric number text, and nameplate absent or present.

**Invariants runner.** Core's `runInvariants` is not in the public entry (C9, M10). `test/support/runInvariants.ts` is an app-owned copy of its logic: for each `plugin.invariants[i]` it runs `fc.property(arbitraries[inv.id], (fields) => inv.check(fields, plugin.calculate(fields)))`. A coverage test fails if a calculator declares an invariant with no arbitrary, naming the calculator id and the invariant id (Requirement 15.2). The runner imports only from `@sentinel/skeleton-core`.

**Example and component tests** (React Testing Library with `user-event`; no property tests for UI):

- Live calculator: first screen is Live calculator; input change updates the result; a preset fills every input; the over-limit label is in words; the Sentinel link is visible; the trail panel is present (21.1).
- Diagrams: red when over and not red within, text label in both, accessible description (21.2); motor parts turn red independently with their own words; nameplate panel and standing note show only when a nameplate is entered and carry no warning (21.3).
- Step by step: each stage accepts the right pick and rejects a wrong one; "35", "35.0", "35.00" accepted alike; precision words shown and tied to the input; the diagram fills as stages are accepted; Why_Sentence shows only when present; no timer or best time; the end screen holds the path, answer, citation, hint, Sentinel link, and the return button (21.4).
- Filter and badge: Draft badge in development and test, none in production; hidden in production when `founder_checked` is not `true` though every value is checked (21.5).
- Trail panel: both methods with Index Keyword Lookup first and selected when an Index route exists, Table of Contents Lookup alone otherwise (21.6).
- Switcher: set, unset, and invalid values (21.7). Registry holds all three calculators and screens read through it (21.8).
- Accessibility test (copy of `accessibility.test.tsx` pattern): tab order, focus indicator, radio arrow wrap, focus moves to stage heading and end heading, one live region, one `<h1>`, `lang="en"`, labelled inputs, error association (Requirement 17).
- Content tests (copied from `test/content/`): `content-scan` (banned terms from `bannedTerms.ts`, which holds the list in one file), `copy-rules`, `readingLevel` over `PROSE` and over the Data_Set text fields (N3), `contrast` over the token pairs in the Theme table (including red against background and surface, and ink on the tint), `tokens` (colors defined only in `theme.css`), `external` (no external image, font, or script requests), `motion`.
- Data tests (`test/data/`): `validateDataSet` over the fixtures (clean) and `brokenData.ts` (each defect reported), and over the shipped files, which must pass with zero failures while empty (Requirement 21.10), and the exact preset labels and footer text.
- Verify wiring: `rootVerify.test.ts` as in Midnight.

**Property-based testing applies** to the calculators, filter, stage engine, number compare, option builder, view models, announcement rule, URL parse, static check, and data validator, because they are pure functions with large input spaces. It does not apply to React rendering, CSS, SVG drawing, layout, focus, tap size, motion, theme contrast checks of fixed tokens, the footer text, or the verify wiring. These use example tests, as listed above.

**Not tested as properties on purpose.** The 100 ms update target (10.4, 10.5) is not measurable in jsdom. The calculators are synchronous and run inside the render, so the design meets it by construction. A light example test asserts the result is present in the same event turn as the input change.
