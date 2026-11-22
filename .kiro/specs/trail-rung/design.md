# Design Document

## Overview

Trail Rung draws a lookup trail as one ladder rung: an L1 rail, one contact for each step in series, a pilot light that stands for the answer, and an L2 rail. A right step closes its contact. The first wrong step stays open and is the fault. Every step after it has no power. The light comes on only when every contact is closed.

The design has four parts.

1. **A rung model function** in `midnight-code-hunt/src/logic/rung.ts`. It is pure. It turns a graded result into contacts, a light flag, a fault, and an optional right pick. It adds no grading rule.
2. **A shared, domain-agnostic view** in the new workspace package `packages/trail-rung` (name `@sentinel/trail-rung`). It draws the rung, owns the sweep progression, and reads every color and font from tokens the host sets.
3. **Midnight Code Hunt glue**: the Timed result screen, the rung on the drill screens and the Guided end screen, the sound state and switch, the copy, the tokens, the fonts, and the removal of the moon, bat, and cobweb art.
4. **A test plan and an edit list** that tie every requirement criterion to a test and every change to an existing test to its approved Gated Edit.

This document holds no code beyond type signatures and short fragments that show a contract. It names only files, exports, props, hooks, and tests that I opened. Names of things the build will create are marked **new**.

Facts I measured while writing this design (nothing was installed, built, or run in the repository; no `node_modules` folder exists in this session):

- The contrast numbers come from `midnight-code-hunt/test/support/contrast.ts`, run directly under Node.
- The font facts come from the two registry tarballs for the pinned versions, downloaded to a scratch folder outside the repository and read there. I installed nothing and edited no `package.json`.
- The edit list and the test map are produced by scripts that read this branch. Their output is printed in the sections that use them.

## Founder decisions this design follows

The decisions of November 19 and 21, 2026 are in `requirements.md` ("Founder Decisions Recorded", "Founder Decisions of November 21", the Conflicts, and the Open Questions). The ones that shape the structure:

- The shared package is `packages/trail-rung`, workspace name `@sentinel/trail-rung` (Gated Edit 8).
- The Sound switch is the last item of the Shell header, after the Switcher link, in the DOM and in the Tab order (answer 18).
- Fonts are `@fontsource/barlow-condensed` 5.3.0 and `@fontsource/ibm-plex-mono` 5.3.0, imported from the app entry. These are the only new dependencies besides the workspace package (answer 15).
- The Guided end screen plays the same sweep as a correct Timed result. That needs Gated Edit 18, which the founder approved as worded on November 21, 2026, after this design was first written. Tier 2 is not blocked.
- The founder's answers to the first version of this design are recorded in `requirements.md` ("Founder Answers to the Design") and applied in this file: Gated Edit 12 (c) wins over 17 (b) for the Guided end screen; the Meter text of a lit result is "120 V" with "Energized"; `THIRD_PARTY_LICENSES` holds each font's notice and license text copied word for word from its installed package; `danger` stays as an alias of the fault value; the elapsed and best-time lines take the number font as whole lines; selection uses `ink`; the Light and Meter text may wait for the last tick but show at once under Reduced_Motion; the period of the right pick sits in the English line before the pill; the weights and the `woff` copies are accepted and the build report states the added size of `dist`; the Vercel build root is not a blocker.

## 1. Where each piece lives, and which piece owns which state

### Package and folder layout

```
packages/trail-rung/                 new workspace package, @sentinel/trail-rung 0.1.0
  package.json                       private, type module, exports ./src/index.ts, peer react
  tsconfig.json                      same shape as the app tsconfig files, paths none
  vitest.config.ts                   jsdom, setup file
  scripts/check-boundary.mjs         scan: no color literal, no app import, no network word, generic names
  src/index.ts                       the public surface (section 2)
  src/types.ts                       StepState, RungStep, RungProps, ...
  src/sweep.ts                       pure tick progression: sweepFrame, staticFrame, constants
  src/useRungSweep.ts                the hook that drives the ticks from a TickSource
  src/RungView.tsx                   the view and the inline SVG drawing
  src/rung.css                       layout and drawing styles, tokens only
  src/*.test.ts(x)                   tests of this package
midnight-code-hunt/
  src/logic/rung.ts                  new, the rung model function
  src/logic/soundCues.ts             new, the Web Audio engine
  src/ui/SoundProvider.tsx           new, the Sound state and cue player
  src/ui/SoundSwitch.tsx             new, the switch in the Shell header
  src/ui/RungPanel.tsx               new, adapter from the model and copy to the shared view
  src/ui/useReducedMotion.ts         new
  src/ui/stepLabels.ts               new, the step label text by label key
  scripts/check-fonts.mjs            new, the built-output check of Gated Edit 7
THIRD_PARTY_LICENSES                 new, repository root
```

### Ownership of state

| State | Owner | Lives | Notes |
|---|---|---|---|
| Graded result, picks, drill, Method | the attempt reducer (`src/logic/attempt.ts`) and the guided reducer (`src/logic/guided.ts`) | unchanged | the rung reads them and writes nothing back |
| The rung model (contacts, lit, fault, right pick) | no one: a pure value | derived with `useMemo` in `RungPanel` from the `ResultModel` | recomputed only when the result changes |
| Sound_State (on or off) | `SoundProvider` (`useState`) | in memory, mounted once in `App.tsx` | no storage, Off on every load, survives screen changes because the provider sits above the screens |
| The audio context and the cue synthesizer | `createSoundEngine` in `soundCues.ts`, held by `SoundProvider` in a `useRef`-like `useMemo` | created lazily inside the toggle click or the first cue | owns no React state |
| Sweep tick number and the interval | `useRungSweep`, local `useState` | inside `RungPanel` for the lifetime of one result screen or end screen | cancelled on unmount and when the last tick is reached |
| Reduced-motion flag | `useReducedMotion` (`matchMedia`), read once per mount | in `RungPanel` | a missing `matchMedia` (jsdom) means "no preference" |
| Time source | `ClockContext` in `src/ui/providers.tsx` | unchanged | the sweep reads `useClock()`; the clock is passed as the package's `TickSource` |
| Colors and fonts | `src/styles/theme.css` (Midnight), host tokens | CSS custom properties | the package reads `--rung-*` names only |

### The Sweep driver, tick by tick

The driver is `useRungSweep` over the pure function `sweepFrame` in `packages/trail-rung/src/sweep.ts`. A tick is one advance of the sweep. The tick length is one constant, `SWEEP_TICK_MS = 150`, inside the 120 to 180 millisecond window, and every tick uses it.

Let `N` be the number of contacts, `C` the number of contacts in state Closed (all contacts before the fault, or `N` when there is no fault), and `F` the position of the Fault contact when there is one (`C = F - 1`). The last tick is `T = C + 1`. Tick 0 happens at mount.

| Tick | Wire | Contacts | Light | Meter | Cue (Sound On) |
|---|---|---|---|---|---|
| 0 (mount, `t = 0`) | no segment live; L1 and L2 dead | every contact drawn unpowered and open (dead metal) | unlit, "Not reached" under it | "0 V", no state word | none |
| `k`, for `1 <= k <= C` (`t = k * 150 ms`) | segments `s0` to `sk` live (L1 to the far terminal of contact `k` and on to the near terminal of the next) | contact `k` snaps shut and is drawn Closed; contacts `k+1` and on stay unpowered and open | unlit | "0 V", no state word | relay click |
| `T = C + 1`, lit result | all segments `s0` to `sN` live; L2 live | all contacts drawn Closed | lit (lens filled, rays) and "Not reached" is removed | "120 V" with "Energized" | tone |
| `T = C + 1`, fault at `F` | segments `s0` to `sC` live (up to the near terminal of contact `F`); later segments dead; L2 dead | contact `F` drawn Fault (open, crimson, with the break mark); contacts after `F` stay No power (dead metal) | unlit, "Not reached" stays | "0 V" with "Open at step {F}" | drop |

Rules that follow from the table:

- A result with no contacts (`N = 0`) has no sweep. It starts on its final frame, which is the unlit light with the 0 V meter.
- A fault at position 1 (`C = 0`) has one tick, `T = 1`: tick 0, then at 150 ms the halt.
- Total time is `T * 150 ms` (for example five closed contacts and a lit light take six ticks, 900 ms).
- After tick `T` the interval is cancelled and the frame never changes again, so nothing loops.
- The state words of the contacts, the banner, and the fix line are in the DOM from the first render with their final text (Requirement 4 criterion 7). Only the drawing, the Light text, and the Meter text follow the ticks.
- With Reduced_Motion on, the hook starts at tick `T`: no interval is started, and the only cue is the final one (tone or drop), played once from an effect on mount when Sound is On. The final Light text and the final Meter text show at once, at first render, with no wait (Requirement 4 criterion 6).
- The driver reads time only from the injected `TickSource` (the app's `Clock`), so a fake clock advances it. The existing `createFakeClock` fires the interval once for each 150 ms.

`useRungSweep` plays no sound itself. It calls `onCue(cue)` with `"close"`, `"energize"`, or `"halt"` exactly once for each tick that has a cue, guarded by a ref so a second effect run (React Strict Mode in development) does not repeat a cue. `RungPanel` maps the cues to `play("relay")`, `play("tone")`, and `play("drop")`.

### Sound

`createSoundEngine` (in `src/logic/soundCues.ts`) uses `window.AudioContext` and nothing else. It loads no file and opens no network connection. It exposes `unlock()` and `play(cue)`.

| Cue | Synthesis | Length |
|---|---|---|
| relay click | a short burst of noise through a band-pass filter near 2.2 kHz, plus a 160 Hz sine thump, both with a fast exponential decay | about 40 ms |
| tone | a sine at 880 Hz with a 10 ms attack and an exponential release | about 350 ms |
| drop | a triangle wave gliding from 220 Hz to 60 Hz through a low-pass filter near 400 Hz, with an exponential release | about 300 ms |

`SoundProvider` owns the on or off flag. `setOn(true)` runs inside the switch's change handler (a user gesture), so it calls `engine.unlock()` there, which creates and resumes the context. Every `play` call and `unlock` is wrapped in `try` and `catch`, and a missing `AudioContext` makes both no-ops. With Sound Off, `play` returns before it touches the engine, so no audio object exists until the first time the switch is turned On.

The context default is `{ on: false, setOn: () => {}, play: () => {} }`, so a screen rendered alone (as many existing tests do) is silent and throws nothing. `SoundProvider` takes an optional `engine` prop as a test seam, as `SpanishTermsProvider` takes `lookup`.

### Fonts and tokens

`src/styles/theme.css` becomes (the first comment line is the Gated Edit 6 text):

```
/* Sentinel dark theme tokens. This is the only file in this app that defines color values.
   The shared trail rung package defines none and reads these tokens. */
@theme {
  --color-night: #050607;
  --color-primary: oklch(0.83 0.185 88);
  --color-live: #f5c400;
  --color-fault: #ff4558;
  --color-danger: var(--color-fault);
  --color-dead: #5f6a7b;
  --color-dead-text: #8d97a6;
  --color-panel: #11141a;
  --color-plate: #171b22;
  --color-hairline: #272d38;
  --color-ink: #eef0f2;
  --color-muted: #a6afbb;
  --font-sans: (unchanged system stack);
  --font-mono: "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  --font-label: "Barlow Condensed", "Arial Narrow", ui-sans-serif, system-ui, sans-serif;
}
```

`--color-ok` and `--color-surface` are gone. `--color-danger` is the fault value by reference, so the value is written once. The `token` helper in `contrast.test.ts` follows one `var(--color-x)` (Gated Edit 14 (e)).

`src/styles/index.css` gains one block that maps the host tokens to the names the shared package reads. It holds no color literal and no font name:

```
:root {
  --rung-live: var(--color-live);   --rung-fault: var(--color-fault);
  --rung-dead: var(--color-dead);   --rung-dead-text: var(--color-dead-text);
  --rung-plate: var(--color-plate); --rung-hairline: var(--color-hairline);
  --rung-ink: var(--color-ink);     --rung-muted: var(--color-muted);
  --rung-night: var(--color-night);
  --rung-font-label: var(--font-label);  --rung-font-number: var(--font-mono);
}
```

Dead_Circuit_Check will set the same names under its own `[data-theme]` blocks. Because the package reads only `var(--rung-*)` with no fallback, a change of the token values at run time restyles the rung with no remount.

**Can `live` and `primary` be one token?** No. They must stay two. `tokens.test.ts` requires the literal `oklch(0.83 0.185 88)` to appear in `theme.css`, and `--color-primary: var(--color-live)` would remove it. Making `live` the oklch literal would break D8's `#f5c400`. The two look the same: `primary` converts to sRGB (249, 190, 0) and `live` is (245, 196, 0), and by `contrast.ts` the ratio between them is 1.03. A new contrast test keeps that ratio under 1.1.

**Fonts** (from the app entry, `src/main.tsx`, before `./styles/index.css`):

```
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
```

I downloaded both pinned tarballs (their SHA-1 sums match the registry: Barlow 5.3.0 `dd483e66b0609da9abad599533c29270337ce0d4`, Plex Mono 5.3.0 `1879699d104602d5331e28e103f33c3b1b766b17`) and read them:

- The package `exports` field allows `./*.css` and `./files/*`, so the three imports above resolve. Each `latin-<weight>.css` holds one `@font-face` with a `woff2` source first and a `woff` source second, and no `unicode-range` line.
- The latin files cover the glyphs the app needs. I parsed the `cmap` table of `barlow-condensed-latin-600/700-normal.woff` and `ibm-plex-mono-latin-500-normal.woff`: each holds 227 to 229 code points, and each has U+2014, U+00B7, and the Spanish letters a, e, i, o, u with acute accents, n with tilde, u with diaeresis, and the inverted question and exclamation marks, in both cases. (The accented letters are checked from code points, and no Spanish word is written in this design.)
- File sizes: Barlow Condensed 600 is 22,308 bytes as woff2 and 18,892 as woff; 700 is 22,444 and 18,824; Plex Mono 500 is 14,888 and 13,156. Vite emits files over 4,096 bytes as assets, so all six files land in `dist`: 59,640 bytes of woff2 and 50,872 bytes of woff, 110,512 bytes in all. A browser downloads only the woff2 files, about 58 KiB.
- **Budget:** `scripts/check-bundle.mjs` has no size budget. It reads each file under `dist` as text and fails only on the string `fast-check`. No other file in the repository sets a size limit (I searched the scripts, configs, and package files). So the fonts cannot fail a budget. I could not build the app in this session, so I cannot give the size of the current bundle or the new total.
- **Weights:** Barlow Condensed 600 for labels, badges, and step headings; 700 for the page title and the banner title; Plex Mono 500 for every number (`font-medium` on the timer, the elapsed and best lines, and the Meter).

`THIRD_PARTY_LICENSES` at the repository root holds, for each of the two fonts, the font's copyright notice and the full license text. Neither is typed. The build copies each one word for word from the `LICENSE` file at the root of the installed package (`node_modules/@fontsource/barlow-condensed/LICENSE` and `node_modules/@fontsource/ibm-plex-mono/LICENSE`, both present in the 5.3.0 packages), after the one `npm install` of Tier 1. The file is laid out like this, and only the lines in angle brackets are copied:

```
Third-party fonts

Barlow Condensed, version 5.3.0 (@fontsource/barlow-condensed)

<the whole text of the LICENSE file of @fontsource/barlow-condensed, notice first>

IBM Plex Mono, version 5.3.0 (@fontsource/ibm-plex-mono)

<the whole text of the LICENSE file of @fontsource/ibm-plex-mono, notice first>
```

The headings and the blank lines are the only words the build writes. Any web address inside a notice or a license text stays, because it is part of that text. The founder removed the "no external address" check on this one file. The checks on `dist` stay, and nothing in `src` or `dist` loads from another host. If a `LICENSE` file is missing from an installed package, the build stops and reports.

No font file and no license text goes under any `src` folder. The build checks this (Requirement 7 criterion 6).

## 2. Public interfaces

Names are generic. The package holds no electrical-code term and no app name.

### `@sentinel/trail-rung` (`packages/trail-rung/src/index.ts`)

```ts
import type { ReactNode } from "react";

/** What a step is. "open" is a step that has not been graded. */
export type StepState = "closed" | "open" | "fault" | "unpowered";

/** One event the sweep raises for the host (a sound, a haptic, a log line). */
export type SweepCue = "close" | "energize" | "halt";

export interface RungStep {
  /** Stable key for the list item. */
  readonly key: string;
  /** Text of the step label, from the host. */
  readonly label: string;
  /** Place on the rung, counted from 1. */
  readonly position: number;
  /** The final state of the step. */
  readonly state: StepState;
  /** The state word for `state`, from the host. */
  readonly stateWord: string;
  /** The pick, as host content. The view wraps it in one bare span. */
  readonly pick?: ReactNode;
  /** One extra line for the step, as host content. */
  readonly detail?: ReactNode;
}

export interface RungReading {
  readonly reading: string;
  readonly stateWord?: string;
}

export interface RungLight {
  readonly label: string;
  /** Word shown under the light while it is unlit. */
  readonly unlitWord: string;
}

export interface RungProps {
  readonly steps: readonly RungStep[];
  /** Tags for the two rails, in order. */
  readonly railTags: readonly [string, string];
  readonly light: RungLight;
  /** Reading when the sweep is done. */
  readonly meter: RungReading;
  /** Reading before the last tick. */
  readonly meterPending: RungReading;
  /** What to draw now. Use `staticFrame` for a picture with no sweep. */
  readonly frame: SweepFrame;
  /** Content of one display-only list item after the last step. It is not a step. */
  readonly trailing?: ReactNode;
}

export function RungView(props: RungProps): JSX.Element;

export type StepDrawn = StepState;

export interface SweepFrame {
  readonly tick: number;
  readonly lastTick: number;
  /** True when `tick === lastTick`. */
  readonly done: boolean;
  /** What to draw for each step at this tick. */
  readonly drawn: readonly StepDrawn[];
  /** Number of wire segments that carry power, counted from the first rail. */
  readonly liveSegments: number;
  readonly railOneLive: boolean;
  readonly railTwoLive: boolean;
  readonly lightLit: boolean;
  /** The cue raised on arriving at this tick, if any. */
  readonly cue?: SweepCue;
}

export interface SweepInput {
  readonly states: readonly StepState[];
  /** True when the light ends lit. */
  readonly lit: boolean;
}

export const SWEEP_TICK_MS: 150;
/** The last tick: closed steps plus one, or 0 when there are no steps. */
export function sweepLastTick(input: SweepInput): number;
export function sweepFrame(input: SweepInput, tick: number): SweepFrame;
/** A picture with no sweep: every step drawn in its own state. */
export function staticFrame(input: SweepInput, powered: boolean): SweepFrame;

export interface TickSource {
  setInterval(callback: () => void, ms: number): () => void;
}
export interface SweepOptions {
  readonly ticker: TickSource;
  readonly reducedMotion: boolean;
  readonly onCue?: (cue: SweepCue) => void;
}
/** Starts at tick 0 (or the last tick under reduced motion) and advances one tick each SWEEP_TICK_MS. */
export function useRungSweep(input: SweepInput | null, options: SweepOptions): SweepFrame;
```

Notes:

- `Clock` in `midnight-code-hunt/src/logic/timer.ts` has `nowMs()` and `setInterval(cb, ms)`. It satisfies `TickSource` without an adapter.
- The package imports only `react`. It holds no on-screen word. Every word comes from `steps`, `light`, `meter`, `meterPending`, and `railTags`.
- `useRungSweep(null, ...)` returns `staticFrame({ states: [], lit: false }, false)`. A host that wants a picture with no sweep (the drill screens) does not call the hook and builds its frame with `staticFrame`.

### The rung model function (`midnight-code-hunt/src/logic/rung.ts`, new)

```ts
import type { StepState } from "@sentinel/trail-rung";
import type { CheckedNamesIndex } from "./displayName";
import type { ResultModel, ResultRow } from "./grading";
import type { DrillRecord, MethodId } from "../model/types";

/** A graded row: everything but the display-only row line. */
export type GradedRow = Exclude<ResultRow, { kind: "row-line" }>;

export interface RungContact {
  readonly position: number;          // 1-based
  readonly stepLabel: string;         // from labelOf(row)
  readonly pickText?: string;         // the row's pick text, absent when the row has none
  readonly forkSentence?: string;     // only on a step row that carries one
  readonly state: StepState;          // "closed" | "fault" | "unpowered" for a graded result
}

export interface RightPick {
  readonly text: string;              // the option as the app displays it
  readonly why?: string;              // the option's Why_Sentence, when it has one
}

export interface RungModel {
  readonly contacts: readonly RungContact[];
  readonly lit: boolean;
  readonly fault?: { readonly position: number; readonly stepLabel: string };
  readonly rightPick?: RightPick;
}

/** The drill data the model may read. Without it there is no right pick and no 2026 route check. */
export interface RungContext {
  readonly drill: DrillRecord;
  readonly method: MethodId;
  readonly names: CheckedNamesIndex;
  /** The picks the user made, in click order, the Keyword pick first. */
  readonly picks: readonly string[];
}

export function buildRungModel(
  result: ResultModel,
  labelOf: (row: GradedRow) => string,
  context?: RungContext,
): RungModel;
```

How it works (the full algorithm, so the build adds nothing):

1. `graded` = `result.rows` without the rows of kind `"row-line"`, in order. The model keeps no reference to the row-line.
2. `firstBad` = index of the first graded row whose verdict is not `"correct"` (`"incorrect"` or `"unanswered"`; an `"extra"` row is `"incorrect"`).
3. If `result.matchedMovedFrom` is true: `fault` index = the first index `i` such that the pick `i` does not resolve under the 2026 tree (`resolvePath(treeFor(drill, method), picks.slice(0, i + 1))`) or resolves to a node whose `role` is not `"correct"`. If none exists, or there is no `context`, the fault index is `graded.length - 1` (Requirement 1 criterion 10). `lit` is false.
4. Otherwise the fault index is `firstBad` (none when every row is correct). `lit` is `result.overall === "correct" && graded.length > 0`.
5. State for contact `i`: `closed` when `i <` fault index (or when there is no fault), `fault` when `i ==` fault index, `unpowered` when `i >` fault index.
6. Right pick (only with a `context`, and only for a fault row of kind `"keyword"` or a `"step"` row that is not `synthetic`): `depth` = the fault index; `options = optionsAt(tree, picks.slice(0, depth), depth)` from `stepEngine.ts` (the chapter level is already completed to nine). If `options` is undefined, or the options with `role === "correct"` are not exactly one, there is no right pick. Otherwise `text = resolveDisplay(node, names).text` and `why = node.why` when it is a non-empty string.
7. The function calls neither `gradeTrail` nor `gradeAttempt`, reads no clock or store, and copies nothing it mutates.

Builders for the drill screens and the Guided end screen use the same file: `pendingContacts(flow: FlowView, mode: "timed" | "guided", labelOf, textOf)` returns the contacts for the running screens (Timed: one `open` contact for each selected click; Guided: one `closed` contact for each selected click and one `open` contact for the click awaiting a pick), and `pathContacts(rows: readonly PathRow[], labelOf)` returns all-`closed` contacts for the Guided end screen from `guidedPathRows`.

### Midnight components (new or changed props)

| Component | Props |
|---|---|
| `RungPanel` (new) | `contacts: readonly RungContact[]`, `lit: boolean`, `mode: "result" \| "end" \| "pending"`, `fault?: { position: number }`, `trailing?: ReactNode`. It builds `RungStep` values with the copy and `TermText`, calls `useRungSweep` for `"result"` and `"end"`, and uses `staticFrame` for `"pending"`. |
| `SoundProvider` (new) | `children`, `engine?: SoundEngine` |
| `useSound()` (new) | `{ on: boolean; setOn(next: boolean): void; play(cue: "relay" \| "tone" \| "drop"): void }` |
| `SoundSwitch` (new) | none |
| `TermText` (changed, in `SpanishTerms.tsx`) | existing `text: string`, plus new optional `suffix?: string`. See section 7. |
| `ResultScreen` | existing `model`, `outcome?`, `storageUnavailable?`, `onTryAgain`, `onBack`, plus new optional `context?: RungContext`. With no `context` it renders banner, rung, and meter and no fix line. |
| `GuidedEndScreen` | unchanged props |
| `Shell` | unchanged props; renders `SoundSwitch` as the last child of the header |

## 3. How the apps resolve `@sentinel/trail-rung`

Today each app reaches the Core through an alias in its own `vite.config.ts` and a `paths` entry in its own `tsconfig.json`, and lists `@sentinel/skeleton-core` in its `package.json`. The new package does the same, so the proven pattern is the only pattern.

| Place | What changes (build phase) |
|---|---|
| `midnight-code-hunt/vite.config.ts` | add `"@sentinel/trail-rung"` to `resolve.alias`, pointing at `../packages/trail-rung/src/index.ts` (the same `fileURLToPath(new URL(...))` form as the Core) |
| `midnight-code-hunt/tsconfig.json` | add `"@sentinel/trail-rung": ["../packages/trail-rung/src/index.ts"]` to `paths` |
| `midnight-code-hunt/package.json` | add `"@sentinel/trail-rung": "0.1.0"`, `"@fontsource/barlow-condensed": "5.3.0"`, and `"@fontsource/ibm-plex-mono": "5.3.0"` to `dependencies` (exact pins) |
| root `package.json` | none. The `packages/*` glob already holds the new folder |
| `package-lock.json` | updated by the build's one `npm install` (the only moment packages are installed) |
| `dead-circuit-check/` | none in this spec. The next spec adds the same three entries to its own `vite.config.ts`, `tsconfig.json`, and `package.json`, and sets the `--rung-*` tokens in each of its two themes |

How each place resolves it:

- **dev** (`vite`): the alias sends the import to the source file, so edits show at once, as they do for the Core.
- **typecheck** (`tsc -p tsconfig.json --noEmit`): `paths` resolves the import to the same source file. The app compiles the package source with the app's own compiler options (strict, `jsx: react-jsx`).
- **test** (`vitest --run`): `vitest` reads the same `vite.config.ts`, so the alias applies. The package's own tests run through the package's own `vitest.config.ts`.
- **build** (`vite build`): Rollup follows the alias and bundles the package source and its `rung.css`. The import `import "./rung.css"` inside `src/index.ts` carries the styles with the code.
- **Vercel**: there is no `vercel.json` in the repository, so the project settings are outside it and I could not read them. Both apps already reach `../packages/skeleton-core/src` by relative path, so the same must hold for `../packages/trail-rung/src`: the build needs the repository root, not only the app folder. The two font packages resolve from the root `node_modules` by the workspace install. The founder said this is not a blocker (the live apps already build while importing the Core this way) and checks the deployed preview after the build.

The shared stylesheet is plain CSS, not Tailwind. Tailwind 4 scans only the files under the app's own folder, so utility classes written inside `packages/trail-rung` would not be generated. The package therefore ships `rung.css` with its own class names (prefix `tr-`) and no `@apply`.

### Order of `npm run verify` at the repository root

The root script is `npm run verify --workspaces --if-present`. The workspaces are the glob `packages/*` (expanded in folder order: `checked-facts-mcp`, `skeleton-core`, `trail-rung`), then `midnight-code-hunt`, then `dead-circuit-check`. The new package sits after the Core and before the apps. Nothing depends on that order: the apps import the package source through the alias, so `trail-rung`'s `verify` does not have to run first, and it needs no build output.

| Workspace | `verify` runs, in order |
|---|---|
| `packages/trail-rung` (new) | `npm run typecheck`, `npm run check:boundary`, `npm run test` |
| `midnight-code-hunt` | `npm run typecheck`, `npm run check:static`, `npm run test`, `npm run build`, `npm run check:bundle`, `npm run check:fonts` (new, after `check:bundle`) |
| `dead-circuit-check` | unchanged |

## 4. How each existing gate is met

**check-static** (`midnight-code-hunt/scripts/check-static.mjs`). It scans `midnight-code-hunt/src`, comments included, for `fetch`, `XMLHttpRequest`, `WebSocket`, and `sendBeacon`; for imports whose text holds `skeleton-core/` or `packages/skeleton-core`; for imports of `test` or `fixtures` paths from a non-test file; and for `fast-check`. The new Midnight files use `AudioContext`, `matchMedia`, and the package import `@sentinel/trail-rung`, none of which match. The sound code and its comments avoid the four words. The font imports in `main.tsx` are bare package specifiers with no `test` or `fixtures` segment. The package source sits outside `src`, so this script does not read it; `check-boundary.mjs` in the package applies the same word list there.

**check-bundle** (`scripts/check-bundle.mjs`). It fails only when a file under `dist` holds `fast-check`. No new production file imports `fast-check`; the package's tests do, and they are not bundled. The font files are binary and cannot be proven free of that ten-character string, but the chance that a compressed font holds it is negligible and the build will show it. There is no size budget in the file, so the added 110,512 bytes cannot trip it (section 1).

**content scan** (`test/content/content-scan.test.ts`, rules in `test/support/bannedTerms.ts`). It reads `.ts`, `.tsx`, `.css`, `.html`, `.md`, `.json`, `.mjs`, `.svg`, and `.txt` files under `src`, `test/fixtures`, `public`, `docs`, and the root `index.html`, `README.md`, and `.env.example` of the app. The new source avoids: a count phrase such as the examples in rule 9 (a number word or digit directly before "step" or "steps"); the whole word "tab"; the gendered pronouns; and the four network words. Comments say "tick", not a count of steps. The licence file and the font files are outside `src`, so the scan does not read them.

**external.test** (`test/content/external.test.ts`). It reads the app's `index.html` and every `.css` file under `src` for `//`-style addresses and remote `@import`, and every `.ts`, `.tsx`, `.html`, and `.css` file under `src` for `http` addresses other than the Sentinel link. The font CSS lives in `node_modules`, not `src`; `main.tsx` holds only bare package imports; `index.css` and `theme.css` hold no address. The test passes unchanged. The built output is checked by the new `check:fonts` (Gated Edit 7).

**tokens.test** (`test/content/tokens.test.ts`). It requires the literals `#050607` and `oklch(0.83 0.185 88)` to appear in exactly one file under `src`, `theme.css`. The new tokens repeat neither literal. `index.css` maps tokens with `var(...)` and holds no color literal. The primary button uses the class `text-night`, not the hex.

**contrast.test** (`test/content/contrast.test.ts`). After Gated Edit 14 it holds `backgrounds = ["night", "panel", "plate"]` and `textTokens = ["ink", "muted", "danger", "primary", "live", "fault", "dead-text"]`, so every text token is tested at 4.5 on all three backgrounds. New tests (additions) cover: `dead` against `panel` and `plate` at 3.0 (shapes that carry state); `live` and `fault` against `plate` at 3.0; `night` on `primary` at 4.5 (the primary button text); `primary` against `live` under 1.1 (they look the same); `ink` on `primary` is below 4.5 (so the build cannot switch to light text by mistake). Computed with `test/support/contrast.ts`, in this design's work:

| Pair | Ratio | Needed |
|---|---|---|
| `dead` `#5f6a7b` on `panel` | 3.367 | 3.0 |
| `dead` on `plate` | 3.152 | 3.0 |
| `dead` on `night` | 3.703 | 3.0 |
| old `dead` `#434c5a` on `panel` / `plate` | 2.125 / 1.990 | fails 3.0 |
| `dead-text` `#8d97a6` on `panel` / `plate` / `night` | 6.243 / 5.845 / 6.866 | 4.5 |
| `live` on `panel` / `plate` / `night` | 11.221 / 10.506 / 12.340 | 4.5 |
| `fault` on `panel` / `plate` / `night` | 5.483 / 5.134 / 6.030 | 4.5 |
| `ink` on `panel` / `plate` / `night` | 16.141 / 15.113 / 17.750 | 4.5 |
| `muted` on `panel` / `plate` / `night` | 8.317 / 7.787 / 9.146 | 4.5 |
| `primary` on `panel` / `plate` / `night` | 10.862 / 10.170 / 11.945 | 4.5 |
| **`night` text on `primary` button** | **11.945** | 4.5 |
| `panel` text on `primary` | 10.862 | 4.5 |
| `ink` text on `primary` | 1.486 | fails; not used |
| `primary` against `live` | 1.033 | looks the same |
| `hairline` on `panel` / `plate` | 1.334 / 1.249 | not held to 3.0 (decorative) |

The dead-metal value `#5f6a7b` is the founder's, and my numbers agree with his (3.37 and 3.15). `hairline` is used only for plate and pill borders that carry no information.

**motion.test** (`test/content/motion.test.ts`). It reads the block after `@media (prefers-reduced-motion: reduce)` in `index.css` and wants `animation: none` and `transition: none`. The regex is greedy to the last closing brace in the file, so anything added after the block stays inside what it reads and cannot break it. The block stays. The sweep uses no CSS animation and no CSS transition: each tick sets attributes and the browser repaints, so there is nothing for the rule to switch off, and the JS checks Reduced_Motion itself.

**readingLevel.test** (`test/content/readingLevel.test.ts`, with `test/support/readingLevel.ts`). It scans every `PROSE` entry and the whole `PROSE` set (average sentence length 15 words, grade 7.0). The only `PROSE` change is `timeRanOut`, now "Time ran out. Steps with no pick stay open." (two sentences of 3 and 6 words). All other D1 text goes in `FIXED`, which the test exempts, because it is founder-dictated text. The Spanish prose lines are unchanged.

**copy-rules.test** (`test/content/copy-rules.test.ts`). The new `FIXED` strings hold `{n}` placeholders, no digit directly before "step", no "step N of M", no percent, no minutes or seconds saved, and no word ending in "Lookup" except the two method labels. I read the patterns on lines 21 to 24, 31 to 41, 43 to 63, and 112 to 121 against each new string. The Guided test selects strings by the key text `guided`; no new key contains it. The new test case of Gated Edit 5 (d) adds the position-word check. Exact method labels, chapter labels, and the footer are untouched.

**Core boundary checks.** `packages/skeleton-core/scripts/check-no-fast-check.mjs` reads only the Core's `dist`. This spec changes no Core file, so it passes as before. The Core's requirement 8 criterion 2 (no React components in the Core) is why the view is not in the Core. `packages/checked-facts-mcp`'s bundle check reads each app's `dist` for its two marker strings and the audit `readAt` values; nothing new imports an audit file, and the font files are not text. `rootVerify.test.ts` reads only the root `package.json` workspaces and `verify` script, which do not change.

**Guided isolation.** `src/logic/guided.isolation.test.ts` reads `guided.ts` only. The rung code is in `rung.ts`, `RungPanel.tsx`, and the package, so `guided.ts` gains no clock, store, or timer word.

## 5. DOM and accessible names

### The Timed result screen

Order inside the existing `<section aria-label="Result">` (the heading `Result` is the section's accessible name, as today):

```
<p class="text-muted">Spanish Book Terms</p>                      only while Feature_On
<div class="banner" data-tone="lit | broken">
  <p class="banner-title">Energized</p>                           FIXED.overallCorrect, or "Open circuit"
  <p class="banner-line">Correct. Every step closed, so the answer lit.</p>
</div>
<p>Time: 1:05</p>  [<p>Best: 1:05</p>] [<p>New best time ...</p>] [<p>storage note</p>] [<p>time-ran-out</p>]
<div class="tr-rung" data-complete="false|true" data-lit="false|true">   the Shared_View
  <span class="tr-rail tr-rail-one" aria-hidden="true">L1</span>
  <ol class="tr-steps" role="list" data-rung>
    <li class="tr-step" data-state="closed" data-n="1" data-in="live" data-out="live">
      <span>Keyword</span> <span>{pick host content}</span> [<span>{detail}</span> ]<span class="tr-badge">{svg mark}Closed</span>
      <svg class="tr-contact" aria-hidden="true" focusable="false" data-shape="closed">...</svg>
    </li>
    ... one li for each contact
    <li class="tr-note">{trailing: the Row line spans}</li>              only when the drill has a table walk
  </ol>
  <div class="tr-end">
    <svg class="tr-light" aria-hidden="true" focusable="false" data-lit="false">...</svg>
    <span class="tr-light-label">Answer</span>
    <span class="tr-light-word">Not reached</span>                        only while unlit
    <p class="tr-meter">0 V<br>[Open at step 3]</p>                      one element, two text nodes
  </div>
  <span class="tr-rail tr-rail-two" aria-hidden="true">L2</span>
</div>
<div class="fix"><p class="fix-label">Fix step 3 · Article</p><p>Right pick: <span>{TermText text=… suffix="."}</span> {why}</p></div>   only with a right pick
[<div> the three 2023 messages </div>]
<dl> Answer / Citation / Hint </dl>   <a>Learn more at Sentinel Learning</a>   <div> Try again / Back to drills </div>
```

Why each choice:

- The first element child of every contact `<li>` is the label `<span>`. The existing tests read `li.firstElementChild.textContent` as the step label (`ResultScreen.test.tsx` lines 50 and 74, `DrillScreen.twoTrails.test.tsx` line 83), and `verdictOf` in `DrillScreen.grading.test.tsx` reads `el.querySelector("span")`. The second element child is the pick: a bare `<span>` with no attribute, because `SpanishTerms.test.tsx` line 313 compares `host.outerHTML` with `<span>term</span>`, and its `ol > li > span:nth-child(2)` selector finds the pick. The drawing `<svg>` is the last child, so it comes after the text in the DOM and is placed beside or above it by the stylesheet.
- The Position number is not DOM text. The list item carries `data-n`, and the stylesheet prints it with `li::before { content: attr(data-n) }`. Browsers expose generated content to assistive technology, so it is read; it never becomes the first element child; and it shows no total. The `<ol>` carries `role="list"` because `list-style: none` removes list semantics in Safari otherwise.
- The Meter text is one element holding the reading, a `<br>`, and the state word. Its own text is "120 V" plus "Energized" when the result is lit, or "0 V" plus "Open at step 3" on a fault, joined by a space text node. Before the last tick it is "0 V" alone. A Meter that reads "0 V Energized" is not a state. `getByText("Energized")` matches only elements whose own text is exactly that, so the banner title is the one match, and `getByText(FIXED.overallCorrect)` in the existing tests keeps finding exactly one element. The stylesheet sets the first line in the number font with `::first-line`.
- The light and the meter are not list items and not in the `<ol>`. The Light has no state word of its own when lit; its word is the Meter's "Energized".
- Nothing in the rung uses `role="status"`, `role="alert"`, `aria-live`, `role="group"`, a heading, a button, a link, an input, or `tabindex`. The shipped-state Spanish test walks the screen with `screen.getAllByRole("group").at(-1)`, and `GuidedScreen.test.tsx` reads `within(main).queryByRole("status")`; the rung leaves both alone.

Accessible names: the section is "Result"; the list has no name (the existing tests find it with `getByRole("list")`); each item's text is its label, pick, and state word; the Meter and the banner are paragraphs; the fix line is two paragraphs; the Sound switch is named "Sound".

### A contact in each of its four states

```
<li class="tr-step" data-state="closed"     data-n="1"> <span>Keyword</span> <span>Placeholder pick</span> <span class="tr-badge"><svg aria-hidden>check</svg>Closed</span>        <svg data-shape="closed"> </li>
<li class="tr-step" data-state="open"       data-n="2"> <span>Chapter</span> <span>Placeholder pick</span> <span class="tr-badge"><svg aria-hidden>ring</svg>Open</span>             <svg data-shape="open">   </li>
<li class="tr-step" data-state="fault"      data-n="3"> <span>Article</span> <span>Placeholder pick</span> <span class="tr-badge"><svg aria-hidden>cross</svg>Open — fault</span>   <svg data-shape="fault">  </li>
<li class="tr-step" data-state="unpowered"  data-n="4"> <span>Part</span>    <span>No pick</span>          <span class="tr-badge"><svg aria-hidden>dash</svg>No power</span>        <svg data-shape="unpowered"> </li>
```

The words are the stored D1 strings, shown in capitals by the stylesheet (`text-transform: uppercase` on the label and the badge). The pick is not transformed. The `data-state` attribute holds the final state, and `data-shape` holds the shape the drawing shows now (they differ while a sweep is running).

### The Light, the Meter, and the fix line

```
Light, unlit:  <svg class="tr-light" data-lit="false" aria-hidden> ring + dark lens + X </svg> <span>Answer</span> <span>Not reached</span>
Light, lit:    <svg class="tr-light" data-lit="true"  aria-hidden> ring + live lens + rays </svg> <span>Answer</span>
Meter, pending:<p class="tr-meter" data-pending="true">0 V</p>
Meter, lit:    <p class="tr-meter">120 V<br>Energized</p>            (text nodes: "120 V", " ", then "Energized")
Meter, fault:  <p class="tr-meter">0 V<br>Open at step 3</p>
Fix line:      <p class="fix-label">Fix step 3 · Article</p>
               <p>Right pick: <span>{TermText text=… suffix="."}</span> {why}</p>
```

`{step label}` in the fix label and the banner sentence is the Contact's label text; the stylesheet capitalizes only the label paragraph.

### The Sound switch

```
<header>
  <h1>{title}</h1>
  <a href="...">Dead Circuit Check</a>                        only when the switcher URL is valid
  <label class="sound" ...44 by 44 target...>
    <span>Sound</span>
    <input type="checkbox" role="switch" checked={on} />
    <span aria-hidden="true">Off</span>                       or "On"
  </label>
</header>
```

The accessible name is "Sound" (the value word is hidden from assistive technology, because the switch's checked state already says it). The role is `switch`, so the picker's counts of `button` and `checkbox` roles do not change. It is the last focusable item of the header and the first Tab stop on any screen without a Switcher link.

### The stacked Spanish form (Spanish Book Terms on, one checked entry)

```
<span>                                   ← the same host span as today (bare when there is no wording)
  Placeholder term
  " "
  <span lang="es" class="text-muted text-sm block">Placeholder wording</span>
  " "
  <span class="text-muted text-sm block w-fit whitespace-nowrap rounded-full border border-hairline bg-plate px-2 font-label uppercase">2023 Spanish edition</span>
</span>
```

The DOM keeps its five child nodes and the two space text nodes (`SpanishTerms.test.tsx` lines 741 to 753 stay true). The new lines come from `block` on the wording and the label, and `whitespace-nowrap` with `w-fit` keeps the pill whole. The `lang` attribute stays on the wording only. The label text is whatever the pack returns (today "2023 Spanish edition"); the capitals are a style. With no wording the host span holds the bare text node, as today.

On the fix line the closing period belongs to the English line (Requirement 8 criterion 10). The call is `<TermText text={pick} suffix="." />` inside the host span. With a wording the host span is `Placeholder term.`, a space text node, the wording block, a space text node, and the pill: still five child nodes, and the first is the single text node `Placeholder term.` (the component joins the text and the suffix into one string before it renders). With no wording, or with the feature off, the host span holds the one text node `Placeholder term.` The paragraph still reads "Right pick: Placeholder term. {why}" to a screen reader.

### What a screen reader reads, top to bottom

`~` marks one space text node between two pieces in the DOM. Text inside one piece keeps its own spaces. The fixture is `articleWithPartsDrill` (keyword, chapter 4, article 481, part II, section 481.12) with Spanish Book Terms off and Sound off. I composed the transcripts from the DOM above; I could not run the tests to print them.

**A correct result** (elapsed 1:05, new best):

```
heading level 1: <drill label>
switch, not checked: Sound
region "Result"
  Energized
  Correct. Every step closed, so the answer lit.
  Time: 1:05
  Best: 1:05
  New best time for this drill and method.
  list
    1 Keyword~Fictional gizmo wiring~Closed
    2 Chapter~Ch 4 Use: equipment~Closed
    3 Article~Article 481~Closed
    4 Part~Part II~Closed
    5 Section~481.12~Closed
  Answer
  120 V~Energized
  Answer  <the drill answer>
  Citation  <the drill citation>
  Hint  <the drill hint>
  link: Learn more at Sentinel Learning
  button: Try again     button: Back to drills
footer text
live region (polite, at mount): Correct. 1:05 elapsed.
```

**A result with a fault** (wrong article 482, then no more picks; elapsed 1:05):

```
heading level 1: <drill label>
switch, not checked: Sound
region "Result"
  Open circuit
  Incorrect. The path broke at step 3, the Article.
  Time: 1:05
  list
    1 Keyword~Fictional gizmo wiring~Closed
    2 Chapter~Ch 4 Use: equipment~Closed
    3 Article~Article 482~Open — fault
    4 Part~No pick~No power
    5 Section~No pick~No power
  Answer~Not reached
  0 V~Open at step 3
  Fix step 3 · Article
  Right pick: Article 481. <the why sentence, only when the data has one>
  Answer  <the drill answer>
  Citation  <the drill citation>
  Hint  <the drill hint>
  link: Learn more at Sentinel Learning
  button: Try again     button: Back to drills
footer text
live region (polite, at mount): Incorrect. 1:05 elapsed.
```

During the first second the Light text reads "Answer~Not reached" and the Meter reads "0 V" on a correct result too; the final texts above appear once the last tick has run. With Reduced_Motion on, the final texts show at once, at first render, with no wait. The numbers `1` to `5` come from the generated content of the list items.

## 6. The drawing (inline SVG, no image file)

Every picture is inline `<svg>` with `aria-hidden="true"` and `focusable="false"`. It uses `stroke` and `fill` set by the stylesheet from `--rung-*` tokens; no color value is written in the SVG.

**Contact** (viewBox `0 0 96 64`, wire at `y = 44`). Two round terminals sit on the wire: the near terminal (nearer L1) at `(16, 44)` and the far terminal at `(80, 44)`, each a circle of radius 5. One straight bar joins them.

| State | Bar | Terminals | Extra | Colors |
|---|---|---|---|---|
| Closed | flat, `(16,44)` to `(80,44)`, width 4, round cap, over both terminals | both filled | none | live |
| Open (ungraded) | hinged at `(16,44)`, lifted 30 degrees, length 56, end near `(64.5, 16)`; a clear gap of about 32 units to the far terminal | both hollow rings | none | dead metal |
| Fault | the open shape | far terminal filled | a cross mark, two 8-unit strokes, centered above the far terminal at `(80, 28)` | bar, far terminal, and mark in fault; near terminal in dead metal |
| No power | the open shape, bar dashed (dash 6, gap 5) | both hollow rings | none | dead metal |

The badge mark beside the state word is a 12 by 12 glyph of its own: a check (Closed), a hollow ring (Open), a cross (Fault), a horizontal dash (No power). So each state has a word, a drawing shape, and a mark shape.

**Wire.** A wire of width 3 runs through every cell. In the wide layout each list item draws the left half of the wire with `::before` and the right half with `::after`; in the narrow layout the halves are top and bottom. The attributes `data-in` and `data-out` on the item (live or dead) pick the color: live from L1 up to the near terminal of the fault, dead after it. The `tr-end` block draws the last segment into the Light.

**Light** (viewBox `0 0 80 80`, center `(40,40)`): a round lens of radius 15 inside a ring of radius 24.

- Lit: the lens is filled with the live color, the ring is live, and eight short rays of length 6 stand around the ring from radius 30 to 36.
- Unlit: the lens is the page-background color, the ring is dead metal, and an X (two 14-unit strokes) crosses the lens in dead text color.

**Meter.** A small inset readout beside the Light: a box with a 1 pixel hairline border on the page-background color. The reading is in the number font, large; the state word sits under it in the label font in capitals.

**Layouts.**

- *Wide* (the row layout): `L1` and `L2` are vertical rails, 6 pixels wide, at the left and right. The rung runs between them from left to right: the contacts, then the Light and Meter. In each list item the drawing is on top and the plate is under it. The row layout starts at a viewport of 62rem for up to four contacts and at 73rem for exactly five; for six or more contacts the rung keeps the column layout at any width. `RungView` puts the contact count on the rung as a data attribute (`data-steps`), and the media queries read it, so no script measures width. The stylesheet holds two media blocks, one per threshold. Every rule inside them is scoped to the contact count: each selector is `.tr-rung:is([data-steps="0"], ..., [data-steps="4"])` at 62rem and `.tr-rung[data-steps="5"]` at 73rem, so a rung that stays a column keeps the column rules at every width. In the row layout the rung is wider than the page column: `width: min(78rem, calc(100vw - 2rem))`, centered with `margin-inline: calc((100% - min(78rem, 100vw - 2rem)) / 2)`. Each contact is `flex: 1 1 11rem` with `min-width: 11rem`; the light and meter cell is `flex: 0 0 12rem`. The page never scrolls sideways.
- *Narrow* (below the threshold, or six or more contacts): `L1` is a bar across the top and `L2` a bar across the bottom, 6 pixels high. The rung runs down the left: each item shows its drawing rotated 90 degrees clockwise on the left, so the near terminal is on top, and the plate to its right. The Light and Meter come after the last contact, above `L2`.
- The plate holds, top to bottom: the Position number and step label, the pick, the Spanish lines when shown, the detail line when there is one, then the state word as a badge with its mark. The plate uses the plate color, a hairline border, `overflow-wrap: break-word` (never `anywhere`, which broke in the middle of a word), and `min-width: 0`.
- The pick text is `font-size: 1rem`, the Tailwind body size (`index.css` sets no other size), so it is never smaller than body text.
- DOM order is the same in both layouts: L1, the list, the light block, L2. Only the stylesheet changes the direction, under the two media blocks of the wide bullet above.

The rails: L1 is drawn live when the sweep has left tick 0 (and in a static finished picture), and L2 is live only when the Light is lit. Before any sweep (the drill screens) both rails are dead.

## 7. Spanish stacked form, copy, and look changes in Midnight

- `copy/strings.ts` gains these `FIXED` entries (all founder text, stored in mixed case, with the two characters written as `\u2014` and `\u00B7` escapes in source): `overallCorrect` becomes "Energized" and `overallIncorrect` becomes "Open circuit" (Gated Edit 2 (d)); `bannerCorrectLine`, `bannerIncorrectLine` ("Incorrect. The path broke at step {n}, the {step label}."); `contactClosed`, `contactOpen`, `contactFault` ("Open — fault"), `contactNoPower`; `meterLitReading` ("120 V"), `meterOpenReading` ("0 V"), `meterOpenWord` ("Open at step {n}"); `lightLabel` ("Answer"), `lightUnlitWord` ("Not reached"); `fixLabel` ("Fix step {n} · {step label}"), `rightPickLine` ("Right pick: {pick}."); `soundLabel`, `soundOff`, `soundOn`; `railOneTag` ("L1"), `railTwoTag` ("L2"). `PROSE.timeRanOut` becomes "Time ran out. Steps with no pick stay open." The Meter's lit word is `FIXED.overallCorrect`.
- `TermText` gains one optional prop, `suffix`. With a wording it renders the text joined to the suffix as one string, a space, the wording, a space, and the pill. Without a wording, or with the feature off, it renders the text joined to the suffix. With no `suffix` the output is exactly today's. Only the fix line passes one (`"."`), so the period sits in the English line, before the wording and the pill (Requirement 8 criterion 10, founder answer 7).
- Capitals come from the stylesheet only: `uppercase` on the banner titles, the contact label and badge, the rail tags, the Meter, the Light label and its unlit word, the Sound label and value, the fix label, and the Spanish pill. Nothing in `src` calls `toUpperCase` (a scan test checks this).
- Look: headings and the page title use `text-ink`; the four primary action buttons use `bg-primary text-night`; links keep `text-primary`; every `bg-surface` becomes `bg-panel` or `bg-plate`; the footer border becomes `border-plate`; selected options and the selected Method use `border-ink` with their check mark; the Guided "correct" mark and line use `text-live`; the timer and elapsed lines use `font-mono font-medium` with no color class. The moon, bat, and cobweb files and the `motifs` folder are deleted, and `Shell.tsx` loses their imports.

## 8. Test plan

Property tests use fast-check with at least 100 runs (`numRuns: 100` or more), and none assumes today's drill count or data state. They build their drills from the fixtures in `test/fixtures` and from generated trails, never from `DRILL_LIBRARY`.

The map below is produced by a script, which prints its own result (section 8.2). A test id has a prefix: `TR` is a test in `packages/trail-rung`, `ML` is a Midnight logic test, `MU` is a Midnight UI or content test, and `BP` is a build-phase command. The row MU-D18 is also a build-phase command, although its prefix is `MU`.

### 8.1 The test map

Every test has an id, a file, and the requirement criteria it covers (`R<requirement>.<criterion>`). The tests of Requirements 11 and 12 are mapped to the test that carries them out. A `BP` row, and the row MU-D18, is a command the build report must show, not a test file. No test or script that the build adds to the repository reads git history, a commit hash, or a branch name, so `npm run verify` passes on a copy with no git data.

| Test | File | Kind | What it checks | Criteria |
|---|---|---|---|---|
| TR-P1 | `packages/trail-rung/src/sweep.property.test.ts` | property | For any step states with at most one fault and any lit flag: tick 0 is unenergized; each later tick closes exactly one more closed step in order; the last tick is closed steps plus one; the final frame equals the final states; the wire is live up to the near terminal of the fault only; frames after the last tick never change; cues are close, once for each closed step, then one energize or halt | R4.1, R4.2, R4.3, R4.4, R4.5 |
| TR-P2 | `packages/trail-rung/src/RungView.property.test.tsx` | property | For any generic steps (placeholder words): one list item per step in order; each item holds label, pick, and state word in that order, the label first; the pick is a bare span; the position is printed from data-n; no status, alert, aria-live, heading, button, link, input, or tabindex; every visible word is one the props supplied | R2.3, R2.4, R6.1, R6.2, R6.5, R3.4 |
| TR-D1 | `packages/trail-rung/src/RungView.test.tsx` | deterministic | Each of the four step states and both light states: its word, its own data-shape, its own badge mark; no two states share a shape | R2.9, R6.4, R7.2, R12.2 |
| TR-D2 | `packages/trail-rung/src/RungView.test.tsx` | deterministic | Light and meter text: a pending frame shows the unlit word and the pending reading; a final lit frame shows no unlit word and the lit reading; a final unlit frame shows the unlit word and the unlit reading; the meter is one element whose own text is reading plus word | R3.5, R3.6, R6.3, R12.2 |
| TR-D3 | `packages/trail-rung/src/rung.layout.test.ts` | deterministic | DOM order is rail one, list, light block, rail two; rung.css has the default column rules and the two row-layout media blocks (62rem for up to four contacts, 73rem for exactly five), and every selector inside a media block starts with `.tr-rung` and holds `data-steps`; the row rules hold the 11rem contact, the 12rem end cell, and the min(78rem, 100vw - 2rem) width; the pick font-size is 1rem; the overflow-wrap rule is break-word; the rail tags are in the DOM; no fixed width wider than the viewport | R5.1, R5.2, R5.4, R5.5, R5.7, R5.8, R2.10, R12.4 |
| TR-D4 | `packages/trail-rung/scripts/check-boundary.test.ts` | deterministic | rung.css and every source file read colors and fonts only through var(--rung-*) with no fallback; no hex, rgb, hsl, or oklch literal; no font name literal; swapping the token values on the root changes no markup | R2.6, R2.7 |
| TR-D5 | `packages/trail-rung/scripts/check-boundary.test.ts` | deterministic | Package folder, name @sentinel/trail-rung, exports ./src/index.ts; no import from either app folder or the Core; no network word; no localStorage or sessionStorage; no exported name holds an electrical-code or app-specific term; temp-folder fixtures show each rule failing and naming the file | R2.1, R2.2, R2.8, R2.12, R12.14 |
| TR-D6 | `packages/trail-rung/src/useRungSweep.test.tsx` | deterministic | With a fake TickSource: the interval period is 150 ms and inside 120 to 180; tick-by-tick output for a lit rung, a fault at 3, a fault at 1, and an empty rung; the interval is cancelled at the last tick and on unmount; no state change after unmount; reduced motion starts on the last tick with no interval, shows the final Light and Meter text at first render, and raises only the final cue; each cue is raised once even if the effect runs twice | R4.1, R4.2, R4.3, R4.4, R4.6, R4.8, R12.5, R12.6 |
| TR-D7 | `packages/trail-rung/src/RungView.test.tsx` | deterministic | Pick and detail accept any React node and render it inside the pick span unchanged (a stand-in for the host Spanish rendering); the trailing node renders as one extra list item that is not a step | R2.4, R2.5 |
| ML-P1 | `midnight-code-hunt/src/logic/rung.property.test.ts` | property | The light is lit if and only if every contact is closed, for any non-empty graded trail; an empty trail never lights the light | R1.7, R1.8, R1.15, R11.2 |
| ML-P2 | `midnight-code-hunt/src/logic/rung.property.test.ts` | property | At most one fault; for a non-empty graded trail there is a fault if and only if the light is unlit | R1.5, R11.3 |
| ML-P3 | `midnight-code-hunt/src/logic/rung.property.test.ts` | property | With a fault at index i, every contact before i is closed and every contact after i is no power, whatever its own verdict | R1.4, R1.6, R11.4 |
| ML-P4 | `midnight-code-hunt/src/logic/rung.property.test.ts` | property | The number and order of contacts equal the graded rows with the row line excluded; each contact carries its row label, pick text, position, and fork sentence | R1.2, R1.3, R11.5 |
| ML-P5 | `midnight-code-hunt/src/logic/rung.property.test.ts` | property | The same input gives an equal output; the input is unchanged after the call (deep equal to a copy taken before) | R1.1, R1.16, R11.6 |
| ML-P6 | `midnight-code-hunt/src/logic/rung.property.test.ts` | property | gradeTrail is called zero times by the model function; the overall result, the row verdicts, matched, and matchedMovedFrom of the input are unchanged | R1.14, R11.7 |
| ML-P7 | `midnight-code-hunt/src/logic/rung.property.test.ts` | property | For a moved drill and picks on the 2023 route: the light is unlit; the fault is the first row where the pick leaves the 2026 route (an independent oracle in the test); earlier contacts are closed and later ones have no power; only drill data is read | R1.9, R1.11, R11.8 |
| ML-P8 | `midnight-code-hunt/src/logic/rung.property.test.ts` | property | A right pick is present if and only if exactly one option marked correct is offered at the fault (independent oracle); its text equals the text the step flow shows; its why is present if and only if the option has one; it is absent when the option cannot be determined, and every present text occurs in the drill data | R1.12, R1.13, R11.9 |
| ML-P9 | `midnight-code-hunt/src/logic/rung.property.test.ts` | property | For any result from gradeAttempt, the light is lit if and only if the overall result is correct, including a result that matches the 2023 route | R1.7, R11.10 |
| ML-D1 | `midnight-code-hunt/src/logic/rung.test.ts` | deterministic | Examples: a wrong keyword with a right path; a wrong article then unanswered rows; an extra pick after a complete path; a synthetic part row; zero picks at expiry; a moved result with no divergence (last contact); no context (no right pick); the row line is not a contact | R1.2, R1.10, R1.13, R1.15 |
| ML-D2 | `midnight-code-hunt/src/logic/rung.test.ts` | deterministic | Source scan: rung.ts imports no clock, store, or timer module and names none of setTimeout, setInterval, Date.now, performance.now, localStorage, or sessionStorage; guided.ts holds no rung code | R1.17 |
| ML-D3 | `midnight-code-hunt/test/content/trailRung.gates.test.ts` | deterministic | Scan of the test files that this spec adds (a literal list of their paths in the test; it reads no git data): every fc.assert declares numRuns of at least 100; no new test imports DRILL_LIBRARY or holds a drill count as a literal; every new test sits next to its file or in a test folder | R11.1, R12.1 |
| MU-D1 | `midnight-code-hunt/src/ui/ResultScreen.rung.test.tsx` | deterministic | Timed result for a lit and a broken fixture drill: both banners exact; the parts in the founder order; contact words and shapes; meter and light after the last tick; the fix line label, right pick, and why; no fix line when lit or when no right pick; fork sentences inside their contact; the row line last in the list; the three 2023 messages after the fix line; no per-step verdict words; the elapsed, best, new-best, storage, and time-ran-out lines in place | R3.1, R3.2, R3.3, R3.4, R3.5, R3.6, R3.7, R3.8, R3.10, R3.13, R3.14, R12.3 |
| MU-D2 | `midnight-code-hunt/src/ui/ResultScreen.sweep.test.tsx` | deterministic | Timed result with a fake clock and a fake audio engine: banner, contact words, and fix line present at first render; focus on the h1 and the announcement at mount before any tick; tick-by-tick meter and light; a relay click for each closed contact and a tone or drop on the last tick; no cue with Sound Off; reduced motion shows the final state, with the final Light and Meter text at first render and no wait, and plays only the final cue; unmount stops the interval | R3.16, R4.7, R4.9, R4.16, R4.17, R4.20, R12.5, R12.6, R12.7 |
| MU-D3 | `midnight-code-hunt/src/ui/SoundSwitch.test.tsx` | deterministic | Off on a fresh mount; no write or read of localStorage, sessionStorage, or cookies; stays On across the picker, a drill, a result, a second drill, and Guided in one session, and Off on a fresh mount; role switch, name "Sound", checked state, visible Off and On with the value hidden from assistive technology; last item of the header after the Switcher link; Tab reaches it and Space toggles; 44 by 44 target classes; adds no button, checkbox, list, listitem, or heading; no provider means Off and no throw; a missing or throwing audio object stays silent and throws nothing; no cue at load or on a Timed pick | R4.10, R4.11, R4.12, R4.13, R4.14, R4.18, R4.19, R4.21, R5.6, R6.7, R6.8, R12.7, R12.8 |
| MU-D4 | `midnight-code-hunt/src/ui/GuidedEndScreen.rung.test.tsx` | deterministic | Guided end: one contact per accepted pick in click order, the Index step as two contacts, all closed; the light lit; the meter 120 V with Energized; the rung right under the heading and intro line and above the path list; path list, why sentences, answer, citation, hint, link, and buttons unchanged; the row line is not a contact; no banner, no fix line, no "at step"; writes nothing to storage and reads no best time | R9.1, R9.2, R9.3, R9.4, R9.5, R9.6, R9.7, R9.9, R9.10, R12.16 |
| MU-D5 | `midnight-code-hunt/src/ui/DrillScreen.rung.test.tsx` | deterministic | Timed drill: each pick adds one contact reading Open; a changed or cleared pick (and a Method change) updates the rung to the current picks; before Check there is no state word other than Open, the light is unlit with Not reached, the meter reads 0 V with no word, no cue plays, and no unpicked option text appears; the Timer, change rule, Check rule, grading, and best times behave as before | R10.1, R10.2, R10.3, R10.4, R10.5, R10.12, R10.13, R12.17 |
| MU-D5b | `midnight-code-hunt/src/ui/GuidedScreen.rung.test.tsx` | deterministic | Guided drill: a right pick closes its contact and plays a relay click when Sound is On; a wrong pick leaves it Open, plays the drop, and shows no correct option and no fix word; one closed contact for each accepted pick and one open contact for the click awaiting a pick; the light unlit and the meter 0 V with no word until the end screen; no total and no "n of m"; no heading, live region, or control added; focus rules unchanged | R10.6, R10.7, R10.8, R10.9, R10.10, R10.12, R12.17 |
| MU-D6 | `midnight-code-hunt/src/ui/SpanishTerms.test.tsx` | deterministic | The existing D14 and D18 tests as edited, plus new cases: with Feature On the wording and the pill each have a block class, the pill holds the full pack label, never wraps (whitespace-nowrap, w-fit), is not focusable, and follows the wording; the same on a rung contact and on the fix line right pick; on the fix line the period sits in the English text node, before the wording and the pill, and the host span keeps five child nodes; with no Wording_Result the DOM equals the Feature Off DOM; names of controls keep their visible text in order; capitals are a style only | R6.9, R8.1, R8.2, R8.3, R8.4, R8.5, R8.6, R8.7, R8.8, R8.9, R8.10, R12.10 |
| MU-D7 | `midnight-code-hunt/test/content/trailRung.copy.test.ts` | deterministic | Every D1 string equals its stored value code point for code point (U+2014 and U+00B7 included), is stored in mixed case, and src holds no toUpperCase; the stylesheet rules that capitalize cover exactly the listed labels and badges and none of the picks, sentences, why text, or wording; the copy rules, content scan, and reading level pass on the new strings | R7.16, R12.11 |
| MU-D8 | `midnight-code-hunt/test/content/trailRung.look.test.ts` | deterministic | theme.css defines each D8 token once with the founder values (dead metal #5f6a7b); ok and surface are gone; danger is the fault value by reference; primary stays; headings and the page title use text-ink; each screen has at most one bg-primary button with text-night; links and the focus ring keep primary; the Guided correct line uses text-live; no text-ok or text-danger remains; index.css maps the --rung-* names with no color literal; the checks run over every screen the requirement lists | R7.1, R7.4, R7.13, R7.14, R7.15, R7.17 |
| MU-D9 | `midnight-code-hunt/test/content/contrast.test.ts` | deterministic | The extended contrast test: all text tokens on night, panel, and plate at 4.5; dead on panel and plate, and live and fault on plate, at 3.0; night on primary at 4.5; ink on primary below 4.5; primary against live under 1.1; the footer text and the pill text on their tokens at 4.5 | R7.10, R7.11, R7.12, R7.14, R7.18, R12.12 |
| MU-D10 | `midnight-code-hunt/scripts/check-fonts.test.ts` | deterministic | check-fonts on temp folders: a dist with a font address starting with http fails and names the file; a dist with no .woff2 file fails; a clean dist passes. Repository checks: THIRD_PARTY_LICENSES exists at the root, names both fonts and the versions, and holds the whole text of the LICENSE file of each installed font package, word for word (compared after line endings are made equal and nothing else), which includes each copyright notice; it may hold addresses that belong to those texts, and no check looks for an address in it; no font or license file sits under any src folder; the checks on dist and the scan of src for font addresses stay; package.json pins the two font packages and @sentinel/trail-rung to exact versions and lists no other font package (it compares nothing with an earlier commit) | R7.5, R7.6, R7.7, R7.8, R12.13 |
| MU-D11 | `midnight-code-hunt/test/content/trailRung.look.test.ts` | deterministic | No motifs folder and no Moon, Bat, or Cobweb import; Shell renders no svg motif; FIXED.appTitle and the page title still read Midnight Code Hunt | R7.9, R12.13 |
| MU-D12 | `midnight-code-hunt/src/ui/accessibility.test.tsx` | deterministic | Added cases: on every screen one h1 and lang en; the rung adds no status, alert, aria-live, heading, group, or control; the tab order matches the reading order with the switch last in the header; the rung is an ordered list whose items hold label, pick, and state word, and the light and the meter have text; the polite region text equals the existing ANNOUNCE text on the result screen | R6.5, R6.6, R6.8, R3.12, R12.9 |
| MU-D13 | `midnight-code-hunt/src/ui/ResultScreen.test.tsx` | deterministic | The existing result tests as edited still pass; a result rendered with only a model and two handlers (no provider, no context) shows banner, rung, and meter and no right pick; focus on the h1, Try again, Back to drills, and the best-time submit still work | R3.11, R3.15, R12.15 |
| MU-D14 | `midnight-code-hunt/src/ui/GuidedScreen.rung.test.tsx` | deterministic | A spy clock counts setInterval calls: the Guided drill screen starts none across a full run; the Guided end screen starts exactly the sweep interval and cancels it | R10.11 |
| MU-D23 | `midnight-code-hunt/src/ui/DrillScreen.rung.test.tsx` | deterministic | The label of each contact is the same on the Timed drill screen and on the result screen for the same picks, and on the Guided drill screen and the Guided end screen; on Index Keyword Lookup the pick that gives the number is a Section on every screen, never an Index | R10.1, R10.2, R9.4, R12.16 |
| MU-D22 | `midnight-code-hunt/src/ui/GuidedScreen.rung.test.tsx` | deterministic | The contact that awaits a pick holds a label span and a badge span and no pick span; the selector of E93 (`ol > li > span:nth-child(2):not(.tr-badge)`) matches no badge on the Guided drill screen | R10.8 |
| MU-D15 | `midnight-code-hunt/src/ui/rung.classes.test.tsx` | deterministic | Class contract on every screen that shows a rung: the section keeps flex-col stacking; every button and link keeps min-h-[44px] and min-w-[44px]; no fixed width class wider than the viewport; no overflow-x scroll class | R5.3, R5.6, R5.9 |
| MU-D16 | `midnight-code-hunt/src/ui/TimerDisplay.test.tsx` | deterministic | Added case: the timer class list holds no color utility and is identical at 2:00, 1:00, 0:10, and 0:00 | R7.3 |
| MU-D17 | `midnight-code-hunt/src/ui/accessibility.test.tsx` | deterministic | The Shell polite region on a Timed result holds ANNOUNCE.result and nothing else; no announcement is added by the rung, light, meter, fix line, or switch | R3.12 |
| MU-D18 | `build report` | command | The Appendix C command of `tasks.md` shows that no existing test file changed outside the 49 test-line edits of section 9: every existing test line other than those 49 is still there in order, added test cases are allowed, and each of the 49 edits is in place. It reads git once, at build time, against the commit the list was computed at. It adds no file and no test case to the repository, so `npm run verify` on a copy with no git data does not depend on it | R12.18 |
| MU-D19 | `midnight-code-hunt/src/ui/rung.negatives.test.tsx` | deterministic | The words "at step" and "Fix step" appear on the Timed result only: absent on the picker, the Timed drill, the Guided drill, and the Guided end screen | R3.9 |
| MU-D20 | `midnight-code-hunt/test/content/trailRung.sound.test.ts` | deterministic | Scan: no new Audio, no audio file import, no fetch-style word, Web Audio only in soundCues.ts; no @keyframes, animation, or transition declaration in src or the package css other than the reduced-motion block; the sweep uses the injected clock only | R4.5, R4.15 |
| MU-D21 | `midnight-code-hunt/src/ui/GuidedEndScreen.rung.test.tsx` | deterministic | The end-screen sweep runs with the same tick table as a correct Timed result, with Sound On plays the same cues, and under reduced motion plays only the final tone | R9.8 |
| BP-1 | `build report` | command | git diff --stat against the commit the edit list was computed at shows no file under dead-circuit-check or packages/skeleton-core, and the packages/skeleton-core folder holds no react import | R2.11, R12.14 |
| BP-2 | `build report` | command | npm run verify at the repository root passes at the end of each tier | R10.13 |

### 8.2 The two-way check

The script in Appendix A reads the table above and the criteria in `requirements.md`. It fails if a criterion has no test, a test covers no criterion, or a test names a criterion that does not exist. Its output, run against this file:

```
criteria in requirements.md: 163
tests in the design table:   45
criteria with no test:       0 []
tests with no criterion:     0 []
unknown criterion refs:      0 []
RESULT: OK both ways
```



## 9. The final list of edits to existing tests and older documents

Every edit below is a build task under a Gated Edit that the founder approved on November 21, 2026, including Gated Edit 18, approved as worded after the design. No edit is made by this design. "Old" is the exact text now on this branch. "New" is the exact text after the edit. An edit to a test changes only the line named, as the Gated Edit says.

### 9.1 Count of edits to existing test lines, by Gated Edit

| Gated Edit | Edits to existing test lines |
|---|---|
| 2 | 22 |
| 9 | 2 |
| 10 | 1 |
| 11 | 8 |
| 12 | 3 |
| 13 | 2 |
| 14 | 5 |
| 16 | 2 |
| 17 | 4 |
| 19 | 1 |
| **Total** | **50** |

Other edits in the list: 38 to older documents and 5 to source files that are not tests.

Gated Edit 11 counts one line for each inserted Tab step and each rewritten stop line (eight lines in all). Gated Edit 2 counts every verdict-word line. Gated Edits 5 (d), 6 (b), and 7 add new tests and change no existing line, so they have no row.

### 9.2 The edits

The list below was built by a script that reads this branch at commit `159c46f812c21686711f4d53c238420055cbd21a` (the commit that holds the founder decisions). For every edit the script checked that the old text sits at the stated line (or occurs exactly once in the file), and it stopped on any mismatch. It found 92 edits and 0 mismatches. After the founder's answers, the old text of all 92 edits was checked again against this branch at `47694b1` (the design commit) and found unchanged, because the answers changed no file outside `.kiro/specs/trail-rung/`. The stamp stays `159c46f`. Edit E93 was added during the build with Gated Edit 19 (November 21, 2026), which makes the list 93 edits; its Old text sat at the stated line of `SpanishTerms.shipped.test.tsx` when it was applied in task 22.

**E01. Gated Edit 1a. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 315.**

Old:

```
### Requirement 13: Phone-First Layout, Theme, and Halloween Styling
```

New:

```
### Requirement 13: Phone-First Layout and Theme
```

**E02. Gated Edit 1b. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 325.**

Old:

```
5. THE Midnight_Code_Hunt SHALL show at least one moon, one bat, and one cobweb motif, plus midnight-themed wording, on the home screen, the drill screen, and the results screen, drawn with inline SVG or CSS.
```

New:

```
5. THE Midnight_Code_Hunt SHALL draw no moon, bat, or cobweb art on any screen. The app name and the midnight-themed wording SHALL stay.
```

**E03. Gated Edit 1c. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 329.**

Old:

```
9. IF a decorative motif overlaps text or a tappable control, THEN THE Midnight_Code_Hunt SHALL keep the motif behind the content, SHALL NOT let it intercept taps, and SHALL NOT let it lower the contrast below the ratios in criterion 8.
```

New:

```
9. THE Midnight_Code_Hunt SHALL draw no decorative art behind or over text or a tappable control.
```

**E04. Gated Edit 1d. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 457.**

Old:

```
one `<h1>`, the moon, bat, and cobweb motifs, the Switcher_Link rule of Requirement 15
```

New:

```
one `<h1>`, the Switcher_Link rule of Requirement 15
```

**E05. Gated Edit 1e. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 498.**

Old:

```
9. THE Guided_End_Screen SHALL show the Footer_Disclaimer word for word, the Switcher_Link under the rule of Requirement 15, and the Halloween motifs, and SHALL meet Requirements 13 and 14.
```

New:

```
9. THE Guided_End_Screen SHALL show the Footer_Disclaimer word for word and the Switcher_Link under the rule of Requirement 15, and SHALL meet Requirements 13 and 14.
```

**E06. Gated Edit 1f. older document. `.kiro/steering/product.md`, line 45.**

Old:

```
- Halloween styling throughout.
```

New:

```
- Halloween styling in Dead Circuit Check. Midnight Code Hunt keeps its app name and midnight wording and draws no moon, bat, or cobweb art.
```

**E07. Gated Edit 2a. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 265.**

Old:

```
8. THE Midnight_Code_Hunt SHALL show each verdict as exactly one of "correct", "incorrect", or "not answered", using visible text or an icon with an accessible text label in addition to color, and SHALL show a step with no pick as "not answered" (at Timer expiry the Keyword step and every other step with no pick), while the Overall_Result still follows criterion 11.
```

New:

```
8. THE Midnight_Code_Hunt SHALL show each Contact of the Result_Screen as exactly one of "Closed", "Open — fault", or "No power", in words and with a shape of its own in addition to color, and SHALL show a step with no pick as "Open — fault" when it is the first step that is not correct and as "No power" when it follows the fault, while the Overall_Result still follows criterion 11. The Guided_Screen keeps the verdict words "correct" and "incorrect" of Requirement 19 criterion 4.
```

**E08. Gated Edit 2b. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 200.**

Old:

```
is shown as "not answered", and the Overall_Result is correct only if the Keyword_Pick is correct
```

New:

```
is shown as "Open — fault" for the first step that is not correct and "No power" after it, and the Overall_Result is correct only if the Keyword_Pick is correct
```

**E09. Gated Edit 2b. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 262.**

Old:

```
SHALL show the Keyword row as "not answered", SHALL show every step row as "not answered" (at expiry every step with no pick is shown as "not answered", never as "incorrect")
```

New:

```
SHALL show the Keyword row as "Open — fault" for the first step that is not correct and "No power" after it, SHALL show every step row as "Open — fault" for the first step that is not correct and "No power" after it (at expiry every step with no pick is shown as "Open — fault" for the first step that is not correct and "No power" after it, never as "incorrect")
```

**E10. Gated Edit 2b. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 281.**

Old:

```
2. WHEN the Result_Screen is shown, THE Result_Screen SHALL show a Keyword row first, then one row per step in the order the Core returned them, each row containing the step's level, the pick the user made (or an indication that no pick was made if the step was left empty), and its verdict as defined in Requirement 10 ("not answered" for a step with no pick, including at Timer expiry).
```

New:

```
2. WHEN the Result_Screen is shown, THE Result_Screen SHALL show the rung of the trail-rung spec: one Contact for the Keyword and one Contact for each step in the order the Core returned them, each holding its Position, the step's level, the pick the user made (or an indication that no pick was made), and its state as defined in Requirement 10.
```

**E11. Gated Edit 2b. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 285.**

Old:

```
THE Result_Screen SHALL show it in the Chapter row, and WHERE the Drill_Record has an `articleForkSentence`, THE Result_Screen SHALL show it in the Article row
```

New:

```
THE Result_Screen SHALL show it with the Chapter Contact, and WHERE the Drill_Record has an `articleForkSentence`, THE Result_Screen SHALL show it with the Article Contact
```

**E12. Gated Edit 2b. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 288.**

Old:

```
and SHALL show every step with no pick as "not answered"; a complete correct path not checked
```

New:

```
and SHALL show every step with no pick as "Open — fault" for the first step that is not correct and "No power" after it; a complete correct path not checked
```

**E13. Gated Edit 2c. source file (not a test). `midnight-code-hunt/src/copy/strings.ts`, line 30.**

Old:

```
  timeRanOut: "Time ran out. Steps with no pick are marked not answered.",
```

New:

```
  timeRanOut: "Time ran out. Steps with no pick stay open.",
```

**E14. Gated Edit 2d. source file (not a test). `midnight-code-hunt/src/copy/strings.ts`, line 98.**

Old:

```
  overallCorrect: "Correct",
```

New:

```
  overallCorrect: "Energized",
```

**E15. Gated Edit 2d. source file (not a test). `midnight-code-hunt/src/copy/strings.ts`, line 99.**

Old:

```
  overallIncorrect: "Incorrect",
```

New:

```
  overallIncorrect: "Open circuit",
```

**E16. Gated Edit 2e. existing test. `midnight-code-hunt/src/ui/DrillScreen.grading.test.tsx`, line 77.**

Old:

```
  for (const v of [FIXED.verdictNotAnswered, FIXED.verdictIncorrect, FIXED.verdictCorrect]) {
```

New:

```
  for (const v of [FIXED.contactFault, FIXED.contactNoPower, FIXED.contactClosed]) {
```

**E17. Gated Edit 2e. existing test. `midnight-code-hunt/src/ui/DrillScreen.grading.test.tsx`, line 156.**

Old:

```
    expect(verdictOf("Keyword")).toBe(FIXED.verdictCorrect);
```

New:

```
    expect(verdictOf("Keyword")).toBe(FIXED.contactClosed);
```

**E18. Gated Edit 2e. existing test. `midnight-code-hunt/src/ui/DrillScreen.grading.test.tsx`, line 157.**

Old:

```
    expect(verdictOf("Article")).toBe(FIXED.verdictIncorrect);
```

New:

```
    expect(verdictOf("Article")).toBe(FIXED.contactFault);
```

**E19. Gated Edit 2e. existing test. `midnight-code-hunt/src/ui/DrillScreen.grading.test.tsx`, line 171.**

Old:

```
    expect(verdictOf("Keyword")).toBe(FIXED.verdictIncorrect);
```

New:

```
    expect(verdictOf("Keyword")).toBe(FIXED.contactFault);
```

**E20. Gated Edit 2e. existing test. `midnight-code-hunt/src/ui/DrillScreen.grading.test.tsx`, line 172.**

Old:

```
    expect(verdictOf("Section")).toBe(FIXED.verdictCorrect);
```

New:

```
    expect(verdictOf("Section")).toBe(FIXED.contactNoPower);
```

**E21. Gated Edit 2e. existing test. `midnight-code-hunt/src/ui/DrillScreen.grading.test.tsx`, line 186.**

Old:

```
    expect(verdictOf("Keyword")).toBe(FIXED.verdictCorrect);
```

New:

```
    expect(verdictOf("Keyword")).toBe(FIXED.contactClosed);
```

**E22. Gated Edit 2e. existing test. `midnight-code-hunt/src/ui/DrillScreen.grading.test.tsx`, line 228.**

Old:

```
    expect(verdictOf("Keyword")).toBe(FIXED.verdictIncorrect);
```

New:

```
    expect(verdictOf("Keyword")).toBe(FIXED.contactFault);
```

**E23. Gated Edit 2e. existing test. `midnight-code-hunt/src/ui/DrillScreen.grading.test.tsx`, line 246.**

Old:

```
    expect(verdictOf("Part")).toBe(FIXED.verdictIncorrect);
```

New:

```
    expect(verdictOf("Part")).toBe(FIXED.contactNoPower);
```

**E24. Gated Edit 2e. existing test. `midnight-code-hunt/src/ui/DrillScreen.grading.test.tsx`, line 247.**

Old:

```
    expect(verdictOf("Article")).toBe(FIXED.verdictIncorrect);
```

New:

```
    expect(verdictOf("Article")).toBe(FIXED.contactFault);
```

**E25. Gated Edit 2e. existing test. `midnight-code-hunt/src/ui/DrillScreen.grading.test.tsx`, line 264.**

Old:

```
      expect(verdictOf("Keyword")).toBe(FIXED.verdictCorrect);
```

New:

```
      expect(verdictOf("Keyword")).toBe(FIXED.contactClosed);
```

**E26. Gated Edit 2e. existing test. `midnight-code-hunt/src/ui/DrillScreen.grading.test.tsx`, line 295.**

Old:

```
    expect(verdictOf("Keyword")).toBe(FIXED.verdictCorrect);
```

New:

```
    expect(verdictOf("Keyword")).toBe(FIXED.contactClosed);
```

**E27. Gated Edit 2e. existing test. `midnight-code-hunt/src/ui/DrillScreen.twoTrails.test.tsx`, line 96.**

Old:

```
      within(rowFor(FIXED.stepKeyword)).getByText(FIXED.verdictCorrect, { exact: false }),
```

New:

```
      within(rowFor(FIXED.stepKeyword)).getByText(FIXED.contactClosed, { exact: false }),
```

**E28. Gated Edit 2e. existing test. `midnight-code-hunt/src/ui/DrillScreen.twoTrails.test.tsx`, line 108.**

Old:

```
      within(rowFor(FIXED.stepKeyword)).getByText(FIXED.verdictCorrect, { exact: false }),
```

New:

```
      within(rowFor(FIXED.stepKeyword)).getByText(FIXED.contactClosed, { exact: false }),
```

**E29. Gated Edit 2e. existing test. `midnight-code-hunt/src/ui/DrillScreen.twoTrails.test.tsx`, line 123.**

Old:

```
      expect(within(li).getByText(FIXED.verdictCorrect, { exact: false })).toBeInTheDocument();
```

New:

```
      expect(within(li).getByText(FIXED.contactClosed, { exact: false })).toBeInTheDocument();
```

**E30. Gated Edit 2e. existing test. `midnight-code-hunt/src/ui/ResultScreen.test.tsx`, line 82.**

Old:

```
      expect(within(li).getByText(FIXED.verdictCorrect, { exact: false })).toBeInTheDocument();
```

New:

```
      expect(within(li).getByText(FIXED.contactClosed, { exact: false })).toBeInTheDocument();
```

**E31. Gated Edit 2e. existing test. `midnight-code-hunt/src/ui/ResultScreen.test.tsx`, line 96.**

Old:

```
    expect(within(rowFor(FIXED.stepArticle)).getByText(FIXED.verdictIncorrect, { exact: false }))
```

New:

```
    expect(within(rowFor(FIXED.stepArticle)).getByText(FIXED.contactFault, { exact: false }))
```

**E32. Gated Edit 2e. existing test. `midnight-code-hunt/src/ui/ResultScreen.test.tsx`, line 98.**

Old:

```
    expect(within(rowFor(FIXED.stepSection)).getByText(FIXED.verdictNotAnswered, { exact: false }))
```

New:

```
    expect(within(rowFor(FIXED.stepSection)).getByText(FIXED.contactNoPower, { exact: false }))
```

**E33. Gated Edit 2e. existing test. `midnight-code-hunt/src/ui/ResultScreen.test.tsx`, line 107.**

Old:

```
      within(rowFor(FIXED.stepKeyword)).getByText(FIXED.verdictNotAnswered, { exact: false }),
```

New:

```
      within(rowFor(FIXED.stepKeyword)).getByText(FIXED.contactFault, { exact: false }),
```

**E34. Gated Edit 2e. existing test. `midnight-code-hunt/src/ui/ResultScreen.test.tsx`, line 173.**

Old:

```
    expect(within(row).queryByText(FIXED.verdictCorrect, { exact: false })).toBeNull();
```

New:

```
    expect(within(row).queryByText(FIXED.contactClosed, { exact: false })).toBeNull();
```

**E35. Gated Edit 2e. existing test. `midnight-code-hunt/src/ui/ResultScreen.test.tsx`, line 222.**

Old:

```
      within(rowFor(FIXED.stepKeyword)).getByText(FIXED.verdictCorrect, { exact: false }),
```

New:

```
      within(rowFor(FIXED.stepKeyword)).getByText(FIXED.contactClosed, { exact: false }),
```

**E36. Gated Edit 2e. existing test. `midnight-code-hunt/src/ui/accessibility.test.tsx`, line 282.**

Old:

```
    for (const li of items) expect(li).toHaveTextContent(FIXED.verdictCorrect);
```

New:

```
    for (const li of items) expect(li).toHaveTextContent(FIXED.contactClosed);
```

**E37. Gated Edit 2e. existing test. `midnight-code-hunt/src/ui/accessibility.test.tsx`, line 290.**

Old:

```
    for (const li of items) expect(li).toHaveTextContent(FIXED.verdictNotAnswered);
```

New:

```
    items.forEach((li, i) => expect(li).toHaveTextContent(i === 0 ? FIXED.contactFault : FIXED.contactNoPower));
```

**E38. Gated Edit 3a. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 267.**

Old:

```
10. WHEN `gradeTrail` returns `matched` false and `matchedMovedFrom` true, THE Result_Screen SHALL NOT show the correct-answer state, SHALL show the movedFrom message of Requirement 11 criterion 7, and SHALL label the per-step verdicts as verdicts against the 2023 route.
```

New:

```
10. WHEN `gradeTrail` returns `matched` false and `matchedMovedFrom` true, THE Result_Screen SHALL NOT show the correct-answer state, SHALL show the movedFrom message of Requirement 11 criterion 7, SHALL keep the Light unlit, and SHALL mark the fault at the first step where the picked route leaves the 2026 route (trail-rung Requirement 1 criterion 9).
```

**E39. Gated Edit 3b. source file (not a test). `midnight-code-hunt/src/copy/strings.ts`, line 33.**

Old:

```
  verdictsAgainst2023: "These marks compare your picks to the 2023 route.",
```

New:

```
  verdictsAgainst2023: "These marks compare your picks to the 2026 route.",
```

**E40. Gated Edit 4a. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 518.**

Old:

```
11. THE existing Timed tests SHALL pass without any change to what they assert about Timed behavior. The only edits allowed to existing tests are the queries that open a drill from the picker, which now find the Timed button. One more edit is allowed: the single Tab step that Gated Edit 3 of the spanish-book-terms spec adds to the picker keyboard test in src/ui/accessibility.test.tsx, which changes no assertion.
```

New:

```
11. THE existing Timed tests SHALL pass without any change to what they assert about Timed grading, the Timer, the change rule, the "Check my answer" rule, and best times. The only edits allowed to existing tests are the queries that open a drill from the picker, the single Tab step that Gated Edit 3 of the spanish-book-terms spec adds to the picker keyboard test in src/ui/accessibility.test.tsx, and the edits listed in Gated Edits 2, 6, 9, 11, 12, 13, 14, 16, and 17 of the trail-rung spec.
```

**E41. Gated Edit 4b. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 431.**

Old:

```
The only code the Timed path may gain is the picker entry (criterion 1), an optional starting Method passed to the Drill_Screen (Requirement 21 criterion 6), and the Spanish Book Terms display path (spanish-book-terms spec). That display path changes no Timed behavior and renders nothing while the feature is off.
```

New:

```
The only code the Timed path may gain is the picker entry (criterion 1), an optional starting Method passed to the Drill_Screen (Requirement 21 criterion 6), the Spanish Book Terms display path (spanish-book-terms spec), and the display path of the trail-rung spec (the rung, the banner, the Meter, the Fix_Line, the Sound_Switch, and the look). Those display paths change no Timer, grading, change rule, "Check my answer" rule, or best time.
```

**E42. Gated Edit 5a. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 386.**

Old:

```
12. THE Midnight_Code_Hunt SHALL put no step count in a method name or in any UI copy, drill data, or doc.
```

New:

```
12. THE Midnight_Code_Hunt SHALL put no step count in a method name or in any UI copy, drill data, or doc. The words "at step {n}" and "Fix step {n}" on the Timed Result_Screen name one place on the rung and state no count.
```

**E43. Gated Edit 5b. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 517.**

Old:

```
the reading-level and content-scan tests include the Guided strings.
```

New:

```
the reading-level and content-scan tests include the Guided strings. The position words of the trail-rung spec are not Guided strings and appear only on the Timed Result_Screen.
```

**E44. Gated Edit 5c. older document. `.kiro/steering/nec-rules.md`, line 17.**

Old:

```
in method names, UI copy, drill data, or docs.
```

New:

```
in method names, UI copy, drill data, or docs. A position word that names one place on a rung, such as "at step 3", is not a step count.
```

**E45. Gated Edit 5e. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 459.**

Old:

```
Guided prose SHALL meet the reading-level limit of Requirement 16 criterion 9.
```

New:

```
Guided prose SHALL meet the reading-level limit of Requirement 16 criterion 9. A Position number on a rung Contact, shown with no total, is not a progress counter.
```

**E46. Gated Edit 6a. source file (not a test). `midnight-code-hunt/src/styles/theme.css`, line 1.**

Old:

```
/* Sentinel dark theme tokens. This is the only file that defines color values. */
```

New:

```
/* Sentinel dark theme tokens. This is the only file in this app that defines color values. The shared trail rung package defines none and reads these tokens. */
```

**E47. Gated Edit 8a. older document. `.kiro/steering/structure.md`, line 10.**

Old:

```
Shared engine and extension contracts only
```

New:

```
Shared engine and extension contracts only
│   ├── trail-rung/            # Shared rung view (React), used by both apps
```

**E48. Gated Edit 8b. older document. `.kiro/steering/structure.md`, line 16.**

Old:

```
The repository is still **one shared core** (`packages/skeleton-core`), **two separate apps
```

New:

```
The repository is still **one shared core** (`packages/skeleton-core`), **one shared rung view** (`packages/trail-rung`), **two separate apps
```

**E49. Gated Edit 8c. older document. `.kiro/steering/structure.md`, line 25.**

Old:

```
- Each app folder is a standalone Vite + React workspace package.
```

New:

```
- Each app folder is a standalone Vite + React workspace package.
- `packages/trail-rung` holds the shared rung view only. It contains no electrical-code name, no app-specific name, and no color or font value. Each app sets the tokens it reads.
```

**E50. Gated Edit 8d. older document. `.kiro/steering/tech.md`, line 16.**

Old:

```
Workspace packages: `packages/skeleton-core`, `packages/checked-facts-mcp`
```

New:

```
Workspace packages: `packages/skeleton-core`, `packages/trail-rung`, `packages/checked-facts-mcp`
```

**E51. Gated Edit 9a. older document. `.kiro/specs/spanish-book-terms/requirements.md`, line 108.**

Old:

```
2. THE Wording_Element SHALL be clearly secondary: it SHALL use an existing muted theme token, SHALL use a font size no larger than the English text, and SHALL define no new color token.
```

New:

```
2. THE Wording_Element SHALL be clearly secondary: it SHALL use an existing muted theme token and SHALL use a font size no larger than the English text, and it SHALL sit on its own line directly under the English text. THE Label_Element SHALL be a pill on its own line directly under the Wording_Element, SHALL hold the full Edition_Label, and SHALL NOT wrap.
```

**E52. Gated Edit 9b. older document. `.kiro/specs/spanish-book-terms/requirements.md`, line 116.**

Old:

```
10. THE Pack_Wording and the Edition_Label SHALL wrap inside their container, and every screen SHALL still render
```

New:

```
10. THE Pack_Wording SHALL wrap inside its container. THE Label_Element SHALL NOT wrap. Every screen SHALL still render
```

**E53. Gated Edit 9d. older document. `.kiro/specs/spanish-book-terms/design.md`, line 585.**

Old:

```
11. **Wording stays on the same line as the English text.** The separator is a space character in the DOM, not a line break and not a style.
```

New:

```
11. **Wording and label each sit on their own line.** The English text, the wording, and the label keep a space character between them in the DOM, and the lines come from styles.
```

**E54. Gated Edit 9e. existing test. `midnight-code-hunt/src/ui/SpanishTerms.test.tsx`, line 674.**

Old:

```
  it("adds no wide or block element and no new color class", async () => {
```

New:

```
  it("puts the wording and the label on their own lines and uses only theme tokens", async () => {
```

**E55. Gated Edit 9e. existing test. `midnight-code-hunt/src/ui/SpanishTerms.test.tsx`, line 684.**

Old:

```
        expect(el.className.split(/\s+/).sort()).toEqual(["text-muted", "text-sm"]);
```

New:

```
        expect(el.className.split(/\s+/)).toEqual(expect.arrayContaining(["text-muted"]));
```

**E56. Gated Edit 10a. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 477.**

Old:

```
The Result_Screen keeps showing fork sentences exactly as Requirement 11 criterion 6 says and SHALL NOT show a Why_Sentence.
```

New:

```
The Result_Screen keeps showing fork sentences exactly as Requirement 11 criterion 6 says and SHALL show a Why_Sentence only in the Fix_Line of the trail-rung spec.
```

**E57. Gated Edit 10b. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 480.**

Old:

```
The Result_Screen, the Drill_Picker, and every Timed screen show none.
```

New:

```
The Timed Result_Screen shows a Why_Sentence only in its Fix_Line (trail-rung spec, Requirement 3). The Drill_Picker and every other Timed screen show none.
```

**E58. Gated Edit 10c. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 5.**

Old:

```
Timed is the original drill: the app gives no beginner hand-holding and the user works against a 2-minute countdown.
```

New:

```
Timed is the original drill: the app gives no beginner hand-holding while the user works, and the user works against a 2-minute countdown. After the answer is checked, the Result_Screen shows the right pick at the first wrong step.
```

**E59. Gated Edit 10d. older document. `.kiro/steering/product.md`, line 24.**

Old:

```
so Timed gives no beginner hand-holding.
```

New:

```
so Timed gives no beginner hand-holding while the user works. After the answer is checked, the result shows the right pick at the first wrong step.
```

**E60. Gated Edit 10e. existing test. `midnight-code-hunt/src/logic/guided.timedUnchanged.property.test.ts`, line 13.**

Old:

```
// Feature: midnight-code-hunt, Property 38: Why sentences never change Timed
```

New:

```
// Feature: midnight-code-hunt, Property 38: Why sentences never change Timed grading or step-flow output
```

**E61. Gated Edit 11a. older document. `.kiro/specs/spanish-book-terms/requirements.md`, line 264.**

Old:

```
so the three Tab presses land on the checkbox, then the first drill's Guided button, then the first drill's Timed button.
```

New:

```
so the four Tab presses land on the Sound switch, then the checkbox, then the first drill's Guided button, then the first drill's Timed button.
```

**E62. Gated Edit 11b. insert before this line. `midnight-code-hunt/src/ui/accessibility.test.tsx`, line 196.**

Old:

```
    await user.tab(); // the Spanish Book Terms checkbox
```

New (the line is inserted above; the old line stays):

```
    await user.tab(); // the Sound switch
```

**E63. Gated Edit 11c. insert before this line. `midnight-code-hunt/src/ui/accessibility.test.tsx`, line 234.**

Old:

```
    await user.tab();
```

New (the line is inserted above; the old line stays):

```
    await user.tab(); // the Sound switch
```

**E64. Gated Edit 11d. existing test. `midnight-code-hunt/src/ui/accessibility.test.tsx`, line 487.**

Old:

```
    expect(stops).toHaveLength(3);
```

New:

```
    expect(stops).toHaveLength(4);
```

**E65. Gated Edit 11d. existing test. `midnight-code-hunt/src/ui/accessibility.test.tsx`, line 488.**

Old:

```
    expect(stops[0]!.tagName).toBe("A");
```

New:

```
    expect(stops[0]).toBe(screen.getByRole("switch", { name: "Sound" }));
    expect(stops[1]!.tagName).toBe("A");
```

**E66. Gated Edit 11d. existing test. `midnight-code-hunt/src/ui/accessibility.test.tsx`, line 489.**

Old:

```
    expect(stops[1]).toBe(screen.getByRole("button", { name: FIXED.runTimedButton }));
```

New:

```
    expect(stops[2]).toBe(screen.getByRole("button", { name: FIXED.runTimedButton }));
```

**E67. Gated Edit 11d. existing test. `midnight-code-hunt/src/ui/accessibility.test.tsx`, line 490.**

Old:

```
    expect(stops[2]).toBe(screen.getByRole("button", { name: FIXED.backButton }));
```

New:

```
    expect(stops[3]).toBe(screen.getByRole("button", { name: FIXED.backButton }));
```

**E68. Gated Edit 11e. insert before this line. `midnight-code-hunt/src/ui/SpanishTerms.test.tsx`, line 439.**

Old:

```
    await user.tab();
```

New (the line is inserted above; the old line stays):

```
    await user.tab(); // the Sound switch
```

**E69. Gated Edit 11e. insert before this line. `midnight-code-hunt/src/ui/SpanishTerms.test.tsx`, line 724.**

Old:

```
    await user.tab();
```

New (the line is inserted above; the old line stays):

```
    await user.tab(); // the Sound switch
```

**E70. Gated Edit 12a. existing test. `midnight-code-hunt/src/ui/GuidedEndScreen.test.tsx`, line 51.**

Old:

```
const rows = () => within(screen.getByRole("list")).getAllByRole("listitem");
```

New:

```
const rows = () =>
  within(screen.getAllByRole("list").find((l) => !l.hasAttribute("data-rung"))!).getAllByRole("listitem");
```

**E71. Gated Edit 12c. existing test. `midnight-code-hunt/src/ui/SpanishTerms.test.tsx`, line 165.**

Old:

```
  if (stage === "timed-result" || stage === "guided-end") {
```

New:

```
  if (stage === "timed-result") {
```

**E72. Gated Edit 12c. existing test. `midnight-code-hunt/src/ui/SpanishTerms.test.tsx`, line 166.**

Old:

```
    return [...document.querySelectorAll<HTMLElement>("ol > li > span:nth-child(2)")];
```

New:

```
    return [...document.querySelectorAll<HTMLElement>("ol > li > span:nth-child(2)")];
  }
  if (stage === "guided-end") {
    return [...document.querySelectorAll<HTMLElement>("ol:not([data-rung]) > li > span:nth-child(2)")];
```

**E73. Gated Edit 13a. existing test. `midnight-code-hunt/src/ui/ResultScreen.test.tsx`, line 120.**

Old:

```
    expect(screen.getByText(FIXED.answerLabel).nextElementSibling).toHaveTextContent(m.answer);
```

New:

```
    expect(screen.getAllByText(FIXED.answerLabel).find((el) => el.tagName === "DT")!.nextElementSibling).toHaveTextContent(m.answer);
```

**E74. Gated Edit 13b. existing test. `midnight-code-hunt/src/ui/GuidedEndScreen.test.tsx`, line 197.**

Old:

```
    expect(screen.getByText(FIXED.answerLabel)).toBeInTheDocument();
```

New:

```
    expect(screen.getAllByText(FIXED.answerLabel).find((el) => el.tagName === "DT")).toBeInTheDocument();
```

**E75. Gated Edit 14a. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 324.**

Old:

```
4. THE Midnight_Code_Hunt SHALL use the Sentinel_Dark_Theme tokens, background `#050607` and primary `oklch(0.83 0.185 88)`, each defined in exactly one place as a Tailwind theme token and referenced by token name everywhere else.
```

New:

```
4. THE Midnight_Code_Hunt SHALL use the Sentinel_Dark_Theme page background `#050607` and the State_Color_Tokens of the trail-rung spec (live, fault, dead metal, dead text, panel, plate, hairline, ink, muted), and SHALL keep primary `oklch(0.83 0.185 88)` for the focus ring, links, and the one primary action button of a screen, each defined in exactly one place as a Tailwind theme token and referenced by token name everywhere else.
```

**E76. Gated Edit 14b. older document. `.kiro/steering/product.md`, line 30.**

Old:

```
Theme: Sentinel dark — background `#050607`, primary `oklch(0.83 0.185 88)`
```

New:

```
Theme: Sentinel dark — background `#050607`, primary `oklch(0.83 0.185 88)` for focus, links, and the one primary action button, and state colors live `#f5c400`, fault `#ff4558`, and dead metal `#5f6a7b`
```

**E77. Gated Edit 14e. existing test. `midnight-code-hunt/src/ui/SpanishTerms.test.tsx`, line 693.**

Old:

```
  it("uses only the muted token, which the existing contrast test covers on night and surface", () => {
```

New:

```
  it("uses only the muted token, which the existing contrast test covers on night, panel, and plate", () => {
```

**E78. Gated Edit 14e. existing test. `midnight-code-hunt/src/ui/SpanishTerms.test.tsx`, line 696.**

Old:

```
    for (const bg of ["night", "surface"]) {
```

New:

```
    for (const bg of ["night", "panel", "plate"]) {
```

**E79. Gated Edit 14e. existing test. `midnight-code-hunt/test/content/contrast.test.ts`, line 11.**

Old:

```
  return m[1].trim();
```

New:

```
  const value = m[1].trim();
  const ref = /^var\(--color-([a-z-]+)\)$/.exec(value);
  return ref ? token(ref[1]) : value;
```

**E80. Gated Edit 14e. existing test. `midnight-code-hunt/test/content/contrast.test.ts`, line 14.**

Old:

```
const backgrounds = ["night", "surface"];
```

New:

```
const backgrounds = ["night", "panel", "plate"];
```

**E81. Gated Edit 14e. existing test. `midnight-code-hunt/test/content/contrast.test.ts`, line 15.**

Old:

```
const textTokens = ["ink", "muted", "danger", "ok", "primary"];
```

New:

```
const textTokens = ["ink", "muted", "danger", "primary", "live", "fault", "dead-text"];
```

**E82. Gated Edit 15a. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 444.**

Old:

```
1. THE Guided_Screen SHALL show the drill `question`, the Method_Selector, and the Guided step flow.
```

New:

```
1. THE Guided_Screen SHALL show the drill `question`, the Method_Selector, the Guided step flow, and the rung of the trail-rung spec.
```

**E83. Gated Edit 15b. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 447.**

Old:

```
Only the newest pick has a verdict on screen.
```

New:

```
Only the newest pick has a Guided_Verdict line on screen. Every accepted pick also shows its Contact as "Closed" on the rung.
```

**E84. Gated Edit 16a. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 496.**

Old:

```
7. THE Guided_End_Screen SHALL show no elapsed time, no overall "Correct" or "Incorrect" result, no score, no new-best message, no fork sentence, and no moved-article message (the only reasons shown are the Why_Sentences of criterion 3), and SHALL NOT state or imply that the user will pass any exam or reach any outcome.
```

New:

```
7. THE Guided_End_Screen SHALL show no elapsed time, no overall "Correct" or "Incorrect" result, no banner, no score, no new-best message, no fork sentence, and no moved-article message (the only reasons shown are the Why_Sentences of criterion 3), and SHALL NOT state or imply that the user will pass any exam or reach any outcome. The rung shows the finished path as Closed with the Light lit and the Meter reading "120 V" with "Energized".
```

**E85. Gated Edit 16b. existing test. `midnight-code-hunt/src/ui/GuidedEndScreen.test.tsx`, line 247.**

Old:

```
    expect(screen.queryByText(FIXED.overallCorrect)).toBeNull();
```

New:

```
    expect(screen.queryByText(/^Correct\./)).toBeNull();
```

**E86. Gated Edit 16b. existing test. `midnight-code-hunt/src/ui/GuidedEndScreen.test.tsx`, line 248.**

Old:

```
    expect(screen.queryByText(FIXED.overallIncorrect)).toBeNull();
```

New:

```
    expect(screen.queryByText(/^Incorrect\./)).toBeNull();
```

**E87. Gated Edit 17a. older document. `.kiro/specs/spanish-book-terms/requirements.md`, line 95.**

Old:

```
A trail step is a pick shown in a path or in a result row, including the Keyword row and each Index click.
```

New:

```
A trail step is a pick shown in a path, in a result row, or on a rung Contact, including the Keyword row and each Index click.
```

**E88. Gated Edit 17b. existing test. `midnight-code-hunt/src/ui/SpanishTerms.test.tsx`, line 253.**

Old:

```
    expect(wordingEls()).toHaveLength(TERMS.length);
```

New:

```
    expect(wordingEls()).toHaveLength(TERMS.length * 2);
```

**E89. Gated Edit 17b. existing test. `midnight-code-hunt/src/ui/SpanishTerms.test.tsx`, line 274.**

Old:

```
    expect(wordingEls()).toHaveLength(TERMS.length);
```

New:

```
    expect(wordingEls()).toHaveLength(TERMS.length * 2);
```

**E90. Gated Edit 17b. existing test. `midnight-code-hunt/src/ui/SpanishTerms.test.tsx`, line 679.**

Old:

```
    expect(els).toHaveLength(TERMS.length);
```

New:

```
    expect(els).toHaveLength(TERMS.length * 2);
```

**E91. Gated Edit 17b. existing test. `midnight-code-hunt/src/ui/SpanishTerms.test.tsx`, line 687.**

Old:

```
      expect(wording.parentElement!.parentElement!.tagName).toBe("BUTTON");
```

New:

```
      expect(["BUTTON", "LI"]).toContain(wording.parentElement!.parentElement!.tagName);
```

**E92. Gated Edit 18. older document. `.kiro/specs/midnight-code-hunt/requirements.md`, line 454.**

Old:

```
and SHALL start no timer or interval.
```

New:

```
and SHALL start no timer or interval, except the Sweep_Driver of the trail-rung spec on the Guided_End_Screen.
```



**E93. Gated Edit 19. existing test. `midnight-code-hunt/src/ui/SpanishTerms.shipped.test.tsx`, line 37.**

Old:

```
  "ol > li > span:nth-child(2)", // result row and Guided end row
```

New:

```
  "ol > li > span:nth-child(2):not(.tr-badge)", // result row, Guided end row, and rung pick; a state badge is not a pick host
```

### 9.3 Where this list differs from the Gated Edit text, and why

Each difference is a refinement, and each is listed again under Reconciliations.

- Gated Edit 11 (e) names lines 439, 448, and 724 of `SpanishTerms.test.tsx`. Line 448 needs no change: at that line the checkbox already has focus, so the next Tab still lands on the first drill's Guided button. Only 439 and 724 get the extra Tab.
- Gated Edit 12 (c) is applied to the Guided end screen only. On the Timed result screen the rung is the only list, so its rows are found by the existing selector `ol > li > span:nth-child(2)`.
- Gated Edit 17 (b) lists the Guided end count. Because Gated Edit 12 (c) keeps the Guided end hosts to the path list, the count at line 279 stays `TERMS.length`, and no edit is made there. Gated Edit 17 (c) said the existing `HOSTS` selector in `SpanishTerms.shipped.test.tsx` already matched the rung's pick spans. That note was wrong: on the Guided drill screen the contact that awaits a pick holds no pick span, so its state badge becomes the second span, and the selector read the badge as a pick. Gated Edit 19 (Conflict 19 of `requirements.md`, edit E93) corrects the selector. It was written and approved during the build, at task 22.
- The founder confirmed on November 21, 2026 that Gated Edit 12 (c) wins over Gated Edit 17 (b) for the Guided end screen. The count of 17 (b) for that screen is dropped from the edit list, and `requirements.md` says so in Conflict 17.
- Gated Edit 12 (b): the helpers of `ResultScreen.test.tsx` line 48, `DrillScreen.twoTrails.test.tsx` line 81, and `accessibility.test.tsx` lines 280 and 289 stay, because the rung is then the only list and the row line is its last list item. This depends on the design placing the row line in the rung's list as the `trailing` item (section 2).
- The Spanish property test `SpanishTerms.property.test.tsx` lines 131 and 486 need no edit: its harness renders the result screen alone, so the rung is the only list.

## 10. Build order by tier

`npm run verify` at the repository root must pass at the end of each tier. Each step ends with its own tests passing. Test edits land in the same step as the source change that makes them necessary.

### Tier 1: the rung model, the shared view, the Timed result, sound, motion, layout, access, look, and the Spanish layout

1. **Install, once.** After the founder's Gated Edit 8 approval is on record, run one `npm install` that adds `@sentinel/trail-rung`, `@fontsource/barlow-condensed` 5.3.0, and `@fontsource/ibm-plex-mono` 5.3.0, and updates `package-lock.json`. IF either font package cannot be installed, stop and report; do not load fonts from another host.
2. **The package.** Create `packages/trail-rung` (types, `sweep.ts`, `useRungSweep.ts`, `RungView.tsx`, `rung.css`, `check-boundary.mjs`) and its tests TR-P1, TR-P2, TR-D1 to TR-D7. The package's own `verify` passes.
3. **Wiring and tokens.** Add the alias, `paths`, and dependency entries to `midnight-code-hunt`. Change `theme.css` and `index.css`, import the fonts in `main.tsx`, add `THIRD_PARTY_LICENSES` (copied word for word from the `LICENSE` file of each installed font package, section 1), add `scripts/check-fonts.mjs`, its test, and the `check:fonts` step of `verify`. Replace the removed tokens in the components (`bg-surface`, `text-ok`, `text-danger`, heading and title colors, the primary buttons, the footer border, the selected borders). Delete the moon, bat, and cobweb files and their imports. Land the contrast edits of Gated Edit 14 with MU-D8, MU-D9, MU-D11, and MU-D16.
4. **Copy.** Change `strings.ts` (Gated Edits 2 (c), 2 (d), 3 (b), and the new `FIXED` entries). Add MU-D7.
5. **The model.** Add `src/logic/rung.ts` with ML-P1 to ML-P9, ML-D1 to ML-D3.
6. **Sound.** Add `soundCues.ts`, `SoundProvider`, `SoundSwitch`, and the header change in `Shell.tsx`; mount `SoundProvider` in `App.tsx`. Land the Tab edits of Gated Edit 11 with MU-D3 and MU-D20.
7. **The Timed result.** Add `RungPanel`, `useReducedMotion`, `stepLabels.ts`; rewrite the result screen; pass `context` from `DrillScreen`. Land the verdict-word edits of Gated Edit 2 (e) and Gated Edit 13 (a) with MU-D1, MU-D2, MU-D12, MU-D13, MU-D17, MU-D19.
8. **The Spanish layout.** Change `TermText` classes. Land Gated Edit 9 (e) with MU-D6.
9. **The documents.** Make the approved document edits that describe Tier 1 behavior: Gated Edits 1, 2 (a, b), 3 (a), 4, 5, 6 (a), 8, 9 (a, b, d), 10, 11 (a), and 14 (a, b).
10. **Check.** `npm run verify` at the root passes. BP-1 and BP-2 are recorded in the build report, with the size that the six font files add to `dist`. The Guided drill screen and the Guided end screen still show no rung.

### Tier 2: the rung on the Guided end screen

Gated Edit 18 is approved as worded (November 21, 2026), so this tier is not blocked. Its edit (E92) is a document edit made in this tier.

1. Add `pathContacts` to `rung.ts`, and render `RungPanel` in `GuidedEndScreen.tsx` right under the heading and intro line, above the path list, in mode `"end"`.
2. Add MU-D4 and MU-D21, and the end-screen half of MU-D14.
3. Land the edits that this change makes necessary: Gated Edit 12 (a) and (c), Gated Edit 13 (b), Gated Edit 16 (b).
4. Make the document edits for Tier 2: Gated Edits 16 (a) and 18.
5. `npm run verify` at the root passes.

### Tier 3: the rung on the drill screens

1. Add `pendingContacts` to `rung.ts`. Render `RungPanel` in mode `"pending"` on `DrillScreen` (Timed) and `GuidedScreen`. In `GuidedScreen`, play the relay click for a right pick and the drop for a wrong pick from the existing feedback effect. Add no timer there.
2. Add MU-D5, MU-D5b, MU-D14, MU-D15.
3. Land Gated Edit 17 (b), which is the four lines of `SpanishTerms.test.tsx` that count wording on a drill screen.
4. Make the document edits for Tier 3: Gated Edits 15 and 17 (a).
5. `npm run verify` at the root passes.

## Reconciliations

The founder answered all four on November 21, 2026.

1. **Gated Edit 12 (c) and Gated Edit 17 (b) disagree about the Guided end screen.** 12 (c) excludes the rung from the Guided end hosts (so the count stays five), and 17 (b) says the count there becomes `TERMS.length * 2`. Both cannot hold. I applied 12 (c) and left line 279 and line 223 alone. **Founder answer: accepted.** Gated Edit 12 (c) applies, and the Guided end count of 17 (b) is dropped.
2. **Gated Edit 11 (e) line 448** is not edited (section 9.3). **Founder answer: accepted.**
3. **Gated Edit 2 (d) and the Meter.** Changing `FIXED.overallCorrect` to "Energized" leaves the existing `getByText(FIXED.overallCorrect)` assertions unchanged only if one element has exactly that text. The Meter's state word sits in the same element as its reading. The first version of this note said the own text of a lit Meter was "0 V Energized". That was a typo. **Founder answer: accepted, with the typo fixed.** The own text is "120 V Energized" (the reading, a `<br>`, and the word, joined by a space text node) once the Sweep ends, and "0 V" alone before the last tick. "0 V Energized" is not a state (section 5).
4. **Gated Edit 14 and `danger`.** `danger` is written as `var(--color-fault)`, so the value is defined once. The `token` helper in `contrast.test.ts` follows one `var(...)`, which is an added line in Gated Edit 14 (e). **Founder answer: accepted.**

## Blocked

Nothing in this design was blocked by a rule, and nothing was worked around. One limit remains:

1. **Nothing could be run.** The repository has no `node_modules`, and this design may not install packages. So I could not run `tsc`, `vitest`, `vite build`, or `npm run verify`, and I could not measure the size of the current bundle or the new total. The numbers in this document come from the contrast helper run directly, from the registry tarballs, and from reading the code. The tests in section 8 are planned, not run.

The two earlier items are closed. Gated Edit 18 is approved as worded, so Tier 2 is not blocked. The Vercel build root is not a blocker: the live apps already build while importing `../packages/skeleton-core/src`, and the founder checks the deployed preview after the build.

## Founder answers to the new questions

Edward Baxter, November 21, 2026. Each answer is applied in this file and recorded in `requirements.md`.

1. **Gated Edit 12 (c) against 17 (b).** Same as Reconciliation 1: 12 (c) applies and the 17 (b) count for the Guided end screen is dropped.
2. **`THIRD_PARTY_LICENSES` and the OFL.** The file holds each font's copyright notice and the full license text, copied word for word from the `LICENSE` file inside each installed font package. Nothing is written from memory. Addresses inside the notice or the license stay. The "no address" check on this one file is removed. Every font check on `dist` stays, and nothing in `src` or `dist` loads from another host.
3. **`danger`.** Keep it as an alias of the fault value.
4. **Numbers in lines that also hold a label.** Acceptable.
5. **Selected options and the selected Method** use `ink`.
6. **The Light and Meter text wait for the last tick.** Acceptable. With Reduced_Motion on, the final Light and Meter text show at once with no wait.
7. **"Right pick: {text}." with Spanish on.** The period goes inside the English line, before the pill (Requirement 8 criterion 10).
8. **Weights and the `.woff` copies.** Accepted. The build report states the added size of `dist`.
9. **Vercel build root.** Not a blocker. The founder checks the deployed preview after the build.

No new question comes out of these answers.

## Appendix A: the check script

Run as `python3 check_map.py <repository-root>`. It is not part of the repository.

```python
# Two-way check of the test map in design.md against the criteria in requirements.md.
# Usage: python3 check_map.py <repo-root>
import re, sys
root = sys.argv[1].rstrip('/') + '/'
req = open(root + '.kiro/specs/trail-rung/requirements.md', encoding='utf-8').read()
des = open(root + '.kiro/specs/trail-rung/design.md', encoding='utf-8').read()
criteria, cur = set(), None
for line in req.split('\n'):
    m = re.match(r'### Requirement (\d+):', line)
    if m: cur = int(m.group(1)); continue
    if line.startswith('## ') and not line.startswith(('## Tier', '## Tests')): cur = None
    m = re.match(r'(\d+)\. ', line)
    if cur is not None and m: criteria.add(f'R{cur}.{m.group(1)}')
tests = {}
for line in des.split('\n'):
    cells = [c.strip() for c in re.split(r'(?<!\\)\|', line.strip().strip('|'))]
    if len(cells) == 5 and re.match(r'^(TR|ML|MU|BP)-[PD]?\d+b?$', cells[0]):
        tests[cells[0]] = set(re.findall(r'R\d+\.\d+', cells[4]))
covered = set().union(*tests.values()) if tests else set()
missing = sorted(criteria - covered, key=lambda s: tuple(map(int, s[1:].split('.'))))
unknown = sorted({(t, c) for t, cs in tests.items() for c in cs if c not in criteria})
orphans = sorted(t for t, cs in tests.items() if not (cs & criteria))
print(f'criteria in requirements.md: {len(criteria)}')
print(f'tests in the design table:   {len(tests)}')
print(f'criteria with no test:       {len(missing)} {missing}')
print(f'tests with no criterion:     {len(orphans)} {orphans}')
print(f'unknown criterion refs:      {len(unknown)} {unknown}')
print('RESULT:', 'OK both ways' if not (missing or orphans or unknown) else 'FAILED')
```
