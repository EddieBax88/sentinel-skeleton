# Design Document

## Overview

This design builds `requirements.md` of the book-map spec at commit `1caa07d297b9cc6a7e5082d7ac83e7cca6e06800` (the commit that records the founder decisions of November 24, 2026). It adds one shared workspace package, `packages/book-map` (`@sentinel/book-map`), that draws a flat picture of one closed book with a line of markers; it places that picture as one strip directly below the rung on the Guided screen of Midnight Code Hunt and in the rung band of the Live calculator of Dead Circuit Check; it computes every marker in the host from the same frame the rung draws; it changes the first screens; it makes the meter reading fit on one line with one change inside the `.tr-meter` rules of `packages/trail-rung/src/rung.css` (Gated Edit 4); and it adds one page icon file to each app. It carries out no Gated Edit now: section 10 lists every edit for the build.

**Writing note.** This file is plain 7-bit ASCII. Where an existing line holds a character outside ASCII (the box-drawing tree of `.kiro/steering/structure.md`), the listing shows it as `<U+XXXX>`. The pieces of the picture are called markers everywhere.

**How the facts below were made.** Every listing in sections 6, 7, 10, and 11 and the arithmetic of sections 4, 5, and 7 come from scripts that I ran; each listing names its script and the commit it read. Apart from its two commits (the requirements and this file), the repository folder was only read. All installs and experiments ran in a copy of the repository outside the repository folder (`/projects/sandbox/.scratch-bm/repo`, copied from commit `c6fe93e`, which differs from `1caa07d` only in `.kiro/specs/book-map/requirements.md`). Font metrics were read from the shipped `@fontsource` files with `opentype.js` 1.3.4, installed in a separate tools folder outside the repository. No real browser was run for this design: every pixel number below is arithmetic from the stylesheets, the fixed line heights, and the font files, and is named as such. The build measures them in a real browser and records them in the build report (answer 7).

**Facts the design rests on (each read in the file named).**

- `midnight-code-hunt/src/ui/RungPanel.tsx` builds `steps` and `input`, calls `useRungSweep(mode === "pending" ? null : input, ...)`, and sets `const frame = mode === "pending" ? staticFrame(input, false) : swept;`. The Guided screen (`GuidedScreen.tsx`, `ActiveGuided`) renders `<RungPanel contacts={pendingContacts(view.flow, "guided", ...)} lit={false} mode="pending" />`, so the Guided rung always draws `staticFrame(input, false)`: `drawn` equals the contact states, and nothing ticks.
- `dead-circuit-check/src/ui/RungPanel.tsx` has `DrawnRung({ model, frame })`, `SweptRung({ model })` (which calls `useRungSweep(model.sweepInput, { ticker, reducedMotion })`), and `RungPanel({ model, sweepId })`, which draws `staticFrame(model.sweepInput, true)` when `sweepId` is null. `TrailPanel.tsx` renders `<RungBand><RungPanel model={buildRungModel({ kind: calc.kind, rows, result: calc.result })} sweepId={calc.sweepId} /></RungBand>`.
- `packages/trail-rung/src/RungView.tsx` draws contact i as `frame.drawn[i] ?? step.state` and puts `data-steps={steps.length}` on `.tr-rung`. `rung.css` holds two media blocks, `62rem` for `data-steps` 0 to 4 and `73rem` for 5, with `width: min(78rem, calc(100vw - 2rem))` and `margin-inline: calc((100% - min(78rem, 100vw - 2rem)) / 2)`.
- `midnight-code-hunt/src/logic/rung.ts` `pendingContacts(flow, mode, labelOf, textOf)` gives one contact for each click: in Guided, Closed for an accepted pick and Open, with no `pickText`, for the click that awaits a pick. The `pickText` is `textOf(click)`, which `GuidedScreen.tsx` sets to `click.options.find((o) => o.selected)?.text`: the option text of the step engine, English, before `TermText` adds any Spanish at render time in `RungPanel`.
- `dead-circuit-check/src/logic/rungModel.ts` `RungContact` has `key` ("t0", "t1", ... for trail rows; "c0", "c1" for checks), `kind` ("trail" or "check"), `label`, `pick`, and `state`. `buildRungModel` puts the trail contacts first, then the checks.

## Founder decisions this design follows

The decisions are recorded in `requirements.md` (D1 to D11 with their "Amended Nov 24, 2026:" lines, "Founder Decisions of November 24, 2026, on the requirements", the Conflicts, and the 14 answers). The ones that shape the structure:

- English only on a marker (answer 1). The marker value is the plain `pickText` string, never the `TermText` node.
- The host passes in the label and the sentence and the package draws them (answer 5), on one compact top row (N1).
- The strip sits below the rung, in both apps (answer 14).
- The 96 CSS pixel ceiling is checked at 1280 wide; the width rule at 1104, 1180, and 1280 (answer 4).
- The meter fix is inside the `.tr-meter` rules of `rung.css` only, never under 1rem, the largest size that fits every shipped reading, and the letter spacing of the first line may change (Gated Edit 4, answer 6).
- The page icon is one SVG file in each app's `public` folder, the same mark in both apps, in each app's colors, bold at 16 by 16 (Gated Edit 6, answer 13, N2).
- Committed tests check contracts and add no test dependency; every pixel number is a build-report measurement (answer 7).
- One `npm install` in the first build task, then `npm ci` (answer 12).
- The founder's answers to this design (N3 in `requirements.md`, November 24, 2026): the marker values are 0.875rem; one meter rule, 1rem with a first-line letter spacing of 0 in both apps and both layouts; the two spare tightenings of section 5.3 only after a real-browser measurement over 800 CSS pixels. The founder-side notes M1 to M4 are applied in sections 7.2, 10.4, 13, and Appendix B. The rules for `tasks.md` are N4.
- The founder's decisions after the build (N5 in `requirements.md`, November 26, 2026): a marker value that has no whitespace character, or that is 10 characters long or shorter, is never broken across lines (sections 1.3, 1.4, and 4.1); the column rung that box fill and the motor draw with Table of Contents Lookup at 1280 by 800 is accepted as measured, and the 800 CSS pixel number applies to the three cases of instrument-panel Requirement 6 criterion 11.

## 1. The package `packages/book-map`

### 1.1 Files

```
packages/book-map/                  new workspace package, @sentinel/book-map 0.1.0
  package.json                      a copy of packages/trail-rung/package.json with "name": "@sentinel/book-map"
  tsconfig.json                     a copy of packages/trail-rung/tsconfig.json
  vitest.config.ts                  a copy of packages/trail-rung/vitest.config.ts (jsdom, test/setup.ts)
  test/setup.ts                     a copy of packages/trail-rung/test/setup.ts (jest-dom, cleanup)
  scripts/check-boundary.mjs        the rung package scan plus seven rules (section 1.5)
  scripts/check-boundary.test.ts    one planted case for each rule (guard BM-G5)
  scripts/packageFacts.test.ts      package.json facts (test BM-D2)
  src/index.ts                      the public surface
  src/types.ts                      BookMarker, BookMapProps
  src/BookMap.tsx                   the view and its inline SVG ribbons
  src/book-map.css                  the strip styles, --rung-* tokens only
  src/css.d.ts                      a copy of packages/trail-rung/src/css.d.ts (declare module "*.css")
  src/BookMap.test.tsx              tests BM-D1, BM-D3, BM-D4
  src/BookMap.property.test.tsx     test BM-P5
```

### 1.2 `package.json`

The same as `packages/trail-rung/package.json` except the name:

```json
{
  "name": "@sentinel/book-map",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "exports": { ".": "./src/index.ts" },
  "peerDependencies": { "react": "19.3.1" },
  "scripts": {
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "check:boundary": "node scripts/check-boundary.mjs",
    "test": "vitest --run",
    "verify": "npm run typecheck && npm run check:boundary && npm run test"
  },
  "devDependencies": {
    "@testing-library/dom": "10.4.2", "@testing-library/jest-dom": "6.9.1", "@testing-library/react": "16.3.3",
    "@testing-library/user-event": "14.6.9", "@types/node": "20.19.43", "@types/react": "19.3.0",
    "@types/react-dom": "19.3.0", "fast-check": "4.10.2", "jsdom": "27.4.0", "react": "19.3.1",
    "react-dom": "19.3.1", "typescript": "5.9.3", "vitest": "3.2.7"
  }
}
```

No `dependencies` field. Every dev package and version is one the rung package already pins, so no new third-party package enters `package-lock.json` and `THIRD_PARTY_LICENSES` does not change.

### 1.3 Exports and the exact interface of the view

`src/index.ts`:

```ts
import "./book-map.css";

export { BookMap } from "./BookMap";
export type { BookMapProps, BookMarker } from "./types";
```

`src/types.ts`:

```ts
/** One marker of the picture. Every word comes from the host. */
export interface BookMarker {
  /** Stable key for the list of markers. */
  readonly key: string;
  /** Text of the marker label, from the host. */
  readonly label: string;
  /** Plain text shown under the label, from the host. Absent when there is none yet. */
  readonly value?: string;
  /** True when the marker is lit. */
  readonly lit: boolean;
}

export interface BookMapProps {
  /** The label of the picture, from the host. */
  readonly label: string;
  /** The one sentence shown beside the label, from the host. */
  readonly note: string;
  /** The markers, in the order the host gives them. */
  readonly markers: readonly BookMarker[];
}
```

`src/BookMap.tsx` exports one function, `BookMap(props: BookMapProps): ReactElement`. It uses no hook (no `useState`, `useRef`, `useEffect`, `useMemo`), so it holds no state: the output is a function of the three props. It renders the DOM of section 4.1. The value is `string`, not a React node, so a host cannot pass the Spanish `TermText` node by mistake (answer 1). The exported names are `BookMap`, `BookMapProps`, and `BookMarker`; none holds a forbidden word of the boundary scan.

**Values kept whole (N5, Decision 1).** `BookMap.tsx` also holds one function of its own module, `keepsWhole(value: string): boolean`, which `index.ts` does not export. It is true when the value has no whitespace character, or when the value is 10 characters long or shorter; it is false only for a value of 11 characters or more that has whitespace. A character is one Unicode code point (`[...value].length`), and a whitespace character is one that the JavaScript pattern `/\s/u` matches. The function reads the value string only: the package holds no list of values and no section number, drill name, Calculator name, or app name. A value it keeps whole is drawn as `<span class="bm-marker-value" data-whole="true">`; any other value is drawn with no `data-whole` attribute; a marker with no value has no value span, as before. `index.ts`, `types.ts`, and the props do not change.

### 1.4 `src/book-map.css`

Plain CSS, class prefix `bm-`, every color and font a `var(--rung-*)` with no fallback, and only names that `rung.css` already reads (Gated Edit 5). Every size value is one that `rung.css` already uses or a Tailwind scale value the apps already use (`0.875rem` with `1.25rem` is Tailwind `text-sm`, `0.75rem` with `1rem` is `text-xs`, `48rem` is the Tailwind `md` breakpoint), so the design adds no new size value under `.kiro/steering/design-tokens.md`.

```css
.bm-strip { box-sizing: border-box; min-width: 0; color: var(--rung-ink); font-family: var(--rung-font-label); font-weight: 600; }
.bm-head { display: flex; flex-wrap: wrap; align-items: baseline; column-gap: 0.75rem; margin: 0;
           font-size: 0.875rem; line-height: 1.25rem; overflow-wrap: break-word; }
.bm-label { letter-spacing: 0.05em; text-transform: uppercase; color: var(--rung-muted); }
.bm-note { color: var(--rung-ink); }
.bm-book { display: flex; flex-wrap: wrap; gap: 0.5rem; box-sizing: border-box; margin-top: 0.25rem; padding: 0.125rem 0.5rem;
           border: 3px solid var(--rung-dead); border-left-width: 6px; background: var(--rung-plate); }
.bm-marker { display: flex; flex: 1 1 auto; gap: 0.375rem; align-items: flex-start; }
.bm-ribbon { flex: 0 0 auto; width: 0.75rem; height: 1.5rem; fill: none; stroke: var(--rung-dead); stroke-width: 1.5; }
.bm-ribbon[data-lit="true"] { fill: var(--rung-live); stroke: var(--rung-live); stroke-width: 3; }
.bm-text { display: flex; flex-direction: column; min-height: calc(1rem + 2 * 1.25rem); overflow-wrap: break-word; }
.bm-marker-label { font-size: 0.75rem; line-height: 1rem; letter-spacing: 0.05em; text-transform: uppercase; color: var(--rung-muted); }
.bm-marker[data-lit="true"] .bm-marker-label { color: var(--rung-live); font-weight: 700; }
.bm-marker-value { font-size: 0.875rem; line-height: 1.25rem; color: var(--rung-ink); }
.bm-marker-value[data-whole="true"] { white-space: nowrap; }
@media (min-width: 48rem) { .bm-book { flex-wrap: nowrap; } }
```

Why each choice:

- `flex: 1 1 auto` gives each marker its text width as its basis and shrinks the markers in proportion to it, so a long value gets more room than a short one. The `min-width` of a flex item stays `auto` (its longest word, or the whole width of a value kept whole), so no word breaks in the middle and the row overflows nowhere (section 4.3 shows the arithmetic). From `48rem` the markers stay on one line; below it they wrap onto further lines, which is the narrow-screen stacking of D8.
- `.bm-marker-value[data-whole="true"] { white-space: nowrap; }` keeps a value that the view marks (section 1.3) on one line: the browser uses no break opportunity inside it, so such a value is never split at a punctuation mark or at a space (N5). The rule sits before the media block, which stays the last thing in the file with its one rule. A value without the mark keeps `white-space: normal` and may still wrap, onto at most two lines at 1280 (section 4.3). Keeping every value on one line was tried on the founder side and ran the markers of one drill 56 CSS pixels past the book (N5), so no rule keeps an unmarked value on one line.
- `.bm-text` reserves the label line and two value lines, so the strip has one fixed height from 48rem up (90 CSS pixels, section 4.3) and does not jump when a marker gains its value.
- Font weight 600 and 700: the apps bundle Barlow Condensed 600 and 700 only (`src/main.tsx` of each app), so the strip never asks for a face that is not in `dist`.
- No `@keyframes`, `animation`, `transition`, `perspective`, 3D transform, shadow, or filter (Requirement 1 criteria 10 and 13).
- No word of a level name in the stylesheet or the view (for example no `flex-direction: row`, which is the default and is not written; SVG parts are named `data-piece`).

### 1.5 The boundary check, built like the rung package's

`scripts/check-boundary.mjs` is `packages/trail-rung/scripts/check-boundary.mjs` with its header comment changed and one list added. It keeps every rule of the rung scan unchanged and in the same form: `COLOR_HEX`, `COLOR_FUNC`, `TOKEN_FALLBACK`, `FONT_NAME`, the `font-family` rule (only a single `var(--rung-*)`), `NETWORK`, `STORAGE`, the import rule (only `react`, `react/*`, and relative files inside the package; `@sentinel/trail-rung`, `@sentinel/skeleton-core`, and either app are imports and fail), and the exported-name rule with `FORBIDDEN_WORDS = chapter, article, drill, nec, midnight, spanish` and "dead circuit". It adds `EXTRA_RULES`, each tested on the text of every non-test source file, comments included:

| Rule | Pattern (source) | Requirement |
|---|---|---|
| `3d effect` | `perspective`, `rotateX/Y/Z(`, `rotate3d(`, `translateZ(`, `translate3d(`, `scale3d(`, `matrix3d(`, `preserve-3d`, `box-shadow`, `text-shadow`, `drop-shadow`, `filter:`, `backdrop-filter` | R1.10 |
| `motion` | `@keyframes`, `animation`, `transition`, `requestAnimationFrame`, `setInterval`, `setTimeout` | R1.13, R2.5 |
| `image` | `<img`, `<image`, `url(`, `data:`, an image file extension, `@font-face` | R1.9 |
| `outside address` | `//` followed by a letter or digit, with or without `http:` or `https:` | R1.9 |
| `rung selector` | `.tr-` followed by a letter | R1.16 |
| `width read` | `innerWidth`, `outerWidth`, `ResizeObserver`, `clientWidth`, `offsetWidth`, `getBoundingClientRect`, `matchMedia` | R1.15 |
| `role or focus` | `role=`, `aria-live`, `aria-atomic`, `tabIndex`, `tabindex` | R1.14 |

`readPackageFacts` and `scanPackage(packageDir)` keep their signatures, so the test feeds a temporary folder (the Planted_Case) and expects the rule. In the outside copy the real package printed `check-boundary: ok` and the 18 planted cases of `scripts/check-boundary.test.ts` each failed with the rule named.

The vocabulary rule of Requirement 1 criterion 6 (level, Method, calculator, and app names, forbidden words, code-book numbers) needs the apps' own sources, which the package must not import, so it runs in each app as guard G-A (MU-G1 and DU-G1, section 11.3), reading `packages/book-map/src` as text.

## 2. How each app resolves `@sentinel/book-map`, and the order of `npm run verify`

The apps reach the rung package through an alias, a `paths` entry, and a dependency line. The new package uses the same three entries, beside them.

| File | Change (build task, Gated Edit 9 (c)) |
|---|---|
| `midnight-code-hunt/vite.config.ts`, `dead-circuit-check/vite.config.ts` | `resolve.alias["@sentinel/book-map"] = fileURLToPath(new URL("../packages/book-map/src/index.ts", import.meta.url))`, after the `@sentinel/trail-rung` entry. Dead Circuit Check keeps `dedupe: ["react", "react-dom"]`. |
| `midnight-code-hunt/tsconfig.json`, `dead-circuit-check/tsconfig.json` | `paths["@sentinel/book-map"] = ["../packages/book-map/src/index.ts"]`. |
| `midnight-code-hunt/package.json`, `dead-circuit-check/package.json` | `"@sentinel/book-map": "0.1.0"` in `dependencies`. |
| root `package.json` | none: the `packages/*` glob holds the new folder. |
| root `package-lock.json` | changed once, by the one `npm install` of Tier 1 (answer 12). In the outside copy that install added the workspace link `node_modules/@sentinel/book-map -> ../../packages/book-map` and, as the trail-rung build report records for npm 11, dropped `libc` lines of optional native packages (26 lines added, 63 removed). The build checks the lock diff and keeps only the new workspace entries; if npm insists on the `libc` removal, the build records it in the build report. |
| `src/alias.book-map.smoke.test.ts` in each app | new: imports `BookMap` from `@sentinel/book-map` and checks it is a function. |

How each step resolves it:

- **dev** (`vite`): the alias sends the import to `packages/book-map/src/index.ts`, which imports `./book-map.css`; Vite handles it as a stylesheet.
- **typecheck** (`tsc -p tsconfig.json --noEmit` in each app): `paths` resolves to the same source, compiled with the app's options. `*.css` modules are typed by `vite/client`, which each app lists in `types`. The package's own `typecheck` uses its `src/css.d.ts`.
- **test** (`vitest --run`): each app's `vite.config.ts` is its test config, so the alias applies, and Vitest treats the CSS import as an empty module. The package's tests run under its own `vitest.config.ts`.
- **build** (`vite build`): Rollup follows the alias and bundles `BookMap.tsx` and `book-map.css`. In the outside copy, each `dist/assets/index-*.css` held the `.bm-strip` rule once, and each `dist` held `icon.svg` copied from `public/`.
- **Vercel**: the same `vite build`, with the alias path `../packages/book-map/src/index.ts`, exactly as the Core and the rung package are reached today. The Vercel project settings are outside the repository. Vercel deploys no preview for a commit authored by Kiro Agent (N3, M3), so no task waits for a preview: the founder side checks the built `dist` of both apps in a real browser. `public/icon.svg` is served from the app root like any Vite public file.

**Order of the root `npm run verify`.** The root script is `npm run verify --workspaces --if-present`; npm runs the workspaces in the order of the root `workspaces` list with `packages/*` expanded alphabetically. Printed from the run of section 10.3 in the outside copy (the `> <name> verify` lines of the log, in order):

```
@sentinel/book-map         verify: typecheck, check:boundary, test
@sentinel/checked-facts-mcp verify: typecheck, test, check:source, check:bundle
@sentinel/skeleton-core    verify: typecheck, test, build, build:test-utils, check:boundary
@sentinel/trail-rung       verify: typecheck, check:boundary, test
midnight-code-hunt         verify: typecheck, check:static, test, build, check:bundle, check:fonts
dead-circuit-check         verify: typecheck, check:static, test, build, check:bundle, check:fonts
```

The build's checkpoints do not run this root script: under N4 rule 7 they run `npm run verify -w <name>` for each workspace as its own command, in this same order, each under `timeout -k 10 1800` (section 13). `book-map` runs first. Nothing depends on the order: the apps import the package source through the alias, not a build output. The first failing workspace stops the run.

## 3. The Marker_Model_Function in each app, and the host wiring

### 3.1 Midnight Code Hunt: `src/logic/bookMarkers.ts` (new)

```ts
import type { BookMarker } from "@sentinel/book-map";
import type { SweepFrame } from "@sentinel/trail-rung";
import type { RungContact } from "./rung";

export function bookMarkers(
  contacts: readonly RungContact[],
  frame: Pick<SweepFrame, "drawn">,
): readonly BookMarker[];
```

Body (the whole algorithm): for each contact `c` at index `i`, in order, `drawn = frame.drawn[i] ?? c.state`; the marker is `{ key: "c" + c.position, label: c.stepLabel, lit: drawn === "closed" }`, plus `value: c.pickText` when `c.pickText` is defined. Every Midnight Code Hunt contact is a lookup contact, so no contact is skipped. The key is the one `RungPanel.tsx` already gives the step (`key: \`c${c.position}\``).

### 3.2 Dead Circuit Check: `src/logic/bookMarkers.ts` (new)

```ts
import type { BookMarker } from "@sentinel/book-map";
import type { SweepFrame } from "@sentinel/trail-rung";
import type { RungContact } from "./rungModel";

export function bookMarkers(
  contacts: readonly RungContact[],
  frame: Pick<SweepFrame, "drawn">,
): readonly BookMarker[];
```

Body: for each contact `c` at index `i` of the whole list (trail contacts and checks together, the order `RungView` draws), skip `c` when `c.kind !== "trail"`; otherwise push `{ key: c.key, label: c.label, value: c.pick, lit: (frame.drawn[i] ?? c.state) === "closed" }`. A check contact never gives a marker, in any state (D3). The index `i` is the index in the whole list, so the lit flag reads the same `drawn` entry the rung draws for that contact.

Both functions import only types, read no clock, store, DOM, or random source, change no input, and hold no on-screen word. Guard G-G (MU-G4, DU-G4) checks this for `bookMarkers.ts` the way `modelPurity.guard.test.ts` checks `rungModel.ts`.

### 3.3 Where the Frame comes from

The marker list is built inside each app's `RungPanel`, from the variable that already holds the frame the rung draws. Nothing else computes a frame.

| App | File and existing line | Frame passed to `RungView` | Frame passed to `bookMarkers` |
|---|---|---|---|
| Midnight Code Hunt | `src/ui/RungPanel.tsx`: `const frame = mode === "pending" ? staticFrame(input, false) : swept;` | `frame={frame}` | `bookMarkers(contacts, frame)`, the same variable |
| Dead Circuit Check | `src/ui/RungPanel.tsx`: `DrawnRung({ model, frame })`, called with `staticFrame(model.sweepInput, true)` (no sweep) or with the frame `SweptRung` gets from `useRungSweep(model.sweepInput, { ticker, reducedMotion })` | `frame={frame}` | `bookMarkers(model.contacts, frame)`, the same parameter |

So during a sweep the markers are recomputed on every render the sweep causes, from the frame of that render; under Reduced_Motion `useRungSweep` starts on the last tick, and both show the final state at once. `useRungSweep` is called once for each rung, as today; the Book Map adds no second call, no timer, and no interval (guard G-F).

### 3.4 Host changes (build tasks)

- `RungPanel` (both apps) gains one optional prop, `bookMap?: boolean` (default `false`). When it is false the component returns exactly what it returns today, so every other screen that shows a rung (the Timed drill and result screens, the Guided end screen, the step end screen) renders unchanged. When it is true it returns a fragment: the existing `<RungView ... />`, then

  ```tsx
  <div className="book-map-slot" data-steps={steps.length}>
    <BookMap label={FIXED.bookMapLabel} note={PROSE.bookMapNote} markers={bookMarkers(contacts, frame)} />
  </div>
  ```

  (Dead Circuit Check passes `model.contacts`; `DrawnRung` and `SweptRung` take the same `bookMap` flag through.)
- Midnight Code Hunt `GuidedScreen.tsx` passes `bookMap` to its one `RungPanel`. Dead Circuit Check `TrailPanel.tsx` passes `bookMap` to its `RungPanel`. No other caller passes it (guard G-L).
- Each app's `src/styles/index.css` gains the slot rule of section 4.4.

### 3.5 Where the English text of a pick comes from when Spanish Book Terms is on

Midnight Code Hunt: `RungContact.pickText` is set by `pendingContacts` from `textOf(click)`, and `GuidedScreen.tsx` passes `(click) => click.options.find((o) => o.selected)?.text`. `click.options[].text` is the display text that `viewFlow` resolves from the drill data and the checked names (`resolveDisplay`), in English. The Spanish wording is added only when `RungPanel` renders the rung pick as `<TermText text={c.pickText} />`. `bookMarkers` reads `c.pickText`, the string, so the marker shows the English text whether the feature is on or off, and the Strip holds no `lang` element and no edition label. Dead Circuit Check has no Spanish Book Terms; its marker value is `RungContact.pick`, the trail row value, which is also the rung pick.

Why no Spanish Book Terms assertion changes: `SpanishTerms.test.tsx` counts `[lang]` elements (`wordingEls()`), and `SpanishTerms.shipped.test.tsx` counts `[lang]` elements and edition-label spans against its `HOSTS` selectors (`button[aria-pressed] > span:last-child`, `[role="group"] > button:not([aria-pressed]) > span:first-child`, `[role="group"] > p > span:nth-child(2)`, `ol > li > span:nth-child(2):not(.tr-badge)`). The Strip has no `[lang]`, no `ol`, no `li`, no `[role="group"]`, and no `button`; its `p.bm-head` is not inside a group. The test at `SpanishTerms.test.tsx` line 581 compares the feature-on and feature-off screens after removing the feature's own text; the Strip is identical in both. In the outside copy, with the Strip on the Guided screen, all three Spanish Book Terms test files passed unchanged (section 10.3).

### 3.6 Proof that no piece holds state for the Book Map

| Piece | State it holds | Why |
|---|---|---|
| `BookMap` (package) | none | no hook is called; output is a function of its props (test BM-D3 scans the file for `use[A-Z]`) |
| `bookMarkers` (each app) | none | pure function of two arguments (guard G-G) |
| `RungPanel` (each app) | none added | the existing `useMemo` of `steps` and `input` and the existing `useRungSweep` stay; the markers are computed in the render from the existing `frame` with no `useState`, `useRef`, `useEffect`, or `useMemo` of their own (guard G-F checks the host files for a hook or a timer that names `bookMarkers` or `BookMap`) |
| `.book-map-slot` | none | markup and CSS only |
| Guided reducer, `LiveBody`, `TrailPanel` | unchanged | the marker list is derived from what they already hold |

## 4. The Strip

### 4.1 The exact DOM

Shown inside the host slot, with a lit marker (an accepted pick), an unlit marker (on Dead Circuit Check, a trail contact drawn unpowered during a sweep), and a marker with no value (the Guided click that awaits a pick). `<label>`, `<note>`, `<marker label>`, and `<pick text>` stand for host words; this design writes no code-book text.

```
<div class="book-map-slot" data-steps="{contact count of the rung above}">        host (section 4.4)
  <div class="bm-strip" data-markers="3">                                           package root
    <p class="bm-head">                                                             the one compact top row (N1)
      <span class="bm-label">Book map</span>
      " "
      <span class="bm-note">Each marker lights when you find that place in the book.</span>
    </p>
    <div class="bm-book" aria-hidden="true">                                        the closed book: 6 px spine at the left, 3 px edges
      <span class="bm-marker" data-lit="true">                                      a lit marker
        <svg class="bm-ribbon" viewBox="0 0 12 24" data-lit="true" aria-hidden="true" focusable="false">
          <path data-piece="ribbon" d="M2 0 H10 V24 L6 19 L2 24 Z"/>              solid, full height, notched tail, stroke 3
        </svg>
        <span class="bm-text">
          <span class="bm-marker-label">Keyword</span>                             live color, weight 700
          <span class="bm-marker-value" data-whole="true">{pick text}</span>      data-whole only on a value kept whole (section 1.3, N5)
        </span>
      </span>
      <span class="bm-marker" data-lit="false">                                     an unlit marker
        <svg class="bm-ribbon" viewBox="0 0 12 24" data-lit="false" aria-hidden="true" focusable="false">
          <rect data-piece="outline" x="2" y="1" width="8" height="14"/>           hollow, short, no tail, stroke 1.5
        </svg>
        <span class="bm-text">
          <span class="bm-marker-label">{marker label}</span>                       muted color, weight 600
          <span class="bm-marker-value">{pick text}</span>                         11 characters or more with whitespace: no data-whole
        </span>
      </span>
      <span class="bm-marker" data-lit="false">                                     a marker with no value
        <svg class="bm-ribbon" ... data-lit="false"> <rect data-piece="outline" .../> </svg>
        <span class="bm-text">
          <span class="bm-marker-label">{marker label}</span>                       no value span at all
        </span>
      </span>
    </div>
  </div>
</div>
```

The picture is a flat schematic: the page block of one closed book as a plate rectangle, a thick spine edge at the left, plain edges, and a ribbon for each marker hanging from the top edge. It draws no cover art, logo, name, edition, trademark, or text of its own. A lit marker differs from an unlit one in color (live), in shape (solid notched ribbon of full height against a short hollow outline), in stroke weight (3 against 1.5), and in label weight (700 against 600), so color is never the only signal (R1.12).

### 4.2 Accessible treatment (Requirement 3)

- The head row (`p.bm-head`) is readable text: "Book map", a space, and the sentence. It is a paragraph, not a heading (R3.11, R5.5).
- The book with its markers (`div.bm-book`) carries `aria-hidden="true"`, and each ribbon `svg` also carries `aria-hidden="true"` and `focusable="false"`. So the label, pick, and state of each lookup contact reach assistive technology once, through the rung's own ordered list (`ol[data-rung]`), and the markers' texts are not read a second time (R3.10, D11). The rung list already says each state in words ("Closed", "Open", ...).
- The Strip has no `role`, no `aria-live`, no `aria-atomic`, no `tabindex`, no heading, no button, no link, and no input (R1.14, R3.9, R3.11). It adds no focus stop: the keyboard focus order of every screen is the order it has today (R3.8). It is after the rung in the DOM and on screen, so reading order equals visual order.
- Testing Library queries by role skip `aria-hidden` subtrees, and the Strip holds no `list` or `listitem`, so existing role counts (for example `screen.getAllByRole("list")` in `SpanishTerms.test.tsx` line 611) do not change.

### 4.3 Height budget at 1280 CSS pixels wide

Every height comes from a fixed line height, a fixed padding, or a fixed border in `book-map.css`, so it does not depend on which font loads. Only the number of value lines depends on text width, and the design reserves two.

| Line | Rule | CSS pixels |
|---|---|---|
| Head row: "Book map" and the sentence on one row | `.bm-head` `line-height: 1.25rem` | 20 |
| Gap between the head row and the book | `.bm-book` `margin-top: 0.25rem` | 4 |
| Top edge of the book | `border: 3px` | 3 |
| Top padding inside the book | `padding: 0.125rem ...` | 2 |
| Marker label line | `.bm-marker-label` `line-height: 1rem` | 16 |
| Marker value, two lines reserved | `.bm-marker-value` `line-height: 1.25rem`, `.bm-text` `min-height: calc(1rem + 2 * 1.25rem)` | 40 |
| Bottom padding inside the book | `padding: 0.125rem ...` | 2 |
| Bottom edge of the book | `border: 3px` | 3 |
| **Strip total** | | **90** |

90 is 6 below the ceiling of 96. The ribbon (24 px) is shorter than the text block (56 px), so it adds nothing. The gap above the Strip (8 px, from the host) is outside the Strip.

**The head row fits on one line.** Arithmetic from `barlow-condensed-latin-600-normal.woff` (opentype.js, with kerning): "BOOK MAP" at 14 px with 0.7 px tracking is 54.9 px, the gap is 12 px, and the sentence at 14 px is 278.6 px: 345.6 px in all. The Strip is 1248 px wide (row layout) or 736 px (Midnight Code Hunt column layout) at 1280, so the row never wraps there. It wraps only where the Strip is narrower than 345.6 px.

**The values need at most two lines at 1280.** A script (`strip.mjs` in the tools folder, Appendix B) reads every Guided frame of every shipped drill and Method (each accepted pick and the awaiting click, dumped by a Vitest probe in the outside copy) and every Live trail of every Data_Set and Method, computes the Strip width the rung has at that viewport (`min(78rem, vw - 2rem)` in the row layout, the parent width in the column layout: 736 px in Midnight Code Hunt, `vw - 17` px in Dead Circuit Check), lays the markers out as CSS flex does with `flex: 1 1 auto` (basis the text width, shrink in proportion, never below the longest word), wraps each value word by word with the advance widths of the font file, and adds the heights above. It is arithmetic, not a browser measurement. Its output:

```
768: tallest 90 (MCH panel-working-space index n1, value lines 0); largest overflow 0.0 px
800: tallest 90 (MCH panel-working-space index n1, value lines 0); largest overflow 0.0 px
900: tallest 90 (MCH panel-working-space index n1, value lines 0); largest overflow 0.0 px
992: tallest 90 (MCH panel-working-space index n1, value lines 0); largest overflow 0.0 px
1000: tallest 90 (MCH panel-working-space index n1, value lines 0); largest overflow 0.0 px
1104: tallest 90 (MCH panel-working-space index n1, value lines 0); largest overflow 0.0 px
1180: tallest 90 (MCH panel-working-space index n1, value lines 0); largest overflow 0.0 px
1280: tallest 90 (MCH panel-working-space index n1, value lines 0); largest overflow 0.0 px
1920: tallest 90 (MCH panel-working-space index n1, value lines 0); largest overflow 0.0 px
text widths x 1.00: most value lines at 1280 = 2 (afci-bedroom/toc n7)
text widths x 1.05: most value lines at 1280 = 2 (gfci-kitchen-countertop/toc n7)
text widths x 1.11: most value lines at 1280 = 2 (gfci-kitchen-countertop/toc n7)
text widths x 1.18: most value lines at 1280 = 2 (gfci-kitchen-countertop/toc n6)
text widths x 1.25: most value lines at 1280 = 3 (gfci-kitchen-countertop/toc n7)
```

Every Strip is 90 px from 48rem up (the first frame named is only the first of many at 90). The longest values need two lines at 1280, and stay at two even if a browser sets the text 18 percent wider than this arithmetic; a third line would need 25 percent. Two alternatives were run and rejected: values at 1rem (16 px) also need two lines, but a third line appears at 11 percent wider text, and a 94 px Strip leaves 2 px; equal-width markers (`flex: 1 1 0`) need four value lines for the 7-marker Guided paths (130 px). If the build measures a third value line anywhere at 1280, that is a failed number under Requirement 3 criterion 6, recorded and not adjusted.

Below 48rem the markers wrap onto more lines (the narrow stacking of D8), and the Strip is as tall as its lines need; no ceiling applies there (answer 4). No word can overflow: the longest single word of any shipped value is 66.8 px at 14 px (12 characters) and the longest marker label is 45.2 px, while one marker alone on its line at 320 CSS pixels wide has 228 px of text room (320 less a 17 px scrollbar, the 32 px page padding, the 9 px of edges, the 16 px of padding, and the 18 px ribbon). So no word breaks in the middle and nothing runs outside the Strip.

The browser may also break a value at a punctuation mark (for example between ")" and "("), which the arithmetic above did not count. The build measured three such splits in a real browser (`build-report.md`, task 14). The rule of section 1.3 (N5) keeps every value with no whitespace character, and every value of 10 characters or fewer, on one line; build-report check B-8 measures it.

### 4.4 The host slot: as wide as the rung, with no width taken from it

The rung's row width rule is on `.tr-rung` and keyed on `data-steps`. The slot repeats that rule for itself, keyed on the same count, which the host writes on the slot as `data-steps={steps.length}` (the same number `RungView` writes on `.tr-rung`). The rule lives in each app's own `src/styles/index.css`, not in the package, so the package knows nothing of the rung (R1.5), and it selects no `.tr-` class (guard G05 and G-I):

```css
.book-map-slot {
  display: block;
  min-width: 0;
  margin-top: 0.5rem;                 /* Dead Circuit Check only; Midnight Code Hunt has the section's gap-2 */
}

@media (min-width: 62rem) {
  .book-map-slot:is([data-steps="0"], [data-steps="1"], [data-steps="2"], [data-steps="3"], [data-steps="4"]) {
    width: min(78rem, calc(100vw - 2rem));
    margin-inline: calc((100% - min(78rem, 100vw - 2rem)) / 2);
  }
}

@media (min-width: 73rem) {
  .book-map-slot[data-steps="5"] {
    width: min(78rem, calc(100vw - 2rem));
    margin-inline: calc((100% - min(78rem, 100vw - 2rem)) / 2);
  }
}
```

The slot is the next sibling of `.tr-rung` in the same parent (the Guided `<section class="flex flex-col gap-2">` in Midnight Code Hunt, the `[data-band="rung"]` block in Dead Circuit Check). The same parent, the same width rule, and the same margin rule give the same box: the slot is as wide as the rung at every width and every Contact_Count, in the row layout (wider than the 736 px page column in Midnight Code Hunt, centered the same way) and in the column layout (the parent's width). The slot is not an ancestor of the rung, so the rung's own box, its `data-steps`, and the placement chain of guard G06 (rung up to `<main>`) are unchanged. Test MU-D5 and DU-D6 read `rung.css` and `index.css` at test time and check that the thresholds, the counts in each block, the width expression, and the margin expression are equal; a change to one without the other fails.

## 5. The page skeletons

Markup is shown nested, with the real class names. "New" marks what this spec adds; everything else is the markup today. The same markup serves 1280 and 390 CSS pixels; only the `md:`, `sm:`, and `lg:` variants and the two rung media blocks differ, and the 390 listings say what changes.

### 5.1 Midnight Code Hunt, Drill_Picker, 1280 by 800

```
<div class="relative isolate flex min-h-screen flex-col overflow-hidden">                       Shell root
  <header class="mx-auto flex w-full max-w-3xl flex-col px-4 pt-4 md:flex-row md:items-center md:justify-between gap-2">
    <h1 class="font-label text-2xl font-bold text-ink md:text-3xl">Pick a drill</h1>
    <a ...>Dead Circuit Check</a>                                                           SwitcherLink, when the address is set
    <label ...><span>Sound</span><input type="checkbox" role="switch"/>...</label>           SoundSwitch
  </header>
  <main class="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-4 gap-2">
    <section class="flex flex-col gap-2" aria-label="Pick a drill">
      <p>Drills that help you find answers in your own code book in less time.</p>
      <p>Guided needs no book. Timed is practice with your own book.</p>                     PROSE.pickerNecNote, new text
      <button type="button" class="min-h-[44px] min-w-[44px] self-start rounded bg-primary px-4 py-2 font-label font-semibold text-night">Try a Guided drill</button>   new, only when the list holds "box-fill-4-square"
      <label class="min-h-[44px] min-w-[44px] inline-flex self-start items-center gap-2"><input type="checkbox"/>Spanish Book Terms</label>
      <p>{PROSE.spanishWordingNote}</p> <p>{PROSE.spanishEditionNote}</p> <p>{PROSE.spanishScopeNote}</p>
      <ul class="flex flex-col gap-2"> <li ...>one card for each drill: label, badges, best times, Guided, Timed</li> ... </ul>
    </section>
    [<p>{PROSE.storageNote}</p>]
  </main>
  <footer ...>Footer_Disclaimer</footer>
  <div role="status" aria-live="polite" aria-atomic="true" class="sr-only"></div>              the one Shell region, unchanged
</div>
```

The button is the picker's only `bg-primary` button, with `text-night` (the rule `trailRung.look.test.ts` checks on every screen). It sits after the new sentence and before the Spanish control, so it is the first focus stop of the section; the Sound switch stays the last item of the header. No `svg` is on the picker (the test "draws no svg in the Shell on the picker" stays true).

Vertical order at 1280 by 800, arithmetic from the fixed classes (line height 24 px for body text, 36 px for the `md:text-3xl` title, 44 px for every target, 8 px gaps), to be measured in the build: header 16 + 44 = 60; `main` top padding 16; benefit 24 (76 to 100); gap 8; new sentence 24 (108 to 132); gap 8; Try_Button 44 (140 to 184); gap 8; Spanish switch 44 (192 to 236); the three Spanish lines 24 each with 8 px gaps (244 to 332); the drill list from 340. Every new piece ends by 332 of 800 (Requirement 4 criterion 6). The width of `main` is 736 px, and each sentence is one line there.

At 390: the header stacks (`flex-col`): the title (`text-2xl`, 32 px line), the switcher link, and the Sound switch, each on its own line. The section stacks the same children in the same order; each sentence takes two or three lines of the 358 px column; the drill list follows.

### 5.2 Midnight Code Hunt, Guided screen of the Try_Drill at its first step, 1280 by 800

```
<div class="relative isolate flex min-h-screen flex-col overflow-hidden">
  <header ...> <h1 ...>{label of the Try_Drill}</h1> <a/> <label>Sound</label> </header>
  <main class="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-4 gap-2">
    <section class="flex flex-col gap-2" aria-label="{label of the Try_Drill}">
      <p class="text-lg">{question}</p>
      <div role="radiogroup" aria-label="Method"> Index Keyword Lookup (checked), Table of Contents Lookup </div>   MethodSelector
      <div class="flex flex-col gap-4">                                                     GuidedStepFlow
        <section aria-labelledby="..."> <h2 tabindex="-1">Keyword</h2> <div role="group" aria-label="Keyword"> <button>{option}</button> ... </div> </section>
      </div>
      <div class="tr-rung" data-complete="true" data-lit="false" data-steps="1"> ... one Open contact, no pick ... </div>   row layout from 62rem
      <div class="book-map-slot" data-steps="1">                                            new, the next sibling of the rung
        <div class="bm-strip" data-markers="1"> <p class="bm-head">Book map Each marker...</p>
          <div class="bm-book" aria-hidden="true"> <span class="bm-marker" data-lit="false"> ribbon, KEYWORD, no value </span> </div>
        </div>
      </div>
      <button type="button" class="min-h-[44px] min-w-[44px] self-start rounded border-2 border-muted px-4 py-2">Back to drills</button>
    </section>
  </main>
  <footer/> <div role="status" aria-live="polite" .../>
</div>
```

The rung and the slot have 1 contact, so both use the row width `min(78rem, 100vw - 2rem)` from 62rem: 1248 px at 1280, centered on the 736 px column by the same negative margin (256 px on each side).

**Vertical budget at 1280 by 800** (starting from the founder's measurement of November 24, 2026: the rung spans 412 to 578 px from the top):

| Piece | Top | Bottom | Change |
|---|---|---|---|
| Header, question, Method choice, Keyword heading and options (as today) | 0 | 404 | none |
| Section gap | 404 | 412 | none |
| Rung (measured) | 412 | 578 | none: the Strip is below it, so the rung does not move (answer 14) |
| Section gap (`gap-2`) | 578 | 586 | none |
| **Strip** (section 4.3) | 586 | **676** | new, 90 px |
| Section gap | 676 | 684 | none |
| Back to drills | 684 | 728 | moves down by 98 px |

The question, the choices of the current step, the whole Strip, and the whole rung end by 676, which is 124 px inside 800. No control row is tightened. The build measures every number.

At 390: the rung is a column (62rem is not met), and the slot takes the column rule (the parent width, 358 px); the Strip's markers wrap below 48rem; everything stacks in the order above.

### 5.3 Dead Circuit Check, Live calculator with the first Preset, 1280 by 800

```
<div class="relative isolate flex min-h-screen flex-col">                                         Shell root
  <header class="mx-auto flex w-full max-w-6xl flex-col px-4 pt-4 md:flex-row md:items-center md:justify-between gap-2">
    <div class="flex flex-col gap-1">                                                             new wrapper
      <h1 class="text-2xl font-bold text-ink md:text-3xl">Dead Circuit Check</h1>
      <p class="text-ink">Work a code calculation and see where its rule lives in the book.</p>   new, PROSE.appLead, every screen
    </div>
    <div class="flex flex-wrap items-center gap-2"> <ThemeChanger/> (radio group "Theme") <SwitcherLink/> </div>
  </header>
  <div class="mx-auto flex w-full max-w-6xl flex-col px-4 pt-2 gap-2"> <ModeControl/> (radio group "Mode") <CalculatorPicker/> </div>
  <main class="flex w-full flex-1 flex-col">
   <div class="live flex w-full flex-col" data-live>
    <div class="pointer-events-none sticky top-0 z-10" data-readout-bar> ... <div data-testid="readout">{reading} {state word}</div> </div>
    <div class="mx-auto w-full max-w-6xl px-4 py-2"><div class="flex max-w-3xl flex-col gap-2"> <div role="group" aria-label="Presets">...</div> </div></div>
    <section aria-labelledby="trail-panel-heading" class="flex w-full flex-col gap-2 pb-4" data-trail-panel>      gap-3 becomes gap-2
     <div class="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4">                                           gap-3 becomes gap-2
       <h2 id="trail-panel-heading" ...>where this rule lives in the book</h2>  [Unconfirmed trail]  <radio group "Method"/>
     </div>
     <div data-band="rung" class="w-full">                                                       Rung_Band, unchanged
       <div class="tr-rung" data-steps="5"> ... 4 trail contacts, 1 check, light, meter ... </div>
       <div class="book-map-slot" data-steps="5">                                                new: same width rule as the rung; margin-top 0.5rem
         <div class="bm-strip" data-markers="4"> <p class="bm-head">...</p> <div class="bm-book" aria-hidden="true"> 4 markers, lit </div> </div>
       </div>
     </div>
     <div class="mx-auto flex w-full max-w-6xl flex-col gap-1 px-4"> hint, citation </div>
    </section>
    <div class="mx-auto grid w-full max-w-6xl grid-cols-1 gap-6 px-4 py-4 lg:grid-cols-2" data-columns> inputs | result </div>
    <p ... data-testid="study-aid-line">...</p>
   </div>
  </main>
  <footer/> <div role="status" aria-live="polite" .../>
</div>
```

The chain from the rung to `<main>` is still `[data-band]` (`w-full`), `section.flex.flex-col.w-full`, `div.live.flex.flex-col.w-full`, `main.flex.flex-col.w-full`: the placement contract of guard G06 and the band width of guard G12 are untouched, because the slot is a sibling of the rung inside the band, not its parent.

**Vertical budget at 1280 by 800** (starting from the founder's measurement of November 24, 2026: the rung spans 494 to 684 px from the top, the first Preset of box fill loaded, Index Keyword Lookup, a row-layout rung of 5 contacts):

| Change | Pixels | Why |
|---|---|---|
| The sentence under the app name | 0 | At `md` the header is one flex row with `items-center`. Its right block is the Theme radio group: the "Theme" label (24 px line), an 8 px gap, and the option row (44 px target: 24 px content, 16 px padding, 4 px border), 76 px. The new left block is the title (36 px line), a 4 px gap, and the sentence (24 px line), 64 px. 64 is under 76, so the header row stays 76 px tall. |
| Trail_Panel heading to Method choice, `gap-3` to `gap-2` | -4 | a control row above the band, tightened (D7) |
| Method choice to the band, `gap-3` to `gap-2` | -4 | a control row above the band, tightened (D7) |
| Rung | 486 to 676 | the measured 494 to 684, moved up 8 px; its own height (190 px) is unchanged |
| Slot `margin-top: 0.5rem` | 676 to 684 | 8 px |
| **Strip** (section 4.3) | 684 to **774** | new, 90 px |

The app name, the sentence, the choice controls (Theme, Mode, Calculator, the Preset buttons, and Method), the whole Strip, and the whole band with its meter end by 774, which is 26 px inside 800. Only two gaps are tightened, by 4 px each, 8 px in all; no control loses its label, its accessible name, its 44 px target, or its 8 px spacing (the gap between the heading and the radio group was not a gap between two controls, and the Method radios and the band are 8 px apart). Two further tightenings are ready, in this order: the Shell header `pt-4` to `pt-2` (-8 px, every screen) and the mode area `pt-2` to `pt-0` (-8 px). Founder answer 3 (N3) sets their limits: the build may use them only when a real-browser measurement shows the bottom edge of this first screen over 800 CSS pixels at 1280 by 800; it uses them in this order and only as many as it needs; it records the measured number before and after and which one it used; if the edge is still over 800 after both, it records the number and changes nothing more. With no real browser, neither is used.

At 390: the header stacks (`flex-col`): the new wrapper holds the title (`text-2xl`, 32 px line) and the sentence, which takes two lines of the 358 px column in the system font (48 px) by an estimate from average glyph widths, since the body font is not bundled and cannot be computed from a file; then the Theme group and the link. With the 4 px wrapper gap, the header grows by about 52 px, and the two tightened gaps give back 8 px: the band top moves from the measured 845 px to about 889 px, under the 900 px number of instrument-panel Requirement 6 criterion 11. If the sentence takes three lines there, the band top is about 913 px; the build records the measured value and adjusts nothing (answer 10). The rung is a column at 390, the slot takes the column rule (the band's full width), and the markers wrap below 48rem.

### 5.4 The same three screens at 390, in short

| Screen | Order from the top at 390 | What changes from 1280 |
|---|---|---|
| Drill_Picker | title, switcher link, Sound switch; benefit sentence, new sentence, Try_Button, Spanish switch and its three lines, drill list | header and all text stack; nothing sits side by side |
| Guided, Try_Drill, first step | title, switcher link, Sound switch; question, Method choice, Keyword heading and options, rung (column), Strip (markers wrap), Back to drills | rung and Strip are columns as wide as the 358 px page column |
| Live calculator, first Preset | title, sentence, Theme, link, Mode, Calculator, Readout bar, Preset buttons (stacked), Trail_Panel heading, Method, rung (column), Strip, hint, citation, inputs, result | rung and Strip are as wide as the band; the Readout is a full-bleed bar |

No sideways scroll at any width from 320 to 1920: the slot never sets a width above the rung's own rule, the package sets none at all, and the Strip's content shrinks or wraps (section 4.3).

## 6. Marker count, contact count, and layout of every drill, Calculator, and Method

Built by `tables.mjs` (Appendix B). It reads the dump of two Vitest probes that ran in the outside copy: for Midnight Code Hunt, every drill of `DRILL_LIBRARY` and every Method of `availableMethods`, walked along its correct picks through the real `viewFlow`, `optionsAt`, and `pendingContacts` (one frame for each step of the Guided run); for Dead Circuit Check, every Data_Set of `shippedEntries()` and every Method of `availableMethods(ds.trails)`, through the real `rowsFor` and `buildRungModel`. It reads the thresholds out of `packages/trail-rung/src/rung.css` at run time. The probes ran on the outside copy of commit `c6fe93e`; the shipped data and `rung.css` are the same at `1caa07d`, which changed only `requirements.md`. The script read `rung.css` of the branch at `1caa07d`.

On the Guided screen the count grows by one with each accepted pick, from 1 at the first step to the full path at the end (the Index step is two contacts). Every Midnight Code Hunt contact is a lookup contact, so markers and contacts are equal there. A Midnight Code Hunt cell reads "layout at the first step / layout at the end of the path". In Dead Circuit Check the contacts are the trail rows plus the checks (1 for box fill and conduit fill, 2 for the motor).

```
thresholds read from rung.css (contact count: rem): 0:62 1:62 2:62 3:62 4:62 5:73; other counts never use the row layout
```

| App | Drill or Calculator | Method | Markers (Lookup_Contacts) | Contacts | 320 | 390 | 1000 | 1104 | 1180 | 1280 | 1920 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| MCH | panel-working-space | Index Keyword Lookup | 1 to 4 | 1 to 4 | col/col | col/col | row/row | row/row | row/row | row/row | row/row |
| MCH | panel-working-space | Table of Contents Lookup | 1 to 5 | 1 to 5 | col/col | col/col | row/col | row/col | row/row | row/row | row/row |
| MCH | burial-depth-driveway | Index Keyword Lookup | 1 to 4 | 1 to 4 | col/col | col/col | row/row | row/row | row/row | row/row | row/row |
| MCH | burial-depth-driveway | Table of Contents Lookup | 1 to 4 | 1 to 4 | col/col | col/col | row/row | row/row | row/row | row/row | row/row |
| MCH | box-fill-4-square | Index Keyword Lookup | 1 to 4 | 1 to 4 | col/col | col/col | row/row | row/row | row/row | row/row | row/row |
| MCH | box-fill-4-square | Table of Contents Lookup | 1 to 5 | 1 to 5 | col/col | col/col | row/col | row/col | row/row | row/row | row/row |
| MCH | conduit-fill-emt | Table of Contents Lookup | 1 to 3 | 1 to 3 | col/col | col/col | row/row | row/row | row/row | row/row | row/row |
| MCH | ampacity-100a-feeder | Index Keyword Lookup | 1 to 5 | 1 to 5 | col/col | col/col | row/col | row/col | row/row | row/row | row/row |
| MCH | ampacity-100a-feeder | Table of Contents Lookup | 1 to 5 | 1 to 5 | col/col | col/col | row/col | row/col | row/row | row/row | row/row |
| MCH | gec-service | Index Keyword Lookup | 1 to 4 | 1 to 4 | col/col | col/col | row/row | row/row | row/row | row/row | row/row |
| MCH | gec-service | Table of Contents Lookup | 1 to 5 | 1 to 5 | col/col | col/col | row/col | row/col | row/row | row/row | row/row |
| MCH | egc-60a | Index Keyword Lookup | 1 to 4 | 1 to 4 | col/col | col/col | row/row | row/row | row/row | row/row | row/row |
| MCH | egc-60a | Table of Contents Lookup | 1 to 5 | 1 to 5 | col/col | col/col | row/col | row/col | row/row | row/row | row/row |
| MCH | gfci-kitchen-countertop | Index Keyword Lookup | 1 to 3 | 1 to 3 | col/col | col/col | row/row | row/row | row/row | row/row | row/row |
| MCH | gfci-kitchen-countertop | Table of Contents Lookup | 1 to 7 | 1 to 7 | col/col | col/col | row/col | row/col | row/col | row/col | row/col |
| MCH | afci-bedroom | Index Keyword Lookup | 1 to 5 | 1 to 5 | col/col | col/col | row/col | row/col | row/row | row/row | row/row |
| MCH | afci-bedroom | Table of Contents Lookup | 1 to 7 | 1 to 7 | col/col | col/col | row/col | row/col | row/col | row/col | row/col |
| MCH | receptacle-spacing-living-room | Index Keyword Lookup | 1 to 5 | 1 to 5 | col/col | col/col | row/col | row/col | row/row | row/row | row/row |
| MCH | receptacle-spacing-living-room | Table of Contents Lookup | 1 to 7 | 1 to 7 | col/col | col/col | row/col | row/col | row/col | row/col | row/col |
| DCC | Box fill | Index Keyword Lookup | 4 | 5 | col | col | col | col | row | row | row |
| DCC | Box fill | Table of Contents Lookup | 5 | 6 | col | col | col | col | col | col | col |
| DCC | Conduit fill | Table of Contents Lookup | 3 | 4 | col | col | row | row | row | row | row |
| DCC | Motor branch circuit | Index Keyword Lookup | 3 | 5 | col | col | col | col | row | row | row |
| DCC | Motor branch circuit | Table of Contents Lookup | 5 | 7 | col | col | col | col | col | col | col |

```
largest Marker count: 7 (limit 8: ok)
```

The largest Marker count in the shipped data is **7** (three Table of Contents Lookup paths of Midnight Code Hunt), under the 8 of D2. The largest in Dead Circuit Check is 5. A rung of 6 or more contacts is a column at every width, so on the Guided screen the strip follows the rung from the 1248 px row to the 736 px column when the sixth contact appears; the slot rule of section 4.4 does the same with no script. The tests read these counts at run time (Requirement 3 criterion 7); this table is not copied into any test.

## 7. The meter reading on one line (Gated Edit 4, answer 6)

### 7.1 The declarations, before and after

`packages/trail-rung/src/rung.css`, the `.tr-meter::first-line` rule (lines 285 to 289 today). One declaration changes and one is added; no other rule, no markup, no word changes.

Before:

```css
.tr-meter::first-line {
  font-family: var(--rung-font-number);
  font-weight: 500;
  font-size: 1.5rem;
}
```

After:

```css
.tr-meter::first-line {
  font-family: var(--rung-font-number);
  font-weight: 500;
  font-size: 1rem;
  letter-spacing: 0;
}
```

`letter-spacing: 0` applies to the first line only, so the state word on the line under it keeps the `0.05em` of `.tr-meter`. The reading and its unit stay one text node, then the space and the `<br>`, then the state word, as `RungView.tsx` writes them today.

### 7.2 Why 1rem with no first-line letter spacing is the largest size that works

The text room. In the Row_Layout the light and meter cell `.tr-end` is `flex: 0 0 12rem` (192 px) with `padding: 0.5rem 0.75rem` (168 px of content); `.tr-meter` has `padding: 0.25rem 0.5rem` and a 1 px border, and `justify-self: center`, so its text has at most 150 px in every Row_Layout case of both apps (the cell is fixed, whatever the viewport). The founder side measured the same 150 px (the meter box wraps "29.25 CU IN." today).

The text width. The number font is IBM Plex Mono 500, and every glyph a reading uses (`0` to `9`, `.`, space, `C U I N S Q A V -`) has an advance of 600 of 1000 units (read from `ibm-plex-mono-latin-500-normal.woff` with opentype.js). So a reading of n characters at size s px with letter spacing l px is n x (0.6 s + l) px wide. Today l is 0.8 px (0.05em of the 16 px `.tr-meter` font size, inherited by the first line as a length). This model matches every measured number: the instrument-panel build report measured 182.4 px for "29.25 cu in." and 197.6 px for "0.1197 sq in." at 1.5rem, which is 12 x 15.2 and 13 x 15.2; and it agrees with the founder side's measurement of November 24, 2026 (at 1.125rem, 13 x 11.6 = 150.8 px wraps and 12 x 11.6 = 139.2 px fits; at 1.0625rem both fit).

The readings. `tables.mjs` reads every reading found by the probes: every Preset of every Calculator; for conduit fill, every conductor count combination of the three shipped sizes with a total of 1 to 60 (the shipped `maxTotalCount`) in each shipped conduit; for the motor, every motor, voltage, and phase; for box fill, every box, both clamp settings, every ground count on each size, and every conductor and device count on each size; and the Midnight Code Hunt meter readings `FIXED.meterLitReading` and `FIXED.meterOpenReading`. The meter text is shown as the screen shows it (in capitals). The table groups the readings by character count, because in this font the width depends on the count alone:

| App, Calculator | Characters | Readings | Widest example (shown in capitals) | Width at 1.5rem, 0.05em spacing (today) | Width at 1rem, spacing 0 (new) | One line in 150 px (new) |
|---|---|---|---|---|---|---|
| Box fill | 10 | 172 | 9.5 CU IN. | 152.0 | 96.0 | yes |
| Box fill | 11 | 104 | 99.5 CU IN. | 167.2 | 105.6 | yes |
| Box fill | 12 | 367 | 99.75 CU IN. | 182.4 | 115.2 | yes |
| Box fill | 13 | 708 | 99.875 CU IN. | 197.6 | 124.8 | yes |
| Box fill | 14 | 1168 | 99.9375 CU IN. | 212.8 | 134.4 | yes |
| Box fill | 15 | 150 | 138.1875 CU IN. | 228.0 | 144.0 | yes |
| Box fill | 8 | 9 | 9 CU IN. | 121.6 | 76.8 | yes |
| Box fill | 9 | 90 | 99 CU IN. | 136.8 | 86.4 | yes |
| Conduit fill | 10 | 10 | 1.2 SQ IN. | 152.0 | 96.0 | yes |
| Conduit fill | 11 | 89 | 1.17 SQ IN. | 167.2 | 105.6 | yes |
| Conduit fill | 12 | 916 | 1.266 SQ IN. | 182.4 | 115.2 | yes |
| Conduit fill | 13 | 9049 | 1.2582 SQ IN. | 197.6 | 124.8 | yes |
| Conduit fill | 8 | 1 | 1 SQ IN. | 121.6 | 76.8 | yes |
| Midnight Code Hunt | 3 | 1 | 0 V | 45.6 | 28.8 | yes |
| Midnight Code Hunt | 5 | 1 | 120 V | 76.0 | 48.0 | yes |
| Motor branch circuit | 4 | 2 | 22 A | 60.8 | 38.4 | yes |
| Motor branch circuit | 5 | 3 | 9.6 A | 76.0 | 48.0 | yes |
| Motor branch circuit | 6 | 4 | 24.2 A | 91.2 | 57.6 | yes |
| no result | 2 | 1 | -- | 30.4 | 19.2 | yes |

```
readings found: 12843; widest reading: 15 characters, for example 100.0625 cu in.; box fill largest volume needed found 377.5
first line 1.5rem, letter spacing 0.8 px: widest reading 228.0 px of 150: wraps
first line 1.125rem, letter spacing 0.8 px: widest reading 174.0 px of 150: wraps
first line 1.125rem, letter spacing 0 px: widest reading 162.0 px of 150: wraps
first line 1.0625rem, letter spacing 0.8 px: widest reading 165.0 px of 150: wraps
first line 1.0625rem, letter spacing 0 px: widest reading 153.0 px of 150: wraps
first line 1rem, letter spacing 0.8 px: widest reading 156.0 px of 150: wraps
first line 1rem, letter spacing 0 px: widest reading 144.0 px of 150: one line
```

The widest reading is **15 characters** (for example "100.8125 CU IN.", box fill with box `sq-4-1-1-4`, clamps none, 29 conductors of `14-awg`, 10 devices on `14-awg`, and 5 grounds of `12-awg`). No reading can be longer: the formatter of `src/logic/format.ts` keeps at most 4 decimals, and the volume needed cannot reach 1000 cu in. with the shipped ranges (at most 30 conductors and 10 devices of each size and 20 grounds; the largest found is 377.5), so a box reading has at most 3 integer digits, 4 decimals, and the 7 characters of " cu in."; a conduit area is at most 60 x 0.0211 = 1.266 sq in., one integer digit; a motor reading is at most "24.2 A". 15 characters need 15 x (0.6 s + l) px of 150, so 0.6 s + l is at most 10 px. With today's spacing (l = 0.8) that is s = 15.3 px, under 1rem, which answer 6 forbids. With l = 0, s can be 16.67 px; the largest step of 1/16 rem that fits is **1rem**, 144.0 px, 6 px of room. 1.0625rem with l = 0 is 153.0 px and wraps a 15-character reading, which is why the founder side's check of two readings at 1.0625rem passed while the full set does not. So the design uses 1rem and sets the first-line letter spacing to 0; nothing is Blocked.

**Founder-side measurement (N3, M1).** The founder side measured in a real browser on November 24, 2026, on the live Dead Circuit Check at 1280 CSS pixels wide with a 15-character reading in the meter: at 1.0625rem with letter spacing 0 the reading takes two lines; at 1rem with today's letter spacing it takes two lines; at 1rem with letter spacing 0 it takes one line, 144 CSS pixels wide. This agrees with the arithmetic above (153.0 px, 156.0 px, and 144.0 px against the 150 px text room).

### 7.3 How the build proves it in a real browser

Build-report check B-3, on the built `dist` of each app, in the browser of the earlier build reports, with the fonts loaded (`document.fonts.ready`): for every Row_Layout case of section 6 at 1104, 1180, 1280, and 1920 (Dead Circuit Check: conduit fill at all four, box fill and motor with Index Keyword Lookup at 1180, 1280, and 1920; Midnight Code Hunt: the Timed result and the Guided end screen for a fixture drill of 1 to 5 contacts), and for the readings of the table above put on screen through the real inputs (each Preset; the 15-character box fill input above; a 13-character conduit input; the motor rows; "--" from an invalid input), the check takes the first text node of `.tr-meter`, makes a `Range` over it, and counts the distinct `top` values of `range.getClientRects()`. One value is one line. It also records the Meter box height at 1180 and 1280 for "29.25 CU IN." before (94 px, the founder side's number) and after (Requirement 6 criterion 6). If any case shows two lines, the measured value is recorded and nothing is adjusted.

### 7.4 Which existing tests read `rung.css`, and why they still pass

| Test | What it reads | Still passes because |
|---|---|---|
| `packages/trail-rung/src/rung.layout.test.ts` | the two media blocks and their scope, the column rules, the 78rem width rule, `flex: 1 1 11rem`, `min-width: 11rem`, `flex: 0 0 12rem`, the pick font size 1rem, `overflow-wrap`, no width above 320 px, no animation | the change is outside every media block, adds no width, and touches none of those rules |
| `packages/trail-rung/scripts/check-boundary.test.ts` | no color literal, no font name, `font-family` only a token | `font-size` and `letter-spacing` are neither |
| `midnight-code-hunt/test/content/trailRung.copy.test.ts` | the selectors whose rules hold `text-transform: uppercase` | no such rule is added or removed |
| `dead-circuit-check/src/ui/layout.rung.test.tsx`, `test/support/placement.ts`, `test/guards/band.guard.test.ts` | the media thresholds, the `data-steps` lists, the width rule | unchanged |
| `dead-circuit-check/test/guards/rungTokens.guard.test.ts`, `src/ui/theme.rung.test.tsx` | the `--rung-*` names `rung.css` reads | no `var()` is added |
| `packages/trail-rung/src/RungView.test.tsx` ("holds the reading and the word in one element with a line break between") and every test that reads the `.tr-meter` text in both apps | the meter markup and text | the markup and the text do not change |

In the outside copy, with the change made, all of them passed (section 10.3). A search of both apps and both packages found no test that reads the meter's font size or `::first-line`. The change also makes the meter number 1rem in Midnight Code Hunt and in the column layout, because the rule is shared; answer 6 accepts a smaller reading, and founder answer 2 of N3 confirms one rule, 1rem with a first-line letter spacing of 0 in both apps and both layouts, with no scoped rule added.

## 8. The page icon (D10, N2)

### 8.1 The shape

One bold shape: a marker ribbon, 8 px wide and 12 px tall, with a 2 px by 3 px notch at its foot, on a square field. Every edge sits on a whole pixel, so nothing is blurred at 16 by 16, and every bar of the shape is at least 3 px wide (the two legs beside the notch are 3 px each), so there is no thin line. The mark matches the lit marker of the Strip.

```
    x: 0123456789012345
y  0:  ................
y  1:  ................
y  2:  ....########....
y  3:  ....########....
y  4:  ....########....
y  5:  ....########....
y  6:  ....########....
y  7:  ....########....
y  8:  ....########....
y  9:  ....########....
y 10:  ....########....
y 11:  ....###..###....
y 12:  ....###..###....
y 13:  ....###..###....
y 14:  ................
y 15:  ................
       "." = field color, "#" = mark color
```

### 8.2 Colors, files, and link tags

| App | File | Field | Mark | Copied from |
|---|---|---|---|---|
| Midnight Code Hunt | `midnight-code-hunt/public/icon.svg` | `#050607` | `#f5c400` | `--color-night` and `--color-live` in `midnight-code-hunt/src/styles/theme.css` |
| Dead Circuit Check | `dead-circuit-check/public/icon.svg` | `#050607` | `#f5c400` | `--color-bg` and `--color-live` of the dark `@theme` block in `dead-circuit-check/src/styles/theme.css` |

The two files have the same mark and the same values, because the two apps' dark tokens hold the same values (D10 of the instrument-panel spec). Contrast of the mark on the field by the apps' `contrast.ts`: 12.34 to 1 (the `live` on `night` pair the contrast tests already hold). The file, one line:

```
<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><rect width="16" height="16" fill="#050607"/><path d="M4 2H12V14H9V11H7V14H4Z" fill="#f5c400"/></svg>
```

Each `index.html` gains one line after the viewport meta: `<link rel="icon" type="image/svg+xml" href="/icon.svg" />`. Vite copies `public/icon.svg` to `dist/icon.svg` (seen in the outside copy for both apps), and the browser asks for `/icon.svg` instead of `/favicon.ico`, so its icon request is answered (build-report check B-5 records the network log of the first load: no failed request, none to another host).

### 8.3 How each content test passes unchanged (Gated Edit 6 (a))

| Test | What it reads | Why the icon passes it |
|---|---|---|
| `midnight-code-hunt/test/content/external.test.ts`, test 1 | `index.html` and `src` CSS, `(?:https?:)?//...` after removing `xmlns="..."` | the new tag holds `/icon.svg`, a path with no `//`; the SVG namespace address is in `public/icon.svg`, which this test does not read |
| same file, test 2 | `http` addresses in `index.html` and `src` code | the same: none added |
| `dead-circuit-check/test/content/external.test.ts` | `src`, `href`, `srcset` of tags in `index.html` that start with `//`, `http:`, or `https:` | `href="/icon.svg"` starts with one `/` |
| both `test/content/content-scan.test.ts` | banned terms in text files of `public` (`.svg` included) and `index.html` | the file holds no word but SVG element and attribute names; no rule matches |
| `midnight-code-hunt/test/content/tokens.test.ts` | `#050607` in exactly one file under `src` | the icon is under `public`, not `src` |
| `dead-circuit-check/test/content/tokens.test.ts` | color literals in `src` and `index.html` | the tag holds no color; the file is under `public` |
| both `scripts/check-fonts.mjs` | `url(` with an address, and font-file addresses, in text files of `dist` | `dist/icon.svg` holds `http://www.w3.org/2000/svg`, which is neither in a `url(` nor a font-file address |
| both `scripts/check-bundle.mjs` | `fast-check` in `dist` | not in the file |
| `packages/checked-facts-mcp` `check:bundle` | its marker strings in each app's `dist` | not in the file |

Run in the outside copy with the icon files and tags: Midnight Code Hunt `test/content` and `scripts` 246 tests, Dead Circuit Check 290 tests, both builds, and all three `check:` scripts of each app passed with no edit (during the requirements round), and again in the full run of section 10.3. The inline data-address form failed both tests of `midnight-code-hunt/test/content/external.test.ts` in the same copy; it is not used (Gated Edit 6 (b), not chosen).

## 9. How each existing gate is met

| Gate | How it is met |
|---|---|
| `packages/trail-rung` `check:boundary` | The only change in the package is the two declarations of section 7.1: no color, no font name, `font-family` untouched, no import, no exported name. It printed `check-boundary: ok` in the outside copy. |
| `packages/book-map` `check:boundary` (new) | Section 1.5. The source uses `var(--rung-*)` only, imports `react` types and its own files only, names no forbidden word, and has none of the seven extra patterns. `check-boundary: ok` in the outside copy. |
| `packages/skeleton-core` `check:boundary` | It reads only the Core's own build; nothing in the Core changes. Passed: "13 file(s) scanned, no fast-check reference". |
| `check-static` (both apps) | It scans `src`, comments included, for `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`; for a deep Core import; for an import of `test` or `fixtures` from a non-test file; and for `fast-check` in a non-test file. The new imports are `@sentinel/book-map` (not a Core specifier) and `../logic/bookMarkers`; no network word is written in any new file or comment. |
| `check-bundle` (both apps) | It fails when a file of `dist` holds `fast-check`. The package's tests import `fast-check` and are not bundled; `icon.svg` does not hold it. |
| `check:fonts` (both apps) | It fails on a font address with `http` in `dist` text files and when `dist` holds no `.woff2`. The Strip uses the bundled Barlow Condensed 600 and 700 (no new import), and the package has no `@font-face` and no `url(` (boundary rule `image`). `icon.svg` holds no `url(` and no font file address. The six font files stay in `dist`. |
| `test/content/content-scan.test.ts` (both apps) | Every new string (section 3.4 and Requirement 5) was run against every rule of `test/support/bannedTerms.ts` in the requirements round and again in section 10.3: no match. The comments of new files say "marker" and "ribbon", never the banned word of D1, and no count phrase before "step". `public/icon.svg` holds no word. |
| `test/content/external.test.ts` (both apps) | Section 8.3. The package CSS holds no address (boundary rule `outside address`), and it is not under `src` of an app anyway. |
| `tokens.test.ts` (both apps) | No color literal is added under `src` or in `index.html`: the slot rule in `index.css` has none, and the package colors are `var(--rung-*)`. The icon colors are under `public`. |
| `contrast.test.ts` (both apps) | No token value changes, so every existing pair holds. The Strip uses only pairs these tests already hold: `ink`, `muted`, and `live` text on `plate` (dark: 15.11, 7.79, 10.51; Dead Circuit Check light: 17.40, 7.47, 5.54), and `dead` and `live` shapes on `plate` (dark: 3.15 and 10.51; light: 3.59 and 5.54). New files `test/content/bookMap.contrast.test.ts` restate the Strip's pairs as their own cases (MU-D11, DU-D14), so no line of the existing file changes. |
| `motion.test.ts` (both apps) | Midnight Code Hunt: the reduced-motion block of `index.css` stays and the regular expression keeps reading to the last brace; the new slot rules go before `:focus-visible`, so they sit before that block. Dead Circuit Check: no `animate-*` class is added. The package has no animation (boundary rule `motion`). |
| `readingLevel.test.ts` (both apps) | The new `PROSE` strings ("Guided needs no book. Timed is practice with your own book.", "Each marker lights when you find that place in the book.", and, in Dead Circuit Check, "Work a code calculation and see where its rule lives in the book.") were measured with the apps' own `analyzeText` in the requirements round and in section 10.3: each under 15 words a sentence, and the whole set at grade 7.0 or lower. "Book map" and "Try a Guided drill" are `FIXED` labels, which the test exempts. |
| `copy-rules.test.ts` (both apps) | No new string has a number before "step", a "step N of M", a percent, a time saved, or a word ending in "Lookup". In Midnight Code Hunt the new `FIXED.tryGuidedButton` holds "Guided" as a mode word, not next to a Method name or the words "Method" or "Lookup"; its key matches `/guided/i`, so the test "has no step count or progress counter in any Guided string" reads it, and it holds no count, no "n of m", and no slash. In Dead Circuit Check no new string holds "Guided" or "Timed". |
| The commit gate (`.kiro/hooks/commit-gate.json`, `.kiro/scripts/commit-gate.mjs`) | It runs Midnight Code Hunt `test/content` and `test/data`, Dead Circuit Check `test/content` and `src/data`, and the checked-facts `check:source`. Each of them passed in section 10.3. The new content and data tests of this spec (MU-D5, MU-D8 to MU-D11, MU-G1 to MU-G3, MU-G6, MU-G7, ML-D2, DU-D6, DU-D10, DU-D12, DU-D14, DU-G1, DU-G2) live in those folders, so the gate runs them too. |
| Conflict 3: `placement.guard.test.ts` (G06) | It walks from `.tr-rung` up to `<main>`. The slot is a sibling of the rung, so the chain is the same four elements; the two tightened gaps are `gap-2` tokens, which the guard allows. |
| Conflict 3: `band.guard.test.ts` (G12) | It computes the band's content width from `max-w-*` and `p*-*` classes up to `<main>`. The band and its ancestors keep their classes. |
| Conflict 3: `bandMargin.guard.test.ts` (G20) | It parses `index.css` rules with `([^{}]+)\{([^{}]*)\}` and finds the one rule that lists `[data-band="rung"]` and `#trail-panel-heading`. That rule is not touched; the new media blocks hold nested braces, so the pattern matches their inner rules only, whose selectors are `.book-map-slot...`. |
| Conflict 3: `readoutPin.guard.test.ts` (G07) | The bar keeps `sticky top-0`; no ancestor gains an overflow class; the band still follows the bar. |
| Conflict 3: `Readout.test.tsx` line 36 and `CountGrid.test.tsx` line 99 | The Readout keeps `py-2` and the Count_Grid keeps `gap-2`; the design does not touch either (Gated Edit 3 (d) is not needed). |
| Conflict 3: `LiveCalculator.desktop.test.tsx`, `LiveCalculator.order.test.tsx`, `targets.rung.test.tsx`, `accessibility.test.tsx` | The band stays before the columns and inside `[data-live]`; the DOM order of the parts is unchanged (the Strip is inside the band); no control is added; the 44 px and 8 px classes stay. All passed in section 10.3. |
| Conflict 4: the rung package tests and every test that reads `rung.css` | Section 7.4. |
| Conflict 5: `rungTokens.guard.test.ts` (G04) | Its existing cases are unchanged. Gated Edit 5 (c) adds a case: the names `book-map.css` reads are a subset of the names `rung.css` reads, and each is set in `index.css` from a theme token; with a planted name it fails. Passed in section 10.3. |
| Conflict 5: `noRungOverride.guard.test.ts` (G05) | The slot rule selects `.book-map-slot`, never a `.tr-` class; the package selects none either (boundary rule `rung selector`). |
| Conflict 5: `theme.rung.test.tsx`, `trailRung.look.test.ts` ("maps the --rung names in index.css") | No `--rung-*` name is added or removed in `index.css`; the package reads the existing eleven. |
| `scripts/packageDeps.test.ts`, both `scripts/check-fonts.test.ts` | Edited under Gated Edit 9 (c) (section 10): they now also name `@sentinel/book-map` and walk `packages/book-map/src`. The check-fonts test "pins the two font packages and the workspace package" still holds: the new dependency is exact (`0.1.0`) and its name holds no "font". |
| `scripts/rootVerify.test.ts` | It reads the root workspace list and `verify` script, which do not change. |

## 10. Every edit to an existing test, source, steering file, hook, or older spec

### 10.1 How the list was built

`edits.py` (kept in the tools folder outside the repository; Appendix B gives its contract) holds each edit as a file, a 1-based line, an exact old text that must occur once on that line, and the new text. `python3 edits.py check <repo>` reads the checkout, stops on any mismatch, and prints the list; `python3 edits.py apply <copy>` applies it bottom-up within each file. The list below is its output against this branch at commit `1caa07d297b9cc6a7e5082d7ac83e7cca6e06800`: 29 edits, 0 mismatches. The new texts are the texts of the approved Gated Edits of `requirements.md`, with the part (c) list of Gated Edit 2 as the founder changed it ("1, 2, 5, 6, and 9"). Gated Edit 10 is not approved and has no edit. Gated Edit 2 (e) has no edit: no shared fixture needed the id "box-fill-4-square" (section 10.3).

The edits that only add whole new files (the package, `bookMarkers.ts`, the smoke tests, the icon files, and the new test files of section 11) are not edits to existing files and are not in this list. The source edits of section 3.4 (the `bookMap` prop of `RungPanel`, the slot in `index.css`, the two `gap-2` tokens of `TrailPanel.tsx`, the sentence in `Shell.tsx`, the Try_Button in `DrillPicker.tsx`, the strings, the aliases, paths, dependency lines, and the `<link>` tags) are build code, not edits of an existing test, steering file, hook, or older spec; they are named in sections 2 to 8.

### 10.2 Count of edits, by Gated Edit

| Gated Edit | Older spec | Test | Source | Steering | Hook | Total |
|---|---|---|---|---|---|---|
| 1 | 1 | 1 | 0 | 0 | 0 | 2 |
| 2 | 4 | 0 | 0 | 0 | 0 | 4 |
| 3 | 2 | 0 | 0 | 0 | 0 | 2 |
| 4 | 1 | 0 | 1 | 0 | 0 | 2 |
| 5 | 1 | 1 | 0 | 1 | 0 | 3 |
| 6 | 0 | 1 | 2 | 0 | 0 | 3 |
| 7 | 1 | 0 | 0 | 0 | 0 | 1 |
| 8 | 0 | 0 | 0 | 5 | 1 | 6 |
| 9 | 2 | 4 | 0 | 0 | 0 | 6 |
| **Total** | **12** | **7** | **3** | **6** | **1** | **29** |

Of the 7 test edits, B02 and B15 change an expected value of an existing assertion; B28 and B29 widen the folder list of an existing check; B13, B26, and B27 add new cases or lines and change no existing assertion.

### 10.3 The list

```
EDIT LIST at commit 1caa07d297b9cc6a7e5082d7ac83e7cca6e06800

- B01. Gated Edit 1 (a). older spec. `.kiro/specs/midnight-code-hunt/requirements.md:165`
  Old: 7. THE Drill_Picker SHALL state that the user needs a printed or digital copy of the 2026 NEC to use the drills.
  New: 7. THE Drill_Picker SHALL show one string of two sentences, word for word: "Guided needs no book. Timed is practice with your own book."

- B02. Gated Edit 1 (b). test. `midnight-code-hunt/src/ui/DrillPicker.test.tsx:57`
  Old: toHaveTextContent("2026 NEC");
  New: toHaveTextContent("Guided needs no book.");

- B03. Gated Edit 2 (a). older spec. `.kiro/specs/midnight-code-hunt/requirements.md:164`
  Old: placed after this line and the NEC note and before the list of drills.
  New: placed after the sentence of criterion 7 and the button of criterion 11 (or after the sentence alone when the button is not shown) and before the list of drills.

- B04. Gated Edit 2 (b). older spec. `.kiro/specs/midnight-code-hunt/requirements.md:168`
  Old: 10. WHILE the build mode is production, THE Drill_Picker SHALL show zero Draft_Badge elements.
  New: 10. WHILE the build mode is production, THE Drill_Picker SHALL show zero Draft_Badge elements.
       11. WHEN the build's drill list holds the drill with id "box-fill-4-square", THE Drill_Picker SHALL show, after the sentence of criterion 7 and before the Spanish Book Terms control, one primary button with the visible text "Try a Guided drill". WHEN the user activates it, THE Midnight_Code_Hunt SHALL open the Guided_Screen for that drill with Index Keyword Lookup selected, exactly as the Guided button on that drill's card does. WHEN that drill is not in the list, THE button SHALL NOT be shown.

- B05. Gated Edit 2 (c). older spec. `.kiro/specs/midnight-code-hunt/requirements.md:518`
  Old: and the edits listed in Gated Edits 2, 6, 9, 11, 12, 13, 14, 16, and 17 of the trail-rung spec.
  New: and the edits listed in Gated Edits 2, 6, 9, 11, 12, 13, 14, 16, and 17 of the trail-rung spec and in Gated Edits 1, 2, 5, 6, and 9 of the book-map spec.

- B06. Gated Edit 2 (d). older spec. `.kiro/specs/spanish-book-terms/requirements.md:170`
  Old: SHALL be the only change to the Drill_Picker,
  New: SHALL be the only change that this spec makes to the Drill_Picker,

- B07. Gated Edit 3 (a). older spec. `.kiro/specs/instrument-panel/requirements.md:217`
  Old: THE hint and the citation SHALL stay under the rung.
  New: THE hint and the citation SHALL stay under the rung. THE Book Map of the book-map spec SHALL sit in the Rung_Band with the rung, as one strip directly above or directly below it.

- B08. Gated Edit 3 (b). older spec. `.kiro/specs/instrument-panel/requirements.md:299`
  Old: then the whole Trail_Panel, unchanged inside (its heading, the "Unconfirmed trail" label where it shows, the Method choice, the Rung_Band at full width, then the hint and the citation);
  New: then the whole Trail_Panel, unchanged inside except for the Book Map strip (its heading, the "Unconfirmed trail" label where it shows, the Method choice, the Rung_Band at full width, which holds the rung and the Book Map strip directly above or directly below it, then the hint and the citation);

- B09. Gated Edit 4 (a). older spec. `.kiro/specs/instrument-panel/requirements.md:302`
  Old: NOTHING SHALL be changed for this criterion and the case SHALL be listed under Blocked.
  New: NOTHING SHALL be changed for this criterion and the case SHALL be listed under Blocked. THE book-map spec (Requirement 6) carries out this criterion inside `packages/trail-rung`, and this criterion then holds.

- B10. Gated Edit 4 (b). source. `packages/trail-rung/src/rung.css:288`
  Old:   font-size: 1.5rem;
  New:   font-size: 1rem;
         letter-spacing: 0;

- B11. Gated Edit 5 (a). steering. `.kiro/steering/design-tokens.md:16`
  Old: - packages/trail-rung holds no color or font value. Each app sets the tokens the rung reads.
  New: - packages/trail-rung and packages/book-map hold no color or font value. Each app sets the tokens they read. The Book Map reads only the eleven --rung-* names the rung reads.

- B12. Gated Edit 5 (b). older spec. `.kiro/specs/instrument-panel/requirements.md:136`
  Old: The stylesheet reads them with no fallback value.
  New: The stylesheet reads them with no fallback value. THE Book_Map stylesheet reads only names of this list.

- B13. Gated Edit 5 (c). test (added case). `dead-circuit-check/test/guards/rungTokens.guard.test.ts:75`
  Old: });
  New: });
       
       describe("G04 Rung_Tokens, Book map (book-map Gated Edit 5 (c))", () => {
         const bookCss = read(join(APP_ROOT, "..", "packages", "book-map", "src", "book-map.css"));
       
         it("reads only names that rung.css reads, and every one of them is set from a theme token", () => {
           const rungNames = new Set(rungNamesRead(rungCss));
           const bookNames = rungNamesRead(bookCss);
           expect(bookNames.length).toBeGreaterThan(0);
           for (const name of bookNames) expect(rungNames.has(name), name).toBe(true);
           expect(rungTokenProblems(bookCss, indexCss, themeCss)).toEqual([]);
         });
       
         it("names a planted Book map stylesheet that reads a name rung.css does not read (planted case)", () => {
           const planted = `${bookCss}\n.bm-x { fill: var(--rung-planted); }\n`;
           const rungNames = new Set(rungNamesRead(rungCss));
           expect(rungNamesRead(planted).filter((n) => !rungNames.has(n))).toEqual(["--rung-planted"]);
         });
       });

- B14. Gated Edit 6 (c). source comment. `midnight-code-hunt/src/styles/theme.css:1`
  Old: /* Sentinel dark theme tokens. This is the only file in this app that defines color values. The shared trail rung package defines none and reads these tokens. */
  New: /* Sentinel dark theme tokens. This is the only file under src that defines color values. The shared trail rung and Book Map packages define none and read these tokens. The page icon file in public holds copies of values from this file. */

- B15. Gated Edit 6 (c). test. `midnight-code-hunt/test/content/trailRung.look.test.ts:54`
  Old: "/* Sentinel dark theme tokens. This is the only file in this app that defines color values. The shared trail rung package defines none and reads these tokens. */",
  New: "/* Sentinel dark theme tokens. This is the only file under src that defines color values. The shared trail rung and Book Map packages define none and read these tokens. The page icon file in public holds copies of values from this file. */",

- B16. Gated Edit 6 (c). source comment. `dead-circuit-check/src/styles/theme.css:2`
  Old: Sentinel theme tokens. This is the only file in this app that defines color values. The shared trail rung package defines none and reads --rung-* names that src/styles/index.css sets from these tokens.
  New: Sentinel theme tokens. This is the only file under src that defines color values. The shared trail rung and Book Map packages define none and read --rung-* names that src/styles/index.css sets from these tokens. The page icon file in public holds copies of values from this file.

- B17. Gated Edit 7. older spec. `.kiro/specs/midnight-code-hunt/requirements.md:444`
  Old: the Guided step flow, and the rung of the trail-rung spec.
  New: the Guided step flow, the rung of the trail-rung spec, and the Book Map of the book-map spec.

- B18. Gated Edit 8 (a). steering. `.kiro/steering/structure.md:11`
  Old: trail-rung/            # Shared rung view (React), used by both apps
  New: trail-rung/            # Shared rung view (React), used by both apps
       <U+2502>   <U+251C><U+2500><U+2500> book-map/              # Shared Book Map view (React), used by both apps

- B19. Gated Edit 8 (a). steering. `.kiro/steering/structure.md:17`
  Old: **one shared rung view** (`packages/trail-rung`), 
  New: **one shared rung view** (`packages/trail-rung`), **one shared Book Map view** (`packages/book-map`), 

- B20. Gated Edit 8 (a). steering. `.kiro/steering/structure.md:27`
  Old: - `packages/trail-rung` holds the shared rung view only. It contains no electrical-code name, no app-specific name, and no color or font value. Each app sets the tokens it reads.
  New: - `packages/trail-rung` holds the shared rung view only. It contains no electrical-code name, no app-specific name, and no color or font value. Each app sets the tokens it reads.
       - `packages/book-map` holds the shared Book Map view only. It contains no electrical-code name, no app-specific name, no code-book word, and no color or font value. Each app sets the tokens it reads.

- B21. Gated Edit 8 (b). steering. `.kiro/steering/tech.md:16`
  Old: `packages/trail-rung`, `packages/checked-facts-mcp`
  New: `packages/trail-rung`, `packages/book-map`, `packages/checked-facts-mcp`

- B22. Gated Edit 8 (c). steering. `.kiro/steering/kiro-workflow.md:11`
  Old: .kiro/hooks/skeleton-core-tests-on-save.json and .kiro/hooks/trail-rung-tests-on-save.json: run
  New: .kiro/hooks/skeleton-core-tests-on-save.json, .kiro/hooks/trail-rung-tests-on-save.json, and .kiro/hooks/book-map-tests-on-save.json: run

- B23. Gated Edit 8 (d). hook (new file). `.kiro/hooks/book-map-tests-on-save.json`
  New: {
         "version": "v1",
         "hooks": [
           {
             "name": "book-map tests on save",
             "description": "Runs the book-map checks whenever a .ts, .tsx, or .css file under packages/book-map/ is saved.",
             "trigger": "PostFileSave",
             "matcher": "packages/book-map/.*\\.(ts|tsx|css)$",
             "action": {
               "type": "command",
               "command": "npm run verify --workspace @sentinel/book-map"
             },
             "timeout": 120
           }
         ]
       }

- B24. Gated Edit 9 (a). older spec. `.kiro/specs/dead-circuit-check/requirements.md:32`
  Old: and `packages/trail-rung`, the shared rung view, which `dead-circuit-check` imports through its exported view, sweep, and types.
  New: and `packages/trail-rung`, the shared rung view, which `dead-circuit-check` imports through its exported view, sweep, and types, and `packages/book-map`, the shared Book Map view, which `dead-circuit-check` imports through its exported view and types.

- B25. Gated Edit 9 (b). older spec. `.kiro/specs/dead-circuit-check/requirements.md:140`
  Old: SHALL declare `@sentinel/skeleton-core`, `@sentinel/trail-rung`, `@fontsource/barlow-condensed` 5.3.0,
  New: SHALL declare `@sentinel/skeleton-core`, `@sentinel/trail-rung`, `@sentinel/book-map`, `@fontsource/barlow-condensed` 5.3.0,

- B26. Gated Edit 9 (c). test (added line). `dead-circuit-check/scripts/packageDeps.test.ts:17`
  Old:     expect(pkg.dependencies["@sentinel/trail-rung"]).toBe("0.1.0");
  New:     expect(pkg.dependencies["@sentinel/trail-rung"]).toBe("0.1.0");
           expect(pkg.dependencies["@sentinel/book-map"]).toBe("0.1.0");

- B27. Gated Edit 9 (c). test (added line). `dead-circuit-check/scripts/packageDeps.test.ts:33`
  Old:     expect(ts).toContain('"@sentinel/trail-rung": ["../packages/trail-rung/src/index.ts"]');
  New:     expect(ts).toContain('"@sentinel/trail-rung": ["../packages/trail-rung/src/index.ts"]');
           expect(vite).toContain("../packages/book-map/src/index.ts");
           expect(ts).toContain('"@sentinel/book-map": ["../packages/book-map/src/index.ts"]');

- B28. Gated Edit 9 (c). test. `midnight-code-hunt/scripts/check-fonts.test.ts:107`
  Old: path.join(REPO, "packages", "trail-rung", "src")]) {
  New: path.join(REPO, "packages", "trail-rung", "src"), path.join(REPO, "packages", "book-map", "src")]) {

- B29. Gated Edit 9 (c). test. `dead-circuit-check/scripts/check-fonts.test.ts:107`
  Old: path.join(REPO, "packages", "trail-rung", "src")]) {
  New: path.join(REPO, "packages", "trail-rung", "src"), path.join(REPO, "packages", "book-map", "src")]) {

COUNTS by Gated Edit and kind: {"1": {"older": 1, "test": 1}, "2": {"older": 4}, "3": {"older": 2}, "4": {"older": 1, "source": 1}, "5": {"older": 1, "steering": 1, "test": 1}, "6": {"source": 2, "test": 1}, "7": {"older": 1}, "8": {"hook": 1, "steering": 5}, "9": {"older": 2, "test": 4}}
TOTAL 29 edits; mismatches 0
```

### 10.4 The run in the outside copy

In the outside copy (the repository at `c6fe93e`, copied outside the repository folder), the build of this design was made with a plain stand-in Strip: the package of section 1 with its view, stylesheet, boundary check, and three test files (25 tests); `bookMarkers.ts` and the `RungPanel`, `GuidedScreen`, `TrailPanel`, `Shell`, and `DrillPicker` changes of sections 3 to 5; the new strings; the slot rules; the icon files and `<link>` tags; the meter change; the aliases, paths, and dependency lines; the alias smoke tests; one `npm install`; and then `python3 edits.py apply`, all 29 edits. The new tests of section 11 other than the package's were not written for this run. Then the root `npm run verify`. Exit code 0. Each workspace, in the order npm ran them:

| Workspace | Steps run | Result |
|---|---|---|
| `@sentinel/book-map` | typecheck; check:boundary (`check-boundary: ok`); test | 3 files, 25 tests passed |
| `@sentinel/checked-facts-mcp` | typecheck; test; check:source (`source scan passed`); check:bundle (builds both apps, reads their `dist`) | 50 files, 244 tests passed; both checks passed |
| `@sentinel/skeleton-core` | typecheck; test; build; build:test-utils; check:boundary | 21 files, 130 tests passed; "13 file(s) scanned, no fast-check reference" |
| `@sentinel/trail-rung` | typecheck; check:boundary (`check-boundary: ok`); test | 6 files, 49 tests passed |
| `midnight-code-hunt` | typecheck; check:static; test; build; check:bundle; check:fonts | 91 files, 830 tests passed (829 before, plus the alias smoke test); build, bundle, and fonts passed |
| `dead-circuit-check` | typecheck; check:static; test; build; check:bundle; check:fonts | 157 files, 1084 tests passed (1081 before, plus the alias smoke test and the two cases of B13); build, bundle, and fonts passed |

The two "before" numbers above (829 for `midnight-code-hunt` and 1081 for `dead-circuit-check`) differ from the founder side's counts on main at commit `806b942` (828 and 1079) and are not confirmed; the build report settles them (N3, M2; N4 rule 7).

So every edit of the list, together with the stand-in build, leaves every existing test passing, the three Spanish Book Terms test files with no assertion changed, and the commit gate's five steps passing. The outside copy is deleted after the design commit.

## 11. Test plan

Every test below is new, except the existing tests that section 9 shows still pass and the edits of section 10. Property tests use fast-check with `numRuns` of at least 100 set in the file. No test holds a count of the shipped data as a literal; the shipped data is read only by P7 (ML-P5, DL-P5), the list tests ML-D2 and DL-D2, the layout tests MU-D5 and DU-D6 (through the list tests' helpers), and the guards that read names and numbers at run time. Fixture drills come from `midnight-code-hunt/test/fixtures` (for example `guidedKeywordSectionWhyDrill`, `articleWithPartsDrill`), and fixture Data_Sets from `dead-circuit-check/test/fixtures`; MU-D7 adds a fixture drill with the id "box-fill-4-square" in a new fixture file of its own, so no shared fixture list changes (Gated Edit 2 (e) stays unused). The "Covers" column names criteria of `requirements.md` as `R<requirement>.<criterion>`. IDs: `BM` is the Book Map package, `TR` the rung package, `ML` and `MU` Midnight Code Hunt logic and UI or content, `DL` and `DU` Dead Circuit Check logic and UI or content, `B` a build-report check.

### 11.1 Property tests

| ID | Kind | File | What it checks | Covers | Planted_Case |
|---|---|---|---|---|---|
| BM-P5 | property | `packages/book-map/src/BookMap.property.test.tsx` | For any list of 0 to 8 markers (unique generated keys, any labels including long, accented, and markup-like text, optional values, lit flags) and any label and sentence: no error; one marker per entry in order; each label and value shown exactly; a value span if and only if a value is given; `data-lit` exactly on the lit entries; the text is the supplied words only; no focusable element, role, live region, or heading. Also lists of 9 to 20 render with no error. | R1.7, R1.8, R1.14, R8.6 | - |
| BM-P6 | property | `packages/book-map/src/BookMap.whole.property.test.tsx` | For any generated value of 1 to 24 characters (letters, punctuation, characters outside the Basic Multilingual Plane, and whitespace characters such as space, tab, no-break space, and em space), the value span carries `data-whole="true"` exactly when the value has no whitespace character or is at most 10 characters long, by the rule of section 1.3 written again in the test; its text is the value. | R4.11 | - |
| ML-P1 | property | `midnight-code-hunt/src/logic/bookMarkers.property.test.ts` | For any generated contacts (any states, labels, positions, with and without `pickText`) and any frame: the markers equal the contacts in number and order; each key is `c<position>`, each label the `stepLabel`, each value the `pickText` and absent when it is absent. | R2.2, R8.2 | - |
| ML-P2 | property | same file | A marker is lit if and only if `frame.drawn[i] ?? state` is "closed", for `sweepFrame` at every tick from 0 to the last, for `staticFrame` powered and unpowered, and for a frame whose `drawn` list is shorter than the contacts. | R2.4, R8.3 | - |
| ML-P3 | property | same file | Along a sweep of any generated states, the set of lit markers never loses a member from one tick to the next, and the last tick shows the final state. | R2.6, R8.7 | - |
| ML-P4 | property | same file | The same input gives equal output; a deep-frozen input does not throw and is unchanged. | R2.1, R2.10, R8.5 | - |
| ML-P5 | property | `midnight-code-hunt/src/logic/bookMarkers.real.property.test.ts` | For every shipped drill and Method (read at run time) and any prefix of its correct path: the markers built from the real `viewFlow` and `pendingContacts` and `staticFrame(..., false)` are the accepted picks, all lit, then the one awaiting contact, unlit with no value; each value equals the option `text` of the step engine (the English text), so the Spanish wording is never a marker value. | R2.3, R2.8, R8.8 | - |
| DL-P1 | property | `dead-circuit-check/src/logic/bookMarkers.property.test.ts` | For any generated contacts (trail and check in any order and states) and any frame: the markers equal the trail contacts in number and order, with each key, label, and `pick` as value. | R2.2, R8.2 | - |
| DL-P2 | property | same file | Lit if and only if drawn Closed at every tick of `sweepFrame` and in both static frames; the lit set never shrinks along a sweep; the last tick shows the final state. | R2.4, R2.6, R8.3, R8.7 | - |
| DL-P3 | property | same file | No marker carries the key or the label of a check contact, in any state. | R2.9, R8.4 | - |
| DL-P4 | property | same file | Same input, equal output; a deep-frozen input is unchanged. | R2.1, R2.10, R8.5 | - |
| DL-P5 | property | `dead-circuit-check/src/logic/bookMarkers.real.property.test.ts` | For every shipped Data_Set and Method (read at run time) and any generated check statuses, including no result (the result generator of `test/support/rungArbitraries.ts`): the markers built from the real `buildRungModel` and its static frame equal the rows of `rowsFor` in number, order, label, and value. | R2.9, R8.8 | - |
| DL-P6 | property | `dead-circuit-check/src/logic/meterReading.property.test.ts` | For inputs generated inside each input's declared range of each shipped Data_Set (counts from `ranges`, keys from the Data_Set), the meter reading of `summarize(...).meter.reading` is never longer than the longest reading the Meter holds on one line, computed by DU-G8's function from `rung.css` at test time. | R6.1, R6.2 | - |

### 11.2 Deterministic tests

| ID | Kind | File | What it checks | Covers | Planted_Case |
|---|---|---|---|---|---|
| BM-D1 | deterministic | `packages/book-map/src/BookMap.test.tsx` | The head row is one `p.bm-head` holding the label span and the sentence span in that order (the one compact top row), above `.bm-book`; one marker per entry in order; a lit ribbon is a `path` with `data-piece="ribbon"` and an unlit one a `rect` with `data-piece="outline"`, and the stylesheet gives the lit ribbon `stroke-width: 3` and the lit label weight 700; a marker with no value has no value span; `.bm-book` has `aria-hidden="true"`; no `tabindex`, role, live region, heading, button, link, or input; an empty list draws the book and the head row; the stylesheet's fixed heights add up to 90 px (at most 96); no `@keyframes`, animation, transition, perspective, shadow, or filter; `overflow-wrap: break-word`, never `anywhere`; one media block only, `48rem`, which only stops the wrap. | R1.7, R1.8, R1.9, R1.12, R1.13, R1.14, R1.17, R1.18, R3.6, R3.10, R4.12, R5.5 | - |
| BM-D2 | deterministic | `packages/book-map/scripts/packageFacts.test.ts` | `package.json`: name, version 0.1.0, `private`, `type`, `exports` "./src/index.ts", `peerDependencies.react` "19.3.1", no `dependencies`, every dev package also in `packages/trail-rung/package.json` at the same version, the four scripts with `verify` running the other three. | R1.1, R1.2, R1.3 | - |
| BM-D3 | deterministic | `packages/book-map/src/BookMap.test.tsx` | The public surface: `index.ts` exports `BookMap` and the types only; the props are `label`, `note`, `markers`; a marker is `key`, `label`, `value?`, `lit`; `BookMap.tsx` calls no React hook (`use[A-Z]` absent) and imports only `react` and `./types`. | R1.5, R1.7, R2.7 | - |
| BM-D4 | deterministic | `packages/book-map/src/BookMap.test.tsx` | Changing the `--rung-*` values on the root changes no markup (as `check-boundary.test.ts` of the rung package does). | R1.11 | - |
| BM-D5 | deterministic | `packages/book-map/src/BookMap.whole.test.tsx` | The rule of section 1.3 at its edges, with generated strings: a value with no whitespace is kept whole at every length tried (1, 10, 11, and 40 characters); a value of exactly 10 characters with whitespace is kept whole; a value of 11 characters with whitespace is not; length counts code points, not UTF-16 units; a marker with no value renders no value element. | R4.11 | - |
| BM-D6 | deterministic | `packages/book-map/src/bookMapWhole.css.test.tsx` | `book-map.css`: the rule `.bm-marker-value[data-whole="true"]` sets `white-space: nowrap`; no other rule sets `white-space`; with the stylesheet in the document, a marked value computes `white-space: nowrap` and an unmarked one `normal`; the one media block (48rem) is still the last thing in the file and holds only `.bm-book { flex-wrap: nowrap; }`. | R3.6, R4.11 | - |
| TR-D8 | deterministic | `packages/trail-rung/src/meter.layout.test.ts` | `.tr-meter::first-line` has `font-size` of at least 1rem (read and converted), `letter-spacing: 0`, and the number token for `font-family`; `.tr-meter` keeps `letter-spacing: 0.05em`, `overflow-wrap: break-word`, its padding and border; `.tr-end` keeps `flex: 0 0 12rem` in both media blocks; the `RungView` meter markup is the reading, a space, `<br>`, and the state word. | R6.3, R6.4, R6.7, R9.12 | - |
| ML-D2 | deterministic | `midnight-code-hunt/test/data/bookMap.lists.test.ts` | Reads `DRILL_LIBRARY` at run time, walks every Guided path, and fails if any lookup list is longer than 8; exports the longest list for MU-D5. | R1.8, R3.7 | - |
| MU-D1 | deterministic | `midnight-code-hunt/src/ui/GuidedScreen.bookMap.test.tsx` | On the Guided screen of fixture drills: `.book-map-slot` is the next element sibling of `.tr-rung`; its `data-steps` equals the rung's; the markers equal the rung contacts in label and value; a right pick lights its marker in the same render in which its contact shows Closed; a wrong pick changes no marker; the awaiting contact gives an unlit marker with no value; no marker for a click not reached; the head row holds `FIXED.bookMapLabel` and `PROSE.bookMapNote`; the dark tokens are the ones of `index.css`. | R2.8, R3.3, R5.5, R9.1, R9.2, R9.6 | - |
| MU-D2 | deterministic | `midnight-code-hunt/src/ui/GuidedScreen.bookMap.test.tsx` | With the counting clock of `test/support/resultHarness.tsx`, a whole Guided run with the Strip starts no interval (as `GuidedScreen.rung.test.tsx` checks for the rung); with `matchMedia` set to reduce, the markers are the same at first render. | R2.5, R2.6, R9.3 | - |
| MU-D3 | deterministic | `midnight-code-hunt/src/ui/SpanishTerms.bookMap.test.tsx` | With Spanish Book Terms on and a fixture pack that has wording for the picks: the rung shows the wording; the Strip holds no `[lang]` element and no edition-label span; each marker value equals the English text; the Strip's HTML is the same with the feature on and off. | R2.3, R9.6 | - |
| MU-D4 | deterministic | `midnight-code-hunt/src/ui/bookMap.screens.test.tsx` | No `.bm-strip` on the Drill_Picker, the Timed drill screen, the Timed result screen, and the Guided end screen. | R3.1, R9.10 | - |
| MU-D5 | deterministic | `midnight-code-hunt/test/content/bookMapSlot.css.test.ts` | Reads `rung.css` and `index.css`: the slot's media thresholds, the `data-steps` lists of each block, the width expression, and the margin expression equal the rung's; for the longest list of ML-D2 and every count it produces, the expected layout of the slot equals the rung's at 320, 390, 1000, 1104, 1180, 1280, and 1920; the slot sets no other width; `book-map.css` sets no width. | R3.4, R3.5, R3.7, R4.11, R4.12, R9.8 | - |
| MU-D6 | deterministic | `midnight-code-hunt/src/ui/bookMap.access.test.tsx` | On the Guided screen: the list of focusable elements equals the list without the Strip (none inside `.bm-strip`), and the keyboard moves through it in DOM order; the number of `[aria-live]` elements equals the number without the Strip; the rung list holds each contact's label, pick, and state word once; `.bm-book` is `aria-hidden`; one `<h1>`; `lang="en"`. | R3.8, R3.9, R3.10, R3.11, R9.9 | - |
| MU-D7 | deterministic | `midnight-code-hunt/src/ui/DrillPicker.try.test.tsx` | With a fixture list that holds the id: the picker section's children in order (benefit, new sentence, Try_Button, Spanish label, three lines, list); the button is a native `<button>`, text "Try a Guided drill", accessible name holding it, `bg-primary text-night`, `min-h-[44px] min-w-[44px]`; Enter, Space, and click open the Guided screen of that drill with Index Keyword Lookup checked; no storage write. Without the id: no button, the rest unchanged. No `svg` and no `.bm-strip` on the picker. | R3.12, R4.1, R4.2, R4.3, R4.4, R4.5, R9.7 | - |
| MU-D8 | deterministic | `midnight-code-hunt/test/content/bookMap.copy.test.ts` | `FIXED.bookMapLabel`, `PROSE.bookMapNote`, `PROSE.pickerNecNote`, `FIXED.tryGuidedButton` equal the founder strings character for character, each once in `strings.ts`, in the group named; the old NEC sentence is in no file of the app; the benefit sentence and the three Spanish lines are unchanged; the package source holds none of the strings; each new string passes every rule of `bannedTerms.ts`, the step-count and savings patterns, and the reading-level measure. | R5.1, R5.2, R5.3, R5.6, R5.7, R5.9, R9.11 | - |
| MU-D9 | deterministic | `midnight-code-hunt/test/content/bookMap.meter.test.ts` | The Midnight Code Hunt readings (`FIXED.meterLitReading`, `FIXED.meterOpenReading`) fit the Meter on one line by the function of DU-G8, with the numbers read from `rung.css`. | R6.1, R6.2, R6.5, R9.12 | - |
| MU-D10 | deterministic | `midnight-code-hunt/test/content/pageIcon.test.ts` | `public/icon.svg` of both apps: one `rect` and one `path`, whole-number coordinates only, no `text` element, every bar at least 2 units wide, the same `d` in both files, and fill values equal to the named tokens of each app's `theme.css` (read at test time). | R7.1, R7.2, R9.13 | - |
| MU-D11 | deterministic | `midnight-code-hunt/test/content/bookMap.contrast.test.ts` | The Strip's pairs: `ink`, `muted`, `live` text on `plate` at 4.5; `dead` and `live` shapes on `plate` at 3.0. | R9.14 | - |
| MU-D12 | deterministic | `midnight-code-hunt/src/alias.book-map.smoke.test.ts` | `@sentinel/book-map` resolves through the alias. | R1.3 | - |
| DL-D2 | deterministic | `dead-circuit-check/test/data/bookMap.lists.test.ts` | Reads `shippedEntries()` at run time: no trail of any Method is longer than 8; exports the longest. | R1.8, R3.7 | - |
| DU-D2 | deterministic | `dead-circuit-check/src/ui/TrailPanel.bookMap.test.tsx` | For every shipped Data_Set and Method (read at run time): the slot is the next sibling of `.tr-rung` inside `[data-band="rung"]`; the markers equal the trail rows; a Method change updates them at once and starts no sweep; no check label appears; an invalid input keeps the trail markers; the head row holds the two strings. | R2.9, R3.2, R3.3, R5.5, R9.1, R9.5 | - |
| DU-D3 | deterministic | `dead-circuit-check/src/ui/RungPanel.bookMap.sweep.test.tsx` | With the fake tick source of `test/support/fakeTicker.ts`: on a Preset activation and on the first Preset loaded by default, at every tick the lit markers are the trail contacts drawn Closed; the number of intervals equals the number without the Strip. | R2.5, R2.6, R9.4 | - |
| DU-D4 | deterministic | `dead-circuit-check/src/ui/RungPanel.bookMap.reduced.test.tsx` | Reduced motion: the final markers at first render and no interval. | R2.6, R9.3 | - |
| DU-D5 | deterministic | `dead-circuit-check/src/ui/bookMap.screens.test.tsx` | No `.bm-strip` on the step screens, the step end screen, the Preset prompt, the production empty message, and the waiting message. | R3.2, R9.10 | - |
| DU-D6 | deterministic | `dead-circuit-check/test/content/bookMapSlot.css.test.ts` | As MU-D5, for Dead Circuit Check (with the helpers of `test/support/placement.ts`), plus the slot's `margin-top: 0.5rem`. | R3.4, R3.5, R3.7, R4.11, R9.8 | - |
| DU-D7 | deterministic | `dead-circuit-check/src/ui/bookMap.access.test.tsx` | On the Live screen: one polite live region; the focusable list equals the list without the Strip; the rung list holds each label, pick, and state word once; `.bm-book` is `aria-hidden`; one `<h1>`. | R3.8, R3.9, R3.10, R3.11, R9.9 | - |
| DU-D8 | deterministic | `dead-circuit-check/src/ui/bookMap.targets.test.tsx` | Theme, Mode, Calculator, Preset, and Method controls keep their visible labels, accessible names, the 44 px classes, and at least `gap-2`; the two Trail_Panel gaps are `gap-2`. | R3.12, R4.9 | - |
| DU-D9 | deterministic | `dead-circuit-check/src/ui/Shell.lead.test.tsx` | `PROSE.appLead` is the element right after the `<h1>` in the header on the Live screen, each step screen, the end screen, the production empty message, and the waiting message; on the first screen the DOM order is the title, the sentence, Theme, the switcher link, Mode, Calculator, the Readout, the Presets, the Trail_Panel heading, Method, the rung, the Strip. | R4.8, R5.4, R9.7 | - |
| DU-D10 | deterministic | `dead-circuit-check/test/content/bookMap.copy.test.ts` | `FIXED.bookMapLabel`, `PROSE.bookMapNote`, `PROSE.appLead` equal the founder strings, once each, in the group named; `strings.ts` stays ASCII; the old NEC sentence is in no file of the app; the package holds none of the strings; each passes the copy rules and the reading-level measure. | R5.1, R5.2, R5.6, R5.7, R5.9, R9.11 | - |
| DU-D12 | deterministic | `dead-circuit-check/test/content/pageIcon.test.ts` | As MU-D10 for this app's file and tokens, and the `<link rel="icon">` names it. | R7.1, R7.2, R9.13 | - |
| DU-D13 | deterministic | `dead-circuit-check/src/ui/theme.bookMap.test.tsx` | Dark on load, then light after the Theme_Changer: every `--rung-*` name `book-map.css` reads is set under `:root`; the markers and the Calculator, inputs, Preset, and mode stay; no sweep starts. | R1.11, R9.2 | - |
| DU-D14 | deterministic | `dead-circuit-check/test/content/bookMap.contrast.test.ts` | The Strip's pairs in both themes, with the token parser of the existing contrast test. | R9.14 | - |
| DU-D15 | deterministic | `dead-circuit-check/src/alias.book-map.smoke.test.ts` | `@sentinel/book-map` resolves through the alias. | R1.3 | - |

### 11.3 Guard tests

Each guard is a function that takes its input (a text, an element, a list of paths, or a folder) and returns the offenders; its paired test feeds it the Planted_Case and expects a failure that names the offender. The build report adds one real-file proof for each (B-6).

| ID | Kind | File | What it checks | Covers | Planted_Case |
|---|---|---|---|---|---|
| BM-G5 | guard | `packages/book-map/scripts/check-boundary.test.ts` | G-E and G-K: the boundary scan of section 1.5 on the real package and on temporary folders. | R1.4, R1.5, R1.9, R1.10, R1.13, R1.15, R1.16, R10.2 | One temporary file for each rule: `fill: #f5c400`; `font-family: Barlow`; `var(--rung-live, red)`; an import of `@sentinel/trail-rung` and of `../../midnight-code-hunt/src/x`; `fetch('/x')`; `localStorage`; `export const drillMarker`; `perspective(40px) rotateX(10deg)`; `box-shadow`; `transition: fill 1s`; `<img />`; `@font-face`; `"https://example.invalid"`; `.tr-step { padding: 0; }`; `window.innerWidth`; `aria-live="polite"`. |
| BM-G6 | guard | `packages/book-map/src/bookMapWhole.guard.test.ts` | Only a value kept whole is held on one line (N5): no rule of `book-map.css` whose selector does not require `[data-whole="true"]` sets `white-space` to `nowrap` or `pre`, `text-wrap` or `text-wrap-mode` to `nowrap`, or `word-break` to `keep-all`; and `BookMap.tsx` writes `data-whole` in one place only. | R4.11 | A stylesheet text with `.bm-marker-value { white-space: nowrap; }`; a view text that writes `data-whole` a second time. Real-file proof: add `white-space: nowrap;` to the `.bm-marker-value` rule of `book-map.css`. |
| MU-G1 | guard | `midnight-code-hunt/test/content/bookMap.vocabulary.test.ts` | G-A with this app's lists, read at test time: the level names (`FIXED.step*`), the Method names (`FIXED.methodIndex`, `FIXED.methodToc`), the app names (`FIXED.appTitle`, `FIXED.switcherLinkText`), the rules of `bannedTerms.ts`, and the code-book numbers (every token of the form two or three digits, a point, and digits, with any parenthesized parts, in the citations, answers, and trail values of `DRILL_LIBRARY`, and every decimal table value outside a CSS size or an SVG geometry attribute), against every non-test file of `packages/book-map/src`, comments included. | R1.6 | A temporary folder with a file whose comment holds `FIXED.stepChapter` and the first citation number of `DRILL_LIBRARY`, both read at test time. |
| DU-G1 | guard | `dead-circuit-check/test/guards/bookMapVocabulary.guard.test.ts` | G-A with this app's lists: the level names (`rowLabel` of each `ALLOWED_LEVELS` entry of the Core and "Keyword"), `METHOD_LABELS`, the calculator names (`calcLabel` of `shippedEntries()`), `FIXED.appTitle`, `FIXED.switcherLinkText`, the rules of `bannedTerms.ts`, and the numbers of the citations, trails, rule sources, and decimal table values of the Data_Sets. | R1.6 | A temporary folder with a file holding the first `calcLabel` and the box fill citation number, read at test time. |
| MU-G2 | guard | `midnight-code-hunt/test/content/bookMap.word.test.ts` | G-B: the banned word of the Banned_Word_Rule (taken from the rule's own pattern at test time, so this file does not hold it) is in no text file of the app (the folders of the content scan), of `packages/book-map`, or of this spec's new test files, and in no file name there. | R5.8, R7.6 | A temporary file whose text holds the word, and one whose name holds it, both built at test time from the rule's sample string. |
| DU-G2 | guard | `dead-circuit-check/test/guards/bookMapWord.guard.test.ts` | G-B for this app's folders. | R5.8, R7.6 | As MU-G2. |
| MU-G3 | guard | `midnight-code-hunt/test/content/bookMap.outside.test.ts` | G-C: `packages/book-map`, each app's `index.html`, `public`, and `src` hold no `@font-face`, no font or license file, no font name outside the theme files, no `url(` or `@import` to another origin, and no address beginning `http` or `//` other than `SENTINEL_URL` and the SVG namespace inside `public/icon.svg`; `checkFonts` fails on a temporary `dist`. | R1.9, R7.4 | A temporary stylesheet with `@font-face { src: url(https://example.invalid/x.woff2) }`; a temporary `dist` with that address and no `.woff2`. |
| MU-G4 | guard | `midnight-code-hunt/test/content/bookMap.images.test.ts` | G-D: the image files of the repository (`svg`, `png`, `jpg`, `jpeg`, `gif`, `webp`, `avif`, `ico`, `bmp`, outside `node_modules`, `dist`, and `.git`) are exactly the two `public/icon.svg` files. | R1.9, R7.5 | The list of paths with `packages/book-map/src/x.png` added, and with a second `.svg` in `public`. |
| MU-G5 | guard | `midnight-code-hunt/test/content/bookMap.purity.test.ts` | G-F and G-G: `src/logic/bookMarkers.ts` and the files it imports name no React, clock, or store module and use no `Date`, `Math.random`, storage, `document`, `window`, `setTimeout`, or `setInterval`; `RungPanel.tsx` and `GuidedScreen.tsx` call `useRungSweep` at most once, call no `requestAnimationFrame` or timer, and no hook names `bookMarkers` or `BookMap`. | R2.1, R2.5, R2.7 | A temporary model file that calls `Date.now()`; one that calls `setInterval`; a copy of `RungPanel.tsx` with a second `useRungSweep` call. |
| DU-G4 | guard | `dead-circuit-check/test/guards/bookMapPurity.guard.test.ts` | G-F and G-G for `src/logic/bookMarkers.ts`, `RungPanel.tsx`, and `TrailPanel.tsx`. | R2.1, R2.5, R2.7 | As MU-G5. |
| MU-G6 | guard | `midnight-code-hunt/src/ui/bookMap.region.test.tsx` | G-H: under `.bm-strip` of a rendered screen, no `role`, `aria-live`, `aria-atomic`, `tabindex`, heading, button, link, or input. | R1.14, R3.9, R3.11 | Markup with `aria-live="polite"` on the Strip; with `tabindex="0"`; with an `<h2>`. |
| DU-G3 | guard | `dead-circuit-check/test/guards/bookMapRegion.guard.test.ts` | G-H on the rendered Live screen of each shipped Calculator. | R1.14, R3.9 | As MU-G6. |
| MU-G7 | guard | `midnight-code-hunt/test/content/bookMap.rungSelector.test.ts` | G-I: no stylesheet or class string of the app `src` or of `packages/book-map/src` selects a `.tr-` class (the pattern of `noRungOverride.guard.test.ts`). | R1.16, R3.4 | A temporary stylesheet with `.tr-step { padding: 0; }`. |
| MU-G8 | guard | `midnight-code-hunt/src/ui/bookMap.placement.test.tsx` | G-J: on the Guided screen, the slot is the next sibling of `.tr-rung` with the same parent; that parent is the `flex-col` section; no element shares a line with the rung (no `flex-row`, grid, or `flex` without `flex-col` on the parent). | R3.3, R3.5 | Markup that wraps the rung and the slot in `<div class="flex">`. |
| DU-G5 | guard | `dead-circuit-check/test/guards/bookMapPlacement.guard.test.ts` | G-J: as MU-G8 inside the band, plus `placementProblems` and `bandProblems` of the existing guards with the Strip present, on each shipped Calculator. | R3.3, R3.5 | Markup that wraps the rung and the slot in `<div class="flex">`; a band with `max-w-3xl`. |
| MU-G9 | guard | `midnight-code-hunt/test/content/bookMap.hosts.test.ts` | G-L: only `RungPanel.tsx` imports `@sentinel/book-map`, and only `GuidedScreen.tsx` passes `bookMap` to it. | R3.1 | A temporary copy of `ResultScreen.tsx` that passes `bookMap`. |
| DU-G6 | guard | `dead-circuit-check/test/guards/bookMapHosts.guard.test.ts` | G-L: only `RungPanel.tsx` imports the package, and only `TrailPanel.tsx` passes `bookMap`. | R3.2 | A temporary copy of `StepEndScreen.tsx` that passes `bookMap`. |
| MU-G10 | guard | `midnight-code-hunt/test/content/pageIcon.link.test.ts` | G-M: `index.html` has one `<link rel="icon" type="image/svg+xml">` whose `href` is a path with one leading slash and names a file of `public`. | R7.2, R7.3 | A link to a file that is not there; a link with `href="//example.invalid/i.svg"`. |
| DU-G7 | guard | `dead-circuit-check/test/guards/pageIconLink.guard.test.ts` | G-M for this app. | R7.2, R7.3 | As MU-G10. |
| DU-G8 | guard | `dead-circuit-check/test/guards/meterFits.guard.test.ts` | G-N: from `rung.css` at test time (the `.tr-end` basis and padding, the `.tr-meter` padding and border, the first-line size and letter spacing) and the number font's 0.6 em advance, the widest reading that fits on one line; every Preset reading and the bound of section 7.2 fit; the first-line size is at least 1rem. | R6.1, R6.5, R6.7 | A reading one character longer than the widest that fits; a stylesheet whose first-line size is 0.9375rem. |
| MU-G11 | guard | `midnight-code-hunt/test/content/bookMap.gates.test.ts` | G-O: a literal list of this spec's new test files in the app and in `packages/book-map` and `packages/trail-rung`; each `fc.assert` declares `numRuns` of at least 100; none imports `DRILL_LIBRARY` except ML-P5's and ML-D2's files; none holds a count literal against markers, contacts, or rows; each sits next to its file or in a test folder. | R8.1, R8.9, R9.15, R10.3 | A temporary test file with `numRuns: 10`; one with `expect(markers).toHaveLength(7)`. |
| DU-G9 | guard | `dead-circuit-check/test/guards/bookMapGates.guard.test.ts` with `test/support/bookMapSpecFiles.ts` | G-O for this app, with `countProblems` and `numRunsProblems` of the existing guards applied to the new list. | R8.1, R8.9, R9.15, R10.3 | As MU-G11. |

### 11.4 Build-report checks

| ID | Kind | File | What it checks | Covers | Planted_Case |
|---|---|---|---|---|---|
| B-1 | build-report | build report | In a real browser on the built `dist`, with a 17 px scrollbar stand-in: at 320, 390, 1000, 1104, 1180, 1280, and 1920 for every Guided step of the shipped drills (or the longest of each count) and every Live Calculator and Method: the Strip's width equals the rung's within 1 px; at 1104, 1180, and 1280 the rung's box is the same with the Strip and with the Strip removed from the DOM; the Strip height at 1280 is at most 96 px; value lines at most two; the head row one line at 1280; no sideways scroll and nothing outside the Strip. | R1.17, R1.18, R3.4, R3.5, R3.6, R3.13, R4.11 | - |
| B-2 | build-report | build report | The first screens at 1280 by 800 (section 5): every target box inside the first 800 px; the Guided screen of the Try_Drill at its first step; the Live calculator's numbers of instrument-panel Requirement 6 criterion 11 at 1280 and at 390; the Readout overlap of the band 0 px after `scrollIntoView`. Measured values recorded, numbers not adjusted. | R4.6, R4.7, R4.8, R4.9, R4.10, R4.13 | - |
| B-3 | build-report | build report | The meter lines of section 7.3 for every reading and every Row_Layout case; the Meter box height at 1180 and 1280 before and after. | R6.1, R6.4, R6.5, R6.6 | - |
| B-4 | build-report | build report | The edit-list gate: the files changed since `1caa07d` against section 10; the existing test files changed are exactly B02, B13, B15, B26 to B29; the Spanish Book Terms test files and every external, content, and token test are not changed; no added line outside `.kiro/specs/book-map/` holds the banned word; every new text of the list is in place. Prints `RESULT: OK`. | R2.3, R5.8, R5.9, R7.4, R9.15, R10.3 | - |
| B-5 | build-report | build report | The network log of the first load of each first screen: `/icon.svg` answered with status 200, no failed request, none to another host. | R7.3 | - |
| B-6 | build-report | build report | One real-file proof for each guard of 11.3: the one-line change, the failing output, the restore, and a clean `git status`. | R10.1, R10.2 | - |
| B-7 | build-report | build report | The checkpoint at the end of each tier and at the end of the build: a fresh `npm ci` at the repository root, then `npm run verify -w <name>` for each workspace as its own command, in the order `@sentinel/book-map`, `@sentinel/checked-facts-mcp`, `@sentinel/skeleton-core`, `@sentinel/trail-rung`, `midnight-code-hunt`, `dead-circuit-check`, each under `timeout -k 10 1800` with its output in a log file outside the repository folder, and its exit code and test count read from that run (N4 rule 7); all six exit 0; the record explains every difference from the founder side's counts on main (244, 130, 49, 828, 1079) by naming the new test files and cases. | R1.3 | - |
| B-8 | build-report | build report | The browser gate of task 19 (N5): in a real browser on the built `dist` of both apps, with a 17 px scrollbar stand-in, at 320, 390, 768, 1000, 1104, 1180, 1280, and 1920 wide, for every Guided frame of every shipped drill and Method of Midnight Code Hunt and every Calculator and Method of Dead Circuit Check (Live calculator, first Preset): G1, no value kept whole takes more than one line; G2, no marker's right edge is past the book's right edge, and no value's right edge is past its marker's; G3, `scrollWidth - clientWidth` is 0; G4, at 1280 the Strip is at most 96 px tall; G5, at 1280 no value takes more than two lines, and at every other width no value takes more lines than in the same frame of the build of commit c52ed35. The worst frame of each is recorded. | R3.6, R4.11 | - |

### 11.5 The two-way check

`check_map.py` (Appendix A) reads the criteria out of `requirements.md` (every numbered line under a "### Requirement n" heading, up to "## Conflicts": 103) and the rows of the four tables of this section. It fails when a criterion is in no row, a row names a criterion that does not exist, a row names none, a guard row has no Planted_Case, or two rows share an ID. Its output, run again on November 26, 2026 after the founder decisions after the build (N5), from a copy recreated outside the repository folder from the text of Appendix A, on this branch with this file:

```
criteria in requirements.md: 103; tests in the plan: 77 {'build-report': 8, 'deterministic': 34, 'guard': 22, 'property': 13}
criteria with no test: 0 []
tests with no criterion or no Planted_Case: 0 []
unknown criterion refs: 0 []; duplicate IDs: 0 []
RESULT: OK both ways
```

Every guard row names its Planted_Case. G-K of the requirements (no 3D effect, no animation in the package) is carried out inside BM-G5, which holds those two rules; G-I is MU-G7 for Midnight Code Hunt and the package, and the existing `noRungOverride.guard.test.ts` (G05) for Dead Circuit Check.

## 12. What a screen reader reads, top to bottom

`~` marks one space text node between two pieces in the DOM; text inside one piece keeps its own spaces. Angle brackets stand for data words, which this design does not write. Spanish Book Terms off, Sound off, the switcher address set. Composed from the DOM of sections 4 and 5 and the existing markup; the build checks it (MU-D6, DU-D7). The parts this spec adds are marked "new".

### 12.1 Guided screen of the Try_Drill, first step

```
heading level 1: <label of the Try_Drill>
link: Dead Circuit Check
switch, not checked: Sound
region "<label of the Try_Drill>"
  <question>
  radio group "Method"
    radio, checked: Index Keyword Lookup <its description line>
    radio, not checked: Table of Contents Lookup <its description line>
  heading level 2: Keyword
  group "Keyword"
    button: <option>   (one button for each Keyword option)
  list
    1 Keyword~Open
  Answer~Not reached
  0 V
  Book map~Each marker lights when you find that place in the book.        new: the head row; the book is hidden
  button: Back to drills
<footer text>
live region (polite): empty
```

### 12.2 The same screen after two right picks (the Keyword, then the Index entry)

```
heading level 1: <label of the Try_Drill>
link: Dead Circuit Check
switch, not checked: Sound
region "<label of the Try_Drill>"
  <question>
  radio group "Method" (as above)
  heading level 2: Keyword
  group "Keyword"
    <keyword pick>~<U+2013> correct          (the check mark is hidden)
    [<why sentence>]
  heading level 2: Index
  group "Index entry"
    <index entry pick>~<U+2013> correct
    [<why sentence>]
  group "Number the Index gives"
    button: <option>   (one button for each option)
  status: <U+2713> correct. That pick is correct. Go on to the next step.   (the verdict line, as today)
  list
    1 Keyword~<keyword pick>~Closed
    2 Index~<index entry pick>~Closed
    3 Index~Open
  Answer~Not reached
  0 V
  Book map~Each marker lights when you find that place in the book.        new: the head row; the book is hidden
  button: Back to drills
<footer text>
live region (polite): That pick is correct. Go on to the next step. [<why sentence>]
```

### 12.3 Live calculator, first Preset ("4-inch square box", Index Keyword Lookup)

```
heading level 1: Dead Circuit Check
Work a code calculation and see where its rule lives in the book.        new
Theme
radio group "Theme": radio, checked: Dark theme; radio, not checked: Light theme
link: Midnight Code Hunt
Mode
radio group "Mode": radio, checked: Live calculator; radio, not checked: Work it step by step
Calculator
radio group "Calculator": radio, checked: Box fill; ... (one radio for each Calculator)
29.25 cu in.~Within the limit                                               the Readout, as today
group "Presets": button, pressed: 4-inch square box; button: Overfilled box
region "where this rule lives in the book"
  heading level 2: where this rule lives in the book
  Method
  radio group "Method": radio, checked: Index Keyword Lookup; radio, not checked: Table of Contents Lookup
  list
    1 Keyword~<row value>~Closed
    2 Index~<row value>~Closed
    3 Section~<row value>~Closed
    4 Table~<row value>~Closed
    5 Fill check~29.25 cu in.~Closed
  Result
  29.25 cu in.~Within the limit                                             the Meter, as today
  Book map~Each marker lights when you find that place in the book.        new: the head row; the book is hidden
  <hint>
  <citation>
region "Inputs" ... (as today)
heading level 2: Result ... (as today)
<study-aid line>
<footer text>
live region (polite): empty
```

The Readout and the Meter already read the same reading twice; that is the instrument-panel design and does not change. Nothing is read twice because of the Book Map: the head row is a sentence no other element holds, and the markers (labels, values, ribbons) are inside `aria-hidden="true"`, so each lookup contact's label, pick, and state is read once, in the rung's list. No announcement is added: the live region and the verdict status line hold the same text with and without the Strip. The level names and the Table row label above ("Index", "Section", "Table") are the app's labels for the rows, shown here as the rung shows them; the design writes no row value.

## 13. Build order by tier

Tasks run one at a time, in this order. Each tier ends with a checkpoint, and so does the build (B-7): a fresh `npm ci` at the repository root, then `npm run verify -w <name>` for each workspace as its own command, in the order `@sentinel/book-map`, `@sentinel/checked-facts-mcp`, `@sentinel/skeleton-core`, `@sentinel/trail-rung`, `midnight-code-hunt`, `dead-circuit-check`, each under `timeout -k 10 1800` with its output in a log file outside the repository folder, and its exit code and test count read from that run (N4 rule 7). All six must exit 0, and no pass is written from memory. Tests ride with the code they test. No step changes a file of `packages/skeleton-core` or `packages/checked-facts-mcp`; `packages/trail-rung` changes only in Tier 2, step 6.

### Tier 1: Requirements 1 to 5

1. **Install and wire.** The whole package of section 1 (files, view, stylesheet, boundary check, BM-P5, BM-D1 to BM-D4, BM-G5); the alias, `paths`, and dependency lines of section 2 in both apps; the one `npm install` (answer 12), with the lock diff checked; the alias smoke tests MU-D12 and DU-D15; Gated Edit 9 (B24 to B29); Gated Edit 8 (B18 to B23). `npm run verify` passes: the apps import the package nowhere yet except the smoke tests.
2. **Tokens.** Gated Edit 5 (B11 to B13). G04 now also reads `book-map.css`.
3. **The marker model.** `bookMarkers.ts` in both apps; ML-P1 to ML-P5, DL-P1 to DL-P5, ML-D2, DL-D2; guards MU-G5 and DU-G4.
4. **The hosts and the copy.** The strings of Requirement 5 in both `strings.ts` files; the `bookMap` prop of both `RungPanel` files; `GuidedScreen.tsx` and `TrailPanel.tsx` pass it; the slot rules in both `index.css` files; the two `gap-2` tokens of `TrailPanel.tsx`; the sentence in the Dead Circuit Check `Shell.tsx`; the Try_Button in `DrillPicker.tsx` with its fixture drill in a new fixture file. Gated Edits 1 (B01, B02), 2 (B03 to B06), 3 (B07, B08), and 7 (B17). Tests MU-D1 to MU-D8, MU-D11, DU-D2 to DU-D10, DU-D13, DU-D14; guards MU-G1 to MU-G3, MU-G6 to MU-G9, MU-G11, DU-G1 to DU-G3, DU-G5, DU-G6, DU-G9.
5. **Tier 1 gate.** The checkpoint above; the real-file proofs of the Tier 1 guards (B-6 so far); `check_map.py` and the edit-list gate (B-4) for the edits made so far.

At the end of Tier 1 both apps show the Strip, the first screens have their new words and the Try_Button, and every guard of Tier 1 has been seen to fail. The meter still wraps and the apps have no icon.

### Tier 2: Requirements 6 and 7

6. **The meter.** Gated Edit 4 (B09, B10): the two declarations of section 7.1 in `rung.css`. TR-D8, DL-P6, MU-D9, DU-G8. The `trail-rung-tests-on-save` hook runs the package's `verify` on save.
7. **The page icons.** `public/icon.svg` in both apps and the `<link>` in both `index.html` files; Gated Edit 6 (c) (B14 to B16), which names the icon file, so it waits until the file exists. MU-D10, DU-D12; guards MU-G4, MU-G10, DU-G7.
8. **Tier 2 gate.** The checkpoint above, the real-file proofs of the Tier 2 guards.

### The end

9. The real-browser checks B-1, B-2, B-3, and B-5 on the built `dist` of both apps, by the method of the earlier build reports, with the measured values recorded and no number adjusted.
10. `check_map.py` prints `RESULT: OK both ways`; the edit-list gate B-4 prints `RESULT: OK`; every guard's real-file proof (B-6) is in the build report.
11. `git diff --stat 1caa07d..HEAD -- packages/skeleton-core packages/checked-facts-mcp` prints nothing, and `git diff --stat 1caa07d..HEAD -- packages/trail-rung` shows only `src/rung.css` and the new `src/meter.layout.test.ts`.
12. The final checkpoint passes. The founder side checks the built `dist` of both apps in a real browser (N3, M3); Vercel deploys no preview for a commit authored by Kiro Agent, so no task waits for a preview.

### After the build (N5)

13. **The founder decisions.** N5 in `requirements.md`, with Requirement 4 criteria 10 and 11 amended; this design (sections 1.3, 1.4, 4.1, 4.3, 11, and this one) and the tasks. `check_map.py` prints `RESULT: OK both ways`.
14. **Values kept whole.** The view and the stylesheet of sections 1.3 and 1.4; BM-P6, BM-D5, BM-D6, and guard BM-G6 with its real-file proof; the package `verify`; the browser gate B-8 on the built `dist` of both apps. If a gate of B-8 fails on any frame, or no real browser starts, the package goes back to its state before this step and nothing of this step is committed.
15. **Checkpoint 4.** The checkpoint of Build rule 7, the edit-list gate B-4, `check_map.py`, and the build report.

## Blocked

Nothing in this design is blocked by a rule, a test, or a decision. The meter fix fits inside answer 6: 1rem with no first-line letter spacing keeps every reading the shipped data can produce on one line (section 7.2), so it is not listed here.

What the design could not check, and where the build checks it:

1. **A real browser.** No browser was run for this design. The Strip heights are arithmetic from fixed line heights, the value lines and the head row from the font files, the meter widths from the monospace advance, and the first-screen budgets from the founder's measured numbers plus class arithmetic. The build measures them (B-1, B-2, B-3, B-5; answer 7).
2. **The width of the sentence at 390 CSS pixels.** It is set in the system font, which is not bundled, so its line count (two by estimate) cannot be computed from a file. The 390 band top (about 889 px against 900) depends on it; the build records the measured value and adjusts nothing (answer 10).
3. **The Vercel project settings.** They are outside the repository, as for the earlier specs; the alias path to `../packages/book-map/src` is the same pattern the live apps use for the Core and the rung. Vercel deploys no preview for a commit authored by Kiro Agent (N3, M3); the founder side checks the built `dist` instead.

## Founder answers to the design questions

Edward Baxter answered the three questions of this design on November 24, 2026 (N3 in `requirements.md`). No question is open.

1. **Marker value size.** Yes. The marker values are 0.875rem (section 1.4). Nothing changes.
2. **Where the smaller meter number applies.** Yes. One rule: the meter number is 1rem with a first-line letter spacing of 0 in both apps and both layouts. No scoped rule is added (section 7.1).
3. **Spare tightening on the Dead Circuit Check first screen.** Yes, with limits. The two spare tightenings of section 5.3 are used only when a real-browser measurement shows the bottom edge of the first screen over 800 CSS pixels at 1280 by 800, in the order written there (the Shell header first, then the mode area), and only as many as needed. The build records the measured number before and after and which one it used. If the edge is still over 800 after both, it records the number and changes nothing more. With no real browser, neither is used (section 5.3).

## Appendix A: the two-way check script

`check_map.py`, run as `python3 check_map.py .kiro/specs/book-map`.

```python
#!/usr/bin/env python3
"""Two-way check of the test plan in design.md against the criteria in requirements.md.
Usage: python3 check_map.py <spec-folder>
Criteria: every numbered line under a "### Requirement n" heading, up to "## Conflicts".
Tests: every table row of section 11 whose first cell is an ID (BM-, TR-, ML-, MU-, DL-, DU-, B-).
Fails when a criterion is in no row, a row names a criterion that does not exist, a row names none,
a guard row has no Planted_Case, or two rows share an ID.
"""
import re, sys

folder = sys.argv[1]
req = open(f"{folder}/requirements.md", encoding="utf8").read().split("\n")
criteria, current = set(), None
for line in req:
    m = re.match(r"^### Requirement (\d+):", line)
    if m:
        current = m.group(1)
        continue
    if line.startswith("## Conflicts"):
        current = None
    if current and re.match(r"^\d+\. ", line):
        criteria.add(f"R{current}.{line.split('.')[0]}")

design = open(f"{folder}/design.md", encoding="utf8").read()
start = design.index("## 11. Test plan")
end = design.index("\n## 12.", start)
rows, ids, problems = [], [], []
for line in design[start:end].split("\n"):
    cells = [c.strip() for c in line.strip().strip("|").split("|")]
    if len(cells) < 6 or not re.match(r"^(BM|TR|ML|MU|DL|DU)-[A-Z]?\d+$|^B-\d+$", cells[0]):
        continue
    rid, kind, covers, planted = cells[0], cells[1], cells[-2], cells[-1]
    refs = re.findall(r"R\d+\.\d+", covers)
    rows.append((rid, kind, refs))
    ids.append(rid)
    if not refs:
        problems.append(f"{rid}: names no criterion")
    if kind == "guard" and planted in ("", "-"):
        problems.append(f"{rid}: guard with no Planted_Case")

covered = {r for _, _, refs in rows for r in refs}
unknown = sorted({r for r in covered if r not in criteria})
missing = sorted(criteria - covered, key=lambda r: tuple(int(x) for x in r[1:].split(".")))
dupes = sorted({i for i in ids if ids.count(i) > 1})
kinds = {}
for _, k, _ in rows:
    kinds[k] = kinds.get(k, 0) + 1
print(f"criteria in requirements.md: {len(criteria)}; tests in the plan: {len(rows)} {dict(sorted(kinds.items()))}")
print(f"criteria with no test: {len(missing)} {missing}")
print(f"tests with no criterion or no Planted_Case: {len(problems)} {problems}")
print(f"unknown criterion refs: {len(unknown)} {unknown}; duplicate IDs: {len(dupes)} {dupes}")
ok = not (missing or problems or unknown or dupes)
print("RESULT: OK both ways" if ok else "RESULT: FAILED")
sys.exit(0 if ok else 1)
```

## Appendix B: the other scripts

All ran outside the repository folder; none is added to the repository. The design's tools folder is deleted (N3, M4). Under N4 rule 12 each build task that needs a helper recreates it outside the repository folder from this file if it is missing: Appendix A for the two-way check, sections 10.1 and 10.3 for the edit list and its gate, and the descriptions below for any probe. No task assumes that a file outside the repository survives from an earlier task.

- **The two probes** (Vitest files run once in the outside copy, then deleted). `midnight-code-hunt/test/probe/markers.probe.test.ts` builds the names index from `checkedNames2023` and `checkedNames2026`, and for every drill of `DRILL_LIBRARY` and every Method of `availableMethods` walks the correct option at each click with `optionsAt`, recording at each step the contacts of `pendingContacts(viewFlow(...), "guided", (c) => labelOfLevel(c.level), (c) => c.options.find((o) => o.selected)?.text)`. `dead-circuit-check/test/probe/dcc.probe.test.ts` and `box.probe.test.ts` take `shippedEntries()`, build the rung of every Method with `rowsFor` and `buildRungModel` on the first Preset, and collect the meter readings of `summarize(kind, plugin.calculate(fields)).meter.reading` over the input sets named in section 7.2.
- **`strip.mjs`** (section 4.3). It loads `barlow-condensed-latin-600-normal.woff` with opentype.js, measures each marker label (12 px, upper case, 0.6 px tracking) and value (14 px, word by word, with kerning), gives each marker the flex basis of its widest text plus the 18 px ribbon, shrinks the markers in proportion to their basis down to their longest word as CSS flex does, wraps each value at its marker's width, and adds 20 + 4 + 3 + 2 + 16 + (at least 2 value lines) x 20 + 2 + 3 px. The Strip width is the rung width at that viewport: `min(1248, vw - 32)` when the contact count meets its `rung.css` threshold, else 736 px (Midnight Code Hunt) or `vw - 17` px (Dead Circuit Check).
- **`tables.mjs`** (sections 6 and 7). It reads the probes' output and the media blocks of `rung.css` (each `@media (min-width: Nrem) {` block and every `data-steps="k"` in it), prints the layout of every count at the seven widths, groups the readings by character count, and computes each width as n x (0.6 x size + spacing) against the 150 px text room.
- **`edits.py`** (section 10). Contract in section 10.1. `check` prints the list and stops on a mismatch; `apply` writes the edits bottom-up within each file; the structure tree line is built from the existing line 11 of `.kiro/steering/structure.md`, so its box-drawing characters are copied, not typed.
