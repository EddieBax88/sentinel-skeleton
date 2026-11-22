import { buildNamesIndex } from "../../src/logic/displayName";

/** A names index with no entries: every option shows its raw value (chapters show their label). */
export const names = buildNamesIndex({
  y2023: { edition: 2023, entries: [] },
  y2026: { edition: 2026, entries: [] },
});
