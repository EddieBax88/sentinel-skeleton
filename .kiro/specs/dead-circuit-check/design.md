# Design Document

## Overview

Dead Circuit Check is App 2 of sentinel-skeleton: a static React + Vite + Tailwind app in `dead-circuit-check/` with three field calculators (box fill, conduit fill, motor branch circuit). It builds on `@sentinel/skeleton-core` and changes nothing in Core or Midnight Code Hunt. It has two modes, in this order: **Live calculator** (main screen) and **Work it step by step**. The three presets are "4-inch square box", "#12 in 1/2-inch EMT", and "5 HP motor".

The design rests on five ideas.

1. **Every calculator is a Core `CalcPluginDef`** built by a builder function from a Data_Set value. Production builds it from the shipped Data_Set (structure only, no NEC values). Tests build the same calculator from clearly fictional fixtures in `test/fixtures/`, which no production file imports.
2. **All NEC-derived values live in data files** as checked items (`TableValue`, including rule-sourced limits and factors, or the app-owned `Checked<T>` twin). Each has a `source` and `nfpa_checked: false` until the founder confirms it. Calculator logic reads them by key and holds no literal.
3. **Everything that decides right or wrong is a pure function**: `calculate`, the Calculator_Filter, the stage checker, the minimum-answer rule, the number comparison, the option builder, the diagram view model, the announcement rule, and the theme reducer. React only renders their results. This is also what makes property-based testing fit.
4. **The step-by-step mode asks the calculator, not a second rulebook.** Each stage compares the user's pick with the calculator's own `calculate` output and the Core `gradeTrail`, so the two modes cannot disagree. The only extra rule step mode adds is the minimum-answer rule in Pick the size.
5. **Color is never the only signal.** Over-limit state always carries words, a hatch, a dashed outline, and an icon, in both themes.

Every number, name, and citation in the examples below is made up ("Fixture ..."). Nothing here is NEC content and no example is to be copied into a production file. This document contains no real NEC value, heading, section number, or Index word.

## Resolved decisions

These items from the earlier design drafts are closed by the founder's decisions recorded in `requirements.md`.

| Id | Outcome in this design |
|----|------------------------|
| Core typing limit (C12, was N1) | Core `RegistryEntry` does not accept a typed calculator. The app uses one erasing helper (`eraseCalc`) and one shared input/output type. No Core change. Recorded as a Core typing limit, not a defect to fix here. |
| FieldMeta (C13, was N2) | An app-owned `FieldMeta` map (label, unit text, optional flag, range) is read from the Data_Set. |
| Data-file text is scanned (C13, was N3) | The content tests read Data_Set text fields as well as `copy/strings.ts`. |
| Largest conductor for clamps (was N4) | Largest by `rank` among conductors with a count above zero. |
| Non-number rule choices (was N5, Q23) | Stored as `Checked<T>` and counted as Checked_Items in the Draft test. |
| Input-variant trails (N6) and names list (N10) | **Cut.** One trail set per calculator. No `variants`, no `names`. |
| `extraOptions` (was N7, Q13) | Founder-written `extraOptions` entries count as Data_Set entries. |
| Option cap (was N8) | At most three wrong options per pick. |
| Entry model (O2) and size order (O4) | Counts per conductor size for conductors, devices, and grounds. Clamps yes or no. A `rank` per size is data. |
| Standing_Note (O3) | Shown at all times in the motor view. Table and nameplate numbers side by side only when a nameplate value is typed. |
| Targets (O1) | Pick the size asks for the minimum box, minimum conduit trade size, minimum conductor size, and maximum breaker rating. Do the math types one named value per calculator. |
| Conduit fill method (Q20) | Printed area column chosen by total count. No percent. Same-size round-up only. Old "once over, stays over" invariant dropped. |
| Theme (Q21) | Dark default, light option, theme changer. Proposed tokens below. |

## Open items (unresolved, for the founder)

Each item states the assumption the design makes until the founder answers.

- **O5. Theme conflict with steering (unresolved).** `.kiro/steering/product.md` still lists App 2 as "Sentinel light" with a specific background and primary. The founder's decision (dark default, light option) overrides it for the app. The steering file is not edited here. The design uses the steering App 2 values only as the **light** theme, so the light option still matches the steering file. The founder resolves this by editing the steering file or confirming the override. [pending O5]
- **O6. Remembering the theme (unresolved).** The design stores nothing. Every load starts dark. Remembering the choice needs browser storage, which conflicts with Requirement 10 criterion 9 and Requirement 22 criterion 6. The founder decides whether to allow storage for the theme only. [pending O6]
- **O7. Same-size round-up reading (unresolved).** The design reads the note as: take the allowed fill area divided by the table area of one conductor, keep the whole part, and round up when the decimal part is at or above the Round_Up_Threshold. The count is compared with that whole number. The founder confirms this reading and supplies the note wording and citation as data. [pending O7]
- **O8. Order data for boxes and conduits (new, unresolved).** Requirements give `rank` for conductor sizes (Requirement 4.14) and say the Minimum_Answer follows "the order the Data_Set states". The design assumes the same: a `rank` Checked_Item on every box and every conduit entry, and the breaker order is its rating. The founder confirms, or names another order source. [pending O8]
- **O9. Brand tokens (new, unresolved).** The dark tokens are proposals in the same family as sentinellearning.com. The site was not consulted. The founder checks them against the brand values before they ship. [pending O9]

## Mismatch report: Core and Midnight facts used by the design

Read from `packages/skeleton-core/src` and `midnight-code-hunt/`.

| # | Fact | Effect on the design |
|---|------|----------------------|
| M1 | Midnight's `.env.example` holds `VITE_DEAD_CIRCUIT_CHECK_URL=`. This app needs `VITE_MIDNIGHT_CODE_HUNT_URL=`. | Copy files, rename the variable in `config.ts`, `.env.example`, and the switcher test. |
| M2 | Midnight reads the build mode once via `getBuildMode` in `filterDrills.ts`. | Copy it. |
| M3 | Root `package.json` `workspaces` is `["packages/*", "midnight-code-hunt"]`; `verify` is `npm run verify --workspaces --if-present`. | Add `"dead-circuit-check"` to `workspaces`. `verify` needs no change. |
| M4 | `check-static.mjs` scans only `src/`. It flags the four network words even in comments, `skeleton-core/` or `packages/skeleton-core` in any specifier, and imports into `test` or `fixtures` path segments from non-test files. | Keep fixtures and arbitraries under `test/`. Never write the banned network words in comments. |
| M5 | `check-bundle.mjs` fails if `fast-check` appears in `dist/`. | Copy as is. |
| M6 | `gradeTrail` normalizes picks with trim and lower case, ignores the keyword, and treats a non-`NONE` part pick as a misfire when the trail has no part step. | The app grades the keyword with the same normalization. No part row and no `NONE` pick when the trail has no part. |
| M7 | The trail grammar has no `row` level. Levels are `chapter`, `article`, `part`, `section`, `table`, `notes`, `annex`, `index`. A chapter step must contain a digit 1 to 9. | Fixtures give the fixture chapter a digit. That digit is a validator syntax artifact. The conduit trail ends at the `table` level; no row is graded. |
| M8 | `validateCodeTrail` takes a `CodeTrail` or `{ trails, ... }`. | The data test validates each trail on its own. |
| M9 | `defineCalcPlugin` is a typed identity and validates nothing. `CalcInput.type` is `number`, `string`, or `select`. `CalcOutput.type` is `number` or `string`. | The data test checks id and label lengths, non-empty tuples, and descriptor names. Input type `string` carries yes/no and key choices through `select`. |
| M10 | `runInvariants` exists only under the `test-utils` subpath. Invariant `check` is `(input, output) => boolean`. | App-owned runner (Testing Strategy). |
| M11 | Midnight's `Shell.tsx` renders one `<h1>`, motifs, the switcher, `<main>`, `Footer`, and one polite live region with `AnnouncerContext`. | Copy, then swap motifs and tokens and add the theme changer. |
| M12 | Midnight's tests use `vitest` with `jsdom`, `setupFiles: test/support/setup.ts`. Fixture files start with a "FICTIONAL FIXTURES" line. | Copy config and setup. Mark every fixture file the same way. |

## Architecture

```mermaid
flowchart TD
  subgraph Data["src/data (founder-owned, structure only)"]
    DS1[boxFill.data.ts]
    DS2[conduitFill.data.ts]
    DS3[motor.data.ts]
    DSC[types.ts]
  end
  subgraph Logic["src/logic (pure)"]
    B1[buildBoxFill]
    B2[buildConduitFill]
    B3[buildMotor]
    REG[registry.ts: createRegistry + eraseCalc]
    FIL[filterCalculators]
    ST[stageEngine]
    MIN[minimumAnswer]
    NUM[numberCompare]
    OPT[options]
    DVM[diagramModel]
    ANN[announce]
    TH[themeReducer]
    TR[trailSets]
  end
  subgraph UI["src/ui (React)"]
    SH[Shell: h1, motifs, switcher, theme changer, footer, live region]
    LIVE[LiveCalculator]
    STEP[StepByStep]
    DIA[Box / Conduit / Motor Diagram]
    TP[TrailPanel]
    TC[ThemeChanger]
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
  ST --> MIN
  ST --> NUM
  ST --> OPT
  LIVE --> TR --> TP
  LIVE --> ANN --> SH
  TC --> TH
```

### File layout

```
dead-circuit-check/
├── .env.example                      # VITE_MIDNIGHT_CODE_HUNT_URL=
├── index.html                        # lang="en", data-theme="dark", viewport meta, no zoom lock
├── package.json  tsconfig.json  vite.config.ts   # copied from midnight-code-hunt
├── scripts/  check-static.mjs  check-bundle.mjs  rootVerify.test.ts  (+ their tests)
├── src/
│   ├── main.tsx  App.tsx  config.ts
│   ├── copy/strings.ts               # FOOTER_DISCLAIMER, PROSE, FIXED (generic app strings)
│   ├── styles/ index.css  theme.css  # the only place with color values
│   ├── data/                         # PRODUCTION data: structure only, zero NEC values
│   │   ├── types.ts
│   │   ├── boxFill.data.ts  conduitFill.data.ts  motor.data.ts
│   │   └── validateDataSet.ts        # pure validator, imported by tests only
│   ├── logic/
│   │   ├── fields.ts                 # Fields type, parse helpers, FieldMeta
│   │   ├── calc/ boxFill.ts  conduitFill.ts  motor.ts  result.ts
│   │   ├── registry.ts               # createCalcRegistry, eraseCalc, listCalculators
│   │   ├── filterCalculators.ts      # getBuildMode, isDraft, filterCalculators
│   │   ├── trailSets.ts              # method availability, keyword grading, gradingInput
│   │   ├── numberCompare.ts          # parseTypedNumber, roundTo, sameNumber
│   │   ├── minimumAnswer.ts          # minimumAnswer, judgeSize
│   │   ├── options.ts                # pools, wrong options, deterministic order
│   │   ├── stageEngine.ts            # reducer and checkers
│   │   ├── diagramModel.ts           # view models, fill share, description text
│   │   ├── announce.ts               # state-change announcement rule
│   │   ├── theme.ts                  # ThemeId, themeReducer, applyTheme
│   │   └── switcher.ts               # parseSwitcherUrl (copy)
│   └── ui/                           # Shell, Footer, SwitcherLink, RadioChoice (copies, generalized)
│       ├── LiveCalculator.tsx  StepByStep.tsx  ModeControl.tsx  CalculatorPicker.tsx
│       ├── ThemeChanger.tsx  ThemeProvider.tsx
│       ├── InputForm.tsx  PresetButtons.tsx  TrailPanel.tsx  NameplatePanel.tsx
│       ├── diagrams/ BoxDiagram.tsx  ConduitDiagram.tsx  MotorDiagram.tsx  Hatch.tsx
│       └── motifs/ Pumpkin.tsx  Bat.tsx  Cobweb.tsx  Moon.tsx
└── test/                             # TEST ONLY: never imported from src
    ├── fixtures/ fictionalBoxFill.ts  fictionalConduit.ts  fictionalMotor.ts  brokenData.ts
    ├── support/ arbitraries.ts  runInvariants.ts  contrast.ts  oklch.ts  bannedTerms.ts  readingLevel.ts  setup.ts
    ├── content/  data/  (content, contrast, token, data tests)
```

### Registry wiring

```ts
export type Fields = Readonly<Record<string, string | number>>;   // what the form holds
export type CalcPluginFor = CalcPluginDef<Fields, CalcResult>;

// registry.ts: the only cast in the app (Core typing limit, no Core change)
export function eraseCalc(p: CalcPluginFor): CalcPlugin { return p as unknown as CalcPlugin; }
export function createCalcRegistry(entries: readonly CalculatorEntry[]): PluginRegistry {
  const registry = createRegistry();
  for (const e of entries) registry.register(eraseCalc(e.plugin)); // duplicate id throws; startup test reports the id
  return registry;
}
// Narrowing on read: skip anything that is not a calculator (Requirement 3.4).
export function listCalculators(registry: PluginRegistry): CalcPluginFor[] {
  return registry.list().filter((e): e is CalcPlugin => "calculate" in e).map((p) => p as unknown as CalcPluginFor);
}
```

A `CalculatorEntry` is `{ plugin, dataSet }`. A `Map` keyed by `plugin.id` keeps the Data_Set beside the registry, because the Core plug-in has no field for it. Screens read both only through `listCalculators(registry)` and `dataSetFor(id)`, and never import a calculator module (Requirement 3.3).

### Calculator filter and Draft

```ts
export type BuildMode = "production" | "development" | "test";
export type CalculatorEntry = { plugin: CalcPluginFor; dataSet: AnyDataSet };
export type FilteredEntry = { entry: CalculatorEntry; draft: boolean };

export function isDraft(ds: AnyDataSet): boolean {
  const items = checkedItems(ds);   // every TableValue (rule-sourced included) and every Checked<T>
  return ds.founder_checked !== true || items.length === 0 || items.some((c) => c.nfpa_checked !== true);
}
export function filterCalculators(entries: readonly CalculatorEntry[], mode: BuildMode): FilteredEntry[] {
  const all = entries.map((entry) => ({ entry, draft: isDraft(entry.dataSet) }));
  return mode === "production" ? all.filter((e) => !e.draft) : all;
}
```

`checkedItems(ds)` walks the Data_Set and returns every value of shape `{ value, source, nfpa_checked }`. Rule-sourced limits, factors, thresholds, and ranks are such values, so they gate production like table values do (Requirement 5.2). The input is not changed. Production with an empty result shows "Calculators are coming." (at most 120 characters). A Draft calculator with empty tables shows "waiting for founder data" in development and test builds, because its builder returns an invalid result with that message.

### Calculate output shape

All three calculators return one `CalcResult`, so the diagram models, the live screen, and the step engine are written once.

```ts
export type Status = "within" | "over";
export type Candidate = { key: string; label: string; status: Status; order: number }; // order: from data rank (breaker: rating)
export type PartResult = { id: string; label: string; status: Status | null };         // null: nothing chosen to judge

export type CalcResult =
  | { kind: "invalid"; message: string; field?: string }
  | {
      kind: "ok";
      calcId: string;
      overall: Status | null;
      parts: readonly PartResult[];                 // box and conduit: [fill]; motor: [conductors, breaker]
      numbers: Readonly<Record<string, number>>;    // every intermediate, named
      usedKeys: Readonly<Record<string, string>>;   // data entries the math read
      breakdown?: Readonly<Record<string, number>>; // box: four category amounts
      candidates: Readonly<Record<string, readonly Candidate[]>>; // for Pick the size and the Live size marks
    };
```

Core `outputs` descriptors are flat (`number` or `string`). Each plug-in lists scalar descriptors matching keys in `numbers` plus string descriptors for statuses. The typed `CalcResult` carries the rest.

| Calculator | `numbers` keys | `usedKeys` keys | `candidates` keys |
|------------|----------------|-----------------|-------------------|
| Box fill | `needed`, `boxVolume`, `remaining`, `largestConductorRank` | `box`, `conductor:<key>` per size read | `box` |
| Conduit fill | `totalArea`, `allowedArea`, `remaining`, `fillShare`, `totalCount`, and when every conductor is the same size also `holdCount` | `conduit`, `column`, `conductor:<key>` per size read | `conduit` |
| Motor | `tableCurrent`, `minAmpacity`, `maxBreaker`, `smallestConductorRank`, `allowedBreaker` | `tableRow`, `smallestConductor`, `allowedBreakerSize` | `conductor`, `breaker` |

### Builders

```ts
export function buildBoxFill(ds: BoxFillDataSet): CalcPluginFor;
export function buildConduitFill(ds: ConduitFillDataSet): CalcPluginFor;
export function buildMotor(ds: MotorDataSet): CalcPluginFor;
```

Each builder derives `inputs` from the Data_Set and a `FieldMeta` map (label, unit text, optional flag, range per input, from `ranges`, `fieldUnits`, and entry labels). `calculate(fields)` parses fields into a typed input. Parse failures, missing entries, out-of-range numbers, and non-finite numbers return `{ kind: "invalid", message }`. It then reads only the Data_Set closed over by the builder.

**Box fill.** Inputs: `box` (select), `clamps` (select: `none` or `present`), and one number per conductor size for `conductors.<key>`, `devices.<key>` (devices whose largest connected conductor is that size), and `grounds.<key>`.

- `breakdown.conductors = Σ count[k] × allowance[k] × rules.conductors.allowancesEach`.
- Let `L` be the largest conductor by `rank` among conductor sizes with a count above zero. `breakdown.clamps = clamps === "present" ? rules.clamps.allowancesTotal × allowance[L] : 0`. Clamps present with no conductor count above zero is invalid.
- `breakdown.devices = Σ count[k] × rules.devices.allowancesEach × allowance[k]`.
- Grounds: total count `g`, largest ground size `G` by rank among sizes with count above zero. `g = 0` gives 0. Otherwise `rules.grounds.allowancesUpToThreshold × allowance[G] + max(0, g − thresholdCount) × fractionPerExtra × allowance[G]`.
- `needed` is the sum of the four. `overall = needed > boxVolume ? "over" : "within"`.
- `candidates.box`: each box is `within` when its volume is at least `needed`; `order` is the box `rank`.

**Conduit fill.** Inputs: `conduit` (select over the Data_Set conduits) and one number per conductor size `conductors.<key>`. Total count `n = Σ count[k]`. `n < 1` is invalid. `n` above `maxTotalCount` (range) is invalid.

- Column by total count: `n = 1` uses `oneWire`, `n = 2` uses `twoWires`, `n > 2` uses `overTwo`. `allowedArea` is that printed area. **No percent is multiplied by any area.**
- `totalArea = Σ count[k] × conductorArea[k]`. `fillShare = totalArea / allowedArea`.
- **Every conductor is the same size** (exactly one size has a count above zero): `q = allowedArea / conductorArea`, `whole = floor(q)`, `frac = q − whole`, `holdCount = frac ≥ roundUp.threshold ? whole + 1 : whole`. `overall = n > holdCount ? "over" : "within"`. `numbers.holdCount` is output.
- **More than one size:** no round-up. `overall = totalArea > allowedArea ? "over" : "within"`.
- `candidates.conduit`: each conduit of the same `conduitType` as the chosen one is evaluated with the same conductors by one shared function `evaluateConduit(conduitKey, counts)`, so the Live status and the candidate status cannot differ. `order` is the conduit `rank`.
- The same-size reading is open item O7.

**Motor.** Inputs: `motor`, `voltage`, `phase` (selects), optional `nameplate` (number), optional `chosenConductor` and `chosenBreaker` (selects).

- `tableCurrent` is the Data_Set row for the motor, voltage, and phase.
- `minAmpacity = tableCurrent × rules.conductorFactor`. `maxBreaker = tableCurrent × rules.breakerFactor`.
- Smallest conductor: lowest `rank` among conductor entries with `ampacity ≥ minAmpacity`. `allowedBreaker`: from the standard list by `rules.betweenSizes` (`down`: the largest rating not above `maxBreaker`; `up`: the smallest rating at least `maxBreaker`).
- **Opposite directions.** A chosen conductor is `over` when its rank is below `smallestConductorRank` (too small). A chosen breaker is `over` when its rating is above `allowedBreaker` (too large). Each depends only on its own choice.
- `candidates.conductor`: `within` when rank ≥ smallest rank; `order` is the rank. `candidates.breaker`: `within` when rating ≤ `allowedBreaker`; `order` is the rating.
- The parsed `nameplate` is carried to the view only. The typed input has no path from `nameplate` to `numbers`, `parts`, or `candidates` (Requirement 8.6).
- The standard breaker list scope (its upper end) is Data_Set data, `breakerScopeMax`. The data test fails if a listed rating is above it. The founder sets it from the founder's source; the requirements name the scope end.

### Minimum-answer rule and step engine

The engine is a pure reducer plus pure checkers. No timer, no clock, no storage.

```ts
export type SizeVerdict = "minimum" | "fitsNotMinimum" | "wrong";
export type Direction = "min" | "max";                 // min: smallest passing; max: largest passing (breaker)

export function minimumAnswer(cands: readonly Candidate[], direction: Direction): Candidate | null {
  const fit = cands.filter((c) => c.status === "within");
  if (fit.length === 0) return null;
  return fit.reduce((best, c) => (direction === "min" ? c.order < best.order : c.order > best.order) ? c : best);
}
export function judgeSize(cands: readonly Candidate[], direction: Direction, pickKey: string): SizeVerdict {
  const pick = cands.find((c) => c.key === pickKey);
  if (!pick || pick.status !== "within") return "wrong";
  return pickKey === minimumAnswer(cands, direction)!.key ? "minimum" : "fitsNotMinimum";
}
```

`order` comes from the Data_Set, so no size is a literal (Requirement 23.5). Ties on `order` are resolved by the first entry in Data_Set key order. A data test fails on tied orders within one candidate list.

```ts
export type StageId = "findRule" | "lookUp" | "doMath" | "pickSize";
export const STAGE_ORDER: readonly StageId[] = ["findRule", "lookUp", "doMath", "pickSize"];
export const STAGE_NAMES: Record<StageId, string> = {
  findRule: "Find the rule", lookUp: "Look up the value", doMath: "Do the math", pickSize: "Pick the size",
};

export type Feedback =
  | { kind: "none" }
  | { kind: "correct" }
  | { kind: "wrong"; message: string }
  | { kind: "notMinimum"; message: string }      // fits, but not the Minimum_Answer
  | { kind: "rejected"; message: string };       // bad number text

export type StepState = {
  calcId: string; presetKey: string; method: "index" | "toc";
  stage: StageId | "done";
  accepted: Partial<Record<StageId, readonly string[]>>;
  within: readonly string[];                      // picks accepted so far in the open stage
  feedback: Feedback;
};
export type StepEvent =
  | { type: "pick"; pickId: string; value: string }
  | { type: "submitNumber"; text: string }
  | { type: "setMethod"; method: "index" | "toc" }
  | { type: "leave" };
export function stepReducer(s: StepState, e: StepEvent, ctx: StepContext): StepState;
```

`StepContext` holds the calculator result for the preset's fields, the trail set, the Data_Set stage block, and the pools. Stage checks:

- **Find the rule.** Each pick is one trail step in order, preceded by the keyword. The keyword is graded in the app: `norm(pick) === norm(trail.keyword)` with `norm = trim + lower case`. A later pick is graded with `gradeTrail` called with the chosen trail and the picks so far, accepted when its `stepResults` entry is `correct` and all earlier ones are correct. When the trail has no part step, no part row and no `NONE` pick is offered.
- **Look up the value.** One pick per `stages.lookUp[i]`. Accepted when the picked key equals `result.usedKeys[usedKeyOutput]`.
- **Do the math.** Typed text goes through `parseTypedNumber`, then `sameNumber(typed, result.numbers[targetOutput], precision.decimals)`.
- **Pick the size.** One pick per `stages.pickSize[i]`, each with a `direction`. The reducer calls `judgeSize(result.candidates[candidatesOutput], direction, pickKey)`:
  - `minimum`: accepted. The stage advances, or the end screen opens after the last pick. The Diagram fills in that part.
  - `fitsNotMinimum`: **does not advance.** `feedback = { kind: "notMinimum", message: PROSE.pickSizeNotMinimum }`. The user picks again. Accepted stages stay unchanged. The line is announced through the polite live region.
  - `wrong`: `feedback = { kind: "wrong", ... }` under Requirement 13.10, same stage, pick again.

**Where the helpful line lives.** It is a generic app string in `copy/strings.ts` (`PROSE.pickSizeNotMinimum`), because it holds no NEC content: "That size fits, but the exam asks for the smallest size that passes. Try a smaller one." For the breaker pick the same file holds a second generic line ("...the largest rating that passes. Try a larger one."), selected by `direction`. Both are scanned by the content tests (banned terms, reading level, no pass promise). They are not founder data. Everything NEC-specific (hints, Why_Sentences, notes) stays founder data in the Data_Set.

The Live calculator applies none of this. It shows each candidate's own `status`, so any size that fits is marked within the limit. A shared test checks `judge` input and Live status come from the same `candidates` list (Requirement 23.9).

**Number comparison** (`numberCompare.ts`):

```ts
const NUMBER_TEXT = /^\s*[+-]?(?:\d+\.?\d*|\.\d+)\s*$/;       // no exponent, no "Infinity", no ","
export function parseTypedNumber(text: string): { ok: true; value: number } | { ok: false; message: string };
export function roundTo(x: number, decimals: number): number {  // decimals: integer 0..6
  const scaled = Number((Math.abs(x) * 10 ** decimals).toPrecision(15));
  return Math.sign(x) * Math.round(scaled) / 10 ** decimals;
}
export function sameNumber(typed: number, expected: number, decimals: number): boolean {
  return roundTo(typed, decimals) === roundTo(expected, decimals);
}
```

`Number("35")`, `Number("35.0")`, and `Number("35.00")` are all `35`, so the three forms are equal. Empty or non-matching text returns `{ ok: false }`, the stage stays put, and nothing throws.

**Wrong options and the three-option cap** (`options.ts`):

```ts
export const WRONG_OPTION_CAP = 3;
export type PickOptions = { values: string[]; short: boolean };
export function buildOptions(correct: string, pool: readonly PoolEntry[], seed: string): PickOptions;
type PoolEntry = { value: string; rankHint?: number; kind?: "fitsNotMinimum" | "wrong" };
```

The pool is built only from founder data (Data_Sets and `extraOptions`):

| Stage | Pool | Correct pick |
|-------|------|--------------|
| Find the rule, keyword | Keywords of the other Data_Sets on the same route (Index or Table of Contents), plus `extraOptions.keyword`; a keyword correct for the same calculator on its other route is removed (`pools.keyword(method)`) | `trail.keyword` |
| Find the rule, each step | Values at the same level in every trail of every Data_Set, plus `extraOptions[level]` | The trail step |
| Look up the value | Other keys of the entry group named by `lookUp[i].group`; for a list of motor table rows, each other row as the internal key `motor|voltage|phase` | `result.usedKeys[usedKeyOutput]` |
| Do the math | No options; the user types a number | `numbers[targetOutput]` at the Data_Set precision |
| Pick the size | Other candidates of the list | `minimumAnswer(...)` |

Steps: remove entries equal to `correct` under `norm`, remove duplicates, order deterministically by a hash of `seed` (no random read), keep the first `WRONG_OPTION_CAP`, then insert the correct pick at a position from the same hash. `short` is true when the pool had no wrong option. The data test fails for any `short` pick, naming the calculator id and stage (Requirement 13.17).

**Labels on screen.** Pool values are internal keys. `logic/labels.ts` turns a key into the Data_Set label for every choice button (`lookUpLabel`, and the candidate label for Pick the size) and for the end screen path (`labelAccepted`); a motor table row shows its motor, voltage, and phase labels joined with commas. The Do the math entry on the path shows the typed number with its unit through `formatOutput`. The answer line removes a trailing "(unit)" from the Data_Set target label when it only repeats the unit shown beside the number, and uses `answerLabel` for the size lines.

**Pick the size selection.** To keep the helpful line reachable and the list useful within the cap, the pool for Pick the size is tagged: `fitsNotMinimum` for within candidates that are not the minimum, `wrong` for the rest. Selection interleaves the two groups, nearest `order` first, starting with `fitsNotMinimum` when one exists, then `wrong`, alternating until three are chosen or the pool ends. The seed fixes the display order only, not which entries are chosen. So with three wrong options available and at least one of each kind, the list always shows one that fits but is not minimum and one that does not fit.

### Trail panel

```ts
export type TrailSet = { index?: CodeTrail; toc: CodeTrail };
export function availableMethods(ts: TrailSet): readonly ("index" | "toc")[] { return ts.index ? ["index", "toc"] : ["toc"]; }
export function defaultMethod(ts: TrailSet) { return availableMethods(ts)[0]; }
export const METHOD_LABELS = { index: "Index Keyword Lookup", toc: "Table of Contents Lookup" } as const;
```

The heading is "where this rule lives in the book". The panel shows the keyword first, then the steps of the selected trail in order, each with a level label and the founder's value, and no part row when the trail has none. When an Index route exists, both methods show with Index Keyword Lookup first and selected. The conduit calculator holds no Index route, so it shows Table of Contents Lookup alone, selected (Requirement 7.13). A Draft calculator in development or test shows "Unconfirmed trail". The hint and citation from the Data_Set show under the trail. `trails(input)` returns the same set for every input, built as `[ts.index, ts.toc].filter(Boolean)`.

### Diagram view models

```ts
export type PartVM = { id: string; label: string; state: "within" | "over" | "idle"; stateText: string; marker: "check" | "hatch" | "none" };
// stateText uses the status words of the part's rule (logic/statusWords.ts, words in copy/strings.ts).
export type DiagramVM = {
  kind: "box" | "conduit" | "motor";
  parts: PartVM[];                  // box, conduit: one; motor: motor (always idle), conductors, breaker
  fillShare?: number;               // 0..1, capped for display
  overflowText?: string;
  title: string; description: string;
};
export function toDiagramVM(result: CalcOk, view: ViewContext): DiagramVM;
export function fillShareOf(needed: number, capacity: number): number; // min(1, max(0, needed/capacity)); capacity <= 0 returns 1
```

A part is `over` exactly when its `PartResult.status` is `over`. The nameplate current is not in `ViewContext` for the diagram; only `NameplatePanel` receives it (Requirement 11.9). The description contains the calculator label, the key numbers, and each part's `stateText`. For conduit fill, `fillShare` is `totalArea / allowedArea`. For box fill it is `needed / boxVolume`.

**Display layer (numbers, labels, status words).** Pure helpers keep the screen free of code names and float noise. `logic/format.ts` rounds to at most 4 decimals, trims zeros, and returns null for a non-finite value so a row is left out. `logic/resultRows.ts` turns a `CalcOk` into labeled rows in plain trade words, with units (cu in., sq in., A), size labels in place of rank numbers, "Over by" in place of a negative "Room left", and "Used" only while within the limit and outside the round-up case. `isRoundUpCase` is true when a same-size count is within the limit and the total area is above the allowed area; the screen then drops "Room left" and "Used" from the page, shows "Most this conduit holds", and shows `roundUpLine` (the label, the Data_Set citation, and the founder note when non-empty). `logic/statusWords.ts` maps a part or size set to a rule (`limit`, `min`, `max`, `fit`); the words live in `STATUS_WORDS` in `copy/strings.ts`. Labels, units, and headings live in `LABELS` and `UNITS` in the same file. The Do the math answer line in Work it step by step uses `formatOutput`.

Components: `BoxDiagram` (outline, fill rectangle by `fillShare`, four labeled category bands, overflow tab outside the outline), `ConduitDiagram` (circle for the conduit, one small circle per conductor with sizes drawn by relative table area, placed by a deterministic packing so circles never overlap and stay inside the wall; when the count is too high, only the circles that fit are drawn and a text line gives the drawn and total counts; plus a dashed ring marking the allowed fill area), `MotorDiagram` (three blocks joined by arrows; conductors and breaker blocks each labeled "sized from table current" and each carrying its own state). All are inline SVG with `role="img"`, `<title>`, `<desc>`, and `aria-hidden` on decorative shapes. Colors come from classes bound to CSS tokens, never from literals, so a theme switch restyles diagrams with no re-render logic.

**Motor view panels.** The Standing_Note and the Breaker_Explanation_Line render from the Data_Set at all times, with citations, whether or not a nameplate is typed. They sit together in one framed, non-collapsible callout headed "Motor circuit notes" (`MotorNotes`). In `MotorDiagram`, each block draws a solid `fill-surface` backing behind its text so text never sits on the hatch. `BoxDiagram` category lines use `formatWithUnit` with "cu in.". The three shipped Data_Sets have `founder_checked` true; `isDraft` and the production filter are unchanged. `NameplatePanel` (table and nameplate side by side) renders only when a nameplate value is typed. It has no warning, no red, and no status (Requirement 11.9).

### Live announcements

`announce.ts` is a pure rule: `announcement(prev: PartState[] | null, next: PartState[]): string | null`. It returns `null` on first render and when no part changes between `within` and `over`. Otherwise it returns one sentence naming the part, for example "Box fill is now over the limit." A `PartState` may carry a `rule`; a part checked against a minimum or maximum is announced with its own status word, for example "Conductors: Too small." or "Breaker: Over the maximum." Step verdicts, the minimum-answer line, and theme changes use the same `AnnouncerContext`. `Shell` renders the single polite live region on first mount.

### Layout, switcher, footer, Sentinel link

- `config.ts` reads `VITE_MIDNIGHT_CODE_HUNT_URL` once and passes it to `parseSwitcherUrl` (a copy of Midnight's). Link text is "Midnight Code Hunt".
- `Footer` renders `FOOTER_DISCLAIMER` word for word, with `\u00AE`.
- The Sentinel link sits in the result card above the Trail panel so it shows without scrolling past the result at 320 px. It also shows on the end screen.
- Layout copies `layout.ts` (44 px targets, 8 px gaps). One column at 320 px; two columns from `md:`. `index.html` has the viewport meta with no zoom lock.
- Reduced motion: `index.css` copies the `prefers-reduced-motion` block. Motifs do not animate unless motion is allowed.

### Static checks and root verify

`check-static.mjs` and `check-bundle.mjs` are copied unchanged. `package.json` scripts match Midnight (`verify` = `typecheck && check:static && test && build && check:bundle`). The root `package.json` adds `"dead-circuit-check"` to `workspaces`; `verify` stays as is. `scripts/rootVerify.test.ts` is copied and its first test asserts the workspace list contains `dead-circuit-check`.

## Theme

**All token values in this section are proposals.** The dark tokens are in the same family as sentinellearning.com (black and safety yellow), chosen without consulting the site, and the founder checks them against the brand values (open item O9). The light tokens reuse the steering App 2 values for background and primary, which keeps the light option aligned with the steering file (open item O5). The contrast ratios below are estimates from hand conversion of OKLCH to sRGB and the WCAG relative-luminance formula. `test/content/contrast.test.ts` recomputes every pair from `theme.css` and is the authority. If it disagrees, the token changes, not the test.

### Token table

| Token | Dark (default) | Light | Use |
|-------|----------------|-------|-----|
| `--color-bg` | `#050607` | `oklch(0.985 0.003 260)` | Page. Dark matches the Sentinel dark background of App 1. Light is the steering value. |
| `--color-surface` | `oklch(0.20 0.006 260)` | `oklch(0.955 0.006 260)` | Cards |
| `--color-ink` | `oklch(0.96 0.005 90)` | `oklch(0.22 0.03 290)` | Body text |
| `--color-muted` | `oklch(0.75 0.01 260)` | `oklch(0.45 0.02 280)` | Secondary text |
| `--color-primary` | `oklch(0.83 0.185 88)` (safety yellow) | `oklch(0.58 0.19 50)` | Buttons, borders, focus ring |
| `--color-primary-text` | `oklch(0.83 0.185 88)` | `oklch(0.50 0.17 50)` | Small link text |
| `--color-on-primary` | `#050607` | `oklch(1 0 0)` | Label on a primary button |
| `--color-over` (**Red_Token**) | `oklch(0.70 0.20 22)` (hot coral red) | `oklch(0.46 0.18 12)` (deep crimson) | Over-limit shapes and text |
| `--color-over-tint` | `oklch(0.26 0.08 20)` | `oklch(0.96 0.03 10)` | Fill behind over-limit hatch and text |
| `--color-ok` | `oklch(0.78 0.16 150)` | `oklch(0.45 0.12 150)` | Within-limit text and check |
| `--color-motif` | `oklch(0.66 0.15 300)` | `oklch(0.42 0.10 300)` | Purple line art |
| `--color-motif-warm` | `oklch(0.72 0.17 55)` | `oklch(0.93 0.06 70)` (fill tint) | Pumpkin |

### Contrast reasoning (estimates)

Dark, against `--color-bg` (relative luminance about 0.002) and `--color-surface` (about 0.007):

| Pair | Luminance (approx.) | On bg | On surface | Needs |
|------|---------------------|-------|------------|-------|
| ink | 0.89 | about 18:1 | about 16:1 | 4.5:1 |
| muted | 0.41 | about 8.8:1 | about 8:1 | 4.5:1 |
| primary yellow | 0.60 | about 12:1 | about 11:1 | 3:1 shapes, 4.5:1 text |
| on-primary on yellow | n/a | about 12:1 | n/a | 4.5:1 |
| over red | 0.29 | about 6.6:1 | about 6:1 | 4.5:1 text, 3:1 shapes |
| over red on over-tint | tint about 0.012 | about 5.5:1 | n/a | 4.5:1 |
| ok green | 0.50 | about 11:1 | about 10:1 | 4.5:1 |
| motif purple | 0.22 | about 5:1 | about 4.5:1 | 3:1 |

Light, as in the earlier proposal: ink about 16:1, muted about 7:1, primary about 4.4:1 (large text and shapes only; small text uses `--color-primary-text` at about 6:1), over crimson about 7.5:1 on the background and 6.9:1 on the surface, ok green about 6.7:1, motif about 8:1.

**Why the dark over-limit red is distinct from safety yellow.** Hue is 22 degrees for the red and 88 for the yellow, a gap of 66 degrees, and the red's luminance (about 0.29) is about half the yellow's (about 0.60), so the two differ by roughly 1.9:1 in contrast ratio as well. On black both pass, so neither disappears. Because a luminance gap of that size is not enough for every color vision type, the design does not depend on it: the markers below are mandatory. In the light theme the crimson (hue 12, lightness 0.46) differs from the orange primary (hue 50, lightness 0.58) by hue and lightness. The red token is never used by a motif, a button, or a link, so red on screen always means "over the limit".

### Non-color markers (both themes)

An over-limit shape has all of these:

1. A heavier outline (4 px against 2 px) with a dash pattern (`stroke-dasharray: 8 4`).
2. A diagonal hatch fill from an SVG `<pattern>` in `--color-over` over `--color-over-tint`.
3. A triangle icon with an exclamation mark beside the Status_Label, and the words "Over the limit".

A within-limit shape has a solid thin outline, no hatch, a check icon, and the words "Within the limit".

```
 WITHIN THE LIMIT                         OVER THE LIMIT
 ┌──────────────────────┐                 ╔══════════════════════╗  heavy dashed outline
 │ ░░░░░░░░             │                 ║ ////////////////////// ║  diagonal hatch
 │ ░ contents ░         │   (check)       ║ ///// contents //////  ║   (triangle !)
 │ ░░░░░░░░             │                 ║ ////////////////////// ║
 └──────────────────────┘                 ╚══════════════════════╝
   ✓ Within the limit  62%                  ⚠ Over the limit, overflow shown outside the outline
```

Hatch pattern (the classes read tokens, so the same markup serves both themes):

```svg
<svg role="img" aria-labelledby="t d" viewBox="0 0 120 80">
  <title id="t">Box fill, over the limit</title>
  <desc id="d">Contents need more room than the box holds. Over the limit.</desc>
  <defs>
    <pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect class="fill-over-tint" width="8" height="8"/>
      <line class="stroke-over" x1="0" y1="0" x2="0" y2="8" stroke-width="2.5"/>
    </pattern>
  </defs>
  <rect class="stroke-over" x="6" y="6" width="108" height="68" fill="url(#hatch)" stroke-width="4" stroke-dasharray="8 4"/>
</svg>
```

### Halloween motifs

- **Dark.** Line art in `--color-motif` (purple, about 5:1) and a pumpkin with a `--color-motif-warm` fill outlined in `--color-motif`. `Moon` (a pale moon in `--color-ink` at reduced size) sits top right, as in App 1, with `Bat` and `Cobweb` in the corner gutters. Motifs sit behind content (`z-index` below content, `pointer-events: none`, `aria-hidden="true"`) in reserved gutters and the header band, never under body text.
- **Light.** The same shapes redrawn with the light `--color-motif` strokes and a light pumpkin tint.
- No motif uses red or the primary yellow, so motifs cannot read as a status or as an action. Animation (a slow bat float) is allowed only when `prefers-reduced-motion` is not set to reduce.

### Theme changer component

```ts
// src/logic/theme.ts
export type ThemeId = "dark" | "light";
export const INITIAL_THEME: ThemeId = "dark";
export const THEME_ORDER: readonly ThemeId[] = ["dark", "light"];
export const themeReducer = (_prev: ThemeId, next: ThemeId): ThemeId => next;
export function nextThemeOnArrow(current: ThemeId, key: "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown"): ThemeId; // wraps
export function applyTheme(root: HTMLElement, t: ThemeId): void { root.dataset.theme = t; }
```

- **Initial dark.** `index.html` ships `<html lang="en" data-theme="dark">`, so the first paint is dark with no flash. `ThemeProvider` starts with `useState<ThemeId>(INITIAL_THEME)` and never reads `matchMedia`, `localStorage`, or a cookie. Dark is the Active_Theme on load whatever the system setting (Requirement 22.1).
- **Document-level token switching.** `theme.css` defines the dark tokens on `:root, [data-theme="dark"]` and the light tokens on `[data-theme="light"]`. Tailwind's `@theme` maps utility names to `var(--color-*)`. On change, `ThemeProvider` calls `applyTheme(document.documentElement, t)` in a layout effect. One attribute change restyles the whole page, every diagram class, and every motif in the same frame, within the 100 ms target. Calculator state, mode, preset, and Stage progress live in other state and are not touched (Requirement 22.5).
- **Control.** `ThemeChanger` uses the shared `RadioChoice` (a copy of Midnight's `MethodSelector`, generalized): `role="radiogroup"` with the visible label "Theme", two `role="radio"` choices shown as a moon icon (dark) and a sun icon (light), each an inline SVG with `aria-hidden="true"` and `pointer-events-none`, named "Dark theme" and "Light theme" from `FIXED.themeDark` and `FIXED.themeLight` through `aria-label` plus a `title` tooltip (`RadioChoice` options take optional `icon`, `ariaLabel`, and `title`; an `icon` replaces the visible label text), `aria-checked`, roving `tabIndex` (the selected radio is the tab stop), arrow keys move focus and select with wrap, Space or Enter selects. The selected choice shows a check mark as well as color. Each choice is at least 44 by 44 CSS pixels with 8 px between.
- **Announced.** On a change it calls the shared announcer with `PROSE.themeDark` or `PROSE.themeLight` ("Dark theme on." and "Light theme on."). Choosing the already selected theme does nothing and announces nothing.
- **No storage.** The component and provider have no storage call. A test spies on `Storage.prototype.setItem` and `document.cookie` writes. `check-static.mjs` is not extended; the spy test is the guard.
- **Placement.** In the `Shell` header beside the mode control, before the switcher link in tab order.

## Components and Interfaces

| Module | Responsibility | Key exports |
|--------|----------------|-------------|
| `logic/calc/*` | Builders, parse, calculate, trails, invariants | `buildBoxFill`, `buildConduitFill`, `buildMotor`, `evaluateConduit` |
| `logic/registry.ts` | Registry creation, erasing cast, narrowing read | `createCalcRegistry`, `eraseCalc`, `listCalculators` |
| `logic/filterCalculators.ts` | Build mode, draft predicate, filter | `getBuildMode`, `isDraft`, `checkedItems`, `filterCalculators` |
| `logic/numberCompare.ts` | Typed number parse and rounding compare | `parseTypedNumber`, `roundTo`, `sameNumber` |
| `logic/minimumAnswer.ts` | Minimum rule | `minimumAnswer`, `judgeSize` |
| `logic/options.ts` | Pools and deterministic option lists | `buildPools`, `buildOptions`, `WRONG_OPTION_CAP` |
| `logic/stageEngine.ts` | Stage reducer and checkers | `stepReducer`, `STAGE_ORDER`, `checkPick` |
| `logic/diagramModel.ts` | View models and fill share | `toDiagramVM`, `fillShareOf` |
| `logic/announce.ts` | State-change message | `announcement` |
| `logic/format.ts` | Number display: 4 decimals, no noise | `formatNumber`, `formatWithUnit`, `formatPercent` |
| `logic/resultRows.ts` | Result list rows, round-up line | `resultRows`, `roundUpLine`, `isRoundUpCase`, `formatOutput` |
| `logic/statusWords.ts` | Rule for a part or size set, status word | `ruleForPart`, `ruleForSet`, `statusWord` |
| `logic/theme.ts` | Theme state rule | `themeReducer`, `nextThemeOnArrow`, `applyTheme` |
| `logic/trailSets.ts` | Method availability, keyword grading | `availableMethods`, `defaultMethod`, `gradeKeyword`, `gradingInput` |
| `data/validateDataSet.ts` | Data test validator (tests import it; no production code does) | `validateDataSet` returning `DataIssue[]` |
| `ui/*` | Rendering only | `Shell`, `LiveCalculator`, `StepByStep`, `ModeControl`, `ThemeChanger`, `TrailPanel`, `NameplatePanel`, diagrams |

Modes: `ModeControl` is a radio group with "Live calculator" first and "Work it step by step" second, arrow wrap, and a check mark as the non-color selected state. Choosing step mode with no active preset shows "Choose a preset to start." and starts no stage. Presets are three buttons per calculator from `dataSet.presets`; the active one shows a check mark and clears when any input changes. A preset that points to a missing entry renders no button.

## Data Models

All types are in `src/data/types.ts`. The production files `boxFill.data.ts`, `conduitFill.data.ts`, and `motor.data.ts` ship with the structure and empty maps. **Every example below is fictional.** The same examples live in `test/fixtures/`, each file starting with "FICTIONAL FIXTURES. Not real NEC content.", and no production file imports them. Fixture numbers are chosen to be easy to follow and are not rule values.

### Common types

```ts
import type { CodeTrail, TableValue } from "@sentinel/skeleton-core";
import { makeTableValue } from "@sentinel/skeleton-core";

/** Same shape as TableValue, for non-numeric rule choices. App-owned. */
export type Checked<T> = { readonly value: T; readonly source: string; readonly nfpa_checked: boolean };
export function makeChecked<T>(value: T, source: string, nfpa_checked = false): Checked<T>; // throws on empty source

export type Key = string;                       // 1-80 chars, [a-z0-9-], unique within its map
export type Labeled = { readonly label: string }; // 1-80 chars

export type TrailSet = { readonly index?: CodeTrail; readonly toc: CodeTrail };

export type Precision = { readonly decimals: number; readonly words: string }; // decimals: integer 0..6

export type FieldRange = { readonly min: number; readonly max: number };

export type StageBlock = {
  readonly lookUp: readonly { id: string; prompt: string; group: string; usedKeyOutput: string }[];
  readonly doMath: { targetOutput: string; targetLabel: string; precision: Precision };
  readonly pickSize: readonly { id: string; prompt: string; candidatesOutput: string; direction: "min" | "max" }[];
};

export type PresetCommon = {
  readonly label: string;   // shipped labels: "4-inch square box", "#12 in 1/2-inch EMT", "5 HP motor"
  readonly why?: Partial<Record<"findRule" | "lookUp" | "doMath" | "pickSize", string>>; // one sentence each, founder-written
};

export type DataSetCommon = {
  readonly calcId: string;                  // 1-100 chars
  readonly calcLabel: string;               // 1-120 chars
  readonly founder_checked: boolean;
  readonly trails: TrailSet;
  readonly hint: string;                    // 1-500 chars, paraphrased
  readonly citation: string;                // names article, section, or table
  readonly ranges: Readonly<Record<string, FieldRange>>;       // by input name (FieldMeta source)
  readonly fieldUnits?: Readonly<Record<string, string>>;      // by input name
  readonly stages: StageBlock;
  readonly extraOptions?: Readonly<Record<string, readonly string[]>>; // key is a trail level or "keyword"
};
```

Compared with the earlier draft: `variants` and `names` are removed (cut), `direction` is added to each `pickSize` entry, and no fill-limit classes exist anywhere.

### Box fill data (`boxFill.data.ts`)

```ts
export type BoxEntry = Labeled & {
  readonly volume: TableValue;
  readonly rank: TableValue;               // order smallest to largest (O8); drives the Minimum_Answer
};
export type ConductorSizeEntry = Labeled & {
  readonly allowance: TableValue;
  readonly rank: TableValue;               // order smallest to largest
};
export type BoxFillRules = {
  readonly conductors: { readonly allowancesEach: TableValue; readonly citation: string };
  readonly clamps:     { readonly allowancesTotal: TableValue; readonly citation: string };
  readonly devices:    { readonly allowancesEach: TableValue; readonly citation: string };
  readonly grounds: {
    readonly thresholdCount: TableValue;
    readonly allowancesUpToThreshold: TableValue;
    readonly fractionPerExtra: TableValue;
    readonly citation: string;
  };
};
export type BoxFillPreset = PresetCommon & {
  readonly box: Key;
  readonly clamps: "none" | "present";
  readonly conductors: Readonly<Record<Key, number>>;   // count per conductor size
  readonly devices:    Readonly<Record<Key, number>>;   // devices whose largest connected conductor is that size
  readonly grounds:    Readonly<Record<Key, number>>;
};
export type BoxFillDataSet = DataSetCommon & {
  readonly boxes: Readonly<Record<Key, BoxEntry>>;
  readonly conductorSizes: Readonly<Record<Key, ConductorSizeEntry>>;
  readonly rules?: BoxFillRules;           // absent in the shipped file until supplied
  readonly presets: Readonly<Record<Key, BoxFillPreset>>;
};
```

Fictional example (do not copy into production):

```ts
// FICTIONAL. Made-up names, numbers, and sources.
export const fictionalBoxFill: BoxFillDataSet = {
  calcId: "fixture-box-fill",
  calcLabel: "Fixture box fill",
  founder_checked: false,
  trails: {
    index: {                                              // Index Keyword Lookup route (present for box fill)
      keyword: "fixture gizmo fill",
      legs: [[{ level: "index", value: "Fixture index entry, fixture subentry" },
              { level: "section", value: "Fixture Section F.1" }]],
    },
    toc: {                                                // Table of Contents Lookup route (always present)
      keyword: "fixture gizmo fill",
      legs: [[{ level: "chapter", value: "Fixture Chapter 1" },     // digit 1-9 required by the validator
              { level: "article", value: "Fixture Article F" },
              { level: "part",    value: "Fixture Part F.I" },     // omit when the Article has no Parts
              { level: "section", value: "Fixture Section F.1" }]],
    },
  },
  hint: "Fixture hint: count each kind of item on its own, then compare with the box.",
  citation: "Fixture Section F.1",
  ranges: { "conductors.fixture-size-1": { min: 0, max: 20 } },
  fieldUnits: { "conductors.fixture-size-1": "wires" },
  stages: {
    lookUp:   [{ id: "box", prompt: "Pick the box volume.", group: "boxes", usedKeyOutput: "box" }],
    doMath:   { targetOutput: "needed", targetLabel: "Volume the contents need",
                precision: { decimals: 1, words: "Round to one decimal place." } },
    pickSize: [{ id: "box", prompt: "Pick the smallest box that fits.", candidatesOutput: "box", direction: "min" }],
  },
  extraOptions: { keyword: ["fixture decoy keyword"] },
  boxes: {
    "fixture-box-a": { label: "Fixture box A", volume: makeTableValue(111.1, "Fixture Table F-1 (fictional)"),
                       rank: makeTableValue(1, "Fixture Table F-1 order (fictional)") },
    "fixture-box-b": { label: "Fixture box B", volume: makeTableValue(222.2, "Fixture Table F-1 (fictional)"),
                       rank: makeTableValue(2, "Fixture Table F-1 order (fictional)") },
    "fixture-box-c": { label: "Fixture box C", volume: makeTableValue(333.3, "Fixture Table F-1 (fictional)"),
                       rank: makeTableValue(3, "Fixture Table F-1 order (fictional)") },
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
    conductors: { allowancesEach: makeTableValue(1,  "Fixture Section F.1(a) (fictional)"), citation: "Fixture Section F.1(a)" },
    clamps:     { allowancesTotal: makeTableValue(1, "Fixture Section F.1(b) (fictional)"), citation: "Fixture Section F.1(b)" },
    devices:    { allowancesEach: makeTableValue(2,  "Fixture Section F.1(c) (fictional)"), citation: "Fixture Section F.1(c)" },
    grounds: {
      thresholdCount:          makeTableValue(4,    "Fixture Section F.1(d) (fictional)"),
      allowancesUpToThreshold: makeTableValue(1,    "Fixture Section F.1(d) (fictional)"),
      fractionPerExtra:        makeTableValue(0.25, "Fixture Section F.1(d) (fictional)"),
      citation: "Fixture Section F.1(d)",
    },
  },
  presets: {
    "fixture-preset": {
      label: "Fixture preset",
      box: "fixture-box-a", clamps: "present",
      conductors: { "fixture-size-1": 3, "fixture-size-2": 1 },
      devices:    { "fixture-size-1": 1 },
      grounds:    { "fixture-size-1": 2 },
      why: { findRule: "Fixture reason: this rule counts everything in the box." },
    },
  },
};
```

### Conduit fill data (`conduitFill.data.ts`)

```ts
export type ConduitEntry = Labeled & {
  readonly conduitType: string;            // groups trade sizes of one type
  readonly tradeSize: string;
  readonly rank: TableValue;               // order of trade sizes within the type (O8)
  readonly areas: {                        // the three printed columns of the conduit table
    readonly oneWire: TableValue;
    readonly twoWires: TableValue;
    readonly overTwo: TableValue;
  };
};
export type ConduitConductorEntry = Labeled & {
  readonly area: TableValue;               // conductor table area, one conductor
  readonly rank: TableValue;
};
export type ConduitRules = {
  readonly maxTotalCount: TableValue;      // upper end of the total count the data covers
  readonly roundUp: {
    readonly threshold: TableValue;        // decimal part at or above which the count rounds up
    readonly note: string;                 // founder wording, paraphrased
    readonly citation: string;
  };
};
export type ConduitPreset = PresetCommon & {
  readonly conduit: Key;
  readonly conductors: Readonly<Record<Key, number>>;   // count per conductor size; total at least 1
};
export type ConduitFillDataSet = DataSetCommon & {
  readonly conduits: Readonly<Record<Key, ConduitEntry>>;
  readonly conductors: Readonly<Record<Key, ConduitConductorEntry>>;
  readonly rules?: ConduitRules;
  readonly presets: Readonly<Record<Key, ConduitPreset>>;
};
```

The `threshold` field is a `TableValue` built with `makeTableValue`, with a source naming the section. No fill limit, no percent, and no share of an area is stored (Requirement 4.13).

Fictional example (additions only; common fields as in the box example). There is **no** `index` trail, only `toc`:

```ts
trails: {
  toc: {                                                  // Table of Contents Lookup only
    keyword: "fixture pipe fill",
    legs: [[{ level: "chapter", value: "Fixture Chapter 9" },
            { level: "table",   value: "Fixture Table F-3" }]],   // no row level exists in the grammar
  },
},
stages: {
  lookUp:   [{ id: "column", prompt: "Pick the printed area.", group: "areas", usedKeyOutput: "column" }],
  doMath:   { targetOutput: "totalArea", targetLabel: "Total conductor area",
              precision: { decimals: 2, words: "Round to two decimal places." } },
  pickSize: [{ id: "conduit", prompt: "Pick the smallest trade size that fits.", candidatesOutput: "conduit", direction: "min" }],
},
conduits: {
  "fixture-pipe-1": { label: "Fixture pipe size 1", conduitType: "fixture pipe", tradeSize: "fixture size 1",
    rank: makeTableValue(1, "Fixture Table F-3 order (fictional)"),
    areas: { oneWire:  makeTableValue(50, "Fixture Table F-3, one-wire column (fictional)"),
             twoWires: makeTableValue(30, "Fixture Table F-3, two-wire column (fictional)"),
             overTwo:  makeTableValue(20, "Fixture Table F-3, over-two column (fictional)") } },
  "fixture-pipe-2": { label: "Fixture pipe size 2", conduitType: "fixture pipe", tradeSize: "fixture size 2",
    rank: makeTableValue(2, "Fixture Table F-3 order (fictional)"),
    areas: { oneWire:  makeTableValue(90, "Fixture Table F-3, one-wire column (fictional)"),
             twoWires: makeTableValue(55, "Fixture Table F-3, two-wire column (fictional)"),
             overTwo:  makeTableValue(36, "Fixture Table F-3, over-two column (fictional)") } },
},
conductors: {
  "fixture-wire-1": { label: "Fixture wire 1", area: makeTableValue(4.4, "Fixture Table F-4 (fictional)"),
                      rank: makeTableValue(1, "Fixture Table F-4 order (fictional)") },
  "fixture-wire-2": { label: "Fixture wire 2", area: makeTableValue(6.6, "Fixture Table F-4 (fictional)"),
                      rank: makeTableValue(2, "Fixture Table F-4 order (fictional)") },
},
rules: {
  maxTotalCount: makeTableValue(30, "Fixture Table F-3 scope (fictional)"),
  roundUp: {
    threshold: makeTableValue(0.8, "Fixture Section F.2 (fictional)"),   // fictional; the real threshold is founder data
    note: "Fixture note: when every wire is the same size, round the count the area holds as this note says.",
    citation: "Fixture Section F.2",
  },
},
presets: {
  "fixture-preset": { label: "Fixture preset", conduit: "fixture-pipe-1",
                      conductors: { "fixture-wire-1": 3 } },
},
```

### Motor data (`motor.data.ts`)

```ts
export type MotorChoice = Labeled;
export type TableCurrentRow = {
  readonly motor: Key; readonly voltage: Key; readonly phase: Key;
  readonly current: TableValue;
};
export type MotorConductorEntry = Labeled & {
  readonly ampacity: TableValue;           // source names table and temperature column
  readonly rank: TableValue;
};
export type BreakerSizeEntry = Labeled & { readonly rating: TableValue };
export type MotorRules = {
  readonly conductorFactor: TableValue;    // times table current = minimum conductor ampacity
  readonly breakerFactor: TableValue;      // times table current = maximum breaker rating
  readonly breakerType: string;
  readonly betweenSizes: Checked<"down" | "up">;
  readonly breakerScopeMax: TableValue;    // upper end of the standard breaker list the data covers (founder data)
};
export type FounderNote = {
  readonly text: string;                   // founder-written, paraphrased
  readonly citations: readonly string[];   // each names an article, section, or table
};
export type MotorPreset = PresetCommon & {
  readonly motor: Key; readonly voltage: Key; readonly phase: Key;
  readonly sampleNameplate?: number;       // shown beside table current only when typed; never used in math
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
  readonly standingNote?: FounderNote;           // shown at all times
  readonly breakerExplanation?: FounderNote;     // why a small conductor can pass on a larger motor breaker
  readonly presets: Readonly<Record<Key, MotorPreset>>;
};
```

Fictional example (additions only):

```ts
stages: {
  lookUp:   [{ id: "row", prompt: "Pick the table current.", group: "tableCurrents", usedKeyOutput: "tableRow" }],
  doMath:   { targetOutput: "minAmpacity", targetLabel: "Minimum conductor ampacity",
              precision: { decimals: 1, words: "Round to one decimal place." } },
  pickSize: [
    { id: "conductor", prompt: "Pick the smallest conductor that passes.", candidatesOutput: "conductor", direction: "min" },
    { id: "breaker",   prompt: "Pick the largest breaker that passes.",   candidatesOutput: "breaker",   direction: "max" },
  ],
},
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
  "fixture-brk-3": { label: "Fixture breaker 3", rating: makeTableValue(125, "Fixture Table F-7 (fictional)") },
},
rules: {
  conductorFactor: makeTableValue(1.5, "Fixture Section F.3(a) (fictional)"),
  breakerFactor:   makeTableValue(2,   "Fixture Section F.3(b) (fictional)"),
  breakerType:     "fixture breaker type",
  betweenSizes:    makeChecked<"down" | "up">("down", "Fixture Section F.3(c) (fictional)"),
  breakerScopeMax: makeTableValue(125, "Fixture Table F-7 scope (fictional)"),
},
standingNote: {
  text: "Fixture note: table current sizes the wire and breaker. Nameplate current is for overload protection.",
  citations: ["Fixture Section F.3(d)"],
},
breakerExplanation: {
  text: "Fixture line: the breaker rule and the wire rule each start from table current but use different factors.",
  citations: ["Fixture Section F.3(e)"],
},
presets: { "fixture-preset": { label: "Fixture preset", motor: "fixture-motor-a", voltage: "fixture-volt-a", phase: "fixture-phase-a",
                               sampleNameplate: 77.7, chosenConductor: "fixture-cond-1", chosenBreaker: "fixture-brk-2" } },
```

### Rules about every data file

- Every table value is built with `makeTableValue(value, source, false)`. Every rule-sourced number (factors, thresholds, counts, fractions, scope ends, ranks) uses the same function with a `source` naming the section. Every non-numeric rule choice uses `makeChecked`. A value is trusted only after the founder sets `nfpa_checked` to `true`.
- A calculator is Draft until `founder_checked` is `true`, at least one Checked_Item exists, and every Checked_Item has `nfpa_checked === true`.
- Presets refer to Data_Set entries by key only and hold counts, which are inputs.
- Shipped files hold empty maps and absent `rules`. A calculator missing entries or rules returns `{ kind: "invalid", message: "Waiting for founder data." }` and is Draft.
- Text fields (hint, notes, Why_Sentences, round-up note, `extraOptions`) are founder data and are scanned by the content tests.
- `brokenData.ts` holds copies of the fictional data with one defect each: empty source, `NaN` value, dangling preset key, duplicate key, tied orders in one candidate list, a breaker rating above `breakerScopeMax`, a round-up threshold outside 0 to below 1, a pick with no wrong option, and a trail that fails `validateCodeTrail`.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Reflection done before writing: box invariants from 6.11 and 6.13 are folded into Properties 3 and 4; determinism for all three calculators (6.12, 7.11, 8.9) is Property 1; the old conduit "once over, stays over" property is removed; the minimum-answer rule (Requirement 23) is its own pair, Properties 21 and 22, apart from the stage checker for the other stages (Property 20), because they fail for different reasons; theme state is Property 29. UI-only criteria (layout, focus, tap size, motion, footer text, reading level, content scan) are example tests, not properties. All generators use fixtures from `test/fixtures/`.

### Property 1: Calculators are deterministic

*For any* of the three calculators and any valid fields, two calls to `calculate` with deeply equal fields return deeply equal results.

**Validates: Requirements 3.7, 6.12, 7.11, 8.9**

### Property 2: Invalid input returns an invalid result and never throws

*For any* of the three calculators and any fields that are missing, non-finite, outside the Data_Set range, or name an entry the Data_Set lacks (including clamps present with no conductor count above zero, a conduit total count below 1, and a motor combination with no table row), `calculate` returns `kind: "invalid"` with a non-empty message and does not throw.

**Validates: Requirements 3.9, 6.10, 7.3, 7.12, 8.10, 15.5**

### Property 3: Box category amounts match a reference model

*For any* valid box fill fields, `breakdown.conductors` equals the sum over sizes of count × allowance × the conductor rule; `breakdown.clamps` is zero without clamps and otherwise equals the clamp rule times the allowance of the largest conductor by rank among sizes with a count above zero, whatever the clamp count; `breakdown.devices` equals the sum over sizes of device count × the device rule × allowance; `breakdown.grounds` is zero for no grounds, flat at the threshold amount up to the threshold count, and rises by the fraction times the largest ground allowance for each ground beyond it; and `needed` equals the sum of the four.

**Validates: Requirements 6.3, 6.4, 6.5, 6.6, 6.7, 6.11, 6.13**

### Property 4: Box status, monotonic need, and order insensitivity

*For any* valid box fill fields, `overall` is `over` if and only if `needed > boxVolume`; raising any count by one does not lower `needed`; with all counts zero and no clamps `needed` is zero; and reordering the entries of the count maps leaves the result unchanged.

**Validates: Requirements 6.7, 6.8, 6.9, 6.11**

### Property 5: Conduit area column and mixed-size status

*For any* valid conduit fields, `totalCount` equals the sum of the counts; `allowedArea` equals the printed area of the column chosen by total count (one wire for 1, two wires for 2, over two above 2) and depends only on the conduit and the total count; `totalArea` equals the sum over sizes of count × conductor area; reordering sizes leaves the result unchanged; and when more than one size has a count above zero, `overall` is `over` if and only if `totalArea > allowedArea`, whatever the Round_Up_Threshold.

**Validates: Requirements 7.1, 7.2, 7.4, 7.6, 7.7, 7.8, 7.10**

### Property 6: Same-size round-up applies only to a single size

*For any* valid conduit fields in which exactly one size has a count above zero, `holdCount` equals the whole part of `allowedArea / conductorArea`, plus one when the decimal part is at or above the Round_Up_Threshold; `overall` is `over` if and only if the count is greater than `holdCount`; and *for any* conduit fields with two or more sizes counted, `numbers` has no `holdCount`.

**Validates: Requirements 7.5, 7.9**

### Property 7: Motor outputs come from table current and the Data_Set

*For any* valid motor fields, `tableCurrent` equals the Data_Set row for the motor, voltage, and phase; `minAmpacity` equals table current × the conductor factor; `maxBreaker` equals table current × the breaker factor; the smallest conductor is the lowest-rank entry with ampacity at least `minAmpacity`; the allowed breaker is a member of the standard list and follows `betweenSizes`; and no output is computed from the nameplate current.

**Validates: Requirements 8.2, 8.3, 8.6, 8.8, 8.13**

### Property 8: Nameplate changes nothing but the nameplate panel

*For any* valid motor fields and any two nameplate values (including none), the `CalcResult` and the `DiagramVM` are deeply equal; the nameplate panel is shown if and only if a nameplate value is entered; and the Standing_Note and Breaker_Explanation_Line view model is the same with and without a nameplate.

**Validates: Requirements 8.6, 8.7, 8.8, 11.8, 11.9, 11.17, 11.18**

### Property 9: Motor conductor and breaker are checked in opposite directions, independently

*For any* valid motor fields, the conductor status is `over` if and only if the chosen conductor's rank is below the smallest passing rank, the breaker status is `over` if and only if the chosen rating exceeds the allowed breaker, changing only the chosen breaker leaves the conductor status unchanged, and changing only the chosen conductor leaves the breaker status unchanged.

**Validates: Requirements 8.4, 8.5, 8.11, 8.12**

### Property 10: Every trail validates and grades itself correct

*For any* calculator and any valid fields, every trail returned by `trails(input)` is the same set for every input, passes `validateCodeTrail` with `ok: true`, and picks built from each trail's own steps make `gradeTrail` return `matched: true`.

**Validates: Requirements 9.1, 9.2, 9.4, 9.13**

### Property 11: Trail methods and rows

*For any* `TrailSet`, `availableMethods` is `["index", "toc"]` if the set has an Index route and `["toc"]` otherwise (so the conduit set offers Table of Contents Lookup only); the default is the first element; and the row model lists the keyword first, then exactly the steps of the selected trail in order, with a part row if and only if the trail has a part step.

**Validates: Requirements 7.13, 9.5, 9.6, 9.8, 9.9**

### Property 12: Keyword grading is the app's own

*For any* trail and any text, `gradeKeyword` accepts the text if and only if it equals the trail keyword after trim and lower casing, and the keyword result never changes the `gradeTrail` result for the other picks.

**Validates: Requirements 9.12, 13.3**

### Property 13: Draft predicate counts every checked item

*For any* Data_Set, `isDraft` is false if and only if `founder_checked === true`, at least one Checked_Item exists, and every Checked_Item (table values, rule-sourced values, and non-number rule choices) has `nfpa_checked === true`; setting `founder_checked` or any one Checked_Item to a value other than `true` makes it Draft.

**Validates: Requirements 4.2, 5.2, 5.11**

### Property 14: Production filter

*For any* list of calculator entries, the production result is a subsequence of the input in input order with no Draft entry, contains every non-Draft entry, does not change the input, and applying the filter to its own result returns the same result.

**Validates: Requirements 5.1, 5.3, 5.6, 5.9**

### Property 15: Development and test filter

*For any* list of calculator entries and a mode of development or test, the result has the input's length and order, and each `draft` flag equals `isDraft` of that entry's Data_Set.

**Validates: Requirements 5.4, 5.10**

### Property 16: Data validator reports every injected defect

*For any* valid fixture Data_Set and any single injected defect (empty `source`, non-finite value, missing `nfpa_checked`, duplicate key, preset pointing to a missing key, tied `order` within one candidate list, a breaker rating above `breakerScopeMax`, a Round_Up_Threshold outside 0 up to below 1, a pick with no wrong option, a trail that fails `validateCodeTrail`), `validateDataSet` returns at least one issue naming the Data_Set and the offending entry, and for the unmodified fixture returns none.

**Validates: Requirements 4.7, 4.8, 4.9, 4.14, 4.15, 9.3, 12.4, 13.17**

### Property 17: Diagram red state follows the status, per part

*For any* valid `CalcResult`, a `DiagramVM` part is `over` if and only if the matching `PartResult.status` is `over`; for motor the conductors part and the breaker part are `over` independently; an `over` part has the hatch marker and text containing "over", and a `within` part has the check marker and text containing "within".

**Validates: Requirements 11.4, 11.5, 11.6, 11.7, 11.10, 11.15**

### Property 18: Fill share is capped and proportional, and the description is complete

*For any* non-negative `needed` and positive `capacity`, `fillShareOf` lies in 0 to 1 and equals `needed / capacity` when that is at most 1; and *for any* valid `CalcResult`, `DiagramVM.description` contains the calculator label, the key numbers, and the `stateText` of every part, and `title` is non-empty.

**Validates: Requirements 11.1, 11.12**

### Property 19: Announcements only on a state change

*For any* previous part states and next part states, `announcement` returns `null` when the previous list is `null` or every part's `within`/`over` state is equal, and a non-empty sentence naming the changed part otherwise.

**Validates: Requirements 11.13**

### Property 20: Stage checker accepts the calculator's answers for the first three stages

*For any* fixture preset, picks built from the calculator's own `calculate` result and trails (each trail step, the used key, the target number at the Data_Set precision) are accepted at Find the rule, Look up the value, and Do the math, and a pick equal to none of them (a different step, a different key, a number that differs after rounding) is rejected at that stage.

**Validates: Requirements 13.3, 13.4, 13.5, 13.19**

### Property 21: Minimum-answer rule in Pick the size

*For any* fixture preset and any candidate list, `judgeSize` returns `minimum` for the within-limit candidate with the lowest `order` (highest for a `max` direction), `fitsNotMinimum` for every other within-limit candidate, and `wrong` for every over-limit candidate and every unknown key; and the reducer advances only on `minimum`, keeps the same stage, `accepted`, and a `notMinimum` feedback with the app line on `fitsNotMinimum`, and keeps the same stage with `wrong` feedback on `wrong`.

**Validates: Requirements 13.9, 13.10, 23.1, 23.2, 23.3, 23.4, 23.5, 23.8**

### Property 22: Live calculator marks every fitting size

*For any* fixture input and any candidate list, the Live status of each size equals the `status` in `calculate`'s `candidates`, whether or not that size is the minimum, and the Live view applies no minimum rule.

**Validates: Requirements 23.7, 23.9**

### Property 23: Reducer keeps state on a wrong pick and advances on a correct one

*For any* step state and any wrong or rejected pick, the new state has the same `stage` and `accepted`; *for any* correct final pick of a stage, `stage` becomes the next stage in `STAGE_ORDER` (or `done` after the last), and earlier accepted picks are unchanged; and a `leave` event drops the unaccepted picks.

**Validates: Requirements 13.2, 13.10, 13.11, 13.18**

### Property 24: Typed number forms compare equal

*For any* finite number and any text form of it that differs only by leading zeros, trailing decimal zeros, or a missing decimal point, `parseTypedNumber` succeeds and `sameNumber` against the original returns true at any precision from 0 to 6 decimals; and `sameNumber` is false when the values differ after rounding.

**Validates: Requirements 13.5, 13.6, 13.20**

### Property 25: Bad number text is rejected without throwing

*For any* string that is empty, whitespace, non-numeric, or non-finite text (for example "NaN", "Infinity", "1e5", "1,5"), `parseTypedNumber` returns `ok: false` with a message, never throws, and the reducer keeps the stage unchanged.

**Validates: Requirements 13.8**

### Property 26: Wrong options come from founder data, are capped at three, and are deterministic

*For any* fixture preset, stage, and pick, every wrong option in `buildOptions` is a member of the pool built from the Data_Sets and `extraOptions`, differs from the correct pick after `norm`, appears once, there are at most `WRONG_OPTION_CAP` (three) of them, the correct pick appears exactly once, and two calls with the same arguments return deeply equal results. *For any* Pick the size pool with at least one fitting non-minimum candidate and one over-limit candidate, the chosen wrong options include one of each kind.

**Validates: Requirements 13.16, 13.21, 13.22**

### Property 27: Switcher URL parsing

*For any* string, `parseSwitcherUrl` returns the string unchanged if it is 1 to 2048 characters and starts with `https://`, `http://`, or `/`, and returns `null` for every other string and every non-string.

**Validates: Requirements 18.2, 18.3**

### Property 28: Field parsing round trip

*For any* valid typed input of each calculator, `parseFields(toFields(input))` equals the input, and every preset key reference in a fixture resolves to the typed input its fields describe.

**Validates: Requirements 6.1, 7.1, 8.1, 12.1, 12.6**

### Property 29: Theme state

*For any* sequence of theme choices, the resulting theme equals the last choice (or `dark` for an empty sequence), the arrow-key rule over two choices always wraps to the other choice, and the mode, calculator, inputs, preset, and Stage state are unchanged by every choice.

**Validates: Requirements 22.1, 22.2, 22.3, 22.5**

### Property 30: Static check flags exactly the forbidden patterns

*For any* generated source text, `checkStatic` reports `network-call` if and only if the text contains `fetch`, `XMLHttpRequest`, `WebSocket`, or `sendBeacon` as a whole word; reports `deep-core-import` if and only if an import specifier contains `skeleton-core/` or `packages/skeleton-core`; and for non-test files reports `test-import` and `fast-check-import` only for matching specifiers.

**Validates: Requirements 1.4, 1.9, 1.10**

## Error Handling

| Situation | Behavior |
|-----------|----------|
| Missing, non-finite, out-of-range, or unknown-key field | `calculate` returns `{ kind: "invalid", message, field }`. The form shows the message next to the field with `aria-describedby`. The last valid result is not shown (Requirement 10.7). |
| Conduit total count below 1 | Invalid result with a plain message. No throw. |
| Shipped Data_Set is empty | Builders return invalid "Waiting for founder data." The calculator is Draft. Production hides it. Development shows the Draft badge and the waiting message. |
| Production filter returns nothing | One message of at most 120 characters: "Calculators are coming." Zero calculators, zero badges. |
| Conduit round-up threshold missing or out of range | Invalid result with a data message. The data test fails. |
| No conductor meets the minimum ampacity, or no standard breaker fits `betweenSizes` | Invalid result with a data message. |
| Pick the size candidate list has no fitting entry | `minimumAnswer` returns `null`; Pick the size shows "No size in the data fits." and the Live view marks every size over the limit. No throw. |
| Number text empty or not a plain decimal | Rejected with a plain message. Stage stays. |
| Registry duplicate or empty id | `createRegistry` throws. The startup test reports the id. |
| Registry entry that is not a calculator | `listCalculators` skips it. |
| `VITE_MIDNIGHT_CODE_HUNT_URL` missing or invalid | `parseSwitcherUrl` returns `null`. No link, no throw. |
| A preset points at a missing entry | No button renders for it. The data test fails and names the key. |
| Pick with no wrong option available | `buildOptions` returns `short: true`. The UI still renders the correct pick. The data test fails naming the calculator and stage. |
| Storage | Not used for presets, inputs, Stage progress, or theme (Requirements 10.9, 22.6). |

## Testing Strategy

**Both kinds of tests.** Example and component tests cover concrete screens. Property tests cover the pure logic across many generated inputs. Both are needed.

**Library and settings.** `vitest` with `jsdom` and `fast-check`, both in `devDependencies` only, the same pinned versions as `midnight-code-hunt`. Each correctness property is implemented by one `fc.assert(fc.property(...))` with at least 100 runs. Each test file carries the tag `Feature: dead-circuit-check, Property N: <title>` and a `Validates: Requirements ...` line. No property-testing library is written from scratch.

`fileParallelism` is false in `vite.config.ts`, so test files run one at a time. Measured on the Chromebook on Nov 26, 2026: with files in parallel the verify run failed twice, each time 1201 of 1202 tests passing, and one test went over its 5000 ms limit; one file at a time, all 1202 passed in 154 s. The 5000 ms limit stays as it is.

**Arbitraries** are in `test/support/arbitraries.ts`. They build fields from the fictional fixtures (valid, boundary, and invalid variants), random fixture Data_Sets with random `nfpa_checked` and `founder_checked` flags, random calculator entry lists, candidate lists with distinct and tied orders, random number-text forms, random theme sequences, and random source text for the static check. Generators hit these edges: clamps with no conductors, zero counts, ground counts at and across the threshold, total conduit count of 1, 2, and above 2, a single size versus mixed sizes, round-up decimals just below and at the threshold, nameplate absent or present, and empty or non-numeric number text.

**Invariants runner.** Core's `runInvariants` is not in the public entry. `test/support/runInvariants.ts` is an app-owned copy of its logic: for each `plugin.invariants[i]` it runs `fc.property(arbitraries[inv.id], (fields) => inv.check(fields, plugin.calculate(fields)))`, importing only from `@sentinel/skeleton-core`. A coverage test fails if a calculator declares an invariant with no arbitrary, naming the calculator id and the invariant id (Requirement 15.2). The declared conduit invariants are: total area equals the sum of count × area; total area does not fall when any count rises by one; order insensitivity; allowed area depends only on the conduit and total count; and, for mixed sizes, status is over if and only if total area exceeds allowed area. No "stays over as the count grows" invariant is declared.

**Example and component tests** (React Testing Library with `user-event`; no property tests for UI):

- Live calculator: first screen is Live calculator; input change updates the result; a preset fills every input; the over-limit label is in words; the Sentinel link is visible; the trail panel is present (21.1).
- Diagrams: red when over, not red within, text label in both, accessible description; motor parts turn red independently with their own words (21.2, 21.3).
- Motor view: the Standing_Note and Breaker_Explanation_Line show with no nameplate typed and with one; the side-by-side panel shows only when a nameplate is typed and has no warning state (21.3).
- Conduit tests: mixed sizes, total of 1 and 2 accepted, total below 1 rejected, printed column chosen by total count, round-up applied only when every conductor is the same size (21.11).
- Step by step: each stage accepts the right pick and rejects a wrong one; "35", "35.0", "35.00" accepted alike; precision words tied to the input; the Diagram fills as stages are accepted; Why_Sentence only when present; no timer or best time; end screen holds the path, answer, citation, hint, Sentinel link, and the return button (21.4).
- Pick the size tests: the minimum is accepted; a fitting non-minimum pick shows the helpful line, announces it, and does not advance; an over-limit pick shows the wrong message; at most three wrong options show; the Live calculator marks every fitting size within the limit (21.12).
- Filter and badge: Draft badge in development and test builds, none in production; hidden in production when `founder_checked` is not `true` though every value is checked (21.5).
- Trail panel: both methods with Index Keyword Lookup first and selected when an Index route exists, Table of Contents Lookup alone for conduit (21.6).
- Switcher: set, unset, and invalid values (21.7). Registry holds all three calculators and screens read through it (21.8).
- Theme changer: dark on load whatever the system setting, `document.documentElement.dataset.theme` switches on choice, keyboard operation with wrap, polite announcement, no `Storage` write and no cookie write, calculator state unchanged after a change (21.13).
- Accessibility (copy of Midnight's `accessibility.test.tsx` pattern): tab order, focus indicator, radio arrow wrap for mode and theme, focus moves to the stage heading and the end heading, exactly one live region, one `<h1>`, `lang="en"`, labelled inputs, error association, precision text tied to the number input (Requirement 17).
- Content tests (copied from Midnight's `test/content/`; the step-count scan lets the size fractions 1/2, 3/4, 1/4, and 1/8 through because trade sizes, box names, and motor ratings use them): `content-scan` and `copy-rules` over `copy/strings.ts`, the generic Pick the size lines, and the Data_Set text fields; `readingLevel`; `external` (no external image, font, or script request); `motion`; `tokens` (colors defined only in `theme.css`).
- **`contrast.test.ts`** parses both theme blocks of `theme.css`, converts each OKLCH token to sRGB, and checks every pair in the token table: ink, muted, primary, on-primary, over, over on over-tint, ok, and motif against the background and surface of each theme (4.5:1 for text, 3:1 for shapes and motifs), plus the dark red against the dark yellow for the hue gap. It is the authority for every ratio in this document; the ratios above are estimates.
- Data tests: `validateDataSet` over the fixtures (clean) and `brokenData.ts` (each defect reported); the shipped files passed with zero failures while empty (21.10); with the founder's values entered, `shipped.test.ts` requires zero issues for conduit fill, zero issues for box fill (its Index Section step takes its wrong options from the founder's `extraOptions` entry), and zero issues for motor, and `shipped.values.test.ts` runs the real Calculators on the real Data_Sets; exact preset labels and footer text.
- Display tests (Requirement 11 criteria 19 to 24): `LiveCalculator.display.test.tsx` renders the fictional fixtures and checks number formatting and units, plain labels, status words by rule on chips, parts, and diagram blocks, the absence of "Room left" and "Used" in the round-up case, and that no result text holds more than 4 decimals, "Rank", a code-style name, an empty value, "undefined", "null", or "NaN". `resultRows.property.test.ts` checks over fixture inputs, including round-up cases, that "Room left" is never negative and "Used" never above 100%. `ConduitDiagram.layout.property.test.ts` checks that circles never overlap and stay inside the wall for the within-the-limit fixture cases. `MotorDiagram.fit.test.tsx` checks that wrapped text fits inside each block.
- Verify wiring: `rootVerify.test.ts` as in Midnight.

**Property-based testing applies** to calculators, filter, stage engine, minimum-answer rule, number compare, option builder, view models, announcement rule, theme reducer, URL parse, static check, and data validator, because they are pure functions with large input spaces. It does not apply to React rendering, CSS, SVG drawing, layout, focus, tap size, motion, the fixed-token contrast check, the footer text, or the verify wiring. These use example tests.

**Not tested as properties on purpose.** The 100 ms update target (10.4, 10.5, 22.4) is not measurable in jsdom. Calculators are synchronous and the theme change is one attribute write, so the design meets it by construction. A light example test asserts the result and the theme attribute are updated in the same event turn as the input.
