# Design Document

## Overview

Spanish Book Terms is a display-only feature of App 1 (`midnight-code-hunt/`). One checkbox on the drill picker turns it on. While it is on, each option label and each trail-step pick whose exact displayed English text has checked wording is followed by that wording and the pack's edition label. The wording and the label come from `lookupTerm` in `@sentinel/skeleton-core`. The language tag comes from the pack's `language` field. Nothing in a component types either value.

The feature adds no term, no translation, and no package. It does not change option order, grading, the countdown, best times, or which drills appear. While it is off, every screen renders as it does today, plus the checkbox and its three prose lines on the drill picker.

Today every shipped entry is unchecked, so a build made today shows no wording. The founder will set `checked` to true on shipped entries in a separate change. The same code path covers both states: render wording only when `lookupTerm` returns a wording result for that exact displayed string.

This document holds no wording from the pack and no accented letter. Examples use placeholder strings.

## Architecture

```mermaid
flowchart TD
  subgraph data [Data, imported in one file]
    Pack["termPack.es2023.ts"]
  end
  subgraph logic [src/logic/spanishTerms.ts]
    Read["readSpanishChoice / writeSpanishChoice"]
    Look["lookupDisplayed"]
    Lang["packLanguage"]
  end
  subgraph ui [src/ui/SpanishTerms.tsx]
    Prov["SpanishTermsProvider"]
    Hook["useSpanishTerms"]
    Ctrl["SpanishTermsControl"]
    Ind["SpanishTermsIndicator"]
    Term["TermText"]
  end
  Pack --> Look
  Pack --> Lang
  Look --> Prov
  Lang --> Prov
  Read --> Prov
  Prov --> Hook
  Hook --> Ctrl
  Hook --> Ind
  Hook --> Term
  Ctrl --> Picker["DrillPicker"]
  Ind --> Drill["DrillScreen running section"]
  Ind --> Guided["GuidedScreen guiding section"]
  Ind --> Result["ResultScreen"]
  Ind --> End["GuidedEndScreen"]
  Term --> Step["StepFlow and GuidedStepFlow"]
  Term --> Result
  Term --> End
```

`lookupTerm` (`packages/skeleton-core/src/termPack/lookupTerm.ts`) returns either a `WordingResult` (`english`, `wording`, `editionLabel`) or a `NoWordingResult` (`found: false`). The UI tells them apart with `"wording" in result`. It never reads `entries`, `wording`, `sourceTitle`, or `readAt` off the pack. The only pack field it reads is `language`.

Screen flow stays as it is in `src/App.tsx`. The picker, the drill screen, and the guided screen swap by `open` state. `DrillScreen` returns `ResultScreen` alone once the phase is `checked` or `expired`. `GuidedScreen` returns `GuidedEndScreen` alone once the phase is `finished`. Each of those four views therefore mounts on its own, and each shows at most one indicator.

## Files

### New files

| File | Why |
|---|---|
| `midnight-code-hunt/src/logic/spanishTerms.ts` | Pure choice read/write, the one import of the pack, and the one call wrapper around `lookupTerm`. |
| `midnight-code-hunt/src/ui/SpanishTerms.tsx` | Provider, hook, checkbox block, read-only indicator, and `TermText`. |
| `midnight-code-hunt/src/logic/spanishTerms.property.test.ts` | fast-check properties for storage parsing and for lookup rules that do not need the DOM. |
| `midnight-code-hunt/src/ui/SpanishTerms.property.test.tsx` | fast-check properties that render. |
| `midnight-code-hunt/src/ui/SpanishTerms.test.tsx` | Component, keyboard, saved-choice, off-state oracle, control position, and wording-separation tests. |
| `midnight-code-hunt/src/ui/SpanishTerms.shipped.test.tsx` | The shipped-state test only. It renders screens. It imports the shipped pack and does not import the reading-level measure. |
| `midnight-code-hunt/test/fixtures/spanishPacks.ts` | Fixture packs built from placeholder strings through `defineTermPack`. No production file imports this folder. |
| `midnight-code-hunt/test/content/spanishTerms.gates.test.ts` | Import gate, literal gate, and the "no audit import" scan. It may import the pack. It does not render screens, it does not hold the shipped-state test, and it does not import the reading-level measure. |

### Existing files the build changes

| File | Why |
|---|---|
| `midnight-code-hunt/src/copy/strings.ts` | Add the fixed label and the three founder prose lines. No other copy. |
| `midnight-code-hunt/src/App.tsx` | Mount `SpanishTermsProvider` once around the tree in the default `App` export. |
| `midnight-code-hunt/src/ui/DrillPicker.tsx` | Render `SpanishTermsControl` after the two existing prose lines and before the drill list, or before the empty message when there are no drills. |
| `midnight-code-hunt/src/ui/DrillScreen.tsx` | Render `SpanishTermsIndicator` as the first child of the running section only. The result phase already returns `ResultScreen` alone, so it does not also show an indicator here. |
| `midnight-code-hunt/src/ui/GuidedScreen.tsx` | Same, on the guiding section only. The finished phase returns `GuidedEndScreen` alone. |
| `midnight-code-hunt/src/ui/StepFlow.tsx` | Pass each option's `text` through `TermText` inside the existing `<span>`. |
| `midnight-code-hunt/src/ui/GuidedStepFlow.tsx` | Same for open options and for the accepted pick text. Leave the verdict and the why sentence outside `TermText`. |
| `midnight-code-hunt/src/ui/ResultScreen.tsx` | Indicator, and `TermText` only when `row.pickText` is defined. |
| `midnight-code-hunt/src/ui/GuidedEndScreen.tsx` | Indicator, and `TermText` on `row.pickText` for keyword and step rows. |

### Not changed

`packages/skeleton-core`, `packages/checked-facts-mcp`, `dead-circuit-check`, every data file, every drill file, `src/logic/bestTimes.ts`, `src/logic/displayName.ts`, `src/logic/grading.ts`, `src/logic/guided.ts`, `src/logic/stepEngine.ts`, `src/ui/providers.tsx`, `src/ui/Shell.tsx`, `index.html`, `scripts/check-bundle.mjs`, and `scripts/check-static.mjs`. No existing test file is edited except the one Tab step in Gated Edit 3. No new package and no new dependency.

### Gated tasks (approved, not done in this design)

The founder approved these in writing on November 18, 2026. They are separate build tasks. Each changes only what it names. This design does not edit them.

1. Amend `.kiro/specs/midnight-code-hunt` for Conflicts items 2, 3, and 5 of the requirements (Timed display code, picker copy, result and end rows).
2. Edit `.kiro/steering/product.md` so App 1 describes Spanish Book Terms.
3. In `midnight-code-hunt/src/ui/accessibility.test.tsx`, in the test "opens a drill, picks options, and checks using Enter and Space only (Req 14.1)", add exactly one Tab step before the two existing ones, so the three Tab presses land on the checkbox, then the first drill's Guided button, then the first drill's Timed button. Change no assertion and nothing else in that file. This is requirements Gated Edit 3, approved November 18, 2026.

## Interfaces and state

### `src/logic/spanishTerms.ts`

```ts
export const SPANISH_CHOICE_KEY: "mch.terms.v1";

/** The pack's language field, read once at module load. */
export const packLanguage: string;

export function lookupDisplayed(text: string): LearnerResult;

export function readSpanishChoice(
  storage: Pick<Storage, "getItem" | "setItem"> | undefined,
): boolean;

export function writeSpanishChoice(
  storage: Pick<Storage, "getItem" | "setItem"> | undefined,
  on: boolean,
): void;
```

`lookupDisplayed` calls `lookupTerm(termPackEs2023, text)` inside try/catch. On a throw it returns `{ found: false }`. It does not trim, lowercase, split, or retry. `lookupTerm` itself trims Unicode white space at both ends before `===` (requirements Conflict 1, accepted). The app adds no trim of its own.

`packLanguage` is `termPackEs2023.language`. No other field of the pack is read in this file. The object is passed through to `lookupTerm`.

The module is the only file that imports `midnight-code-hunt/src/data/termPack.es2023.ts`.

### `src/ui/SpanishTerms.tsx`

```ts
export interface SpanishTermsValue {
  readonly on: boolean;
  readonly language: string;
  lookup(text: string): LearnerResult;
  setOn(next: boolean): void;
}

export function SpanishTermsProvider(props: {
  children: ReactNode;
  storage?: Pick<Storage, "getItem" | "setItem">;
  lookup?: (text: string) => LearnerResult;
  language?: string;
}): JSX.Element;

export function useSpanishTerms(): SpanishTermsValue;

export function SpanishTermsControl(): JSX.Element;

export function SpanishTermsIndicator(): JSX.Element | null;

export function TermText(props: { text: string }): ReactNode;
```

Defaults: `lookup` is `lookupDisplayed`, `language` is `packLanguage`, `storage` is the browser storage read with the same try/catch as `defaultStorage` in `src/ui/providers.tsx` (access denied or no `window` yields `undefined`). Tests pass a fixture `lookup`, a fixture `language`, and a fake storage. Production `App` passes no overrides, so `App.tsx` does not import the pack.

### Who owns the on/off state

`SpanishTermsProvider` owns it. One `useState` is initialized by calling `readSpanishChoice` during that first render. Nothing else reads storage. `setOn` writes the React state first, then calls `writeSpanishChoice`. Screens read `on` from context.

`DrillPicker` is the only caller of `setOn`, from the checkbox `onChange`. Drill, result, and end screens never call `setOn` and never touch storage.

The context default, used when a test renders a screen with no provider, is `{ on: false, language: "", lookup: () => ({ found: false }), setOn: () => {} }`. Existing tests stay off and do not throw.

## Saved choice

| Rule | Design |
|---|---|
| Key | `mch.terms.v1`. `bestKey` in `src/logic/bestTimes.ts` is `mch.best.v1:${method}:${drillId}`. The keys never collide. |
| Values the app writes | The exact strings `true` and `false`, produced by `JSON.stringify` of a boolean. |
| Read | Once, in the provider's `useState` initializer. A missing key returns false and writes nothing. |
| Valid | Only the exact strings `true` (on) and `false` (off). `True`, `1`, `"true"` with quotes, empty text, and any other text are not valid. The feature is off and nothing throws. |
| Storage missing | `readSpanishChoice(undefined)` returns false. `writeSpanishChoice(undefined, _)` returns without throwing. The React state still updates, so the checkbox keeps working for the visit. |
| Storage throws | Both functions catch. A throw on read returns false. A throw on write leaves the React state as the user set it. |
| No message | A terms-storage failure does not render text and does not change `BestTimesStore.persistent`, so the existing best-times note is unchanged. |
| When writes happen | Only inside `setOn`, which only the checkbox calls. Startup, screen changes, Guided, and the end screen do not write. |

Guided still saves no best time. The terms key is not a best-time key, and Guided never calls `setOn`.

## Drill picker

`DrillPicker` (`src/ui/DrillPicker.tsx`) keeps its `<section aria-label={FIXED.pickerHeading}>`. Inside that section the order is: the two paragraphs `PROSE.pickerBenefit` and `PROSE.pickerNecNote`, then `SpanishTermsControl`, then either the `<ul>` of drills or the empty status paragraph when there are no drills. The control stays inside the section and outside the `<ul>`. The founder decided this on November 18, 2026: the control is the lead feature, and below the whole drill list it is off screen on a phone.

```tsx
<label className={`${TARGET_CLASS} inline-flex items-center ${GAP_CLASS}`}>
  <input
    type="checkbox"
    checked={on}
    onChange={(event) => setOn(event.target.checked)}
  />
  {FIXED.spanishBookTerms}
</label>
<p>{PROSE.spanishWordingNote}</p>
<p>{PROSE.spanishEditionNote}</p>
<p>{PROSE.spanishScopeNote}</p>
```

The three lines show in both states. `TARGET_CLASS` and `GAP_CLASS` come from `src/ui/layout.ts` (`min-h-[44px] min-w-[44px]`, `gap-2`). The section already uses `STACK_CLASS`, which is `flex flex-col gap-2`, so the label stays 8px from neighboring controls.

The checkbox is a native input. It has role `checkbox`, not `button`. The label text is the accessible name `Spanish Book Terms`. The three lines are `<p>` elements. None of these is a `button`, `list`, `listitem`, or `heading`.

Existing picker tests count `button` and `listitem` and, on the empty picker, expect zero buttons (`src/ui/DrillPicker.test.tsx`). A checkbox and three paragraphs do not change those counts. The two prose lines are not focusable, so the checkbox is the first tab stop inside the picker section. Tab order matches reading order (Requirement 11 criterion 2). With the switcher link absent, as in `src/ui/accessibility.test.tsx`, the first Tab from the document lands on the checkbox. That file's test "opens a drill, picks options, and checks using Enter and Space only (Req 14.1)" is updated only by Gated Edit 3, which adds one Tab step and changes no assertion.

## Other screens

### Where text is looked up

`TermText` receives the displayed English string already produced by `resolveDisplay` (`src/logic/displayName.ts`) via `viewFlow` (`src/logic/stepEngine.ts`), the result rows (`src/logic/grading.ts`), or `guidedPathRows` (`src/logic/guided.ts`). It passes that string through unchanged.

| Surface | File | String passed to `TermText` |
|---|---|---|
| Timed option | `StepFlow.tsx` | `o.text` inside the existing `<span>`, inside the existing `<button>` |
| Guided open option | `GuidedStepFlow.tsx` | `o.text` inside the existing `<span>`. The `(incorrect)` span stays a sibling. |
| Guided accepted pick | `GuidedStepFlow.tsx` | `picked?.text ?? click.selected` inside the existing `<span>`. The verdict span and the why paragraph stay siblings. |
| Result trail step | `ResultScreen.tsx` | `row.pickText` only when it is defined. `FIXED.noPickText` is rendered as it is today and is not looked up. |
| Guided end trail step | `GuidedEndScreen.tsx` | `row.pickText` on keyword and step rows. |

Not looked up: step headings, the row-line table walk, fork sentences, why sentences, questions, answers, citations, hints, drill labels, method names, mode names, verdicts, buttons, the footer, links, and live-region text. `ANNOUNCE` in `strings.ts` is not modified.

### DOM when there is no wording

`TermText` returns the string itself (a text node, no element) and adds no white space. The parent `<span>` is the same element the screen uses today. This covers feature off, a missing term, an unchecked entry, `"hold"`, `"not_in_book"`, and a `NoWordingResult`. No placeholder, no empty element, no extra label.

### DOM when `lookupTerm` returns a wording result

`TermText` returns three parts with a space character between them. Each space is its own text node. It is outside the wording element and outside the label element, so the wording element's text is exactly `result.wording` and the label element's text is exactly `result.editionLabel`. The separation is in the text, so it holds with or without styles.

```tsx
<>
  {text}
  {" "}
  <span lang={language} className="text-muted text-sm">{result.wording}</span>
  {" "}
  <span className="text-muted text-sm">{result.editionLabel}</span>
</>
```

`language` is the context value (the pack's `language` at run time). `result.editionLabel` is the field on the wording result, not a string written in the component. `text-muted` is the existing `--color-muted` token from `src/styles/theme.css`. `text-sm` is smaller than the surrounding English. No new color token and no class that starts a new line. The wording is plain text (React escapes it). The `lang` attribute sits on the wording `<span>` only. The edition `<span>`, the English text, the indicator, and `<html>` do not get one. `index.html` keeps `lang="en"`.

The five surfaces use that same fragment. What differs is the parent already on the screen.

1. **Timed option** (`StepFlow.tsx`). The fragment sits in the existing `<span>` inside the existing `<button>`. The button is `inline-flex`. The span's contents are inline, so the English text, the wording, and the label stay on the same line and wrap with it.
2. **Guided open option** (`GuidedStepFlow.tsx`). Same fragment in the existing `<span>` inside the `<button>`. When the option was not tried, that span is the only child, so the three parts stay on the same line. When it was tried, the button also renders a sibling `<span>` with `(incorrect)`. The button is `inline-flex` with `gap-2`, so that sibling sits on the same row, 8px after the text span. The space characters stay inside the text span. The incorrect span is not inside the wording element or the label element.
3. **Guided accepted pick** (`GuidedStepFlow.tsx`). The fragment sits in the existing text `<span>` inside the existing `<p>`. A sibling `<span>` follows, and that span already begins with a space and `\u2013` plus the correct verdict. The paragraph is inline, so the check mark, the English text, the wording, the label, and the verdict stay on the same line. The space before the dash is in the verdict span, outside `TermText`.
4. **Result trail step** (`ResultScreen.tsx`). The fragment replaces `row.pickText` inside the existing `<span>`. That span is one item in a `flex flex-col` row, so the English text, the wording, and the label share that line. The verdict is the next flex item, on the next line, as it is today. `FIXED.noPickText` is not passed through `TermText`.
5. **Guided end trail step** (`GuidedEndScreen.tsx`). Same as the result pick: one flex item, so the three parts share that line. A why sentence, when present, is the next flex item and stays on the next line.

Because the fragment sits inside the option `<button>`, the button's visible text and its accessible name stay in the same order: English text, a space, wording, a space, edition label. That matches Requirement 5 criterion 9 and Requirement 14 criterion 9 of the midnight-code-hunt spec.

### Indicator

```tsx
export function SpanishTermsIndicator(): JSX.Element | null {
  const { on } = useSpanishTerms();
  if (!on) return null;
  return <p className="text-muted">{FIXED.spanishBookTerms}</p>;
}
```

While on, one `<p>` per mounted screen: the running drill section, the guiding section, `ResultScreen`'s `<section>`, and `GuidedEndScreen`'s `<section>`. It is the first child of that section, before the question or the path list, so it is not a row and not a heading. It has no `tabIndex`, no role of button or checkbox, and no handler. Its text is exactly `FIXED.spanishBookTerms` and nothing else. It shows even when no term on the screen has wording.

While off, the component returns null, so those screens have no indicator and no feature text.

The picker does not render the indicator. It has the control instead.

### Live regions

`Shell` (`src/ui/Shell.tsx`) owns the polite live region. Timer, result, and Guided announcements still pass the existing `ANNOUNCE` strings. `TermText` is not inside that region. Wording never enters it.

### Layout

Wording and the edition label are inline inside the existing span, so they wrap with the English text. The page rule in `src/styles/index.css` keeps `overflow-x: hidden` on `body`, and the screens keep the existing `max-w-3xl` shell. No control shrinks below `TARGET_CLASS`. The build does not add a wide fixed-width element.

## Copy

Added to `FIXED` in `src/copy/strings.ts`:

- `spanishBookTerms`: `Spanish Book Terms`

Added to `PROSE`, each its own entry, word for word:

- `spanishWordingNote`: `Show the Spanish wording from the code book beside each English term.`
- `spanishEditionNote`: `The Spanish comes from the 2023 Spanish edition. NFPA has no Spanish 2026 edition yet.`
- `spanishScopeNote`: `Only code terms have Spanish. Buttons and instructions stay in English.`

The control and the indicator both read `FIXED.spanishBookTerms`. The three paragraphs read the three `PROSE` entries. No on/off label, no empty-state line, no error line, no placeholder.

`test/content/readingLevel.test.ts` already maps every `PROSE` value and is not edited. The three new entries join that scan. The scan is not pointed at pack wording or at `editionLabel`.

## Accessibility

| Need | Design |
|---|---|
| Role | Native checkbox. Exposed state is the input's checked state. |
| Name | The wrapping `<label>` text, `Spanish Book Terms`. No separate `aria-label`. |
| Keyboard | Tab and Shift+Tab reach it. Space toggles a native checkbox. Enter does not toggle a native checkbox, and the design adds no Enter handler. |
| Focus | `src/styles/index.css` already draws `:focus-visible` as a 3px solid primary outline with 2px offset. Primary against `night` and `surface` is already in `test/content/contrast.test.ts` at 3:1 or better. |
| Target | The `<label>` carries `TARGET_CLASS` (44 by 44) and sits in an 8px `gap-2` stack. |
| Wording, label, indicator colors | `text-muted` only. `test/content/contrast.test.ts` already checks `muted` on `night` and on `surface` at 4.5:1. No new token, so that test is unchanged and still covers these nodes. |
| Screen reader language | The wording span's `lang` is the pack language, so the wording is read in that language. The page stays `en`. |
| Headings | The indicator is a `<p>`. `Shell` still renders one `<h1>`. |

## Boundaries

| Rule | How it is met |
|---|---|
| App 1 only | No file under `dead-circuit-check/` or `packages/` is edited. |
| One pack import | Only `src/logic/spanishTerms.ts` imports `src/data/termPack.es2023.ts`. |
| No audit import | No new import of `termPack.es2023.audit.ts` or any `termPack.*.audit.ts`. The existing audit-import test is not edited. |
| No field reads | `spanishTerms.ts` reads `.language` and passes the object to `lookupTerm`. A gate test fails if that file contains `.sourceTitle`, `.entries`, `.wording`, or `readAt`. |
| `sourceTitle` and read-at stay off the DOM | They are never read, so they cannot be rendered. The gate test above is the check. |
| Unchecked wording is in the bundle but not on screen | Importing the module pulls every entry into the bundle. `TermText` renders `wording` only from a wording result, which `lookupTerm` returns only for one checked `"found"` entry. |
| No new dependency | `package.json` is not edited. `lookupTerm` and `defineTermPack` come from the existing `@sentinel/skeleton-core` dependency. |
| Static check | The new logic file imports `@sentinel/skeleton-core` from the package index only. It does not call `fetch`, `XMLHttpRequest`, `WebSocket`, or `sendBeacon`. It does not import `fast-check` (tests do). |
| Reading-level boundary | No file imports both the reading-level measure (`readingLevel` or `checkReadingLevel`) and a term-pack data file. The new gate test imports the pack and does not import the measure. `readingLevel.test.ts` is not given a pack import. |
| Existing tests | No assertion in an existing test is edited. The only edit to an existing test file is the one Tab step in Gated Edit 3. The checkbox is not a button, and the indicator is not focusable. |
| Guided storage | Guided and the end screen do not call `setOn`. Their "write nothing" behavior stays true. |
| Root verify | `npm run verify` at the repo root is the proof. It already runs the app typecheck, static check, tests, build, and `check-bundle`, plus the server bundle check. |

### What the bundle checks see

Once `spanishTerms.ts` imports the pack, the App 1 bundle contains the whole module: every entry's English text, every entry's wording (checked or not), `language`, `editionLabel`, `sourceEdition`, and `sourceTitle`. It does not contain the audit file, because nothing in the app imports it.

`midnight-code-hunt/scripts/check-bundle.mjs` scans `dist/` for the substring `fast-check`. The pack file does not contain it, and the new production files do not import it. **This check still passes.**

`packages/checked-facts-mcp/src/bundle/checkBundles.ts` scans each app's `dist/` for two marker strings (the server package name `@sentinel/checked-facts-mcp` and `@modelcontextprotocol/sdk`, from that package's `package.json`) and for every `readAt` string loaded from the audit files. Compared at this design's snapshot commit, all 53 `readAt` values are absent from every file under `midnight-code-hunt/src` except the audit file itself, and both marker strings are absent from `src`. The audit file is not in the bundle. **This check still passes.**

Neither check looks for wording or for `sourceTitle`. Those strings will sit in the bundle with no scan against them. That is the latent risk already accepted as requirements Conflict 7. This design adds no exemption and no workaround. If a later `readAt` value ever equals a byte sequence in the bundle, the server check will fail and the build must stop on that failure.

## Testing the off state without a stale snapshot

Requirement 15 criterion 3 is not checked by saving today's HTML. The off-state test renders each screen (picker, timed drill, guided drill, result, guided end) with the feature off and with a fixture pack whose entries are all checked, so wording would show if the feature were on. It then checks three live oracles:

1. **Absence.** No element other than `<html>` has a `lang` attribute. No text node equals a fixture wording string or a fixture edition label. The indicator is absent. On the picker, the only new nodes are the checkbox and the three paragraphs whose text equals the three `PROSE` lines.
2. **View-model oracle.** Option texts and trail-step texts equal the strings returned by the existing functions the screens already call: `viewFlow`, the result rows, and `guidedPathRows`, using `resolveDisplay`. Those functions do not know about this feature. Wording beside an option would make the button's English-only oracle fail, or would add a `lang` node that check 1 forbids.
3. **Role counts computed from the fixture.** With no best times saved, the picker has one `list`, one `listitem` per drill, and two `button` elements per drill. The checkbox is not in those counts. The numbers come from the fixture length, not from a stored dump.

A later edit to a screen updates the view functions and this oracle together. A stored HTML file would not.

## Shipped-state test

The shipped-state test lives only in `midnight-code-hunt/src/ui/SpanishTerms.shipped.test.tsx`. It imports the shipped pack and `lookupTerm`. It does not import the reading-level measure. It renders the shipped drills, feature on, through the real picker and both modes, and reads `DRILL_LIBRARY` plus the checked-names files the app already uses.

For every option label and trail-step string on screen it calls `lookupTerm(shippedPack, text)` at run time:

- If the result has `wording`, the DOM shows that `wording`, the result's `editionLabel`, and a `lang` equal to `shippedPack.language`, and shows them for no other string.
- If the result is no-wording (unchecked, `"hold"`, `"not_in_book"`, or missing), the English string is shown alone: no wording node, no edition label, no placeholder, no error, no warning, no empty-state message.
- The test does not branch on a literal count of checked entries. While none are checked, `lookupTerm` returns no wording for every string, and the assertions above already require that nothing is rendered. The same assertions stay true after the founder checks entries, because the expected wording is whatever `lookupTerm` returns that day.

The test source contains no pack wording, no accented character, and no numeric literal for a checked-entry count. Expected strings are taken from the result object and from `pack.language` at run time.

The literal scan is not in that file. It is in `midnight-code-hunt/test/content/spanishTerms.gates.test.ts`, which reads `language` and `editionLabel` at run time and scans non-test files under `midnight-code-hunt/src`. It fails if any file other than the data files and the three `PROSE` entries holds a quoted literal equal to either value. Matching is on quoted literals, not on substrings, so a short language tag does not match inside ordinary words. `strings.ts` may contain the edition label only inside `PROSE.spanishEditionNote`, where the founder sentence names the edition in words (requirements Judgment Call 8).

## Test plan

Each fast-check property runs at least 100 times. Fixture packs use placeholder strings such as `placeholder term alpha`, `placeholder wording beta`, and `placeholder label gamma`, built with `defineTermPack`. No fixture file imports the shipped pack. No test sets `checked` to true on the shipped pack.

### Part 1. Correctness properties

| Id | Property | What it locks |
|---|---|---|
| P1 | For all fixture packs and terms, an unchecked entry renders no wording. A `"hold"` or `"not_in_book"` entry renders no wording even if the fixture gives it wording and `checked: true`. | 15.5, 7.2, 1.4 |
| P2 | For all generated language tags and edition labels, a checked `"found"` entry renders `lang` equal to that pack's `language` and a label equal to the wording result's `editionLabel`, on an option and on a trail step. | 15.7, 5.3, 5.4, 5.6, 11.6 |
| P3 | For all checked entries, a term made by inserting, deleting, or changing one inner character, or by changing only capitals, or by embedding the term in a longer string, renders no wording. | 15.9, 8.2, 8.3, 8.4, 8.5 |
| P4 | For all generated drills, picks, and both modes, option order, verdicts, the overall result, elapsed times, saved best times, and the drill list are identical with the feature on and off. Grading functions are called with the same inputs either way. | 15.10, 10.1, 10.2, 10.3, 10.4, 10.5 |
| P5 | For all arbitrary stored strings, `readSpanishChoice` returns false unless the string is exactly `true`, returns true for exactly `true`, returns false for exactly `false`, and never throws. A throwing storage and a missing storage return false. | 15.11, 2.8, 2.9 |

### Part 2. Deterministic tests

| Id | Test | What it locks |
|---|---|---|
| D1 | Off-state oracle on the picker, timed drill, guided drill, result, and guided end, with a fully checked fixture pack. | 15.3, 9.2, 9.4, 3.5 |
| D2 | Shipped-pack render in `src/ui/SpanishTerms.shipped.test.tsx` only, feature on, expectations taken from `lookupTerm` at run time. Includes the "nothing rendered while no entry is checked" case without a literal count. That file does not import the reading-level measure. | 15.4, 7.4, 7.5 |
| D3 | One checked fixture entry: exact wording, run-time edition label, and run-time `lang` on a matching option and a matching trail step, in Guided and Timed, on the drill screens, the result screen, and the guided end screen. The string passed to lookup is that whole displayed English text, with no split and no second try. The label element follows the wording and its text is the edition label. | 15.6, 4.1, 4.2, 4.3, 4.4, 5.1, 5.3, 5.7 |
| D4 | Missing, unchecked, `"hold"`, and `"not_in_book"` fixture entries render the English string alone, with a DOM equal to the off DOM for that string. | 7.1, 7.2, 7.3 |
| D5 | Choice survives an unmount and a new provider with the same storage. Unavailable storage, a throw, a missing value, and an invalid value leave the feature off and the checkbox usable. | 2.3, 2.4, 2.7, 2.8, 2.9, 15.11 |
| D6 | A counting storage sees no write of `mch.terms.v1` at start or on a screen change, and sees one write when the checkbox changes. Best-time keys are untouched. | 2.5, 2.6, 2.10, 2.11, 15.12, 14.5 |
| D7 | Accessible name, checked state, Tab, Shift+Tab, Space, no Enter toggle, focus outline, 44px label, one `h1`, page `lang` stays `en` on every screen in both states. Indicator text equals the fixed label and has no other words. Indicator is not focusable. | 11.1, 11.2, 11.3, 11.4, 11.7, 15.13, 5.5, 3.2, 3.3 |
| D8 | The fixed label and the three lines equal the founder text. They live in `FIXED` and `PROSE`. The existing reading-level test includes the three lines. A scan shows the reading-level measure is not run on pack wording. | 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 12.1, 12.2, 15.14 |
| D9 | In `test/content/spanishTerms.gates.test.ts`: the only non-test import of a term pack is `termPack.es2023.ts` inside `spanishTerms.ts`. No non-test file imports an audit file. `spanishTerms.ts` does not mention `.sourceTitle`, `.entries`, `.wording`, or `readAt`. The literal scan lives in this gate file, not in the shipped-state file. Neither file imports the reading-level measure. | 1.2, 1.3, 1.5, 1.6, 13.2, 13.4, 15.8, 15.15 |
| D10 | With the feature on, the only text added versus off is the indicator, the wording, the edition labels from wording results, and the space characters between those three parts. No other element or attribute appears. Live-region text is identical on and off. | 15.16, 4.5, 4.6, 5.8, 5.11, 5.12, 9.1, 12.3, 12.4 |
| D11 | Picker role counts: the control adds no `button`, `list`, `listitem`, or `heading`. It is outside the drill `<ul>`. Empty picker still has zero buttons. | 2.1, 2.2, 3.6, 9.3 |
| D12 | One indicator on each of the four screens while on, including when the fixture has no checked entries. None while off. | 3.1, 3.4, 3.5 |
| D13 | `lookupDisplayed` returns no wording if `lookupTerm` throws (the wrapper is given a stand-in that throws). The English string still renders. | 8.1, 8.6 |
| D14 | Wording wraps inside the parent span (no new wide element). The label meets 44 by 44 and 8px separation. Contrast tokens stay inside the set `contrast.test.ts` already checks. | 5.2, 5.9, 5.10, 11.5 |
| D15 | Fixture packs live under `midnight-code-hunt/test/fixtures`. No production file imports that folder. No test writes `checked: true` into the shipped pack. Properties declare at least 100 runs. | 15.1, 15.2, 15.17, 1.1, 1.7 |
| D16 | `npm run verify` at the repository root, which runs the existing suites plus the new tests, the app static check, the app bundle check, and the server bundle check. No existing assertion is edited. The only edit to an existing test is the one Tab step in Gated Edit 3. No file under `packages/` or `dead-circuit-check/` changes. The three gated paths are separate build tasks, not part of the app change set. | 13.1, 13.3, 13.5, 14.1, 14.2, 14.3, 14.4 |
| D17 | In the picker DOM, the control comes after `PROSE.pickerBenefit` and `PROSE.pickerNecNote` and before the drill list, or before the empty message when there are no drills. The checkbox is outside the list. Inside the picker section, the checkbox is the first tab stop. | 2.2, 11.2 |
| D18 | For a checked fixture entry, on an option button and on a trail step: the text holds the English text, then the wording, then the edition label, with white space between each; the button's accessible name holds the same order; the wording element's text equals the wording exactly; the label element's text equals the edition label exactly. With no wording result, the text is the bare English string and no white space is added. | 5.1, 5.3, 5.9 |

### Criterion map

| Criterion | Test |
|---|---|
| 1.1 | D15 |
| 1.2 | D9 |
| 1.3 | D9 |
| 1.4 | P1 |
| 1.5 | D9 |
| 1.6 | D9 |
| 1.7 | D15 |
| 2.1 | D11 |
| 2.2 | D11, D17 |
| 2.3 | D5 |
| 2.4 | D5 |
| 2.5 | D6 |
| 2.6 | D6 |
| 2.7 | D5 |
| 2.8 | D5, P5 |
| 2.9 | D5, P5 |
| 2.10 | D6 |
| 2.11 | D6 |
| 3.1 | D12 |
| 3.2 | D7 |
| 3.3 | D7 |
| 3.4 | D12 |
| 3.5 | D1, D12 |
| 3.6 | D11 |
| 4.1 | D3 |
| 4.2 | D3 |
| 4.3 | D3 |
| 4.4 | D3 |
| 4.5 | D10 |
| 4.6 | D10 |
| 5.1 | D3, D18 |
| 5.2 | D14 |
| 5.3 | P2, D3, D18 |
| 5.4 | P2 |
| 5.5 | D7 |
| 5.6 | P2 |
| 5.7 | D3 |
| 5.8 | D10 |
| 5.9 | D14, D18 |
| 5.10 | D14 |
| 5.11 | D10 |
| 5.12 | D10 |
| 6.1 | D8 |
| 6.2 | D8 |
| 6.3 | D8 |
| 6.4 | D8 |
| 6.5 | D8 |
| 6.6 | D8 |
| 6.7 | D8 |
| 7.1 | D4 |
| 7.2 | D4, P1 |
| 7.3 | D4 |
| 7.4 | D2 |
| 7.5 | D2 |
| 8.1 | D13 |
| 8.2 | P3 |
| 8.3 | P3 |
| 8.4 | P3 |
| 8.5 | P3 |
| 8.6 | D13 |
| 9.1 | D10 |
| 9.2 | D1 |
| 9.3 | D11 |
| 9.4 | D1 |
| 10.1 | P4 |
| 10.2 | P4 |
| 10.3 | P4 |
| 10.4 | P4 |
| 10.5 | P4 |
| 11.1 | D7 |
| 11.2 | D7, D17 |
| 11.3 | D7 |
| 11.4 | D7 |
| 11.5 | D14 |
| 11.6 | P2 |
| 11.7 | D7 |
| 12.1 | D8 |
| 12.2 | D8 |
| 12.3 | D10 |
| 12.4 | D10 |
| 13.1 | D16 |
| 13.2 | D9 |
| 13.3 | D16 |
| 13.4 | D9 |
| 13.5 | D16 |
| 14.1 | D16 |
| 14.2 | D16 |
| 14.3 | D16 |
| 14.4 | D16 |
| 14.5 | D6 |
| 15.1 | D15 |
| 15.2 | D15 |
| 15.3 | D1 |
| 15.4 | D2 |
| 15.5 | P1 |
| 15.6 | D3 |
| 15.7 | P2 |
| 15.8 | D9 |
| 15.9 | P3 |
| 15.10 | P4 |
| 15.11 | D5, P5 |
| 15.12 | D6 |
| 15.13 | D7 |
| 15.14 | D8 |
| 15.15 | D9 |
| 15.16 | D10 |
| 15.17 | D15 |

## Coverage snapshot

This is a snapshot. It was computed at commit `4c229825bab44c448f33ea7818df77ea37a96443` from the shipped files `midnight-code-hunt/src/data/drillLibrary.ts`, `midnight-code-hunt/src/data/checkedNames2026.ts`, `midnight-code-hunt/src/data/checkedNames2023.ts`, and `midnight-code-hunt/src/data/termPack.es2023.ts`. It is not a promise about later edits to those files.

Displayed English text is what `resolveDisplay` returns for every option the shipped trees can show. A chapter option displays the matching `CHAPTER_LABELS` entry from `src/logic/chapters.ts`, not the raw `Chapter N` value. An article option has a `nameKey`. Every shipped names entry is unchecked and has no printed wording, so the displayed article text is the designator, a space, and the short description (for example the Article 210 option is the word Article, the number, a space, then the short description `branch circuits`). The 2023 names file has no entries. No shipped article option uses the moved role. Every other option displays its `value`.

Every one of those strings is an option label. The same string is a trail step once that option is picked, because result rows and guided-end rows show `resolveDisplay` of the picked node. An exact match is therefore both surfaces.

The pack has 53 `"found"` entries. **33 match a displayed string. 20 match none.**

### Found entries that match (33)

All 33 match as an option label and as a trail step.

- AFCI
- Ampacities
- ampacity
- bedrooms
- bonding
- bonding jumper
- box fill
- Boxes (outlet, device, pull, and junction)
- cabinets
- clearance
- Conductor fill
- conduit fill
- conduit size
- dedicated space
- Equipment grounding conductors
- GFCI
- Ground-fault circuit interrupters (GFCI)
- ground-fault protection
- grounded conductor
- grounding
- grounding electrode conductor
- Grounding electrode conductors
- headroom
- illumination
- Loads
- main bonding jumper
- personnel protection
- temperature limitations
- terminations
- underground installations
- working space
- equipment grounding conductor
- Arc-fault circuit interrupters

### Found entries that match nothing (20)

| English term | Reason |
|---|---|
| Full-load current motors | Not used by App 1. |
| motors | Not used by App 1. |
| branch circuit | Appears only inside a longer text. The article option is `Article 210 branch circuits`, which is also the plural. |
| overcurrent protection | Appears only inside a longer text. The article option is `Article 240 overcurrent protection`. |
| conductor | Singular against plural. The option text is `Conductors`. The singular also sits inside longer lines, including the Article 310 option. |
| conduit | Appears only inside a longer text (`conduit fill`, `conduit size`, and the Article 314 option). |
| electrical metallic tubing (EMT) | Not used by App 1. The Article 358 option drops the parenthetical and adds the article number, so the full term is not displayed. |
| outlet box | Not used by App 1. |
| device | Appears only inside a longer text (the Article 314 option). |
| clamps | Not used by App 1. |
| motor | Not used by App 1. |
| full-load current | Not used by App 1. |
| horsepower | Not used by App 1. |
| volts | Appears only inside a longer text (index options that end in that word). |
| amperes | Not used by App 1. |
| single-phase | Not used by App 1. |
| three-phase | Not used by App 1. |
| minimum | Appears only inside a longer text. The index option is `Minimum cover requirements`. |
| maximum | Not used by App 1. The word appears in a drill title, and this feature does not look titles up. |
| Dwellings | Appears only inside a longer text. The index option is `Dwellings, where required`. |

Five shipped entries are `"not_in_book"` and are outside this count. None is `"hold"`.

## Judgment Calls

1. **The control sits above the drill list.** The founder decided this on November 18, 2026. Inside the picker section it comes after the two existing prose lines and before the list, or before the empty message. Tab order matches that reading order. The one existing test this breaks is fixed only by Gated Edit 3.
2. **The control is a native checkbox, not a switch.** Space toggles it. Enter does not, and no key handler is added, because a native checkbox does not toggle on Enter. Requirement 11 criterion 2 allows Enter only where the control type allows it.
3. **The context default is off.** Tests that render a screen without the provider keep today's DOM, plus the checkbox and three lines on the picker. The default `setOn` does nothing, so those tests do not write storage.
4. **Stored values are the exact strings `true` and `false`.** That matches `JSON.stringify` of a boolean and rejects every other text without a parser that would accept lookalikes.
5. **`No pick` and the row line are not looked up.** They are not a pick's displayed English text. `FIXED.noPickText` stays a plain string.
6. **`TermText` returns a bare string when there is no wording.** The parent span stays the element the screen already has, so the off DOM for that text does not gain a wrapper.
7. **Two modules, one pack import.** The logic module imports the pack. The UI module imports the logic module. `App.tsx` mounts the provider and does not import the pack.
8. **Secondary text uses `text-muted` and `text-sm`.** Both already exist. No new theme token, so the contrast test still covers the color.
9. **The indicator is a `<p>` and the first child of the screen section, never a row in the path list.** Result and end tests read `firstElementChild` of each row. A paragraph inside a row would change that.
10. **The off-state test uses a live oracle, not saved HTML.** Described above. It cannot go stale when a view function changes, and it does not store wording.
11. **Wording and label each sit on their own line.** The English text, the wording, and the label keep a space character between them in the DOM, and the lines come from styles. `text-muted` and `text-sm` do not change that. On a tried Guided option the `(incorrect)` span stays a flex sibling on that same row. On an accepted Guided pick the verdict span stays in the same paragraph. On the result and end screens the verdict, and a why sentence when there is one, stay on the next line because they were already the next flex item.

## Conflicts

Requirements Conflicts 1 through 9 stand as written there. Requirements Conflict 10 is the picker keyboard test: with the control above the list, the first Tab in "opens a drill, picks options, and checks using Enter and Space only (Req 14.1)" lands on the checkbox. The founder decided on November 18, 2026 that the control sits above the list, and approved Gated Edit 3 to add one Tab step and change no assertion. This design does not make that edit.

No other existing test was found that tabs from the picker before a drill is open. The other `tab` calls in `src/ui/accessibility.test.tsx` run after a drill, Guided, result, or end screen is already open, or they focus a named button first.

Both bundle checks still pass, as stated above. No workaround is added.
