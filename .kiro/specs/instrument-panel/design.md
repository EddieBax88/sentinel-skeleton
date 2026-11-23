# Design Document

## Overview

This design builds the requirements of `requirements.md` (commit d16c8a8) for Dead Circuit Check (`dead-circuit-check/`). It adds a rung to the Trail_Panel of the Live_Calculator and to the end screen of Work it step by step, a Readout, five Presets, a Count_Grid, a two-column desktop layout, the shared look (tokens, fonts, no art), and the tests that pin them. It changes no file in `packages/trail-rung` or `midnight-code-hunt/` (D11, Conflict 13). It carries out no Gated Edit now: section 10 lists them for the build.

**Fix round 1 (N4 in `requirements.md`, Nov 22, 2026).** After the build (commit 437ca27) the founder side measured three defects in a real browser: the Rung_Band sits far below the first screen, the Readout covers the first 45 px of the band when the page is scrolled to it, and the Meter reading breaks onto two lines in the row layout. Decisions F1 to F4 answer them. They change sections 2.12, 5.3, 7.3, 10.2 (Gated Edit 13), 11, and 12, and add section 5.5. Everything else in this file stands as built.

**Writing note.** This file is plain 7-bit ASCII. The fault state word has a long dash (U+2014) in the app. Here it is written `Open <U+2014> fault`, and every listing below that prints it shows `<U+2014>` where the dash is. Every printed listing in sections 6 to 10 comes from a script run on this branch; the scripts and the commit they ran at are named where they print.

**Facts the design rests on (all read from the files named).**

- The Shared_View (`packages/trail-rung/src/RungView.tsx`) prints the state word of each step from the `stateWord` prop in the DOM from the first render. It prints the light's unlit word whenever `frame.lightLit` is false and prints `meterPending` until `frame.done`. It sets `data-steps` (the contact count), `data-n` (the Position), and `data-rung` on its `<ol>`. `rung.css` reads eleven `--rung-*` names with no fallback and holds two media blocks (62rem for `data-steps` 0 to 4, 73rem for 5).
- The Shared_Sweep: `useRungSweep(input, { ticker, reducedMotion, onCue })` restarts whenever the key of `input` (the states and the lit flag) changes; `staticFrame(input, true)` is the final picture with no sweep; `SWEEP_TICK_MS` is 150; the last tick is the number of Closed states plus one.
- `LiveBody` (`LiveCalculator.tsx`) holds `fields` and `touched`, recomputes `plugin.calculate(fields)` on every render, and is keyed by the Calculator id, so its state resets when the Calculator changes. `TrailPanel.tsx` owns the chosen Method in its own `useState`. `PresetButtons.tsx` keeps the applied Preset in its own state.
- The motor Calculator returns a null status for a part whose size was not chosen (`motor.ts`). The shipped "5 HP motor" Preset chooses no size.
- Step mode (`StepByStep.tsx`, `stageEngine.ts`): `StepByStep` calls `plugin.calculate(presetFields)` and passes the result to `StepBody`. The reducer keeps `accepted.pickSize` as the list of accepted size keys, in the order of `stages.pickSize`. `StepBody` renders `StepEndScreen` when `state.stage` is `"done"`.

## Founder decisions this design follows

The decisions are recorded in `requirements.md` (D1 to D11 with their amendments, N1, the Gated Edit decisions, and the 15 answers). The ones that shape the structure:

- Series circuit (answer 2): no Contact after a Contact that is not Closed is Closed. The table is Requirement 1 criterion 14, and section 7 proves it with a script.
- The sweep plays on a Preset activation, on a First_Preset loaded by default (first load and a Calculator switch), and when the end screen opens. An input change, a Method change, and a theme change show the final state at once (answers 4 and 5).
- The end screen rung is built from the End_Result (answer 6). Section 2.9 shows where it comes from. The step mode can supply it, so nothing is listed under Blocked for it.
- `primary` keeps the focus ring, links, and the one primary action button. Headings, the app title, and selected choices use `ink` (answer 7).
- The Count_Grid wraps its size columns inside a group's row (answer 8). The form gets no new control (answer 9).
- No new test dependency. The real-browser measurement is a build-report step (answer 13).
- Fix round 1 (N4): the Preset buttons and the whole Trail_Panel come before the two columns at every width (F1); the band and the Trail_Panel heading get the scroll margin of `--readout-offset` (F2); the Meter reading stays on one line only if it can be done inside the fence (F3, section 5.5); the first screen is measured in a real browser against the numbers of F4.

## 1. Where each piece lives, and which piece owns which state

| Piece | File (new or changed) | Owns | Notes |
|---|---|---|---|
| Rung_Model_Function | `src/logic/rungModel.ts` (new) | nothing (pure) | `summarize` and `buildRungModel`. No React, clock, storage, or DOM. |
| End_Result | `src/logic/endResult.ts` (new) | nothing (pure) | `endResult` and `PICK_INPUT`. |
| First_Preset choice | `src/logic/presets.ts` (new) | nothing (pure) | `firstPreset`, `stepPresets`. |
| The words | `src/copy/strings.ts` (changed) | the strings | New FIXED entries (2.1). Preset labels move here (Requirement 5 criterion 12). |
| Data_Set Preset mark | `src/data/types.ts` (changed) | the `liveOnly` field | On `PresetCommon`. Set in `boxFill.data.ts` and `motor.data.ts`. |
| Live state: `fields`, `touched`, `activeId`, `sweepId` | `LiveBody` in `src/ui/LiveCalculator.tsx` (changed) | all four | `activeId` is the active Preset id or null. `sweepId` is null (no sweep) or a counter that starts a sweep. |
| Selected_Method | `TrailPanel` in `src/ui/TrailPanel.tsx` (changed) | the chosen Method | Still uncontrolled. Reports a change through `calc.onMethodChange`. |
| Rung drawing and sweep | `src/ui/RungPanel.tsx` (new) | the sweep tick (inside `useRungSweep`) | Maps the Rung_Model to the Shared_View props. |
| Tick_Source | `src/ui/providers.tsx` (changed) | the context `TickContext` | Default is the browser interval. Tests provide a fake. |
| Reduced_Motion flag | `src/ui/useReducedMotion.ts` (new) | nothing | Reads `matchMedia` once per mount. A missing `matchMedia` is "no preference". |
| Readout | `src/ui/Readout.tsx` (new) | nothing | Props only. Pinned by the `LiveBody` skeleton (section 5). |
| Count_Grid | `src/ui/CountGrid.tsx` (new) | nothing | Used by `InputForm`. |
| Page columns | `src/ui/PageColumn.tsx` (new), `src/ui/RungBand.tsx` (new) | nothing | Layout wrappers (section 5). |
| Step end screen rung | `StepBody` in `src/ui/StepByStep.tsx`, `src/ui/StepEndScreen.tsx` (changed) | `StepBody` builds the End_Result | `StepEndScreen` gets an optional `rung` node. |
| Fonts | `src/main.tsx`, `package.json`, `scripts/check-fonts.mjs` | nothing | Section 3. |
| Tokens | `src/styles/theme.css`, `src/styles/index.css` | the color values (theme.css only) | `index.css` sets the Rung_Tokens as references. |
| Shell | `src/ui/Shell.tsx` (changed) | the one polite live region | Conflict 11 changes (section 5). |

State that does not move: the chosen theme (`ThemeProvider`), the mode and Calculator choice (`App`), the step state (`StepBody`'s reducer). Nothing is stored in the browser.

## 2. Interfaces

Declarations only. Every name below is the name the build uses.

### 2.1 `src/copy/strings.ts` additions (FIXED, not PROSE)

```ts
export const FIXED = {
  // ...existing entries stay...
  contactClosed: "Closed",
  contactOpen: "Open",
  contactFault: "Open \u2014 fault",
  contactNoPower: "No power",
  railOneTag: "L1",
  railTwoTag: "L2",
  checkFill: "Fill check",
  checkConductor: "Conductor check",
  checkBreaker: "Breaker check",
  lightLabel: "Result",
  lightUnlitFault: "Open circuit",
  lightUnlitNone: "No result yet",
  meterBothClear: "Both checks clear",
  noValue: "--",
  presetFourInchSquareBox: "4-inch square box",
  presetOverfilledBox: "Overfilled box",
  presetTwelveAwgInHalfInchEmt: "#12 in 1/2-inch EMT",
  presetFiveHpMotor: "5 HP motor",
  presetUndersizedConductor: "Undersized conductor",
} as const;
```

The source file stays ASCII: the dash is the escape `\u2014`. The two limit words the Meter uses already exist in `STATUS_WORDS` ("Within the limit", "Over the limit", "Too small", "Over the maximum"). The Data_Set `label` field of each Preset holds the matching constant (`label: FIXED.presetOverfilledBox`), so each label has one literal. The Data_Set files import `FIXED` from `../copy/strings`; `strings.ts` imports nothing, so there is no import cycle.

### 2.2 `src/data/types.ts`

```ts
export type PresetCommon = {
  readonly label: string;
  /** True: shown on the Live calculator only, never offered in Step_By_Step. */
  readonly liveOnly?: boolean;
  readonly why?: Partial<Record<"findRule" | "lookUp" | "doMath" | "pickSize", string>>;
};
```

`boxFill.data.ts` gains `"overfilled-box": { label: FIXED.presetOverfilledBox, liveOnly: true, box: "sq-4-1-1-2", clamps: "none", conductors: { "12-awg": 13 }, devices: {}, grounds: {} }` after `"four-inch-square-box"`. `motor.data.ts` gains `"undersized-conductor": { label: FIXED.presetUndersizedConductor, liveOnly: true, motor: "5-hp", voltage: "208-v", phase: "three-phase", chosenConductor: "14-awg", chosenBreaker: "40-a" }` after `"five-hp-motor"`. Neither has `why`. `validateDataSet.ts` already accepts a Preset with no `why` (the outside-copy run passed `test/data`).

### 2.3 `src/logic/presets.ts`

```ts
import type { Fields } from "./fields";
export interface PresetLike { readonly id: string; readonly fields: Fields | null | undefined; readonly liveOnly?: boolean }
/** The first Preset that has a button (fields not null), or undefined when none has. */
export function firstPreset<T extends PresetLike>(items: readonly T[]): T | undefined;
/** The Presets that Step_By_Step offers: a button and not liveOnly. */
export function stepPresets<T extends PresetLike>(items: readonly T[]): T[];
```

`PresetItem` (in `PresetButtons.tsx`) gains `liveOnly?: boolean`. `presetItems` in `LiveCalculator.tsx` copies `liveOnly` from each Preset. `App.tsx` replaces its `usable` filter with `stepPresets(choices)`.

### 2.4 `src/logic/rungModel.ts`

```ts
import type { StepState, SweepInput } from "@sentinel/trail-rung";
import type { CalcResult } from "./calc/result";
import type { DiagramKind } from "./diagramModel";
import type { TrailRow } from "./trailSets";

export interface RungContact {
  readonly key: string;                 // "t0", "t1", ... for trail rows; "c0", "c1" for checks
  readonly kind: "trail" | "check";
  readonly label: string;               // level name, or the check label of FIXED
  readonly pick: string;                // row value, or the Check_Value, or FIXED.noValue
  readonly state: StepState;            // "closed" | "open" | "fault" | "unpowered"
}
export interface MeterModel { readonly reading: string; readonly stateWord?: string }
export interface RungSummary {
  readonly checks: readonly RungContact[];  // the Check_Contacts only
  readonly lit: boolean;
  readonly unlitWord: string;               // "" when lit
  readonly meter: MeterModel;
}
export interface RungModel extends RungSummary {
  readonly contacts: readonly RungContact[];  // trail contacts then checks
  readonly readout: MeterModel;               // equal to meter
  readonly sweepInput: SweepInput;            // { states, lit }
}
export interface RungModelInput {
  readonly kind: DiagramKind;
  readonly rows: readonly TrailRow[];
  readonly result: CalcResult;
}
export function summarize(kind: DiagramKind, result: CalcResult): RungSummary;
export function buildRungModel(input: RungModelInput): RungModel;
export function rowLabel(row: TrailRow): string;   // exported from trailSets.ts, used here
```

`rowLabel` is new in `trailSets.ts`. It takes the `KEYWORD_NAME` ("Keyword") and `levelName` (the capitalized level) that `TrailPanel.tsx` holds today, so the Trail_Panel and the rung use one function (`StepStage.tsx` keeps its own copy of the same two, which this design does not touch). The Calculator_Result is read through `result.kind`, each part's `id` and `status`, and the named numbers `needed`, `totalArea`, `tableCurrent`, `minAmpacity`, and `allowedBreaker`, formatted by `formatOutput` from `resultRows.ts`. The Check specifications (part id, label constant, value name, status rule) sit in one table inside `rungModel.ts`, keyed by `DiagramKind`. Statuses come only from `result.parts`; `numbers` is read for display text only (Requirement 1 criterion 9). The function takes no Data_Set: every label comes from `FIXED` and every value from `result.numbers` (approved by the founder, N2 answer 3; Requirement 1 criterion 1 says the same). **The Meter state word (Change M1, N2).** For box fill and conduit fill it is `STATUS_WORDS.limit.within` when lit and `STATUS_WORDS.limit.over` ("Over the limit") when the fill Check is the Fault_Contact. For the motor, when a Check is the Fault_Contact the state word is built from two stored strings: the Check label constant (`FIXED.checkConductor` or `FIXED.checkBreaker`), a colon and one space, and that Check's existing status word (`STATUS_WORDS.min.over`, "Too small", or `STATUS_WORDS.max.over`, "Over the maximum"). The result is "Conductor check: Too small" or "Breaker check: Over the maximum". The code joins the two strings with the template `${label}: ${word}`, the same pattern `diagramModel.ts` already uses for its part text, so no new word and no new string literal is stored. "Both checks clear" is unchanged. The Readout takes the same value as the Meter.

`summarize` serves the Readout, which does not need the trail rows. `buildRungModel` calls `summarize` and adds the trail contacts, so the Readout and the Meter come from one function.

### 2.5 `src/logic/endResult.ts`

```ts
import type { StageBlock } from "../data/types";
import type { CalcResult } from "./calc/result";
import type { Fields } from "./fields";
/** Which Calculator input a Pick the size list fills. Keyed by `candidatesOutput`. */
export const PICK_INPUT: Readonly<Record<string, string>> = {
  box: "box", conduit: "conduit", conductor: "chosenConductor", breaker: "chosenBreaker",
};
export function endResult(
  calculate: (fields: Fields) => CalcResult,
  presetFields: Fields,
  pickSize: StageBlock["pickSize"],
  accepted: readonly string[],
): CalcResult;
```

`endResult` copies `presetFields`, writes `accepted[i]` into `PICK_INPUT[pickSize[i].candidatesOutput]` for each `i` that has a mapping, and returns `calculate` of that copy. The map follows `labels.ts` (`answerLabel` already switches on the same four `candidatesOutput` strings). A Data_Set with another list name gets no write, and its result is the Preset's own result.

### 2.6 `src/ui/providers.tsx` additions and `useReducedMotion`

```ts
import type { TickSource } from "@sentinel/trail-rung";
export const browserTicker: TickSource;          // setInterval(cb, ms) returns a cancel function
export const TickContext: React.Context<TickSource>;   // default: browserTicker
export function useTickSource(): TickSource;

// src/ui/useReducedMotion.ts
export function useReducedMotion(): boolean;     // matchMedia("(prefers-reduced-motion: reduce)").matches, false when matchMedia is missing
```

### 2.7 `src/ui/RungPanel.tsx`

```ts
import type { RungModel } from "../logic/rungModel";
export interface RungPanelProps {
  readonly model: RungModel;
  /** null: draw the final state at once. A number: play the sweep; a new number replays it. */
  readonly sweepId: number | null;
}
export function RungPanel(props: RungPanelProps): JSX.Element;
```

`RungPanel` maps the model to `RungView` props: `steps` (key, label, `position` = index + 1, `state`, `stateWord` from FIXED by state, `pick`), `railTags` `[FIXED.railOneTag, FIXED.railTwoTag]`, `light` `{ label: FIXED.lightLabel, unlitWord: model.unlitWord }`, `meter` = `model.meter`, `meterPending` = `model.meter` (answer 3), and `frame`. For `sweepId === null` the frame is `staticFrame(model.sweepInput, true)`. For a number it renders an inner `SweptRung` with `key={sweepId}` that calls `useRungSweep(model.sweepInput, { ticker: useTickSource(), reducedMotion: useReducedMotion() })`. The `key` replays the sweep when the same Preset is activated twice, which the hook alone would not do (its own key is the states). Under Reduced_Motion the hook starts at the last tick and starts no interval. No `onCue` is passed (no sound).

### 2.8 `src/ui/TrailPanel.tsx` (the new prop)

```ts
export interface TrailCalc {
  readonly kind: DiagramKind;
  readonly result: CalcResult;
  readonly sweepId: number | null;
  readonly onMethodChange?: () => void;
}
export interface TrailPanelProps {
  dataSet: AnyDataSet;
  buildMode: BuildMode;
  calc: TrailCalc;          // the one new prop
}
```

`TrailPanel` keeps its heading, the "Unconfirmed trail" label, the Method `RadioChoice`, the hint, and the citation. It replaces the `<ol>` of `trail-row` items with `<RungBand><RungPanel model={buildRungModel({ kind, rows, result })} sweepId={sweepId} /></RungBand>`, where `rows = rowsFor(dataSet.trails, method)`. Its `setChosen` also calls `calc.onMethodChange?.()`.

### 2.9 Step mode: where the End_Result comes from

`StepByStep` already holds `plugin`, `presetFields`, and `result = plugin.calculate(presetFields)`. `StepBody` already calls `listCalculators(registry)`, so it finds the plugin again with `.find((p) => p.id === calcId)`. When `state.stage === "done"`, `StepBody` computes, in a `useMemo` keyed by `state.accepted.pickSize` and `presetFields`:

```
endRes   = endResult(plugin.calculate, presetFields, dataSet.stages.pickSize, state.accepted.pickSize ?? [])
rungMdl  = buildRungModel({ kind, rows: rowsFor(dataSet.trails, state.method), result: endRes })
```

and passes `rung={<RungPanel model={rungMdl} sweepId={1} />}` to `StepEndScreen`. `state.method` is the Method the user worked in Find the rule (`setMethod` changes it only while that Stage is open). The accepted sizes are the Minimum_Answers, whose candidate status is "within" by definition (`minimumAnswer` filters on `status === "within"`), so every Check of the End_Result is "within" and the rung is all Closed with the Light lit, derived from the result and not asserted. Section 7 shows the "5 HP motor" case (`14-awg`, `40-a`): conductors within, breaker within, lit. `StepEndScreen` gets the optional prop `rung?: ReactNode`; the existing tests pass no `rung` and are unchanged.

### 2.10 `src/ui/Readout.tsx`

```ts
export interface ReadoutProps { readonly reading: string; readonly stateWord?: string }
export function Readout(props: ReadoutProps): JSX.Element;
```

### 2.11 `src/ui/CountGrid.tsx` and `InputForm`

```ts
export interface CountGridSpec {
  readonly groups: readonly { readonly id: string; readonly label: string; readonly unit: string }[];
  readonly sizes: readonly { readonly key: string; readonly label: string }[];
  /** The input name of one cell, for example "conductors.12-awg". */
  readonly fieldName: (groupId: string, sizeKey: string) => string;
}
export interface CountGridProps {
  readonly spec: CountGridSpec;
  readonly meta: Readonly<Record<string, FieldMeta>>;
  readonly fields: Fields;
  readonly error?: { field: string; message: string } | null;
  readonly onChange: (name: string, value: string) => void;
}
export function CountGrid(props: CountGridProps): JSX.Element;
```

`InputFormProps` gains `grid?: CountGridSpec`. When `grid` is set, `InputForm` renders every descriptor that is not a grid cell as it does today and renders one `CountGrid` where the first grid cell would have been (box and clamps come first in `buildInputs`, so the grid follows them). `LiveBody` builds the spec for box fill from `ds.conductorSizes` (sizes, in Data_Set order) and the three groups of `BOX_GROUPS` (labels "Conductors", "Devices", "Equipment grounds") with `ds.fieldUnits?.[group] ?? ""`. Conduit and motor pass no `grid`.

### 2.12 `PresetButtons` and `LiveBody`

```ts
export interface PresetButtonsProps {
  presets: readonly PresetItem[];
  current: Fields;
  onApply: (fields: Fields, id: string) => void;
  /** When defined, overrides the internal applied Preset: the id to mark, or null for none. */
  activeId?: string | null;
}
```

`LiveBody`:

```
const first = firstPreset(presets);
const [fields, setFields]     = useState<Fields>(() => first?.fields ?? {});
const [activeId, setActiveId] = useState<string | null>(() => first?.id ?? null);
const counter                 = useRef(first ? 1 : 0);
const [sweepId, setSweepId]   = useState<number | null>(() => (first ? 1 : null));
setField(name, value):  setTouched(true); setFields(...); setActiveId(null); setSweepId(null);
applyPreset(fields, id): setTouched(true); setFields(fields); setActiveId(id); counter.current += 1; setSweepId(counter.current);
onMethodChange():        setSweepId(null);
```

The `choosePreset` line shows when `!touched && activeId === null`. The result, the Diagram, the Readout (`summarize(kind, result).meter`), and the `TrailCalc` are all derived from `fields` on each render, so they update in the event turn of an input change (Requirement 2 criterion 4). `PresetButtons.test.tsx` renders `PresetButtons` without `activeId`, so its internal behavior and its three tests are unchanged.

**Render order of `LiveBody` after fix round 1 (F1).** `PresetButtons` and the `PROSE.choosePreset` line (which shows when `!touched && activeId === null`) move out of the controls section into a `PageColumn` (`src/ui/PageColumn.tsx`, which exists) placed after the Readout bar. `TrailPanel` moves from after the columns to before them. `LiveBody` keeps all its state and its props (`PresetButtons` gets the same props), and `PresetButtons`, `TrailPanel`, `RungBand`, and `PageColumn` change no interface. The render order is: Readout bar, `PageColumn` (Preset buttons and the line), `TrailPanel`, `[data-columns]` (the controls section holds the `InputForm` only; the result section as before), the study-aid line. The study-aid line is not named by F1. It stays the last child of `.live`, as it was, so it now follows the columns.

## 3. How `dead-circuit-check` resolves `@sentinel/trail-rung`, and the order of `npm run verify`

**Files that change** (all inside `dead-circuit-check/` except the root lock file; none of them is edited now):

| File | Change |
|---|---|
| `package.json` | `dependencies` gain `"@fontsource/barlow-condensed": "5.3.0"`, `"@fontsource/ibm-plex-mono": "5.3.0"`, `"@sentinel/trail-rung": "0.1.0"`. `scripts` gain `"check:fonts": "node scripts/check-fonts.mjs"`, and `verify` becomes `npm run typecheck && npm run check:static && npm run test && npm run build && npm run check:bundle && npm run check:fonts`. |
| `vite.config.ts` | `resolve.alias["@sentinel/trail-rung"]` is `fileURLToPath(new URL("../packages/trail-rung/src/index.ts", import.meta.url))`, beside the Core alias. `resolve.dedupe` is `["react", "react-dom"]`, so the package source (which sits outside the app folder) and the app share one React. |
| `tsconfig.json` | `paths["@sentinel/trail-rung"]` is `["../packages/trail-rung/src/index.ts"]`, beside the Core path. |
| `src/main.tsx` | Three imports before `./styles/index.css`: `@fontsource/barlow-condensed/latin-600.css`, `.../latin-700.css`, `@fontsource/ibm-plex-mono/latin-500.css`. |
| `scripts/check-fonts.mjs`, `scripts/check-fonts.test.ts` | Copies of the Midnight_Code_Hunt files, unchanged. |
| `src/alias.trail-rung.smoke.test.ts` | New. Imports `RungView`, `staticFrame`, `sweepFrame`, `useRungSweep`, `SWEEP_TICK_MS` and checks they are defined. |
| root `package-lock.json` | Updated by the one `npm install` of Tier 1, with a diff that adds entries and removes none (the trail-rung build report records that npm 11.4.2 can drop `libc` metadata, so the diff is checked). |

**How each task resolves the package.**

- **dev** (`vite`): the alias sends `@sentinel/trail-rung` to the package source. The package `index.ts` imports `./rung.css`, which Vite handles as a stylesheet.
- **typecheck** (`tsc -p tsconfig.json --noEmit`): `paths` sends the import to the same source; the ambient `*.css` module type comes from `vite/client`, which the app `tsconfig.json` already lists in `types`.
- **test** (`vitest`): `vite.config.ts` is the test config, so the alias applies. The jsdom tests render `RungView` with its real stylesheet import (Vitest handles CSS imports as empty modules).
- **build** (`vite build`): Rollup bundles the package source and its stylesheet into the app output.
- **Vercel**: the build runs the same `vite build`, with the alias path `../packages/trail-rung/src/index.ts` exactly as the Core alias does today. `dedupe` keeps one React when the install does not hoist it. The Vercel project settings are outside the repository and are not checked here; the founder checks the deployed preview after the build (the same step the trail-rung build report names for Midnight_Code_Hunt).

**Run in the outside copy** (the repository files copied, `npm ci` for the three workspaces, then the edits above made by hand): with a real `RungView` import in `src`, `tsc --noEmit` exit 0; `vite build` bundled the rung stylesheet once (one `tr-rung` rule set in `dist/assets/*.css`); `check-static.mjs`, `check-bundle.mjs`, and `check-fonts.mjs` each exit 0; the smoke test and the copied `check-fonts.test.ts` pass. The copied `check-fonts.test.ts` fails before the dependency line `"@sentinel/trail-rung": "0.1.0"` is in `package.json` (its test "pins the two font packages and the workspace package to exact versions" reads it), and passes after.

**Order of the root `npm run verify`.** The root script is `npm run verify --workspaces --if-present`. npm runs the workspaces in the order of the root `workspaces` list with `packages/*` expanded alphabetically. Printed with `npm exec --workspaces` in the outside copy:

```
checked-facts-mcp   verify: typecheck, test, check:source, check:bundle
skeleton-core       verify: typecheck, test, build, build:test-utils, check:boundary
trail-rung          verify: typecheck, check:boundary, test
midnight-code-hunt  verify: typecheck, check:static, test, build, check:bundle, check:fonts
dead-circuit-check  verify: typecheck, check:static, test, build, check:bundle, check:fonts
```

Dead_Circuit_Check runs last. `trail-rung` runs before it, so a package defect stops the run before the app. The first failing workspace stops the root run.

## 4. How each existing gate is met

| Gate | How it is met |
|---|---|
| `scripts/check-static.mjs` | It scans every `src` file, comments included, for `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`; for an import specifier that contains `skeleton-core/` or `packages/skeleton-core`; for an import from `test/` or a `fixtures` folder in a non-test file; and for `fast-check` in a non-test file. The new code uses `setInterval` only inside `browserTicker`. It imports `@sentinel/trail-rung` (not a Core specifier). `clearInputs.ts` lives under `test/support` and is imported only by `*.test.tsx` files. The four network words are kept out of every new comment. |
| `scripts/check-bundle.mjs` | It fails when `dist` holds the text `fast-check`. No new `src` file imports `fast-check`, and the package source does not (its tests are not part of the app graph). Outside-copy run: exit 0. |
| `check:fonts` | New script, copied from `midnight-code-hunt/scripts/check-fonts.mjs`. It fails when a text file under `dist` holds an `http` address inside `url(...)` or an `http` address ending `.woff2`, `.woff`, `.ttf`, or `.otf`, and when `dist` holds no `.woff2`. `verify` runs it after `check:bundle`. The copied test uses temporary folders (the Planted_Cases of G-09). Outside-copy run: exit 0, six font files in `dist`. |
| `test/content/content-scan.test.ts` | It scans `src`, `test/fixtures`, `docs`, `index.html`, `README.md`, and `.env.example` for every rule in `test/support/bannedTerms.ts`. All 15 new strings of D1, and the label "Undersized conductor" of N1, were run against the whole list: no match (requirements.md, "Checked, no clash"; the N1 label was run again for this design). New comments avoid the whole word "tab" (write "keyboard focus"), step counts, gendered pronouns, and the network words. Preset labels are in `strings.ts`, which the scan reads. |
| `test/content/external.test.ts` | It scans `index.html`, every `src` CSS file, and every `src` code file for a remote `url()`, `@import`, `src` attribute, remote import, `new FontFace`, `fetch`, or zoom lock. The fonts come in through bare imports of `@fontsource/...css`, which are not addresses. No CSS file gains a `url()`. `index.html` is unchanged. Outside-copy run with the fonts bundled: pass, no edit. |
| `test/content/tokens.test.ts` | It allows a hex value, a color function, a named color, or a palette class only in `theme.css`. New code uses token class names (`bg-panel`, `text-live`, `stroke-fault`, and so on), no palette class, no color word before `;`, `,`, `)`, `}`, or a quote. `index.css` holds `var(--color-...)` references only. The Red_Token count moves to `--color-fault` (Gated Edit 2 e). Outside-copy run with the new tokens: pass after the edit. |
| `test/content/contrast.test.ts` | It parses `--color-*` tokens from `theme.css`, so the new tokens must be in the `@theme` block and in the `[data-theme="light"]` block. Gated Edit 2 (d) adds alias resolution after the merge, the new token lists, and the hue test. Section 9 prints the matrix; no pair is below its limit. Requirement 12 criterion 12 adds the pairs of Requirement 4. |
| `test/content/motion.test.ts` | Every `animate-*` class must carry `motion-safe:`. The art, the only users, is removed, and the new code adds none. No CSS `animation` or `transition` is added. The global reduce rule in `index.css` stays. The sweep is a JavaScript interval (Requirement 10 criterion 3), not CSS. |
| `test/content/readingLevel.test.ts` | It measures `PROSE` and Data_Set sentences (`hint`, `prompt`, `note`, `text`, and every `why`). No `PROSE` entry is added. The new strings are labels in `FIXED`. The two new Presets have no `why`. |
| `test/content/copy-rules.test.ts` | It scans every string literal and JSX text in `src` for step-count and time-savings patterns, for Method names that are not the two exact labels, and for the words "Guided" and "Timed", and it checks the Stage names. The new literals were run: no match. New JSX text must not start a pattern (for example "first step"); the rung shows words from `FIXED` only. |
| `test/content/storage.test.ts` | No storage is read or written; `activeId`, `sweepId`, and the Method are component state. |
| Core boundary checks | (1) `check-static` blocks deep Core imports. (2) `packages/skeleton-core` keeps its own `check:boundary` (no React), and nothing in this design touches it. (3) `packages/trail-rung` keeps its `check:boundary` (no color literal, no app name, no network word in the package). (4) Requirement 1 criterion 5 of the `dead-circuit-check` spec: the build report prints `git diff --stat <base>..HEAD -- packages/skeleton-core packages/trail-rung midnight-code-hunt`, which must be empty. |
| `scripts/rootVerify.test.ts` | It reads the root workspace list, which already holds `packages/*`; no change. |

## 5. The page skeleton

### 5.1 Shell (Conflict 11)

```
<div class="relative isolate flex min-h-screen flex-col">                      <- "overflow-hidden" removed
  <header class="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 pt-4 md:flex-row md:items-center md:justify-between">
    <h1 class="font-label text-2xl font-bold text-ink md:text-3xl">Dead Circuit Check</h1>   <- was text-primary
    <div class="flex flex-wrap items-center gap-2"> <ThemeChanger/> <SwitcherLink/> </div>
  </header>
  <div class="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 pt-2"> mode control, calculator picker </div>
  <main class="flex w-full flex-1 flex-col"> {screen} </main>                   <- was "mx-auto ... max-w-3xl px-4 py-4"
  <Footer/>
  <div role="status" aria-live="polite" aria-atomic="true" class="sr-only"/>     <- the one live region, unchanged
</div>
```

The four motif components and the `motifs/` folder go. `max-w-3xl` becomes `max-w-6xl` on the header and the mode area, so their left edge matches the Live columns. `body { overflow-x: hidden }` in `index.css` stays as it is; the browser measurement of Requirement 6 criterion 6 overrides it (`body { overflow-x: visible !important }`) so that a real overflow shows. `main` no longer sets a width, a padding, or a gap, so a full-width band can sit in it.

### 5.2 Two wrappers

- `PageColumn` (`src/ui/PageColumn.tsx`): `<div class="mx-auto w-full max-w-6xl px-4 py-2"><div class="flex max-w-3xl flex-col gap-2">{children}</div></div>`. It gives the non-Live screens (Step stages, the Preset choice, the production empty message, the waiting message, the cannot-start message) the left edge of the header and a 48rem text column.
- `RungBand` (`src/ui/RungBand.tsx`): `<div data-band="rung" class="w-full">{children}</div>`. It has no padding, no width cap, and no display other than block.

### 5.3 Live_Calculator at 390 and at 1280 CSS pixels

One markup. The only differences are the `lg:` variants (`lg` is 64rem, 1024 CSS pixels).

```
<main class="flex w-full flex-1 flex-col">
 <div class="live flex w-full flex-col" data-live>                              <- tall parent of the Readout
  <div class="pointer-events-none sticky top-0 z-10" data-readout-bar>          <- full width, transparent
   <div class="mx-auto grid w-full max-w-6xl grid-cols-1 lg:grid-cols-2 lg:gap-6 lg:px-4">
    <div class="pointer-events-auto flex flex-wrap items-center gap-x-3 border-b border-hairline bg-panel px-4 py-2 lg:col-start-2 lg:rounded-md lg:border"
         data-testid="readout">
     <span class="font-mono text-xl leading-7 text-ink">29.25 cu in.</span>
     <span class="font-label text-base uppercase leading-5 tracking-wider text-ink">Within the limit</span>
    </div>
   </div>
  </div>
  <div class="mx-auto w-full max-w-6xl px-4 py-2">                              <- PageColumn (fix round 1, F1)
   <div class="flex max-w-3xl flex-col gap-2"> <div role="group" aria-label="Presets">...buttons...</div> the line "Choose a preset..." when it shows </div>
  </div>
  <section aria-labelledby="trail-panel-heading" class="flex w-full flex-col gap-3 pb-4" data-trail-panel>   <- the Trail_Panel is the band, now before the columns (F1)
   <div class="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4"> h2, "Unconfirmed trail", Method choice </div>
   <div data-band="rung" class="w-full"> <div class="tr-rung" data-steps="5">...</div> </div>              <- the Shared_View
   <div class="mx-auto flex w-full max-w-6xl flex-col gap-1 px-4"> hint, citation </div>
  </section>
  <div class="mx-auto grid w-full max-w-6xl grid-cols-1 gap-6 px-4 py-4 lg:grid-cols-2" data-columns>
   <section aria-label="Inputs" class="flex flex-col gap-4 lg:col-start-1"> InputForm (box, clamps, Count_Grid) </section>
   <section aria-labelledby="live-result-heading" class="flex flex-col gap-4 lg:col-start-2">
     h2 "Result", Diagram, Status_Labels, result list, size marks, nameplate panel, Sentinel link, motor notes
   </section>
  </div>
  <p class="mx-auto w-full max-w-6xl px-4 pb-4 text-muted" data-testid="study-aid-line">...</p>
 </div>
</main>
```

| | 390 | 1280 |
|---|---|---|
| Readout | full-bleed bar, 390 wide, pinned at the top | 548 px wide, right column x-range, pinned at the top |
| Columns (after the Trail_Panel, F1) | one (`grid-cols-1`), controls first, then the result | two (`lg:grid-cols-2`): 1152 px container, 16 px side padding, 24 px gap, 548 px each |
| Rung_Band | 390 wide, no padding. Column layout for every Contact_Count | 1280 wide, no padding. Row layout when the Contact_Count is 5 or less (and the 73rem threshold is met for 5) |
| Trail_Panel text (heading, Method, hint) | 390 wide, `px-4` | centered in 1152, `px-4` |

**Where the band sits.** `data-band="rung"` is a child of the Trail_Panel `<section>`, which is a child of `.live`, which is a child of `<main>`. The chain from the rung to `<main>` is `section.flex.flex-col.w-full` then `div.live.flex.flex-col.w-full` then `main.flex.flex-col.w-full`. Every one of them is a block-direction flex column with no width cap, no padding, and no grid. The two columns are the sibling `[data-columns]`, which now follows the Trail_Panel (F1), and the band is not inside it. So a Row_Layout rung (`min(78rem, 100vw - 2rem)` wide, centered by its own margin) sits in a parent as wide as the page content area. The band content box is `100vw` minus a vertical scrollbar of at most 17 px, and the rung is at most `100vw - 32px`, so the rung is never wider than its parent (the margin is `(parent - rung) / 2`, at least 7.5 px).

**The placement contract** that the guard tests (G-06) check, in the DOM and in class names: from the `.tr-rung` element up to and including `<main>`, no element has a class that is `grid`, `inline-grid`, `grid-cols-*`, `flex-row*`, `flex-wrap`, `max-w-*`, `w-<number>`, `w-[...]`, `px-*`, `pl-*`, `pr-*`, `p-*`, `overflow-*`, or `columns-*` (with or without a variant prefix), and every element that has the class `flex` also has `flex-col`.

**How the Readout is pinned.** `[data-readout-bar]` is `position: sticky; top: 0` inside `.live`, whose height spans the Readout, the Preset buttons, the band, the columns, and the study-aid line. No element from the Readout bar up to `<html>` has `overflow` other than `visible` (the Shell root loses `overflow-hidden`, and `body`'s `overflow-x: hidden` propagates to the viewport because `html` is `visible`, so it does not clip the sticky bar). The bar is transparent and `pointer-events-none`, and the Readout box inside it is `pointer-events-auto`, so the empty left half of the bar at 1280 does not block a click on the controls under it. At 1280 the Readout sits in the right column's x-range (`lg:col-start-2`) and stays there as the page scrolls, including over the band.

**Scroll padding that keeps a focused control clear.** `index.css` gains

```
:root { --readout-offset: 4.5rem; }
.live :is(a[href], button, input, select, textarea, [tabindex]) { scroll-margin-top: var(--readout-offset); }
```

4.5rem is 72 CSS pixels. The tallest Readout is 66 px (below), so when the browser scrolls a focused control into view, it leaves at least 6 px between the bottom of the Readout and the control. The Rung_Band's own Method radios are inside `.live`, so they get the same margin. The guard G-07 checks the rule, the sticky classes, and the absence of a clipping ancestor. The band and the Trail_Panel heading are not controls, so the rule above does not reach them: section 5.5 adds their margin (F2).

**The Readout height, in CSS pixels.** Heights come from fixed line heights, so they do not depend on the font that loads. Reading: `text-xl leading-7` (20 px size, 28 px line). State word: `text-base leading-5` (16 px size, 20 px line). Padding `py-2` (8 px top and 8 px bottom). Border: 1 px bottom at narrow widths, 1 px top and bottom from `lg`.

| Width | Lines | Height |
|---|---|---|
| 320 | one line (reading, 12 px gap, and word fit in 288 px) | 8 + 28 + 8 + 1 = **45 px** |
| 320 | two lines (the word wraps under the reading) | 8 + 28 + 20 + 8 + 1 = **65 px** (never more) |
| 1280 | one line (the right column is 548 px wide, 516 px inside the padding, and the longest reading plus gap plus longest word is 424.6 px) | 8 + 28 + 8 + 2 = **46 px** |

At 320 the worst case, 65 px, is 11 percent of a 568 px high screen. **Text widths, computed from the font files (Change M1).** With the longest state word now "Breaker check: Over the maximum", the design checked whether the Readout can hold its reading and its state word in two lines at 320 px. A script (`probe/widths.mjs`, run in the outside copy) read the advance widths of the shipped font files with opentype.js (`barlow-condensed-latin-600-normal.woff` at 16 px, upper case, with the 0.8 px tracking of `tracking-wider`; `ibm-plex-mono-latin-500-normal.woff` at 20 px) and added them up. It does not apply kerning, and it is arithmetic from the font files, not a measurement in a browser. Its output:

```
units per em: label 1000 mono 1000
word "Within the limit": 111.4 px (16 px, uppercase, 0.8 px tracking)
word "Over the limit": 98.3 px (16 px, uppercase, 0.8 px tracking)
word "Both checks clear": 129.1 px (16 px, uppercase, 0.8 px tracking)
word "Conductor check: Too small": 196.2 px (16 px, uppercase, 0.8 px tracking)
word "Breaker check: Over the maximum": 232.6 px (16 px, uppercase, 0.8 px tracking)
reading "15.2 A": 72.0 px (20 px)
reading "16.7 A": 72.0 px (20 px)
reading "29.25 cu in.": 144.0 px (20 px)
reading "0.1197 sq in.": 156.0 px (20 px)
reading "123.4567 cu in.": 180.0 px (20 px)
reading "--": 24.0 px (20 px)
widest word 232.6, widest reading 180.0, gap 12; widest word + gap + widest reading = 424.6
available at 320: 288; at 1280 right column: 548 - 32 = 516 (lg border 1 px each side)
pairs 36: one line at 320 19, two lines 17, a single piece wider than 288 px: 0
```

No single piece (reading or word) is wider than 288 px, so the pieces always fit on a line of their own, and the Readout needs at most two lines at 320 px. The longest pair, 424.6 px, fits on one line at 1280 (516 px). The longest word, 232.6 px, leaves 55 px of room at 320, so a small difference between this arithmetic and a browser does not add a third line. The words are not shortened. The build report measures the real heights in a browser (answer 13); the sandbox of this session could not run a browser (Blocked, section 12).

**The desktop breakpoint is `lg`, 64rem = 1024 CSS pixels.** Why it clears both rung thresholds:

- The rung thresholds are 62rem (992 px, for 0 to 4 contacts) and 73rem (1168 px, for exactly 5). The breakpoint sits between them (62 < 64 < 73). So whenever the page is two columns, a rung of 4 contacts or fewer is already in the Row_Layout, and the two never change at the same width.
- More important, the band is outside the columns, so no rung threshold can put a Row_Layout rung inside a column. The band is as wide as the page content area at every width, and the rung is never wider than it (`min(78rem, 100vw - 2rem)` against `100vw` less a scrollbar).
- At 1024 each column is (1024 - 32 - 24) / 2 = 484 px, which holds the Diagram (`max-w-md` is 448 px) and the Count_Grid (three cells of 88 px with 8 px gaps and a 144 px row header is 424 px).

**Step mode skeletons.** The Step stage screens keep one column: `StepBody` root `<div class="flex w-full flex-col gap-6" data-testid="step-by-step">` holds `PageColumn` blocks (preset label, Diagram, the open Stage). The end screen is `<section class="flex w-full flex-col gap-4">` holding a `PageColumn` with the heading, then `<RungBand>` with the rung, then a `PageColumn` with the path list, the answer, the citation, the hint, the Sentinel link, and the button. So the end screen rung also sits in a full-width band outside the 48rem text column.

### 5.4 Class changes for the removed and replaced tokens

Found by searching `src` for token classes (non-test files):

| Old class | Where | New class |
|---|---|---|
| `bg-surface` | `InputForm`, `MotorNotes`, `PresetButtons`, `RadioChoice`, `StepByStep`, `StepStage` (3) | `bg-panel` |
| `border-surface` | `Footer` | `border-hairline` |
| `fill-surface` | `ConduitDiagram`, `MotorDiagram` | `fill-panel` |
| `fill-ok`, `stroke-ok` | `ConduitDiagram`, `MotorDiagram` | `fill-live`, `stroke-live` |
| `stroke-primary` | `ConduitDiagram` (the limit ring when not over) | `stroke-live` |
| `fill-primary` | `BoxDiagram` (bands and legend swatches) | `fill-ink` (opacities kept) |
| `border-primary` | `RadioChoice`, `PresetButtons` (selected), `StepStage` (open Stage), `InputForm` and `LiveCalculator` (message frames), `MotorNotes` (frame) | `border-ink` |
| `text-primary-text` | `RadioChoice`, `PresetButtons` (selected check mark) | `text-ink` |
| `text-primary` | `Shell` `<h1>` | `text-ink` |
| `text-primary`, `text-primary-text`, `outline-primary` | `SwitcherLink`, the Sentinel link, every focus ring | stay (links and the focus ring) |
| `text-over`, `border-over`, `fill-over`, `stroke-over` | Live status, size marks, Diagrams, `Hatch` | stay (`over` is an alias of `fault`) |

The headings (`h1`, `h2`, `h3`) and `label` and `legend` get `font-label` from one rule in `index.css` (`h1, h2, h3, label, legend { font-family: var(--font-label); }`), and numbers get `font-mono` (the Readout reading, the result list `dd`, the nameplate panel numbers; the Meter, the Position numbers, and the Meter reading already read `--rung-font-number`).

### 5.5 Fix round 1: the order of the screen, the scroll margin, and the Meter line

**F1, the order.** The listing of 5.3 is the new markup. Why a `PageColumn` for the Preset buttons: it exists, it gives the left edge of the header and a 48rem column, and it adds no new wrapper component. The Preset buttons keep `role="group"` and `aria-label="Presets"`, so a test finds them by that group. Nothing in the controls section, the result section, or the Trail_Panel changes inside. Because the DOM order is the visual order at every width (the only grid is `[data-columns]`, and the new blocks are outside it), the tab order equals the DOM order with no `tabindex`. The placement contract of 5.3 (G06) is untouched: the chain from the rung to `<main>` is the same three elements. Step mode and its end screen are not touched.

**F2, the scroll margin.** `index.css` gets one rule after the existing `.live :is(...)` rule:

```
[data-band="rung"],
#trail-panel-heading {
  scroll-margin-top: var(--readout-offset);
}
```

`--readout-offset` is 4.5rem (72 px) and the tallest Readout is 65 px at 320 (66 px in the guard G07), so when the browser scrolls the band or the heading to the top of the viewport, the Readout is above it and the overlap is 0 px. The band is not a control, so the rule for controls does not reach it. The rule also matches the band of the end screen, where there is no Readout, and does no harm there. The guard G20 reads `index.css` at test time and checks that one rule lists both selectors and that its declaration is `scroll-margin-top: var(--readout-offset)`, and that `:root` sets `--readout-offset` to at least the 66 px of G07.

**F3, the Meter reading on one line.** The arithmetic from the files, not a browser measurement. In the row layout (`rung.css`, media blocks of 62rem and 73rem) the light cell `.tr-end` is `flex: 0 0 12rem`, `box-sizing: border-box`, with `padding: 0.5rem 0.75rem`: 192 px wide, 168 px of content. `.tr-meter` has `padding: 0.25rem 0.5rem` and a 1 px border, so its text has at most 150 px. The first line of the Meter is `font-size: 1.5rem` (24 px) in the number font with `letter-spacing: 0.05em` and `text-transform: uppercase`. IBM Plex Mono advances 0.6 em (the reading "29.25 cu in." is 144 px at 20 px in 5.3, 12 characters), so one character takes 14.4 + 1.2 = 15.6 px, and "29.25 CU IN." takes 187.2 px. It does not fit in 150 px, and the line breaks at the space after "CU": the defect that was measured. Four ways were checked:

1. *Widen the light cell.* Needs a rule on `.tr-end` (or on `.tr-meter`), which Requirement 4 criterion 13 and the guard G05 forbid for this app, and the room is not there either: for the box fill rung of 5 contacts at 1180 CSS pixels the rung is 1148 px wide, the five contacts need 5 x 176 = 880 px, the light cell 192 px, so 76 px is left for the two rails, and the measured narrowest contact of task 23 was 177 px. Adding the 37 px that the Meter needs would push a contact under its 11rem minimum.
2. *Make the text smaller or tighter.* The size is in `.tr-meter::first-line` and the spacing in `.tr-meter`, both in the package. A rule of the app on them is the same override as in 1.
3. *Inherit `white-space: nowrap` from the band.* The band is the app's own element, and `white-space` inherits, so the Meter would not break. But every pick and badge of the rung would stop wrapping too, which breaks Requirement 6 criterion 4, and the Meter text (205 px with its padding) would still overflow its 168 px cell.
4. *A non-breaking space in the reading.* It changes the string, and the Meter has `overflow-wrap: break-word`, so the text would break inside a word instead.

None of the four fits the fence. The design therefore expects F3 to end under Blocked, with no change for F3. The build still measures the real Meter width and the real cell width at 1104 to 1920 (task 28) before it writes that; if the measurement shows a way that the arithmetic missed, it is used only if it stays in the stylesheet of the app or in how the band is composed, breaks no rule of `requirements.md`, and leaves every contact inside its rung. What the founder can choose is in "New questions for the founder".

**F4, the measurement.** Nothing in this design is an estimate of F4. The numbers are measured in the build by the method recorded for task 23 in `build-report.md` (the built `dist`, a real browser, `body { overflow-x: visible !important }`, a 17 px stand-in for the scrollbar), with the first Preset loaded, and recorded in `proofs.md` under the heading of task 31. The order of the page above the band at 1280 is the header, the Mode choice and the Calculator choice, the Readout bar (46 px, in the flow), one row of Preset buttons, the Trail_Panel heading, the Method choice, and then the band; at 390 the same parts, with the Preset buttons stacked. If a number of F4 is not met, the measured value is recorded and reported, and the number is not changed.

## 6. Contact_Count and layout of every Calculator and Method

Built by a script (a Vitest file run in the outside copy, `probe/layout.probe.test.ts`). It imports the three shipped Data_Sets, takes `rowsFor` of each Method that `availableMethods` returns, adds the number of Checks of the Calculator kind (1 for box fill and conduit fill, 2 for the motor), and reads the thresholds out of `packages/trail-rung/src/rung.css` at run time (each `@media (min-width: Nrem)` block, and every `data-steps="k"` inside it). A cell is `row` when the viewport is at least the threshold of its Contact_Count, with the rung width `min(78rem, viewport - 32 px)` in pixels, and `column` otherwise. The script ran at commit `d16c8a8` of `instrument-panel`. Its output:

```
LAYOUT
thresholds read from rung.css (rem by contact count): [[0,62],[1,62],[2,62],[3,62],[4,62],[5,73]]  (counts not listed never use the row layout)
| Calculator | Method | Trail rows | Checks | Contact_Count | 320 | 390 | 1000 | 1104 | 1180 | 1280 | 1920 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| box fill | Index Keyword Lookup | 4 | 1 | 5 | column | column | column | column | row (1148 px) | row (1248 px) | row (1248 px) |
| box fill | Table of Contents Lookup | 5 | 1 | 6 | column | column | column | column | column | column | column |
| conduit fill | Table of Contents Lookup | 3 | 1 | 4 | column | column | row (968 px) | row (1072 px) | row (1148 px) | row (1248 px) | row (1248 px) |
| motor branch circuit | Index Keyword Lookup | 3 | 2 | 5 | column | column | column | column | row (1148 px) | row (1248 px) | row (1248 px) |
| motor branch circuit | Table of Contents Lookup | 5 | 2 | 7 | column | column | column | column | column | column | column |
longest Contact_Count: 7
```

What the table shows, and what the tests use it for:

- The longest trail is 7 contacts (motor, Table of Contents Lookup). Any Contact_Count of 6 or more is a column at every width, 320 to 1920. In the band that column is as wide as the page. Requirement 6 criterion 5 reads these counts at test time and holds none as a literal.
- The 4-contact rung (conduit) is a row from 992 px, and the 5-contact rungs (box and motor, Index Keyword Lookup) are rows from 1168 px. At 1000 the 5-contact rungs are still columns, and at 1104 too. At 1180 and 1280 they are rows, 1148 and 1248 px wide. No row rung is wider than the viewport minus 32 px.
- A Method change can move the Contact_Count across a threshold (box fill: 5 contacts on Index Keyword Lookup, 6 on Table of Contents Lookup). The layout then flips at once, because `data-steps` is the only input and no script is involved (Requirement 6 criterion 7).

## 7. DOM, accessible names, and what a screen reader reads

### 7.1 One contact (`RungView.tsx`)

A Trail_Contact (Position 2, Index Keyword Lookup, box fill):

```
<li class="tr-step" data-state="closed" data-n="2" data-in="live" data-out="live">
  <span>Index</span> <span>Conductors, number in box</span>
  <span class="tr-badge"><svg class="tr-mark" data-mark="closed" aria-hidden="true" focusable="false">...</svg>Closed</span>
  <svg class="tr-contact" data-shape="closed" aria-hidden="true" focusable="false">...</svg>
</li>
```

A Check_Contact has the same shape. The four states:

| State | `data-state` | Word in the badge | Mark (12 by 12) | Drawing `data-shape` | Position and label example |
|---|---|---|---|---|---|
| Closed | `closed` | Closed | check | `closed` (flat bar, both terminals filled) | `5` Fill check |
| Open | `open` | Open | ring | `open` (bar lifted, both terminals hollow) | `4` Conductor check |
| Open <U+2014> fault | `fault` | Open <U+2014> fault | cross | `fault` (lifted bar, far terminal filled, cross mark) | `4` Conductor check |
| No power | `unpowered` | No power | dash | `unpowered` (lifted dashed bar) | `5` Breaker check |

The text order of an item is: label, pick, state word, with one space text node between the pieces. The Position is generated CSS content from `data-n` (not in `textContent`; a screen reader reads it as the first thing in the item). The `<ol>` carries `role="list"` and `data-rung`. The rail tags and every drawing are `aria-hidden`. A list item has no accessible name of its own; it is read by its content.

The Light and the Meter (`.tr-end`; its children are grid items, so there is no space node between them):

```
unlit: <svg class="tr-light" data-lit="false" aria-hidden="true"/> <span class="tr-light-label">Result</span> <span class="tr-light-word">Open circuit</span> <p class="tr-meter" data-pending="false">16.7 A <br/>Too small</p>
lit:   <svg class="tr-light" data-lit="true"  aria-hidden="true"/> <span class="tr-light-label">Result</span>                                               <p class="tr-meter" data-pending="false">15.2 A <br/>Both checks clear</p>
```

When the Light is lit, `RungView` leaves out the word span. During a sweep of a result that ends lit, the word span is present and empty (answer 3). The Meter text nodes are the reading, one space, and the state word; with no state word there is only the reading.

### 7.2 The Readout and one Count_Grid row

```
<div class="..." data-testid="readout"><span class="font-mono ...">29.25 cu in.</span> <span class="font-label ...">Within the limit</span></div>
```

No role, no `aria-*`, no heading, no live region. It has no accessible name beyond its text; a screen reader reads "29.25 cu in. Within the limit". With no result it holds the single span `--`.

```
<div role="group" aria-labelledby="g1-row-conductors" data-count-row="conductors" class="flex flex-wrap gap-2">
  <div class="flex w-full flex-col sm:w-36"><span id="g1-row-conductors">Conductors</span><span id="g1-unit-conductors" class="text-sm text-muted">{unit}</span></div>
  <div class="flex w-[5.5rem] flex-col gap-1" data-count-cell="conductors.12-awg">
    <label for="g1-conductors-12-awg" class="text-sm"><span class="sr-only">Conductors, </span><span>12 AWG</span></label>
    <input id="g1-conductors-12-awg" type="number" inputmode="decimal" aria-describedby="g1-unit-conductors" class="min-h-[44px] min-w-[44px] w-full ..."/>
  </div>
  ... one cell for each conductor size ...
  <p id="g1-err" ...>message</p>      only for the one input that has an error; its input also lists this id in aria-describedby and has aria-invalid="true"
</div>
```

The accessible name of a cell input is its label text, "Conductors, 12 AWG": the group label, a comma and a space, then the size label, which is the name `boxMeta` builds today, so `getByLabelText(/^Conductors, Fixture wire 1/)` keeps working. The visible label is the size (the column); the visible group name is the row header. The unit span has no content when `fieldUnits` has no unit for the group, and then it is left out. Cells are 88 px wide with 8 px gaps, so at 288 px three fit on a line and the rest wrap inside the row (answer 8). Each input is at least 44 by 44 px.

### 7.3 What a screen reader reads, top to bottom

Made by a script (`probe/transcript.probe.test.tsx`) that builds each rung with a prototype of `buildRungModel`, renders the real `RungView` in jsdom with the final frame, and prints each list item as its text nodes in order. `~` marks one space text node between two pieces. A number before an item is its Position (generated content). Calculator results come from `calculate` on the shipped Data_Sets: the "Overfilled box" and "Undersized conductor" Presets are built in memory with the founder's values, and each statuses line shows what `calculate` returned. The Method is Index Keyword Lookup, the default. After fix round 1 (F1) the Readout is read first, then the Preset buttons, then the Trail_Panel heading and Method choice, then this list and the light block, then the hint and citation, then the rest of the screen (controls, result). The listings below print only the Readout and the rung of each case, so they do not change. Only the Readout and the rung differ between the cases. With Change M1, the Meter and the Readout of the "Undersized conductor" rung read "16.7 A", then "Conductor check: Too small", and those of the sixth rung read "15.2 A", then "Breaker check: Over the maximum". Ran at commit `d16c8a8`.

```
### "4-inch square box" Preset   (calculate: fill=within; Method: Index Keyword Lookup)
Readout: 29.25 cu in.~Within the limit
list
  1 Keyword~Boxes (outlet, device, pull, and junction)~Closed
  2 Index~Conductors, number in box~Closed
  3 Section~314.16~Closed
  4 Table~Table 314.16(A)~Closed
  5 Fill check~29.25 cu in.~Closed
  light block (grid items, no space between them): Result | 29.25 cu in.~Within the limit
### "Overfilled box" Preset   (calculate: fill=over; Method: Index Keyword Lookup)
Readout: 29.25 cu in.~Over the limit
list
  1 Keyword~Boxes (outlet, device, pull, and junction)~Closed
  2 Index~Conductors, number in box~Closed
  3 Section~314.16~Closed
  4 Table~Table 314.16(A)~Closed
  5 Fill check~29.25 cu in.~Open <U+2014> fault
  light block (grid items, no space between them): Result | Open circuit | 29.25 cu in.~Over the limit
### "Undersized conductor" Preset   (calculate: conductors=over, breaker=within; Method: Index Keyword Lookup)
Readout: 16.7 A~Conductor check: Too small
list
  1 Keyword~Full-load current motors~Closed
  2 Index~Alternating current, three-phase~Closed
  3 Table~Table 430.250~Closed
  4 Conductor check~20.875 A~Open <U+2014> fault
  5 Breaker check~45 A~No power
  light block (grid items, no space between them): Result | Open circuit | 16.7 A~Conductor check: Too small
### "5 HP motor" Preset, no size picked   (calculate: conductors=null, breaker=null; Method: Index Keyword Lookup)
Readout: 15.2 A
list
  1 Keyword~Full-load current motors~Closed
  2 Index~Alternating current, three-phase~Closed
  3 Table~Table 430.250~Closed
  4 Conductor check~19 A~Open
  5 Breaker check~40 A~No power
  light block (grid items, no space between them): Result | No result yet | 15.2 A
### "5 HP motor" Preset, conductor 14-awg and breaker 40-a picked   (calculate: conductors=within, breaker=within; Method: Index Keyword Lookup)
Readout: 15.2 A~Both checks clear
list
  1 Keyword~Full-load current motors~Closed
  2 Index~Alternating current, three-phase~Closed
  3 Table~Table 430.250~Closed
  4 Conductor check~19 A~Closed
  5 Breaker check~40 A~Closed
  light block (grid items, no space between them): Result | 15.2 A~Both checks clear
### "5 HP motor" Preset, conductor 14-awg and breaker 50-a picked   (calculate: conductors=within, breaker=over; Method: Index Keyword Lookup)
Readout: 15.2 A~Breaker check: Over the maximum
list
  1 Keyword~Full-load current motors~Closed
  2 Index~Alternating current, three-phase~Closed
  3 Table~Table 430.250~Closed
  4 Conductor check~19 A~Closed
  5 Breaker check~40 A~Open <U+2014> fault
  light block (grid items, no space between them): Result | Open circuit | 15.2 A~Breaker check: Over the maximum
```

The fifth rung is lit (and a sixth, added for Change M1, is the same Preset with the breaker `50-a`, which is over the maximum): the conductor `14-awg` and the breaker `40-a` both return the status "within" for 5 HP at 230 V, so nothing is listed under Blocked for it. The "5 HP motor" Preset before any size is picked reads "Open" on the conductor check and "No power" on the breaker check, with the Light unlit and "No result yet", and its Meter shows the table current with no state word (Requirement 1 criterion 14, row "no status / no status").

## 8. The sweep, tick by tick

`useRungSweep` starts at tick 0 and advances one tick every `SWEEP_TICK_MS` (150 ms). At tick `k` it draws the first `k` Closed contacts closed and every other contact unpowered. At the last tick it draws every contact in its own final state, lights the Light only when the final state is lit, and raises the cue `energize` (lit) or `halt` (not lit). The cues have no handler here (no sound). Printed by `probe/transcript.probe.test.tsx` (the `sweeps` test) with the real `sweepFrame`, for the first four rungs of 7.3. "live segments" is the count of wire segments that carry power from L1. Ran at commit `d16c8a8`.

```
### "4-inch square box" Preset: final states [closed, closed, closed, closed, closed], lit true, last tick 6
  tick 0 (0 ms): drawn [unpowered, unpowered, unpowered, unpowered, unpowered] live segments 0 rail1 false rail2 false light unlit cue -
  tick 1 (150 ms): drawn [closed, unpowered, unpowered, unpowered, unpowered] live segments 2 rail1 true rail2 false light unlit cue close
  tick 2 (300 ms): drawn [closed, closed, unpowered, unpowered, unpowered] live segments 3 rail1 true rail2 false light unlit cue close
  tick 3 (450 ms): drawn [closed, closed, closed, unpowered, unpowered] live segments 4 rail1 true rail2 false light unlit cue close
  tick 4 (600 ms): drawn [closed, closed, closed, closed, unpowered] live segments 5 rail1 true rail2 false light unlit cue close
  tick 5 (750 ms): drawn [closed, closed, closed, closed, closed] live segments 6 rail1 true rail2 false light unlit cue close
  tick 6 (900 ms): drawn [closed, closed, closed, closed, closed] live segments 6 rail1 true rail2 true light lit cue energize  <- stops here
  DOM check at every tick: every label, pick, state word, unlit word, and Meter text is present with its final text
### "Overfilled box" Preset: final states [closed, closed, closed, closed, fault], lit false, last tick 5
  tick 0 (0 ms): drawn [unpowered, unpowered, unpowered, unpowered, unpowered] live segments 0 rail1 false rail2 false light unlit cue -
  tick 1 (150 ms): drawn [closed, unpowered, unpowered, unpowered, unpowered] live segments 2 rail1 true rail2 false light unlit cue close
  tick 2 (300 ms): drawn [closed, closed, unpowered, unpowered, unpowered] live segments 3 rail1 true rail2 false light unlit cue close
  tick 3 (450 ms): drawn [closed, closed, closed, unpowered, unpowered] live segments 4 rail1 true rail2 false light unlit cue close
  tick 4 (600 ms): drawn [closed, closed, closed, closed, unpowered] live segments 5 rail1 true rail2 false light unlit cue close
  tick 5 (750 ms): drawn [closed, closed, closed, closed, fault] live segments 5 rail1 true rail2 false light unlit cue halt  <- stops here
  DOM check at every tick: every label, pick, state word, unlit word, and Meter text is present with its final text
### "Undersized conductor" Preset: final states [closed, closed, closed, fault, unpowered], lit false, last tick 4
  tick 0 (0 ms): drawn [unpowered, unpowered, unpowered, unpowered, unpowered] live segments 0 rail1 false rail2 false light unlit cue -
  tick 1 (150 ms): drawn [closed, unpowered, unpowered, unpowered, unpowered] live segments 2 rail1 true rail2 false light unlit cue close
  tick 2 (300 ms): drawn [closed, closed, unpowered, unpowered, unpowered] live segments 3 rail1 true rail2 false light unlit cue close
  tick 3 (450 ms): drawn [closed, closed, closed, unpowered, unpowered] live segments 4 rail1 true rail2 false light unlit cue close
  tick 4 (600 ms): drawn [closed, closed, closed, fault, unpowered] live segments 4 rail1 true rail2 false light unlit cue halt  <- stops here
  DOM check at every tick: every label, pick, state word, unlit word, and Meter text is present with its final text
### "5 HP motor" Preset, no size picked: final states [closed, closed, closed, open, unpowered], lit false, last tick 4
  tick 0 (0 ms): drawn [unpowered, unpowered, unpowered, unpowered, unpowered] live segments 0 rail1 false rail2 false light unlit cue -
  tick 1 (150 ms): drawn [closed, unpowered, unpowered, unpowered, unpowered] live segments 2 rail1 true rail2 false light unlit cue close
  tick 2 (300 ms): drawn [closed, closed, unpowered, unpowered, unpowered] live segments 3 rail1 true rail2 false light unlit cue close
  tick 3 (450 ms): drawn [closed, closed, closed, unpowered, unpowered] live segments 4 rail1 true rail2 false light unlit cue close
  tick 4 (600 ms): drawn [closed, closed, closed, open, unpowered] live segments 4 rail1 true rail2 false light unlit cue halt  <- stops here
  DOM check at every tick: every label, pick, state word, unlit word, and Meter text is present with its final text
```

Where each sweep stops: the "4-inch square box" rung stops at tick 6 (900 ms) with the Light lit; the "Overfilled box" rung stops at tick 5 (750 ms) with the Fill check drawn as the fault (open, with the cross); the "Undersized conductor" rung stops at tick 4 (600 ms) with the Conductor check as the fault and the Breaker check unpowered; the "5 HP motor" rung with no size picked stops at tick 4 with the Conductor check drawn open and the Breaker check unpowered.

**Every word is in the DOM with its final text from the first render.** `RungView` prints `step.stateWord` and `step.pick` from the props for every step whatever the frame is. The only frame-dependent text is the light word (printed while the Light is unlit) and the Meter (`meterPending` until the last tick). `RungPanel` passes the final unlit word (empty when the final Light is lit) and `meterPending` equal to the final Meter (answer 3). So all text is final at tick 0. The script rendered `RungView` at every tick of the four rungs and asserted that every label, pick, state word, unlit word, and Meter text is present: the lines "DOM check at every tick" above are its result. Under Reduced_Motion `useRungSweep` starts at the last tick, so the first render is the final frame. `RungPanel` with `sweepId === null` draws `staticFrame(sweepInput, true)`, also final at first render.

**The sweep input never holds a Closed state after a state that is not Closed.** The Trail_Contacts are always Closed and come first; the Check_Contacts follow the series rule (Requirement 1 criterion 4). The script `probe/table.probe.test.ts` built a result for every row of Requirement 1 criterion 14 (3 for box fill, 3 for conduit fill, 10 for the motor, 16 in all), ran the prototype, and asserted for each: the Check_Contact states, the Light, the word, and the Meter state word match the table; `states` has no Closed after the first state that is not Closed; and the Shared_Sweep run to its last tick ends with `lightLit` equal to the model's Light. Its output:

```
  box no result: checks [Open] light unlit word "No result yet" meter word "" - matches the table; no Closed after a state that is not Closed; sweep ends lit=false
  box within: checks [Closed] light lit word "" meter word "Within the limit" - matches the table; no Closed after a state that is not Closed; sweep ends lit=true
  box over: checks [Open <U+2014> fault] light unlit word "Open circuit" meter word "Over the limit" - matches the table; no Closed after a state that is not Closed; sweep ends lit=false
  conduit no result: checks [Open] light unlit word "No result yet" meter word "" - matches the table; no Closed after a state that is not Closed; sweep ends lit=false
  conduit within: checks [Closed] light lit word "" meter word "Within the limit" - matches the table; no Closed after a state that is not Closed; sweep ends lit=true
  conduit over: checks [Open <U+2014> fault] light unlit word "Open circuit" meter word "Over the limit" - matches the table; no Closed after a state that is not Closed; sweep ends lit=false
  motor no result: checks [Open, No power] light unlit word "No result yet" meter word "" - matches the table; no Closed after a state that is not Closed; sweep ends lit=false
  within/within: checks [Closed, Closed] light lit word "" meter word "Both checks clear" - matches the table; no Closed after a state that is not Closed; sweep ends lit=true
  within/over: checks [Closed, Open <U+2014> fault] light unlit word "Open circuit" meter word "Breaker check: Over the maximum" - matches the table; no Closed after a state that is not Closed; sweep ends lit=false
  within/none: checks [Closed, Open] light unlit word "No result yet" meter word "" - matches the table; no Closed after a state that is not Closed; sweep ends lit=false
  over/within: checks [Open <U+2014> fault, No power] light unlit word "Open circuit" meter word "Conductor check: Too small" - matches the table; no Closed after a state that is not Closed; sweep ends lit=false
  over/over: checks [Open <U+2014> fault, No power] light unlit word "Open circuit" meter word "Conductor check: Too small" - matches the table; no Closed after a state that is not Closed; sweep ends lit=false
  over/none: checks [Open <U+2014> fault, No power] light unlit word "Open circuit" meter word "Conductor check: Too small" - matches the table; no Closed after a state that is not Closed; sweep ends lit=false
  none/within: checks [Open, No power] light unlit word "No result yet" meter word "" - matches the table; no Closed after a state that is not Closed; sweep ends lit=false
  none/over: checks [Open, No power] light unlit word "No result yet" meter word "" - matches the table; no Closed after a state that is not Closed; sweep ends lit=false
  none/none: checks [Open, No power] light unlit word "No result yet" meter word "" - matches the table; no Closed after a state that is not Closed; sweep ends lit=false
16 of 16 rows match
```

## 9. Tokens, light theme values, and contrast

### 9.1 Token table (`theme.css`)

The names are the design's choice. The dark values are in the `@theme` block and the light values in the `[data-theme="light"]` block.

| Token | Dark | Light (proposed) | Use |
|---|---|---|---|
| `--color-bg` | `#050607` | `oklch(0.985 0.003 260)` | Page (D10 "page"); `--rung-night` |
| `--color-panel` | `#11141a` | `oklch(0.955 0.006 260)` | Cards, controls, the Readout |
| `--color-plate` | `#171b22` | `#ffffff` | Rung plates (`--rung-plate`) |
| `--color-hairline` | `#272d38` | `oklch(0.88 0.006 260)` | Decorative boundaries |
| `--color-ink` | `#eef0f2` | `oklch(0.22 0.03 290)` | Body text, headings, selected choices |
| `--color-muted` | `#a6afbb` | `oklch(0.45 0.02 280)` | Secondary text |
| `--color-live` | `#f5c400` | `#8a6100` | Closed, within the limit |
| `--color-fault` | `#ff4558` | `oklch(0.46 0.18 12)` | The fault, over the limit |
| `--color-over` | `var(--color-fault)` | (same alias, written once) | Alias kept so the existing `stroke-over` classes and tests stay |
| `--color-over-tint` | `oklch(0.26 0.08 20)` | `oklch(0.96 0.03 10)` | Hatch fill |
| `--color-dead` | `#5f6a7b` | `#7d8898` | Open, No power drawings |
| `--color-dead-text` | `#8d97a6` | `#566170` | Open, No power words |
| `--color-primary`, `--color-primary-text` | `oklch(0.83 0.185 88)` | `oklch(0.58 0.19 50)`, `oklch(0.5 0.17 50)` | Focus ring, links, primary action (unchanged values) |
| `--color-on-primary` | `#050607` | `oklch(1 0 0)` | Text on a primary button (unchanged) |

Removed: `--color-surface`, `--color-ok`, `--color-motif`, `--color-motif-warm`. The light `live` is a dark amber because an amber as light as `#f5c400` has about 1.4 to 1 contrast on a light page and cannot be text or a shape there; `#8a6100` keeps the amber hue and reaches 4.86 on the panel. The same holds for the light `dead` (`#7d8898`, slate, 3.15 on the panel) and `dead-text` (`#566170`, 5.52 on the panel). The light `primary` keeps its present value (answer 7). The dark values are D10 as given.

`index.css` sets the eleven Rung_Tokens once, in `:root`, as references: `--rung-live: var(--color-live)`, `--rung-fault: var(--color-fault)`, `--rung-dead: var(--color-dead)`, `--rung-dead-text: var(--color-dead-text)`, `--rung-plate: var(--color-plate)`, `--rung-hairline: var(--color-hairline)`, `--rung-ink: var(--color-ink)`, `--rung-muted: var(--color-muted)`, `--rung-night: var(--color-bg)`, `--rung-font-label: var(--font-label)`, `--rung-font-number: var(--font-mono)`. `[data-theme]` is set on `<html>`, the same element as `:root`, so a theme change resolves the references again with no remount. In the outside copy, `vite build` emitted every `--color-*` token and all eleven `--rung-*` rules into the stylesheet (a theme variable that no class names is still emitted because `index.css` names it in `var(...)`). `theme.css` also defines `--font-mono` ("IBM Plex Mono" first) and `--font-label` ("Barlow Condensed" first).

### 9.2 Contrast, computed with `test/support/contrast.ts`

Printed by `probe/matrix.probe.test.ts`, which imports `contrastRatio` from `test/support/contrast.ts` (hex and oklch both supported). Text pairs need 4.5. Shape pairs (shapes that carry state, selected borders, focus ring) need 3.0. Ran at commit `d16c8a8`.

```
THEME dark
text (needs 4.5)  | page | panel | plate
ink | 17.75 | 16.14 | 15.11
muted | 9.15 | 8.32 | 7.79
primary-text | 11.95 | 10.86 | 10.17
live | 12.34 | 11.22 | 10.51
fault | 6.03 | 5.48 | 5.13
dead-text | 6.87 | 6.24 | 5.85
shape (needs 3.0) | page | panel | plate
primary | 11.95 | 10.86 | 10.17
live | 12.34 | 11.22 | 10.51
fault | 6.03 | 5.48 | 5.13
dead | 3.70 | 3.37 | 3.15
ink | 17.75 | 16.14 | 15.11
on-primary on primary 11.95 | fault on over-tint 4.76 | hairline on plate 1.25 (decorative, not held)
LOWEST text: text fault on plate 5.13 ; LOWEST shape: shape dead on plate 3.15
THEME light
text (needs 4.5)  | page | panel | plate
ink | 16.67 | 15.26 | 17.40
muted | 7.15 | 6.55 | 7.47
primary-text | 6.11 | 5.59 | 6.38
live | 5.31 | 4.86 | 5.54
fault | 7.54 | 6.91 | 7.87
dead-text | 6.02 | 5.52 | 6.29
shape (needs 3.0) | page | panel | plate
primary | 4.38 | 4.01 | 4.58
live | 5.31 | 4.86 | 5.54
fault | 7.54 | 6.91 | 7.87
dead | 3.44 | 3.15 | 3.59
ink | 16.67 | 15.26 | 17.40
on-primary on primary 4.58 | fault on over-tint 6.84 | hairline on plate 1.44 (decorative, not held)
LOWEST text: text live on panel 4.86 ; LOWEST shape: shape dead on panel 3.15
BELOW: []
```

No pair is below 4.5 for text or 3.0 for a shape. The lowest dark text pair is `fault` on `plate` (5.13). The lowest dark shape pair is `dead` on `plate` (3.15). The lowest light text pair is `live` on `panel` (4.86). The lowest light shape pair is `dead` on `panel` (3.15). The dark values also match the Midnight_Code_Hunt check of the trail-rung build report (`dead` 3.37 on panel and 3.15 on plate). `hairline` is a decorative boundary and is not held to 3.0 (1.25 and 1.44 on plate). Requirement 12 criterion 12 turns this matrix into the extended `contrast.test.ts` pairs, and adds the focus ring (`primary` on page, panel, and plate: 11.95 / 10.86 / 10.17 dark, 4.38 / 4.01 / 4.58 light).

## 10. The edits to existing tests and older documents

### 10.1 How this list was built

`edits.py` (kept outside the repository, with its output printed here) holds each edit as a file, a line range or an insert point, and the new text. It reads the repository checkout of the branch, checks that the old text is on the named line (an edit with an expected old text stops the script when the line differs), and prints the list. For the nine empty-form tests the insert point is found by searching for the test title and then the next mount call. The list below ran at commit `d16c8a8` of `instrument-panel`. In the printed text, a long dash (U+2014) of an existing line is shown as `<U+2014>`. The new texts are the texts of the Gated Edits in `requirements.md` (Conflicts 1 to 12); the script was run once more with `--apply` on the outside copy to make the experiments of 10.3.

Totals: 77 edits in 13 groups (GE1 6, GE2 14 plus part (g) 1, GE3 20, GE4 3, GE5 25, GE6 1, GE7 1, GE8 1, GE9 1, GE10 2, GE12 1, GE13 1); by kind, test lines 50, doc lines 26, source comment lines 1. GE13 was added in fix round 1: the Preset buttons and the Trail_Panel move before the columns (F1), and the one existing test assertion that states the old order is listed as E77. It was found by making that move in a scratch copy of the repository and running the whole `dead-circuit-check` test suite: 1 test failed of 1066, and it is the one of E77. "test" means a line of an existing test file; "doc" means a line of `dead-circuit-check/requirements.md` or of `.kiro/steering/product.md`; "source" is the comment of `theme.css`. Gated Edit 11 (the Shell classes, code only) has no line to list. A new file, `test/support/clearInputs.ts`, is part of Gated Edit 5 (g).

### 10.2 The list

```
EDIT LIST at commit d16c8a8

#### GE1: 6 edits

- E1. `.kiro/specs/dead-circuit-check/requirements.md:477`
  - old:
    5. THE Dead_Circuit_Check SHALL show Halloween styling on the Live_Calculator, the Step_By_Step screens, and the end screen in both themes, drawn with inline SVG or CSS, using motifs that meet the contrast ratios of criteria 8 and 9 on the background of the Active_Theme.
  - new:
    5. THE Dead_Circuit_Check SHALL draw no moon, bat, cobweb, or pumpkin art on any screen. The moon and sun icons inside the Theme_Changer stay. The app name and the midnight wording stay.

- E2. `.kiro/specs/dead-circuit-check/requirements.md:481`
  - old:
    9. IF a decorative motif overlaps text or a tappable control, THEN THE Dead_Circuit_Check SHALL keep the motif behind the content, SHALL NOT let it intercept taps, and SHALL NOT lower contrast below the ratios in criterion 8.
  - new:
    9. THE Dead_Circuit_Check SHALL draw no decorative art behind or over text or a tappable control.

- E3. `.kiro/specs/dead-circuit-check/requirements.md:27`
  - old:
    - **C2. Halloween styling on both themes.** Halloween motifs on the dark default theme and on the light theme, plus a red token for each theme distinct from the primary color. The requirements demand a distinct red token and a motif treatment that meets contrast in both themes. The specific motifs, the token values, and a dark-mode over-limit red are proposed in design (Q9, Q21).
  - new:
    - **C2. Red token, no Halloween art.** Dead Circuit Check draws no moon, bat, cobweb, or pumpkin art. Each theme has a red token distinct from the primary color. The red token takes the fault value of the instrument-panel spec.

- E4. `.kiro/steering/product.md:45`
  - old:
    - Halloween styling in Dead Circuit Check. Midnight Code Hunt keeps its app name and midnight wording and draws no moon, bat, or cobweb art.
  - new:
    - Neither app draws moon, bat, cobweb, or pumpkin art. Both apps keep their app names and midnight wording.

- E5. `dead-circuit-check/src/ui/Shell.test.tsx:55`
  - old:
      it("hides every motif from assistive technology and from taps", () => {
  - new:
      it("hides every icon from assistive technology and from taps", () => {

- E6. `dead-circuit-check/src/ui/Shell.test.tsx:58`
  - old:
        expect(motifs.length).toBeGreaterThanOrEqual(4);
  - new:
        expect(motifs.length).toBeGreaterThanOrEqual(2);

#### GE2: 14 edits

- E7. `.kiro/specs/dead-circuit-check/requirements.md:476`
  - old:
    4. THE Dead_Circuit_Check SHALL define the colors of each theme (Sentinel_Dark_Theme and Sentinel_Light_Theme) in exactly one place as Tailwind theme tokens and SHALL reference them by token name everywhere else, with the exact token values proposed in design. [pending O5]
  - new:
    4. THE Dead_Circuit_Check SHALL define the colors of each theme (Sentinel_Dark_Theme and Sentinel_Light_Theme) in exactly one place, `src/styles/theme.css`, as Tailwind theme tokens, and SHALL reference them by token name everywhere else. THE `--rung-*` names that the shared trail rung package reads SHALL be set under each theme in `src/styles/index.css` as references to those tokens, and SHALL hold no color value. THE dark values are the founder's values of November 22, 2026. THE light values are proposed in design.

- E8. `.kiro/specs/dead-circuit-check/requirements.md:370`
  - old:
    16. THE Red_Token SHALL be defined once for each theme as a theme token and SHALL differ from the primary color of that theme by hue.
  - new:
    16. THE Red_Token SHALL be the fault token, defined once for each theme as a theme token, and SHALL differ from the primary color of that theme by hue. THE token `over` SHALL stay as an alias of the fault value, written once.

- E9. `dead-circuit-check/src/styles/theme.css:2`
  - old:
      Sentinel theme tokens. This is the only file that defines color values.
  - new:
      Sentinel theme tokens. This is the only file in this app that defines color values. The shared trail rung package defines none and reads --rung-* names that src/styles/index.css sets from these tokens.

- E10. `dead-circuit-check/test/content/tokens.test.ts:4`
  - old:
     * tokens by name. The Red_Token (--color-over) is defined once per theme.
  - new:
     * tokens by name. The Red_Token (--color-fault) is defined once per theme.

- E11. `dead-circuit-check/test/content/tokens.test.ts:91`
  - old:
        const decl = /--color-over\s*:/g;
  - new:
        const decl = /--color-fault\s*:/g;

- E12. `dead-circuit-check/test/content/tokens.test.ts:93 (insert after)`
  - old: (nothing; lines are added)
  - new:
        expect(stripComments(readFileSync(THEME, "utf8")).match(/--color-over\s*:/g) ?? []).toHaveLength(1);

- E13. `dead-circuit-check/test/content/tokens.test.ts:99`
  - old:
          expect(src, relative(ROOT, file)).not.toMatch(/--color-over\s*:/);
  - new:
          expect(src, relative(ROOT, file)).not.toMatch(/--color-(?:over|fault)\s*:/);

- E14. `dead-circuit-check/test/content/contrast.test.ts:29 (insert after)`
  - old: (nothing; lines are added)
  - new:
    
    function resolveAliases(tokens: Record<string, string>): Record<string, string> {
      const out = { ...tokens };
      for (const k of Object.keys(out)) {
        const ref = /^var\(--color-([a-z-]+)\)$/.exec(out[k]);
        if (ref && out[ref[1]] !== undefined) out[k] = out[ref[1]];
      }
      return out;
    }
    
    function hueOf(value: string): number {
      const [r, g, b] = toLinear(value);
      return ((Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b) * 180) / Math.PI + 360) % 360;
    }

- E15. `dead-circuit-check/test/content/contrast.test.ts:78-79`
  - old:
    const dark = parseTokens(blockBody(css, "@theme"));
    const light = { ...dark, ...parseTokens(blockBody(css, '[data-theme="light"]')) };
  - new:
    const darkBlock = parseTokens(blockBody(css, "@theme"));
    const dark = resolveAliases(darkBlock);
    const light = resolveAliases({ ...darkBlock, ...parseTokens(blockBody(css, '[data-theme="light"]')) });

- E16. `dead-circuit-check/test/content/contrast.test.ts:86-87`
  - old:
            "bg", "surface", "ink", "muted", "primary", "primary-text",
            "on-primary", "over", "over-tint", "ok", "motif",
  - new:
            "bg", "panel", "plate", "ink", "muted", "primary", "primary-text", "on-primary",
            "over", "over-tint", "live", "fault", "dead", "dead-text", "hairline",

- E17. `dead-circuit-check/test/content/contrast.test.ts:96`
  - old:
      const surfaces = ["bg", "surface"] as const;
  - new:
      const surfaces = ["bg", "panel", "plate"] as const;

- E18. `dead-circuit-check/test/content/contrast.test.ts:99`
  - old:
        for (const text of ["ink", "muted", "primary-text", "over", "ok"]) {
  - new:
        for (const text of ["ink", "muted", "primary-text", "over", "live", "fault", "dead-text"]) {

- E19. `dead-circuit-check/test/content/contrast.test.ts:104`
  - old:
        for (const shape of ["primary", "over", "ok", "motif"]) {
  - new:
        for (const shape of ["primary", "over", "live", "fault", "dead"]) {

- E20. `dead-circuit-check/test/content/contrast.test.ts:122-126`
  - old:
        const red = parseOklch(dark.over);
        const gold = parseOklch(dark.primary);
        expect(red).not.toBeNull();
        expect(gold).not.toBeNull();
        const diff = Math.abs(red!.h - gold!.h) % 360;
  - new:
        const red = hueOf(dark.over);
        const gold = hueOf(dark.primary);
        const diff = Math.abs(red - gold) % 360;

#### GE2 (g): 1 edit (approved, N2 answer 1)

- E21. `dead-circuit-check/src/ui/diagrams/MotorDiagram.fit.test.tsx:90`
  - old:
          expect(backing.getAttribute("class")).toContain("fill-surface");
  - new:
          expect(backing.getAttribute("class")).toContain("fill-panel");

#### GE3: 20 edits

- E22. `.kiro/specs/dead-circuit-check/requirements.md:317`
  - old:
    5. THE Trail_Panel SHALL show each Code_Trail under the heading "where this rule lives in the book", showing only the steps the trail holds, in trail order, each with its level name and value, and SHALL show the keyword first.
  - new:
    5. THE Trail_Panel SHALL show the Code_Trail of the selected Method under the heading "where this rule lives in the book" as the first Contacts of one rung (instrument-panel spec, Requirement 2): one Trail_Contact for each step the trail holds, in trail order, keyword first, each with its level name as its label and its value as its pick, drawn Closed. THE Trail_Panel SHALL show only the steps the trail holds.

- E23. `.kiro/specs/dead-circuit-check/requirements.md:112`
  - old:
    - **Trail_Panel**: The part of a screen that shows a Calculator's code trail under the heading "where this rule lives in the book".
  - new:
    - **Trail_Panel**: The part of a screen that shows a Calculator's code trail under the heading "where this rule lives in the book", as the Trail_Contacts of one rung.

- E24. `dead-circuit-check/src/ui/TrailPanel.test.tsx:8 (insert after)`
  - old: (nothing; lines are added)
  - new:
    import { trailFor, trailRows } from "../logic/trailSets";

- E25. `dead-circuit-check/src/ui/TrailPanel.test.tsx:11 (insert after)`
  - old: (nothing; lines are added)
  - new:
    
    const NO_RESULT = { kind: "box", result: { kind: "invalid", message: "" }, sweepId: null } as const;

- E26. `dead-circuit-check/src/ui/TrailPanel.test.tsx:63-67`
  - old:
    function rowLevels(): string[] {
      return screen
        .getAllByTestId("trail-row")
        .map((r) => r.querySelector("span")?.textContent ?? "");
    }
  - new:
    function rowLevels(count: number): string[] {
      return Array.from(document.querySelectorAll("ol[data-rung] > li.tr-step"))
        .slice(0, count)
        .map((li) => li.querySelector("span")?.textContent ?? "");
    }

- E27. `dead-circuit-check/src/ui/TrailPanel.test.tsx:82`
  - old:
        expect(rowLevels()).toEqual(["Keyword", "Index", "Section"]);
  - new:
        expect(rowLevels(trailRows(trailFor(BOTH, "index")).length)).toEqual(["Keyword", "Index", "Section"]);

- E28. `dead-circuit-check/src/ui/TrailPanel.test.tsx:88`
  - old:
        expect(rowLevels()).toEqual(["Keyword", "Chapter", "Article", "Section"]);
  - new:
        expect(rowLevels(trailRows(trailFor(BOTH, "toc")).length)).toEqual(["Keyword", "Chapter", "Article", "Section"]);

- E29. `dead-circuit-check/src/ui/TrailPanel.test.tsx:103`
  - old:
        expect(rowLevels()).toContain("Part");
  - new:
        expect(rowLevels(trailRows(trailFor(TOC_WITH_PART, "toc")).length)).toContain("Part");

- E30. `dead-circuit-check/src/ui/TrailPanel.test.tsx:106`
  - old:
        expect(rowLevels()).not.toContain("Part");
  - new:
        expect(rowLevels(trailRows(trailFor(TOC_ONLY, "toc")).length)).not.toContain("Part");

- E31. `dead-circuit-check/src/ui/TrailPanel.test.tsx:74`
  - old:
        render(<TrailPanel dataSet={make(base, BOTH, true)} buildMode="production" />);
  - new:
        render(<TrailPanel dataSet={make(base, BOTH, true)} buildMode="production" calc={NO_RESULT} />);

- E32. `dead-circuit-check/src/ui/TrailPanel.test.tsx:86`
  - old:
        render(<TrailPanel dataSet={make(boxFillData, BOTH, true)} buildMode="production" />);
  - new:
        render(<TrailPanel dataSet={make(boxFillData, BOTH, true)} buildMode="production" calc={NO_RESULT} />);

- E33. `dead-circuit-check/src/ui/TrailPanel.test.tsx:92`
  - old:
        render(<TrailPanel dataSet={make(conduitFillData, TOC_ONLY, true)} buildMode="production" />);
  - new:
        render(<TrailPanel dataSet={make(conduitFillData, TOC_ONLY, true)} buildMode="production" calc={NO_RESULT} />);

- E34. `dead-circuit-check/src/ui/TrailPanel.test.tsx:101`
  - old:
          <TrailPanel dataSet={make(conduitFillData, TOC_WITH_PART, true)} buildMode="production" />,
  - new:
          <TrailPanel dataSet={make(conduitFillData, TOC_WITH_PART, true)} buildMode="production" calc={NO_RESULT} />,

- E35. `dead-circuit-check/src/ui/TrailPanel.test.tsx:105`
  - old:
        render(<TrailPanel dataSet={make(conduitFillData, TOC_ONLY, true)} buildMode="production" />);
  - new:
        render(<TrailPanel dataSet={make(conduitFillData, TOC_ONLY, true)} buildMode="production" calc={NO_RESULT} />);

- E36. `dead-circuit-check/src/ui/TrailPanel.test.tsx:113`
  - old:
          const { unmount } = render(<TrailPanel dataSet={draft} buildMode={mode} />);
  - new:
          const { unmount } = render(<TrailPanel dataSet={draft} buildMode={mode} calc={NO_RESULT} />);

- E37. `dead-circuit-check/src/ui/TrailPanel.test.tsx:117`
  - old:
        render(<TrailPanel dataSet={draft} buildMode="production" />);
  - new:
        render(<TrailPanel dataSet={draft} buildMode="production" calc={NO_RESULT} />);

- E38. `dead-circuit-check/src/ui/TrailPanel.test.tsx:124`
  - old:
          const { unmount } = render(<TrailPanel dataSet={confirmed} buildMode={mode} />);
  - new:
          const { unmount } = render(<TrailPanel dataSet={confirmed} buildMode={mode} calc={NO_RESULT} />);

- E39. `dead-circuit-check/src/ui/TrailPanel.test.tsx:132`
  - old:
          <TrailPanel dataSet={make(boxFillData, BOTH, true)} buildMode="production" />,
  - new:
          <TrailPanel dataSet={make(boxFillData, BOTH, true)} buildMode="production" calc={NO_RESULT} />,

- E40. `dead-circuit-check/src/ui/TrailPanel.test.tsx:141`
  - old:
          <TrailPanel dataSet={make(boxFillData, BOTH, true)} buildMode="production" />,
  - new:
          <TrailPanel dataSet={make(boxFillData, BOTH, true)} buildMode="production" calc={NO_RESULT} />,

- E41. `dead-circuit-check/src/ui/LiveCalculator.test.tsx:75`
  - old:
        expect(screen.getAllByTestId("trail-row").length).toBeGreaterThan(0);
  - new:
        expect(document.querySelectorAll("ol[data-rung] > li.tr-step").length).toBeGreaterThan(0);

#### GE4: 3 edits

- E42. `.kiro/specs/dead-circuit-check/requirements.md:340`
  - old:
    6. THE Live_Calculator SHALL show, on one screen, the inputs, the Presets, the Diagram, the result, the Status_Label, the Trail_Panel, and the Sentinel_Link.
  - new:
    6. THE Live_Calculator SHALL show, on one screen, the inputs, the Presets, the Readout, the Diagram, the result, the Status_Label, the Trail_Panel with its rung, and the Sentinel_Link. From the desktop width of the instrument-panel spec, the controls sit on one side and the Readout, the Diagram, and the result on the other.

- E43. `.kiro/specs/dead-circuit-check/requirements.md:342` (append to the end of the line)
  - old: (the line stays as it is)
  - new: the same line, then this text added at its end:
     THE pinned Readout is not part of the result for this rule.

- E44. `.kiro/specs/dead-circuit-check/requirements.md:99`
  - old:
    - **Live_Calculator**: The main screen and first mode, named "Live calculator" in the interface. Inputs, presets, live Diagram, result, Trail_Panel, and Sentinel link on one screen.
  - new:
    - **Live_Calculator**: The main screen and first mode, named "Live calculator" in the interface. Inputs, presets, Readout, live Diagram, result, Trail_Panel with its rung, and Sentinel link on one screen.

#### GE5: 25 edits

- E45. `.kiro/specs/dead-circuit-check/requirements.md:393`
  - old:
    1. THE Dead_Circuit_Check SHALL provide one Box_Preset labeled "4-inch square box", one Conduit_Preset labeled "#12 in 1/2-inch EMT", and one Motor_Preset labeled "5 HP motor", each defined in its Data_Set by key references to Data_Set entries and not by literal NEC values.
  - new:
    1. THE Dead_Circuit_Check SHALL provide one Box_Preset labeled "4-inch square box", one Box_Preset labeled "Overfilled box" that is shown on the Live_Calculator only, one Conduit_Preset labeled "#12 in 1/2-inch EMT", one Motor_Preset labeled "5 HP motor", and one Motor_Preset labeled "Undersized conductor" that is shown on the Live_Calculator only, each defined in its Data_Set by key references to Data_Set entries and not by literal NEC values.

- E46. `.kiro/specs/dead-circuit-check/requirements.md:397`
  - old:
    5. THE Preset definitions SHALL hold no NEC table value and SHALL hold no value the founder did not supply.
  - new:
    5. THE Preset definitions SHALL hold no NEC table value and SHALL hold no value the founder did not supply. THE "Overfilled box" and "Undersized conductor" Presets hold the values the founder gave on November 22, 2026.

- E47. `.kiro/specs/dead-circuit-check/requirements.md:398`
  - old:
    6. THE Step_By_Step mode SHALL accept only a Preset as the problem it works.
  - new:
    6. THE Step_By_Step mode SHALL accept only a Preset as the problem it works, and SHALL NOT offer a Preset that its Data_Set marks as shown on the Live_Calculator only.

- E48. `.kiro/specs/dead-circuit-check/requirements.md:398 (insert after)`
  - old: (nothing; lines are added)
  - new:
    7. WHEN a Calculator is first shown, or is shown again with no user edits, THE Dead_Circuit_Check SHALL load its first Preset that has a button, fill every input with its values, mark it as the active choice, and show its result. WHEN an input is invalid, THE Live_Calculator SHALL show the no-result state.

- E49. `.kiro/specs/dead-circuit-check/requirements.md:12`
  - old:
    The three presets are labeled "4-inch square box", "#12 in 1/2-inch EMT", and "5 HP motor".
  - new:
    The five presets are labeled "4-inch square box", "Overfilled box", "#12 in 1/2-inch EMT", "5 HP motor", and "Undersized conductor".

- E50. `.kiro/specs/dead-circuit-check/requirements.md:26`
  - old:
    - **C1. Preset names and count.** Three presets, labeled "4-inch square box", "#12 in 1/2-inch EMT", and "5 HP motor". `product.md` now lists all three. (Q2)
  - new:
    - **C1. Preset names and count.** Five presets, labeled "4-inch square box", "Overfilled box", "#12 in 1/2-inch EMT", "5 HP motor", and "Undersized conductor". The "Overfilled box" and "Undersized conductor" presets are shown on the Live calculator only. (Q2)

- E51. `.kiro/specs/dead-circuit-check/requirements.md:103`
  - old:
    - **Preset**: A saved set of inputs for one Calculator: Box_Preset ("4-inch square box"), Conduit_Preset ("#12 in 1/2-inch EMT"), or Motor_Preset ("5 HP motor").
  - new:
    - **Preset**: A saved set of inputs for one Calculator: Box_Preset ("4-inch square box", or "Overfilled box" on the Live_Calculator only), Conduit_Preset ("#12 in 1/2-inch EMT"), or Motor_Preset ("5 HP motor", or "Undersized conductor" on the Live_Calculator only).

- E52. `.kiro/steering/product.md:38`
  - old:
    - Presets: `"4-inch square box"`, `"#12 in 1/2-inch EMT"`, and `"5 HP motor"`.
  - new:
    - Presets: `"4-inch square box"`, `"Overfilled box"` (Live calculator only), `"#12 in 1/2-inch EMT"`, `"5 HP motor"`, and `"Undersized conductor"` (Live calculator only).

- E53. `dead-circuit-check/test/data/shipped.test.ts:18`
  - old:
    const PRESET_LABELS = ["4-inch square box", "#12 in 1/2-inch EMT", "5 HP motor"];
  - new:
    const PRESET_LABELS = ["4-inch square box", "Overfilled box", "#12 in 1/2-inch EMT", "5 HP motor", "Undersized conductor"];

- E54. `dead-circuit-check/test/data/shipped.test.ts:45`
  - old:
      it.each(shipped)("$name holds entered data and one Preset", ({ ds }) => {
  - new:
      it.each(shipped)("$name holds entered data and at least one Preset", ({ ds }) => {

- E55. `dead-circuit-check/test/data/shipped.test.ts:46`
  - old:
        expect(Object.keys(ds.presets)).toHaveLength(1);
  - new:
        expect(Object.keys(ds.presets).length).toBeGreaterThanOrEqual(1);

- E56. `dead-circuit-check/test/data/shipped.test.ts:62`
  - old:
      it("Preset labels, when present, are exactly the three allowed labels", () => {
  - new:
      it("Preset labels, when present, are exactly the five allowed labels", () => {

- E57. `dead-circuit-check/src/ui/LiveCalculator.test.tsx:65 (insert after)` (after the mount call of "shows the Sentinel link with its href only once there is a result")
  - old: (nothing; lines are added)
  - new:
        clearInputs();

- E58. `dead-circuit-check/src/ui/LiveCalculator.test.tsx:7 (insert after)`
  - old: (nothing; lines are added)
  - new:
    import { clearInputs } from "../../test/support/clearInputs";

- E59. `dead-circuit-check/src/ui/LiveCalculator.conduit.test.tsx:55 (insert after)` (after the mount call of "accepts a total of 1 and a total of 2")
  - old: (nothing; lines are added)
  - new:
        clearInputs();

- E60. `dead-circuit-check/src/ui/LiveCalculator.conduit.test.tsx:10 (insert after)`
  - old: (nothing; lines are added)
  - new:
    import { clearInputs } from "../../test/support/clearInputs";

- E61. `dead-circuit-check/src/ui/LiveCalculator.display.test.tsx:94 (insert after)` (after the mount call of "shows whole numbers and short decimals unchanged, with cu in. for the box")
  - old: (nothing; lines are added)
  - new:
        clearInputs();

- E62. `dead-circuit-check/src/ui/LiveCalculator.display.test.tsx:21 (insert after)`
  - old: (nothing; lines are added)
  - new:
    import { clearInputs } from "../../test/support/clearInputs";

- E63. `dead-circuit-check/src/ui/LiveCalculator.display.test.tsx:145 (insert after)` (after the mount call of "leaves a row out when nothing applies, and never prints a rank")
  - old: (nothing; lines are added)
  - new:
        clearInputs();

- E64. `dead-circuit-check/src/ui/LiveCalculator.display.test.tsx:193 (insert after)` (after the mount call of "puts Fits and Too small on box and conduit chips, and keeps the main limit words")
  - old: (nothing; lines are added)
  - new:
        clearInputs();

- E65. `dead-circuit-check/src/ui/LiveCalculator.display.test.tsx:236 (insert after)` (after the mount call of "shows Over by and no Room left when the box is over")
  - old: (nothing; lines are added)
  - new:
        clearInputs();

- E66. `dead-circuit-check/src/ui/LiveCalculator.display.test.tsx:313 (insert after)` (after the mount call of "shows the label, the citation, then the note directly after it")
  - old: (nothing; lines are added)
  - new:
        clearInputs();

- E67. `dead-circuit-check/src/ui/LiveCalculator.motor.test.tsx:36 (insert after)` (after the mount call of "shows the standing note and breaker explanation line with no nameplate")
  - old: (nothing; lines are added)
  - new:
        clearInputs();

- E68. `dead-circuit-check/src/ui/LiveCalculator.motor.test.tsx:8 (insert after)`
  - old: (nothing; lines are added)
  - new:
    import { clearInputs } from "../../test/support/clearInputs";

- E69. `dead-circuit-check/src/ui/LiveCalculator.motor.test.tsx:43 (insert after)` (after the mount call of "keeps both notes after a nameplate is typed and shows the side-by-side panel only then")
  - old: (nothing; lines are added)
  - new:
        clearInputs();

#### GE6: 1 edits

- E70. `.kiro/specs/dead-circuit-check/requirements.md:421` (append to the end of the line)
  - old: (the line stays as it is)
  - new: the same line, then this text added at its end:
     A Position number on a rung Contact, shown with no total, is not a Stage number or a progress count.

#### GE7: 1 edits

- E71. `.kiro/specs/dead-circuit-check/requirements.md:369` (append to the end of the line)
  - old: (the line stays as it is)
  - new: the same line, then this text added at its end:
     THE rung of the instrument-panel spec is not a Diagram: its breaker contact reads "No power" after a conductor fault, and this criterion does not apply to the rung. THE words and the Diagram state the conductor result and the breaker result each on its own.

#### GE8: 1 edits

- E72. `.kiro/specs/dead-circuit-check/requirements.md:478`
  - old:
    6. THE Dead_Circuit_Check SHALL make zero external image requests and zero external font requests at runtime.
  - new:
    6. THE Dead_Circuit_Check SHALL make zero external image requests and no request to another host for a font at runtime. THE two fonts SHALL ship inside the build from `@fontsource/barlow-condensed` 5.3.0 and `@fontsource/ibm-plex-mono` 5.3.0. After the build, no file under `dist` SHALL hold a font address that starts with `http`, and the font files SHALL be present under `dist`.

#### GE9: 1 edits

- E73. `.kiro/specs/dead-circuit-check/requirements.md:339`
  - old:
    5. WHEN the user activates a Preset, THE Dead_Circuit_Check SHALL fill every input of that Calculator with the Preset values and update the result, the Diagram, and the Trail_Panel within 100 milliseconds.
  - new:
    5. WHEN the user activates a Preset, THE Dead_Circuit_Check SHALL fill every input of that Calculator with the Preset values and update the result, the Diagram, the Readout, and the text of the Trail_Panel within 100 milliseconds. THE sweep of the rung then plays as the instrument-panel spec says, and the drawing of the rung follows the sweep.

#### GE10: 2 edits

- E74. `.kiro/specs/dead-circuit-check/requirements.md:32`
  - old:
    - **C7. Reuse across apps.** Copy the reusable pieces into `dead-circuit-check/`. No cross-app import, no fourth workspace package, no change to Midnight Code Hunt. The one deliberate exception is `packages/checked-facts-mcp`, which is allowed as an added workspace package and may import from `dead-circuit-check`. (Q8)
  - new:
    - **C7. Reuse across apps.** Copy the reusable pieces into `dead-circuit-check/`. No cross-app import, no change to Midnight Code Hunt. The deliberate exceptions are `packages/checked-facts-mcp`, which is allowed as an added workspace package and may import from `dead-circuit-check`, and `packages/trail-rung`, the shared rung view, which `dead-circuit-check` imports through its exported view, sweep, and types. (Q8)

- E75. `.kiro/specs/dead-circuit-check/requirements.md:140`
  - old:
    3. THE Dead_Circuit_Check `package.json` SHALL declare `@sentinel/skeleton-core` as a dependency, SHALL declare `vitest` and `fast-check` in `devDependencies` only, and SHALL use the same pinned versions of React, Vite, Tailwind, TypeScript, Vitest, and fast-check as `midnight-code-hunt`.
  - new:
    3. THE Dead_Circuit_Check `package.json` SHALL declare `@sentinel/skeleton-core`, `@sentinel/trail-rung`, `@fontsource/barlow-condensed` 5.3.0, and `@fontsource/ibm-plex-mono` 5.3.0 as dependencies, SHALL declare `vitest` and `fast-check` in `devDependencies` only, and SHALL use the same pinned versions of React, Vite, Tailwind, TypeScript, Vitest, and fast-check as `midnight-code-hunt`.

#### GE12: 1 edits

- E76. `.kiro/steering/product.md:41`
  - old:
    Theme: Sentinel light <U+2014> background `oklch(0.985 0.003 260)`, primary `oklch(0.58 0.19 50)`.
  - new:
    Theme: Sentinel dark by default, with a light option. Dark: background `#050607`, primary `oklch(0.83 0.185 88)` for focus, links, and the one primary action button, and state colors live `#f5c400`, fault `#ff4558`, and dead metal `#5f6a7b`. Light: background `oklch(0.985 0.003 260)`, primary `oklch(0.58 0.19 50)`, and state colors proposed in design.

#### GE13 (page order), approved: 1 edit

- E77. `dead-circuit-check/src/ui/LiveCalculator.desktop.test.tsx:61`
  - old:
        expect(columns.compareDocumentPosition(band) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  - new:
        expect(columns.compareDocumentPosition(band) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();

New file `dead-circuit-check/test/support/clearInputs.ts` (Gated Edit 5 g):
    import { fireEvent, screen } from "@testing-library/react";
    
    /** Empties every number input and select, so a test starts from the no-result state. */
    export function clearInputs(): void {
      for (const el of screen.queryAllByRole("spinbutton")) fireEvent.change(el, { target: { value: "" } });
      for (const el of screen.queryAllByRole("combobox")) fireEvent.change(el, { target: { value: "" } });
    }
```

### 10.3 The two experiments of the requirements round, run again with all five Presets

Run in an outside copy of the repository (the branch checked out into a folder outside the repository folder, `npm ci` for `dead-circuit-check`, `packages/skeleton-core`, and `packages/trail-rung`). Nothing in the repository folder was installed or changed.

**Experiment 1: the First_Preset loaded by default, with all five Presets present.** Changes made in the copy: `PresetCommon.liveOnly`; the two Live-only Presets in `boxFill.data.ts` and `motor.data.ts`; `presetItems` copies `liveOnly`; `LiveBody` starts with the first Preset's fields; `App` offers `stepPresets`. Baseline of the copy: 94 files, 636 tests, all pass.

- Before the listed edits: **12 tests fail**, in 5 files.
  - `test/data/shipped.test.ts`: "'boxFill.data.ts' holds entered data and one Preset" (line 46), "'motor.data.ts' holds entered data and one Preset" (line 46), "Preset labels, when present, are exactly the three allowed labels" (line 65).
  - `src/ui/LiveCalculator.test.tsx`: "shows the Sentinel link with its href only once there is a result" (line 66).
  - `src/ui/LiveCalculator.conduit.test.tsx`: "accepts a total of 1 and a total of 2" (line 58).
  - `src/ui/LiveCalculator.display.test.tsx`: "shows whole numbers and short decimals unchanged, with cu in. for the box" (line 97), "leaves a row out when nothing applies, and never prints a rank" (line 148), "puts Fits and Too small on box and conduit chips, and keeps the main limit words" (line 200), "shows Over by and no Room left when the box is over" (line 239), "shows the label, the citation, then the note directly after it" (line 314, through the helper at line 38).
  - `src/ui/LiveCalculator.motor.test.tsx`: "shows the standing note and breaker explanation line with no nameplate" (line 39), "keeps both notes after a nameplate is typed and shows the side-by-side panel only then" (line 45).
- After the Gated Edit 5 edits (25 lines, applied by `edits.py --apply ... --only GE5`, plus the new `clearInputs.ts`): `tsc --noEmit` exit 0; **94 files, 636 tests, all pass**. `test/data/shipped.values.test.ts` is byte-identical to the repository file, and its tests "the Preset, 5 HP at 230 V" and "5 HP at 208 V" pass.

**Experiment 2: the fonts bundled, with all five Presets present.** Changes in the copy, on top of Experiment 1 with the edits applied: `npm install --save-exact @fontsource/barlow-condensed@5.3.0 @fontsource/ibm-plex-mono@5.3.0` (in the copy), the three imports in `src/main.tsx`, and `scripts/check-fonts.mjs` and `scripts/check-fonts.test.ts` copied from `midnight-code-hunt/scripts`.

- Before adding `"@sentinel/trail-rung": "0.1.0"` to the copy's `package.json`: **1 test fails**, `scripts/check-fonts.test.ts` "repository font checks > pins the two font packages and the workspace package to exact versions and lists no other font package". This is the copied test reading the dependency list; it is not an edit of an existing test. All 645 other tests pass. `vite build` exit 0 with six font files in `dist` (about 110 kB); `check-fonts.mjs` exit 0.
- After adding the dependency, the alias, the `tsconfig` path, and the smoke test: **96 files, 647 tests, all pass** (636 of the baseline, 10 of the copied `check-fonts.test.ts`, 1 smoke test). `tsc` exit 0; `check-static.mjs`, `check-bundle.mjs`, and `check-fonts.mjs` exit 0. `test/content/external.test.ts` and `content-scan.test.ts` pass with no edit.

**Experiment 3 (not asked for; it checks Gated Edits 1 and 2): the art and the tokens.** Changes in the copy: `theme.css` and `index.css` as in section 9, the four motif components and their imports removed, and the class changes of section 5.4.

- Before the edits: **35 tests fail**, in 4 files. `test/content/contrast.test.ts` (32: the token list, the `surface`, `ok`, and `motif` pairs, and the hue test), `src/ui/Shell.test.tsx` (1, "hides every motif from assistive technology and from taps", `expected 2 to be greater than or equal to 4`), `test/content/tokens.test.ts` (1, "defines the Red_Token exactly once in each theme"), and `src/ui/diagrams/MotorDiagram.fit.test.tsx` (1, "puts a solid surface backing behind the text of every block, including a failing one", which asserts the class `fill-surface`).
- After the edits of Gated Edits 1 and 2 and Gated Edit 2 (g), E21 (the `MotorDiagram.fit.test.tsx` line): **96 files, 683 tests, all pass** (the contrast test has more generated cases with the new token lists). `vite build` emitted the `--color-*` tokens and the eleven `--rung-*` rules.

### 10.4 Where this list differs from the Gated Edit text, and what the founder decided

The founder answered these on November 22, 2026 (N2 in `requirements.md`).

1. **Gated Edit 2 (d), first bullet.** The list adds a helper `resolveAliases` and applies it after the light merge (edits on `contrast.test.ts` lines 29, 78 to 79), because `over` is written once, in the dark block, and resolving inside `parseTokens` would give the light theme the dark value of `over`. Approved (N2 answer 2); `requirements.md` Gated Edit 2 (d) is restated that way.
2. **E21, `src/ui/diagrams/MotorDiagram.fit.test.tsx` line 90** (`fill-surface` to `fill-panel`). Approved as Gated Edit 2 (g) (N2 answer 1). No `surface` alias is kept.
3. **Gated Edit 3 (c).** The text says each render adds "the one prop". The list also adds the import of `trailFor` and `trailRows` and the constant `NO_RESULT` (two inserted lines), and `rowLevels` takes a count. Accepted by the founder as described.
4. **Requirement 1 criterion 1.** The function takes no Data_Set (section 2.4). Approved (N2 answer 3); the requirement is changed to match.
5. **Gated Edit 2 (c).** The comment edit on `theme.css` is one line; the file's own comment has more lines that stay. Accepted by the founder as described.

## 11. Test plan

Two parts. Every test below is new (no existing test is added to this plan; the existing tests that must keep passing are in section 4 and section 10). New test files sit next to the code they test, or under `test/`, as the existing ones do. No test imports a shipped Data_Set count or holds a count as a literal: counts come from the Data_Set or from a fixture at run time, and the fixtures that vary counts are built by a helper in `test/support/` (`withSizes(k)` makes a box fill Data_Set with `k` conductor sizes). The "Covers" column names criteria of `requirements.md` as `R<requirement>.<criterion>`.

### 11.1 Property tests (`fast-check`, at least 100 runs each, `numRuns` set in the file)

Generators: a `CalcResult` generator (an invalid result, or an ok result whose parts have each status in `within`, `over`, or `null`, for each of the three Calculator kinds), a trail-row generator (a keyword row plus 0 to 8 step rows of the levels `index`, `chapter`, `article`, `part`, `section`, `table`), and a Preset-list generator (with dangling entries).

| ID | Kind | File | What it checks | Covers | Planted_Case |
|---|---|---|---|---|---|
| P01 | property | `src/logic/rungModel.light.property.test.ts` | The Light is lit if and only if there is a result and every Check_Status is "within". | R1.6, R11.1, R11.2 | - |
| P02 | property | `src/logic/rungModel.series.property.test.ts` | Each Check_Contact equals an independent oracle written in the test: Closed before the first non-"within" Check; that Check is the Fault_Contact for "over", Open for null or no result; every later Check_Contact is "No power". | R1.4, R11.3 | - |
| P03 | property | `src/logic/rungModel.fault.property.test.ts` | At most one Fault_Contact; one exists if and only if the first non-"within" Check has the status "over". | R1.10, R11.4 | - |
| P04 | property | `src/logic/rungModel.order.property.test.ts` | No Contact (trail or check) after a Contact that is not Closed is Closed. | R1.10, R11.5 | - |
| P05 | property | `src/logic/rungModel.trail.property.test.ts` | The Trail_Contacts equal the Trail_Rows in number, order, label (level name, "Keyword"), pick, and state Closed. | R1.2, R11.6 | - |
| P06 | property | `src/logic/rungModel.pure.property.test.ts` | The same input gives an equal Rung_Model; the input is deep-frozen before the call and is unchanged. | R1.1, R1.13, R11.7 | - |
| P07 | property | `src/logic/rungModel.norule.property.test.ts` | `calculate` is called zero times (a spy); changing `numbers`, `usedKeys`, `candidates`, `breakdown`, or `overall` without changing the `parts` statuses changes no Contact_State, Light, or Meter state word. | R1.9, R11.8 | - |
| P08 | property | `src/logic/rungModel.motor.property.test.ts` | The breaker Contact is "No power" after a conductor Contact that is not Closed, whatever the breaker's own status; `toDiagramVM` of the same result is unchanged by the rung. | R2.7, R11.9 | - |
| P09 | property | `src/logic/rungModel.meter.property.test.ts` | The Readout equals the Meter reading and state word; the reading is "--" with no state word if and only if there is no result; the word under an unlit Light is "Open circuit" if and only if a Fault_Contact exists, else "No result yet"; the state word is the one of Requirement 1 criterion 7, including the motor words "Conductor check: Too small" and "Breaker check: Over the maximum" (Change M1), built in the test from `FIXED.checkConductor`, `FIXED.checkBreaker`, and `STATUS_WORDS`, and the unchanged "Over the limit" for box fill and conduit fill. | R1.7, R1.8, R3.1, R3.6, R11.10 | - |
| P10 | property | `src/logic/rungModel.count.property.test.ts` | Contact_Count is Trail_Rows plus Checks of the kind; Check labels and order are the D1 labels. | R1.3, R11.11 | - |
| P11 | property | `src/logic/rungModel.sweep.property.test.ts` | The sweep input's `lit` equals the model's Light, and `sweepFrame` at its last tick has `lightLit` equal to it. | R1.11, R11.12 | - |
| P12 | property | `src/ui/CountGrid.property.test.tsx` | For a box fill Data_Set with 1 to the largest fixture count of sizes: one row for each group, one cell for each size, one input for each cell, each with the accessible name "group, size". | R8.1, R8.2, R8.3, R11.13 | - |
| P13 | property | `src/logic/rungModel.table.property.test.ts` | For every row of the table of Requirement 1 criterion 14 (read from a typed copy of the table in the test, with the motor Meter words of Change M1), the model gives that row's states, Light, word, and Meter state word. | R1.14, R11.14 | - |
| P14 | property | `src/logic/endResult.property.test.ts` | `endResult` writes each accepted size into the input of `PICK_INPUT`; with the Minimum_Answers accepted, every Check_Status is "within", and the rung built from it is all Closed with the Light lit. | R10.2, R11.15 | - |
| P15 | property | `src/logic/rungModel.value.property.test.ts` | Each Check_Contact pick is the Check_Value formatted as the result list formats it in every state, and "--" when there is no result. | R1.5 | - |
| P16 | property | `src/logic/presets.property.test.ts` | `firstPreset` returns the first item with a button (none when none has one); `stepPresets` returns every item with a button and not `liveOnly`, in order. | R5.8 | - |

### 11.2 Deterministic tests

| ID | Kind | File | What it checks | Covers | Planted_Case |
|---|---|---|---|---|---|
| D01 | deterministic | `src/ui/RungPanel.states.test.tsx` | Renders pass, fail, no power, and no result for box fill, conduit fill, and motor; checks each state word, `data-state`, the badge mark, the drawing `data-shape`, the Light label and unlit word, and the Meter text. | R2.2, R2.5, R7.3, R7.4, R12.2 | - |
| D02 | deterministic | `src/ui/RungPanel.table.test.tsx` | Renders each row of the table of Requirement 1 criterion 14 and the motor with no chosen size. | R12.2 | - |
| D03 | deterministic | `src/ui/LiveCalculator.motor.rung.test.tsx` | With the rung showing "No power" on the breaker contact, the existing Status_Labels, the Motor_Diagram blocks, the result list, the hint, and the citation still state each result on its own. | R2.6, R12.2 | - |
| D04 | deterministic | `src/ui/theme.rung.test.tsx` | Dark on load; after the Theme_Changer, light; the Calculator, inputs, Preset, and mode stay; every Rung_Token is defined by `index.css` under `:root` for both themes. | R4.3, R4.4, R12.3 | - |
| D05 | deterministic | `src/ui/layout.rung.test.tsx` | For every Data_Set and Method (counts read at run time) and the widths 320, 390, 1000, 1104, 1180, 1280, 1920: the expected layout from the `rung.css` thresholds, `data-steps` equal to the Contact_Count, DOM order rail, list, light block, rail; the Method change flips `data-steps`. | R6.1, R6.5, R6.7, R12.4 | - |
| D06 | deterministic | `src/ui/LiveCalculator.first.test.tsx` | First screen: the first Calculator, its First_Preset active, a live result, the rung, and the Readout in the DOM before any input. | R5.5, R12.5 | - |
| D07 | deterministic | `src/ui/RungPanel.reduced.test.tsx` | With `matchMedia` set to reduce: the final state at first render, no interval started (fake Tick_Source count 0), on a Preset activation and on the end screen. | R10.5, R12.6 | - |
| D08 | deterministic | `src/ui/RungPanel.sweep.test.tsx` | With a fake Tick_Source: the sweep ticks on a Preset activation, on the First_Preset default load, on a Calculator switch, and on the end screen, one tick per 150 ms; no sweep on an input change, a Method change, or a theme change; at most one interval, cancelled at the last tick and on unmount; every word final from the first render; the default Tick_Source is the browser interval. | R10.3, R10.4, R10.7, R10.8, R10.10, R12.7 | - |
| D09 | deterministic | `src/ui/instrumentPanel.access.test.tsx` | The Readout text equals the Meter text; neither holds a live region; exactly one polite live region on each screen; the rung is an ordered list whose items hold label, pick, and state word in that order; no heading, button, link, or other control added; one `<h1>` and `lang="en"`; the tab order equals the DOM order, including the grid; every accessible name holds its visible text. | R7.1, R7.2, R7.3, R7.4, R7.5, R7.6, R7.9, R12.8 | - |
| D10 | deterministic | `test/content/instrumentPanel.copy.test.ts` | Each D1 and N1 string equals its stored value character for character (including U+2014); each is in `FIXED`, in no `PROSE` entry; the content scan, the copy rules, and the reading-level tests run on them; the word "Energized" appears in no source, data, copy, or rendered text; the two motor fault words of Change M1 equal the Check label, a colon, one space, and the existing status word, and the source holds no literal of either full phrase. | R4.12, R12.9 | - |
| D11 | deterministic | `test/data/presets.test.ts` | The five Presets, their labels and order across the Registry; each label has one literal (in `strings.ts`); the `liveOnly` marks; no `why` on the two new Presets; the key references of the two new Presets; the statuses of the "Overfilled box" and "Undersized conductor" Presets read from `calculate`; the "5 HP motor" Preset keeps no chosen size. | R5.1, R5.3, R5.10, R5.11, R5.12, R12.10 | - |
| D12 | deterministic | `src/ui/LiveCalculator.presets.test.tsx` | The First_Preset loads each time a Calculator is shown (first load, a switch); the active mark shows and clears on an edit; the line `PROSE.choosePreset` is hidden while a Preset is active and shows for a Data_Set with no Preset; Step_By_Step offers no Live_Only_Preset and keeps its own choice. | R5.4, R5.6, R5.9, R12.10 | - |
| D13 | deterministic | `test/content/contrast.test.ts` (extended) | Every pair of the matrix of section 9.2 in both themes (text 4.5, shapes 3.0), the focus ring, `on-primary` on `primary`, `fault` on `over-tint`, and the hue gap of `fault` and `primary`. | R3.9, R4.2, R7.8, R12.12 | - |
| D14 | deterministic | `src/ui/StepEndScreen.rung.test.tsx` | The end screen rung for each Calculator: built from the End_Result, all Closed, Light lit, after the heading and before the path list; the path list, answer, citation, hint, link, and button unchanged; focus reaches the heading within 100 ms with the sweep running. | R10.1, R10.9, R12.13 | - |
| D15 | deterministic | `src/ui/TrailPanel.rung.test.tsx` | The heading, the "Unconfirmed trail" label, the Method choice, the hint, and the citation stay; the rung replaces the rows; the rung follows the Selected_Method; the panel takes only the documented props. | R2.1, R2.3, R2.9 | - |
| D17 | deterministic | `src/ui/LiveCalculator.invalid.test.tsx` | An invalid input shows the no-result state: first Check Open, later "No power", picks "--", the Light unlit with "No result yet", the Meter and Readout "--", the result hidden. | R2.5, R5.7 | - |
| D18 | deterministic | `src/ui/LiveCalculator.sameTurn.test.tsx` | After an input change, the rung, the Readout, the Diagram, and the result show the new state in the same event turn; after a Preset activation the text of the result, the Diagram, the Readout, and the Trail_Panel is final in the same turn. | R2.4, R3.7, R10.11 | - |
| D20 | deterministic | `src/ui/Readout.test.tsx` | The Readout holds one or two spans, no heading, no role; the class contract of the compact height (`leading-7`, `leading-5`, `py-2`, `flex-wrap`); the number span uses `font-mono`. | R3.8, R4.7 | - |
| D21 | deterministic | `src/ui/CountGrid.test.tsx` | On the shipped box fill Data_Set and on fixtures with other size counts: unit text and range of each cell; the error message next to its input with `aria-describedby` and `aria-invalid`; the cells wrap inside their row (`flex-wrap`, fixed 5.5rem cells); the tab order is row by row; the conduit and motor forms render with no grid; one control for each input descriptor. | R8.5, R8.6, R8.7, R8.8, R8.9, R12.11 | - |
| D22 | deterministic | `src/App.readout.test.tsx` | The Readout is absent in Step_By_Step, on the production empty message, and on the waiting message. | R3.10 | - |
| D24 | deterministic | `src/ui/targets.rung.test.tsx` | Every control on the Live screen (grid inputs, Presets, Method choice, theme choice, link) carries the 44 pixel target classes and the 8 pixel gap. | R6.9, R8.4 | - |
| D25 | deterministic | `src/ui/LiveCalculator.desktop.test.tsx` | The class contract of the columns: `grid-cols-1` and `lg:grid-cols-2` (64rem); the controls section comes first in the DOM and takes `lg:col-start-1`; the result section takes `lg:col-start-2`; the Sentinel link is in the result section; the Rung_Band is a sibling of the columns, not inside them, and comes before them in the DOM (Gated Edit 13, E77). | R9.1, R9.2, R9.5, R9.6 | - |
| D26 | deterministic | `src/ui/LiveCalculator.announce.rung.test.tsx` | The existing announcement texts are unchanged; a change in the rung (a Method change, a Preset activation) posts no announcement of its own. | R7.7 | - |
| D27 | deterministic | `src/alias.trail-rung.smoke.test.ts` and `scripts/packageDeps.test.ts` | `@sentinel/trail-rung` resolves through the alias; `package.json` lists `@sentinel/trail-rung` 0.1.0 and the two fonts at 5.3.0; `vite.config.ts` and `tsconfig.json` name the alias and the path. | R4.13 | - |
| D28 | deterministic | `scripts/check-fonts.test.ts` (copy) | The `dist` cases; the font imports in `main.tsx` in order; the exact pins; no font file or license text under any `src`; `THIRD_PARTY_LICENSES` holds each font's license text word for word. | R4.7, R4.9 | - |
| D31 | deterministic | `src/ui/diagrams/colors.test.tsx` | Within marks carry `fill-live` or `stroke-live`, over marks carry the `over` classes, no Diagram class names a removed token, and the hatch, dashed outline, icon, and words stay. | R4.1, R4.10 | - |
| D32 | deterministic | `src/ui/screens.look.test.tsx` | On each screen (Live, each Step stage, the end screen, the Preset prompt, the cannot-start message, the production empty message, the waiting message): no art, headings use `text-ink`, no removed token, no "Energized". | R4.6, R4.14 | - |
| D33 | deterministic | `src/ui/LiveCalculator.order.test.tsx` | For each Calculator of the Registry (read at run time, chosen with the real Calculator choice): the DOM order Mode choice, Calculator choice, Readout, the Preset group, the Trail_Panel (its heading, the Method choice, the band, the hint, the citation, in that order), the controls section, the result section, the study-aid line, the Footer_Disclaimer; the Preset group is not inside `[data-columns]` or the controls section; the controls section holds no Preset button; the tab order of the tabbable controls equals the DOM order; the Preset group comes before the Method choice. | R5.5, R6.10, R7.1, R9.5, R12.16 | - |

### 11.3 Guard tests

Each guard is a function that takes its input (a text, or a folder path) and returns the offenders. A paired test feeds it the Planted_Case and expects a failure that names the offender. For each guard, the build report also records one real-file proof (Requirement 12 criterion 14): the one-line change, the failing output, and `git checkout` of the file.

| ID | Kind | File | What it checks | Covers | Planted_Case |
|---|---|---|---|---|---|
| G01 | guard | `test/guards/energized.guard.test.ts` | The word "Energized" is in no source, data, copy, or doc file of the app. | R4.12 | A temporary source file that holds the word. |
| G02 | guard | `test/guards/removedTokens.guard.test.ts` | No source file names a removed color token (`ok`, `motif`, `motif-warm`, `surface`) in a class, a style, or a `var()`. | R4.5 | A temporary source file with `fill-ok`. |
| G03 | guard | `test/guards/art.guard.test.ts` | No moon, bat, cobweb, or pumpkin component, file, or import remains. | R4.6 | A temporary file that imports `./motifs/Bat`. |
| G04 | guard | `test/guards/rungTokens.guard.test.ts` | Every `--rung-*` name that `rung.css` reads (found at run time) is set in `index.css` as a `var(--color-...)` or `var(--font-...)` reference and holds no color literal; every referenced `--color-*` exists in both theme blocks or in the dark block. | R4.4 | A temporary stylesheet that leaves out `--rung-dead-text`. |
| G05 | guard | `test/guards/noRungOverride.guard.test.ts` | No stylesheet or class string of the app selects a `.tr-` class of the Shared_Rung. | R4.13, R6.1, R6.4 | A temporary stylesheet with `.tr-step { padding: 0; }`. |
| G06 | guard | `test/guards/placement.guard.test.ts` | The placement contract of section 5.3 for each rendered Live screen and each end screen: from the `.tr-rung` to `<main>`, no grid, no `flex-row`, no width cap, no padding, no overflow class, and every `flex` also `flex-col`. | R6.2, R9.3, R12.4 | Markup that wraps the rung in `<div class="flex">`. |
| G07 | guard | `test/guards/readoutPin.guard.test.ts` | The Readout bar has `sticky` and `top-0`; no ancestor up to `<html>` has an `overflow` class or style other than `visible`; `index.css` holds the `scroll-margin-top` rule for focusable elements under `.live` with a value of at least the tallest Readout (66 px); the Rung_Band sits below the bar. | R3.2, R3.3, R3.4, R6.8, R9.4 | The Shell root given `overflow-hidden` again. |
| G08 | guard | `test/guards/noLiveRegion.guard.test.ts` | No element inside the rung, the Light, the Meter, or the Readout has `role` of `status`, `alert`, or `log`, `aria-live`, or `aria-atomic`. | R2.8, R3.5, R7.2, R7.5 | Markup with `aria-live="polite"` on the Readout. |
| G09 | guard | `scripts/check-fonts.guard.test.ts` | `check-fonts.mjs` fails on a remote font address and on a `dist` with no `.woff2`. | R4.8 | A temporary `dist` with `url(https://fonts.example.test/a.woff2)`, and one with no `.woff2` file. |
| G10 | guard | `test/guards/noSound.guard.test.ts` | No source file names `AudioContext`, `webkitAudioContext`, `new Audio`, `HTMLAudioElement`, or an audio file extension. | R10.6 | A temporary source file with `new AudioContext()`. |
| G11 | guard | `test/guards/liveOnly.guard.test.ts` | Step_By_Step offers no Preset whose Data_Set entry has `liveOnly: true`. | R5.2 | A fixture Data_Set whose Live_Only_Preset is offered by a copy of `App.tsx` that skips the filter. |
| G12 | guard | `test/guards/band.guard.test.ts` | The stylesheet and the class contract give the band a content box of at least `min(78rem, 100vw - 2rem)` at the widths of Requirement 6 (checked with a classic scrollbar of 17 px). | R6.3 | A band with `max-w-3xl`. |
| G14 | guard | `test/guards/modelPurity.guard.test.ts` | `rungModel.ts`, `endResult.ts`, and `presets.ts` import no React, no module that reads a clock or a store, and use no `Date`, `Math.random`, `localStorage`, or `document`. | R1.12 | A temporary model file that calls `Date.now()`. |
| G15 | guard | `test/guards/primaryUse.guard.test.ts` | `text-primary` and `border-primary` appear only on links, the focus ring, and the one primary action button; headings and selected choices use `ink`. | R4.11 | A temporary component with `<h1 className="text-primary">`. |
| G16 | guard | `test/guards/noWidthScript.guard.test.ts` | No source file reads the viewport width (`innerWidth`, `ResizeObserver`, `clientWidth`, `matchMedia` with a width query). | R9.8 | A temporary source file with `window.innerWidth`. |
| G18 | guard | `test/guards/numRuns.guard.test.ts` | Every `*.property.test.ts` and `*.property.test.tsx` file of this spec sets `numRuns` to at least 100. | R11.1 | A temporary property file with `numRuns: 10`. |
| G19 | guard | `test/guards/noCounts.guard.test.ts` | New test files hold no numeric literal in `toHaveLength(...)`, `.length).toBe(...)`, or `.toEqual([N...` against a collection derived from a Data_Set (rows, contacts, sizes, presets), apart from an allow-list of structural constants (the 11 Rung_Tokens, the 2 rail tags). | R12.1 | A temporary test with `expect(rows).toHaveLength(5)`. |
| G20 | guard | `test/guards/bandMargin.guard.test.ts` | `index.css` holds one rule whose selectors are `[data-band="rung"]` and `#trail-panel-heading` and whose declaration is `scroll-margin-top: var(--readout-offset)`, and `:root` sets `--readout-offset` to at least 66 px (4.125rem). | R6.8, R12.14 | A temporary stylesheet with `--readout-offset` set but the rule left out, and one that sets `scroll-margin-top: 0` on the band. |

### 11.4 Build-report checks

| ID | Kind | File | What it checks | Covers | Planted_Case |
|---|---|---|---|---|---|
| B01 | build-report | build report | A real-browser measurement at 320, 390, 1000, 1104, 1180, 1280, and 1920 CSS pixels for every Calculator and Method: no sideways scroll with `body { overflow-x: visible !important }` and a 17 px scrollbar; every contact box inside the rung box; the rung box inside the viewport; the Readout height; the Readout still in view after scrolling to the band; a focused control clear of the Readout; reflow at 320. Repeated after fix round 1 by B05. | R3.8, R6.3, R6.6, R9.7 | - |
| B02 | build-report | build report | One real-file proof for each guard of 11.3 (the change, the failing output, the restore). | R12.14 | - |
| B04 | build-report | build report | The edit-list gate: a script compares the files changed since the base commit with the list of section 10; the existing test files changed are exactly those listed; every new text is present. Prints `RESULT: OK`. | R12.15 | - |
| B05 | build-report | build report | The measurement of fix round 1 on the built `dist`, by the method of B01, with the first Preset loaded: at 1280 by 800 the whole band within the first 800 px for box fill (Index Keyword Lookup), conduit fill, and motor (Index Keyword Lookup); at 390 the Preset buttons before the band and the band top under 900 px; at 320, 390, 1000, 1104, 1180, 1280, and 1920 no sideways scroll, every contact inside its rung, the Readout overlap of the band 0 px after `scrollIntoView`, the Readout in view, and no focused control under the Readout; the Meter line at 1104 to 1920 (done, or Blocked with the measured widths). | R6.8, R6.11, R6.12, R6.13 | - |

### 11.5 The two-way check

`check_map.py` (Appendix A) reads the criteria out of `requirements.md` (every numbered line under a "### Requirement n" heading, 140 in all after fix round 1) and the rows of the three tables 11.1 to 11.4 out of this file. It fails when a criterion is in no row, when a row names a criterion that does not exist, when a row names none, when a guard row has no Planted_Case, or when two rows share an ID. Its result, run again after fix round 1 (N4), which adds criteria R6.10 to R6.13 and R12.16 and the rows D33, G20, and B05 (the output below is the script printing it for this version of the files):

```
criteria in requirements.md: 140; tests in the plan: 66 {'build-report': 4, 'deterministic': 28, 'guard': 18, 'property': 16}
criteria covered: 140 of 140; tests with at least one criterion: 66 of 66
guards with a Planted_Case: 18 of 18
RESULT: OK both ways
```

## 12. Build order by tier

Each tier ends with the root `npm run verify` passing: the type check, `check:static`, the tests, the build, `check:bundle`, and `check:fonts` of this app, and the verify of every other workspace. The tiers follow `requirements.md`. Tier 2 starts only after Tier 1 passes, and "Tests" ride along with the tier whose code they test.

### Tier 1: Requirements 1 to 7

Order inside the tier (each step keeps the earlier steps green):

1. **Install.** `npm install` for the two fonts and the workspace dependency (the one install of the build); `vite.config.ts`, `tsconfig.json`, `package.json` scripts; `check-fonts.mjs` and its test; the alias smoke test; `src/main.tsx` imports. The repository passes `verify` here, with the old look.
2. **Words and data.** `strings.ts` additions; Preset labels moved to `FIXED`; `liveOnly`; the two Live-only Presets; `presets.ts`; Gated Edit 5 (f) and (g) test edits and the `clearInputs.ts` helper land with the default load (step 5), not here.
3. **Look.** `theme.css`, `index.css` (Rung_Tokens, scroll margin, heading fonts), the class changes of 5.4, the removal of the art and the `Shell` changes, and the Gated Edit 1, 2, and 2 (g) test edits (`Shell.test.tsx`, `contrast.test.ts`, `tokens.test.ts`, `MotorDiagram.fit.test.tsx`). Tests D13, D31, D32, D04, G01 to G04, G15.
4. **The model.** `rungModel.ts`, `endResult.ts` (code only), `rowLabel` in `trailSets.ts`. Property tests P01 to P11, P13 to P15; guards G14, G18, G19.
5. **The Live screen.** `RungPanel` (final state only: `sweepId` is read but the sweep arrives in Tier 2, so every frame is `staticFrame(..., true)`), `RungBand`, `PageColumn`, `TrailPanel` with `calc`, `Readout`, the `LiveBody` skeleton and state (`activeId`, default load; `sweepId` is held but unused), `PresetButtons.activeId`, `App` with `stepPresets`. Gated Edits 3, 5 (g) (the nine tests), and the Gated Edit 4, 6 to 10, 12 document edits (Gated Edit 9 waits for Tier 2). Tests D01 to D03, D05, D06, D09, D10, D11, D12, D15, D17, D18, D20, D22, D24, D26; guards G05 to G08, G10 to G12, G16; P16.
6. **Tier 1 gate.** `npm run verify` at the root. The build report records B04 so far and the real-file proofs of the Tier 1 guards.

Tier 1 ends with the rung on the Live screen in its final state, the Readout, five Presets, and the new look. The Count_Grid, the two columns, and the sweep are not in it.

### Tier 2: Requirements 8 to 10

1. **Count_Grid.** `CountGrid.tsx`, `InputForm` `grid`, the `LiveBody` spec. Tests P12, D21.
2. **Desktop columns.** `lg:grid-cols-2` on the columns, the Readout's `lg:col-start-2`. Test D25 (the Tier 1 skeleton already has `grid-cols-1`).
3. **Sweep.** `TickContext` and `browserTicker`, `useReducedMotion`, the `SweptRung` branch of `RungPanel`, `LiveBody`'s `sweepId` writes (`applyPreset`, input change, Method change), Gated Edit 9's document edit. Tests D07, D08.
4. **End screen.** `StepEndScreen.rung`, `StepBody`'s End_Result and `rung` node, the band wrappers of the step screens. Tests P14 (already in Tier 1 as code), D14.
5. **Tier 2 gate.** `npm run verify` at the root; B01 (the real-browser measurement for Requirements 3, 6, 8, and 9); the real-file proofs of the remaining guards.

### Fix round 1 (N4, tasks 25 and up in `tasks.md`)

1. **F1.** `LiveCalculator.tsx`: the Preset row moves into a `PageColumn` after the Readout bar, and `TrailPanel` moves before `[data-columns]`. The test `LiveCalculator.order.test.tsx` (D33) and Gated Edit 13 (E77, the one assertion of `LiveCalculator.desktop.test.tsx`).
2. **F2 and F3.** The rule of 5.5 in `index.css` and the guard G20 (with its Planted_Case). For F3 the build measures the Meter width and the cell width, and changes nothing if the arithmetic of 5.5 holds.
3. **Checkpoint.** A fresh `npm ci`, then `npm run verify` at the root.
4. **Edit-list gate.** `check_edits.py` to `RESULT: OK`, with E77, and `check_map.py` (Appendix A) to `RESULT: OK both ways`.
5. **Measurement.** B05, by the method of task 23, in `proofs.md`.
6. **Build report.** A section "Fix round 1" in `build-report.md`.

### The end

1. Re-run every guard's real-file proof (B02) and the edit-list gate (B04) at the final commit.
2. Print `git diff --stat <base>..HEAD -- packages/skeleton-core packages/trail-rung midnight-code-hunt` (it must print nothing).
3. State the added size of `dist` against the baseline of this app.
4. `npm run verify` at the root passes. The founder checks the deployed preview.

## Blocked

Nothing in the build was blocked by a rule, a test, or a decision, except item 3 below (fix round 1). Two things could not be checked in the design session:

1. **A real browser.** The sandbox's Chrome (`/usr/local/bin/chrome`, version 151) dumped core on start-up, in new and old headless mode, so no layout, height, or scroll measurement was possible. The Readout heights of 5.3 are arithmetic from fixed line heights, and the text widths of 5.3 are arithmetic from the font files, the layout table of section 6 is computed from `rung.css` and the Data_Sets, and the placement of the band is checked by the class contract. Rule: Requirement 6 criterion 6 and Requirement 3 criterion 8, which the founder made a build-report step (answer 13). The measurement is therefore B01 of the build.
2. **The Vercel project settings.** They are outside the repository. The design keeps the same assumption as Midnight_Code_Hunt (the alias path to `../packages/...` and a hoisted React, with `resolve.dedupe` as a guard). The founder checks the deployed preview after the build.
3. **F3, the Meter reading on one line (fix round 1).** Expected blocked by the arithmetic of section 5.5, to be confirmed by the measurement of task 28. Rule: N4 F3 (only the stylesheet of the app or the composition of the band; nothing in `packages/trail-rung`), Requirement 4 criterion 13, and the guard G05. If the measurement confirms it, the build changes nothing for F3.

## New questions for the founder

Fix round 1 asks one question, about F3 (section 5.5). The arithmetic shows that the Meter reading ("29.25 CU IN." is 187.2 px in a 150 px text area) cannot stay on one line from 1104 to 1920 CSS pixels without a rule on a `.tr-` class of the Shared_Rung, and the room does not exist at 1180 for a rung of 5 contacts. Which of these does the founder choose?

- (a) Accept two lines for the Meter reading and close F3.
- (b) Change `packages/trail-rung` (for example `.tr-end` wider from 1168 px, and a smaller Meter first line), which the fence forbids in this round, and which also changes `midnight-code-hunt`.
- (c) Allow one rule of the app that selects the Meter, which means amending Requirement 4 criterion 13 and the guard G05. At 1180 it would still have to make the text smaller, because no room is left.


## Appendix A: the two-way check script

`check_map.py`, run as `python3 check_map.py <repo-root>`.

```
#!/usr/bin/env python3
"""Two-way check of the test plan in design.md against the criteria in requirements.md.
Usage: python3 check_map.py <repo-root>"""
import re, sys
root = sys.argv[1] if len(sys.argv) > 1 else '.'
base = root + '/.kiro/specs/instrument-panel/'
req = open(base + 'requirements.md', encoding='utf-8').read().split('\n')
design = open(base + 'design.md', encoding='utf-8').read()
criteria, cur = set(), None
for line in req:
    m = re.match(r'### Requirement (\d+):', line)
    if m: cur = int(m.group(1)); continue
    if line.startswith('## '): cur = None if not line.startswith(('## Tier', '## Tests', '## Requirements')) else cur
    m = re.match(r'(\d+)\. ', line)
    if cur and m: criteria.add(f'R{cur}.{m.group(1)}')
plan = design[design.index('## 11. Test plan'):design.index('### 11.5')]
rows, errors, covered, ids = [], [], set(), set()
for line in plan.split('\n'):
    cells = [c.strip() for c in line.strip().strip('|').split('|')]
    if len(cells) != 6 or not re.match(r'^[PDGB]\d\d$', cells[0]): continue
    tid, kind, file, what, covers, planted = cells
    rows.append(cells)
    if tid in ids: errors.append(f'duplicate id {tid}')
    ids.add(tid)
    refs = [r.strip() for r in covers.split(',') if r.strip()]
    if not refs: errors.append(f'{tid} covers no criterion')
    for r in refs:
        if r not in criteria: errors.append(f'{tid} names {r}, which is not a criterion')
        covered.add(r)
    if kind == 'guard' and planted in ('', '-'): errors.append(f'{tid} is a guard with no Planted_Case')
for c in sorted(criteria - covered, key=lambda x: tuple(int(p) for p in re.findall(r'\d+', x))):
    errors.append(f'{c} is covered by no test')
kinds = {}
for r in rows: kinds[r[1]] = kinds.get(r[1], 0) + 1
print(f'criteria in requirements.md: {len(criteria)}; tests in the plan: {len(rows)} ' + str(dict(sorted(kinds.items()))))
print(f'criteria covered: {len(covered & criteria)} of {len(criteria)}; tests with at least one criterion: {sum(1 for r in rows if r[4])} of {len(rows)}')
print(f'guards with a Planted_Case: {sum(1 for r in rows if r[1] == "guard" and r[5] not in ("", "-"))} of {kinds.get("guard", 0)}')
for e in errors: print('ERROR: ' + e)
print('RESULT: OK both ways' if not errors else f'RESULT: FAIL ({len(errors)} errors)')
sys.exit(1 if errors else 0)
```

## Appendix B: the layout script

The Vitest file `probe/layout.probe.test.ts` of section 6 (run in the outside copy with `npx vitest --run probe/layout`).

```
import { readFileSync } from "node:fs";
import { it } from "vitest";
import { boxFillData } from "../src/data/boxFill.data";
import { conduitFillData } from "../src/data/conduitFill.data";
import { motorData } from "../src/data/motor.data";
import { availableMethods, rowsFor, METHOD_LABELS } from "../src/logic/trailSets";
const css = readFileSync("../packages/trail-rung/src/rung.css", "utf8");
// threshold (rem) for each contact count, read from the media blocks
const thr = new Map<number, number>();
for (const m of css.matchAll(/@media \(min-width: (\d+)rem\) \{/g)) {
  let depth = 1, i = m.index! + m[0].length; const start = i;
  while (i < css.length && depth > 0) { if (css[i] === "{") depth++; else if (css[i] === "}") depth--; i++; }
  for (const c of css.slice(start, i).matchAll(/data-steps="(\d+)"/g)) thr.set(Number(c[1]), Number(m[1]));
}
const widths = [320, 390, 1000, 1104, 1180, 1280, 1920];
const sets = [["box fill", boxFillData, 1], ["conduit fill", conduitFillData, 1], ["motor branch circuit", motorData, 2]] as const;
it("layout", () => {
  const out: string[] = [];
  out.push("thresholds read from rung.css (rem by contact count): " + JSON.stringify([...thr.entries()].sort((a,b)=>a[0]-b[0])) + "  (counts not listed never use the row layout)");
  out.push("| Calculator | Method | Trail rows | Checks | Contact_Count | " + widths.join(" | ") + " |");
  out.push("|---|---|---|---|---|" + widths.map(() => "---").join("|") + "|");
  let longest = 0;
  for (const [name, ds, checks] of sets) for (const m of availableMethods(ds.trails)) {
    const rows = rowsFor(ds.trails, m).length; const n = rows + checks; longest = Math.max(longest, n);
    const cells = widths.map(w => { const t = thr.get(n); return t !== undefined && w >= t * 16 ? `row (${Math.min(78*16, w-32)} px)` : "column"; });
    out.push(`| ${name} | ${METHOD_LABELS[m]} | ${rows} | ${checks} | ${n} | ${cells.join(" | ")} |`);
  }
  out.push("longest Contact_Count: " + longest);
  console.log("LAYOUT\n" + out.join("\n"));
});
```

## Appendix C: the text width script

`probe/widths.mjs` of section 5.3, run in the outside copy with `node widths.mjs` (opentype.js 2.x installed beside it; the font files come from `@fontsource/barlow-condensed` and `@fontsource/ibm-plex-mono` 5.3.0).

```
import opentype from "opentype.js";
import { readFileSync } from "node:fs";
const R = "/projects/sandbox/.scratch-ip/repo/node_modules/@fontsource/";
const load = (p) => { const b = readFileSync(R + p); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const label = load("barlow-condensed/files/barlow-condensed-latin-600-normal.woff");
const mono = load("ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff");
const w = (f, text, size, track = 0) => f.getAdvanceWidth(text, size) + track * text.length;
const words = ["Within the limit", "Over the limit", "Both checks clear", "Conductor check: Too small", "Breaker check: Over the maximum", "Breaker check: Over the maximum"];
const readings = ["15.2 A", "16.7 A", "29.25 cu in.", "0.1197 sq in.", "123.4567 cu in.", "--"];
console.log("units per em: label", label.unitsPerEm, "mono", mono.unitsPerEm);
const out = [];
for (const wd of [...new Set(words)]) out.push(`word "${wd}": ${w(label, wd.toUpperCase(), 16, 0.8).toFixed(1)} px (16 px, uppercase, 0.8 px tracking)`);
for (const r of readings) out.push(`reading "${r}": ${w(mono, r, 20).toFixed(1)} px (20 px)`);
const maxWord = Math.max(...words.map((x) => w(label, x.toUpperCase(), 16, 0.8)));
const maxRead = Math.max(...readings.map((x) => w(mono, x, 20)));
out.push(`widest word ${maxWord.toFixed(1)}, widest reading ${maxRead.toFixed(1)}, gap 12; widest word + gap + widest reading = ${(maxWord + maxRead + 12).toFixed(1)}`);
out.push(`available at 320: ${320 - 32}; at 1280 right column: 548 - 32 = 516 (lg border 1 px each side)`);
// every pair
let oneLine320 = 0, pairs = 0, twoLines = 0, over = 0;
for (const r of readings) for (const wd of words) { const t = w(mono, r, 20) + 12 + w(label, wd.toUpperCase(), 16, 0.8); pairs++; if (t <= 288) oneLine320++; else twoLines++; if (w(mono, r, 20) > 288 || w(label, wd.toUpperCase(), 16, 0.8) > 288) over++; }
out.push(`pairs ${pairs}: one line at 320 ${oneLine320}, two lines ${twoLines}, a single piece wider than 288 px: ${over}`);
console.log(out.join("\n"));
```
