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

**Spanish Book Terms** is a setting on the drill picker. It is off by default, and the choice is saved on the device. While it is on, each code term shown in English also shows, beside it, the checked wording from NFPA's 2023 Spanish edition, followed by that edition's label. Only code terms get this wording. Buttons, instructions, and messages stay in English. The setting changes no grading, option order, or timing.

Theme: Sentinel dark — page background `#060b16`, the deep blueprint field (token `--color-deep`); `#050607` (token `--color-night`) stays the color of the option buttons, of shadows, and of the text on yellow buttons. Primary `oklch(0.83 0.185 88)` for focus, links, and the one primary action button, and state colors live `#f5c400`, fault `#ff4558`, and dead metal `#5f6a7b`.

## App 2 — Dead Circuit Check

Field calculators for box fill, conduit fill, and motor branch circuits.

- Live SVG cross-section that turns red when fill exceeds the limit.
- 3-block motor diagram that flags use of table current, not nameplate current.
- Presets: `"4-inch square box"`, `"Overfilled box"` (Live calculator only), `"#12 in 1/2-inch EMT"`, `"5 HP motor"`, and `"Undersized conductor"` (Live calculator only).
- Two modes, in this order: `"Live calculator"` (the main screen, shown first) and `"Work it step by step"`.

Theme: Sentinel dark by default, with a light option. Dark: page background `#060b16`, the deep blueprint field with a `#4d8fff` grid (tokens `--color-deep` and `--color-grid`), the same four blueprint colors as Midnight Code Hunt; `#050607` (token `--color-bg`) stays the night of the rung. Primary `oklch(0.83 0.185 88)` for focus, links, and the one primary action button, and state colors live `#f5c400`, fault `#ff4558`, and dead metal `#5f6a7b`. Light: page background `oklch(0.97 0.012 255)` with an `oklch(0.55 0.16 255)` grid, primary `oklch(0.58 0.19 50)`, and state colors proposed in design. The app name is set in the stencil display face.

## Both Apps

- Neither app draws moon, bat, cobweb, or pumpkin art. Both apps keep their app names and midnight wording.
- One Audio switch for the sound cues and the voice, and a two-app pill: this app's name and a link to the other app.
- A link to sentinellearning.com displayed after each drill or calculation.
- The following footer, word for word:

> Sentinel Learning is an independent study aid, not affiliated with the NFPA or any licensing board. NEC® is a registered trademark of the NFPA.
