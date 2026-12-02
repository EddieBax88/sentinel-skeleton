---
inclusion: always
---

# Product: sentinel-skeleton

sentinel-skeleton is the Kiroween 2026 Skeleton Crew entry by Sentinel Learning Inc. (sentinellearning.com). Sentinel teaches electricians to find answers in their own NEC code book. Target users: Texas journeyman exam candidates and working electricians. Edition: 2026 NEC.

## Shared Core (skeleton)

The `packages/skeleton-core` package powers both apps. It provides:

1. **Two ways to find an answer in the code book** — every answer is displayed as a code-path trail. Only the steps actually taken are shown, and no method name or copy carries a step count:
   - **Index Keyword Lookup** (the main method, always listed first and selected by default) — Keyword (the Index heading word alone), Index (the entry path and the number it gives), then Section (walk the headings down, including lettered and numbered subdivisions).
   - **Table of Contents Lookup** (the second method) — Keyword, Chapter, Article, Part (only when the Article has Parts), Section. For a Chapter 9 table the steps are Keyword, Chapter, Table, Row.
2. **Calculator plug-in contract** — every calculator ships with property-based tests and conforms to the `defineCalcPlugin` extension contract.
3. **Exported extension contracts** — `defineCalcPlugin`, `defineCodeTrail`, and `defineTermPack` let a developer add a new calculator, drill pack, or term pack without modifying core. The term pack (`defineTermPack`) shows Spanish wording from the 2023 Spanish edition beside the English term.

## App 1 — Midnight Code Hunt

Every drill can be run two ways, listed in this order: Guided and Timed. Both ways use Index Keyword Lookup (selected by default) or Table of Contents Lookup.

- **Guided** has no countdown and saves no best time. After each pick the app says right away whether the pick is correct. A correct pick shows that step's one-sentence reason when the founder wrote one and opens the next step. A wrong pick says so and lets the user pick again at that step. Guided ends on a screen with the full path and those reasons, the answer, the citation, the hint, and a button to run the same drill Timed.
- **Timed** is the drill where the user works through the code-path trail against the clock. The audience is exam takers who already know electrical terms, so Timed gives no beginner hand-holding while the user works. After the answer is checked, the result shows the right pick at the first wrong step.

Includes drills covering articles that moved between the 2023 and 2026 NEC.

Ghost Voltage's run ("Watch Ghost run it") explains each click it makes. It says eleven lines in order, none cut by the next: the start line, the jobs line, the Index Keyword Lookup line, the Keyword line, the Index line, the Section line, the Spanish Book Terms line, the themes line, the Table of Contents Lookup line, the wrong-pick line, and the end line. No pick is made during the start line or the jobs line. The ring marks the Keyword option during the Index Keyword Lookup line and the pick is made when that line is finished. The Keyword, Index, and Section lines each start as their own contact closes, and the next pick is made only after the line before it is finished; a contact of another kind before the last one is picked with no line of its own. When the Section contact would be the last contact of the path, the Section line follows the Index line with no pick, and that last pick stays for after the wrong pick. The Table of Contents Lookup line clicks nothing, and the method stays Index Keyword Lookup. With Audio Off each of the five explaining lines stays in the bubble at least 2,500 ms, and the jobs line at least 5,000 ms.

The drill picker has one search box under its heading. It narrows the list to the drills whose label, question, or citation, or the words of whose id (split on hyphens), hold every typed word. It reads only the drills already in memory, and the typed text is not saved.

**Spanish Book Terms** is a setting on the drill picker. It is off by default, and the choice is saved on the device. While it is on, each code term shown in English also shows, beside it, the checked wording from NFPA's 2023 Spanish edition, followed by that edition's label. Only code terms get this wording. Buttons, instructions, and messages stay in English. The setting changes no grading, option order, or timing.

Theme: three founder-approved themes, dark, light, and high-contrast, chosen with one theme button in the top bar and saved on the device (the theme is the one value saved under its one key). Sentinel dark is the default: page background `#060b16`, the deep blueprint field (token `--color-deep`); `#050607` (token `--color-night`) stays the color of the option buttons, of shadows, and of the text on yellow buttons. Primary `oklch(0.83 0.185 88)` for focus, links, and the one primary action button, and state colors live `#f5c400`, fault `#ff4558`, and dead metal `#5f6a7b`. The light and high-contrast values are in `midnight-code-hunt/src/styles/theme.css`. In the light theme the page has no glow behind the brand, the headline, or the top-left.

## App 2 — Dead Circuit Check

Field calculators for box fill, conduit fill, and motor branch circuits.

- Live SVG pictures that turn red when fill exceeds the limit: a fill meter (one wide bar, its right end the limit) for box fill, a cross-section for conduit fill. Over the limit is also shown by hatch and a dashed outline, never by color alone.
- 3-block motor diagram that flags use of table current, not nameplate current.
- Presets: `"4-inch square box"`, `"Overfilled box"` (Live calculator only), `"#12 in 1/2-inch EMT"`, `"5 HP motor"`, and `"Undersized conductor"` (Live calculator only).
- On the Live calculator's first screen, from 40rem wide, Ghost Voltage (7rem by 7.875rem) with a bubble of at most 19rem holding its intro line stands in the title row just before the "Watch Ghost run it" button, at the right of the title where it fits and wrapped under the title and lead where it does not. It is not shown below 40rem or in the step mode, and it speaks nothing when the page opens. The run's spoken lines in each app are listed in the app's strings file; Midnight Code Hunt's run says eleven lines and this app's run says eight, none cut by the next: the start line, a help line on what box fill is, a find line, a look line, a math line, the Kiro line, a pick line, and the end line. The talk leads the work: no pick is made during the start line or the help line, the find line starts when the help line is finished and the picks of Find the rule follow it, the look line starts when Look up the value has opened, the math line when Do the math has opened, the number is typed when the math line is finished, the Kiro line starts when the math line is finished, and the pick line when Pick the size has opened and the Kiro line is finished. With Audio Off the help line and the Kiro line each stay in the bubble at least 5,000 ms, and the find, look, math, and pick lines at least 2,500 ms. The four Stage chips sit in one row from 64rem.
- Two modes, in this order: `"Live calculator"` (the main screen, shown first) and `"Work it step by step"`. The step screen fits one laptop window: two columns from 64rem (the work on the left; the Preset choice, picture, and Back on the right). "Watch Ghost run it" plays the run, shows its spoken lines in Ghost Voltage's bubble, and ends on a screen whose one primary button, "Your turn", starts the same Preset fresh and puts the page back at the top. On that end screen the picture (the fill meter for box fill) comes before the Sentinel link and the Back button, and first in the side column. When the end line has been said (or held 2,500 ms with Audio Off or no voice), the page scrolls once, smoothly (at once under reduced motion), so Ghost Voltage's end bubble, the Answer, and the whole picture are inside the window. A click or key press during the end line stops it with no scroll, and a person who finishes by hand gets no scroll.

Theme: three founder-approved themes, dark, light, and high-contrast, chosen with one theme button in the top bar and saved on the device (the only value Dead Circuit Check saves). Sentinel dark is the default. Dark: page background `#060b16`, the deep blueprint field with a `#4d8fff` grid (tokens `--color-deep` and `--color-grid`), the same four blueprint colors as Midnight Code Hunt; `#050607` (token `--color-bg`) stays the night of the rung. Primary `oklch(0.83 0.185 88)` for focus, links, and the one primary action button, and state colors live `#f5c400`, fault `#ff4558`, and dead metal `#5f6a7b`. Light: page background `oklch(0.97 0.012 255)` with an `oklch(0.55 0.16 255)` grid, primary `oklch(0.58 0.19 50)`, with no glow behind the brand, the headline, or the top-left. High-contrast: black page, white ink, the live yellow. All values are in `dead-circuit-check/src/styles/theme.css`. The app name is the small brand in the top bar, the page's one h1 is "Check it against the book.", and the stencil display face is the headline's.

## Both Apps

- Neither app draws moon, bat, cobweb, or pumpkin art (the theme button's one control icon is the only exception). Both apps keep their app names and midnight wording.
- One slim top bar: the app name as the small brand, the one Audio switch for the sound cues and the voice, the theme button, and a two-app pill: this app's name, a link to the other app, and a third entry that is always a link, never the current one: "Creaky Ladder Check" (https://creaky-ladder-check.vercel.app, tip "Example pack on the same kit").
- A link to sentinellearning.com displayed after each drill or calculation. The only absolute addresses in either app's source are the Sentinel link and the Creaky Ladder Check link. Both are plain links and make no request by themselves.
- The following footer, word for word:

> Sentinel Learning is an independent study aid, not affiliated with the NFPA or any licensing board. NEC® is a registered trademark of the NFPA.
