# Pack contract

Every fact here was read from the file named beside it. If a limit is not in
the code, it is not on this page.

## Trail levels

File: `packages/skeleton-core/src/trail/types.ts`.

The fixed list, in this order: chapter, article, part, section, table, notes,
annex, index.

- A trail has a keyword (1 to 200 characters, not empty) and legs.
- Legs are a non-empty list. Each leg is a non-empty list of picks.
- A pick has a level and a value. The comment on value says 1 to 200 characters,
  not empty.

## Limits on a drill definition

File: `packages/skeleton-core/src/drill/types.ts`, type `CodeTrailDef`.

- `id`: 1 to 128 characters.
- `label`: 1 to 128 characters.
- `trails`: a non-empty list of valid trails.
- `hint`: 1 to 500 characters, paraphrased.
- `movedFrom`: optional, an earlier-edition trail.
- `editionNote`: optional, 1 to 300 characters.
- `tableValues`: optional list.

## What the trail validator rejects

File: `packages/skeleton-core/src/trail/validate.ts`.

Keyword and legs:

- A keyword that is blank, or longer than 200 characters.
- A trail with no leg.
- A leg with no pick.

First pick of a leg:

- A chapter whose first run of digits is not 1 to 9. Chapter 9 starts a table leg.
- An annex or an index pick is allowed as a start.
- An article pick is allowed as a start only when its number is 90.
- Any other level as the first pick.

Order of picks, by kind of leg:

- Main (chapters 1 to 8): chapter, then article. After article comes part, section
  or table. After part comes section or table. After section or table comes
  section, table or notes. Nothing follows notes.
- Chapter 9: chapter, then table, then notes.
- Annex: annex, then table, then notes.
- Article 90: article, then section, then notes.
- Index: index, then section or table. After section or table comes section, table
  or notes. Nothing follows notes.

End of a leg: it must end at section, table or notes.

Drill definitions: every trail in `trails`, the `movedFrom` trail, and an
`editionNote` outside 1 to 300 characters.

These rules carry the shape of the electrical code book. A book that cannot
follow them needs a core change. Stop and report.

## Limit on input to the server tool

File: `packages/checked-facts-mcp/src/contracts/inputs.ts`.

The trail handed to the trail validator tool may hold at most 20000 characters
when written as JSON. Text handed to the reading-level tool may hold at most 20000
characters.

## What the rung view takes from the host

File: `packages/trail-rung/src/types.ts`, type `RungProps`. Every word comes from
the host.

- `steps`: for each one a key, a label, a position counted from 1, a state, the
  state word, and optionally a pick and a detail line.
- States: closed, open, fault, unpowered.
- `railTags`: two tags, in order.
- `light`: a label and the word shown while unlit.
- `meter` and `meterPending`: a reading and an optional state word.
- `frame`: what to draw now. A frame comes from the sweep, or from the static
  frame when no sweep runs.
- `trailing`: optional content for one display-only item after the last step.

The sweep takes a ticker, a reduced-motion flag, and an optional cue handler
(close, energize, halt).

## What the Book Map view takes from the host

File: `packages/book-map/src/types.ts`, type `BookMapProps`.

- `label`: the label of the picture.
- `note`: the one sentence beside the label.
- `markers`: in the host's order, each with a key, a label, an optional value,
  and a lit flag.

## Boundary rules of the shared packages

- `packages/skeleton-core` holds the engine and the extension contracts only. No
  app-specific code. Source: `.kiro/steering/structure.md`.
- Term pack data and calculator or drill packs live in an app folder, never in the
  core. Same source.
- `packages/trail-rung` and `packages/book-map` hold the shared views only. Each
  app sets the colors and fonts the views read. Same source.
- The scan in `packages/trail-rung/scripts/check-boundary.mjs` fails on a color
  literal, a font name, a token fallback, a network word, browser storage, an
  import other than react or a file inside the package, and an exported name that
  holds one of the words chapter, article, drill, nec, midnight, spanish, or dead
  circuit.
- The scan in `packages/book-map/scripts/check-boundary.mjs` fails on all of those,
  and also on 3D effects, motion, images, outside addresses, rung selectors,
  width reads, and roles or focus stops.
- The script `packages/skeleton-core/scripts/check-no-fast-check.mjs` fails when
  the built core refers to the property test library.
- Run each as `npm run check:boundary` in its package.
