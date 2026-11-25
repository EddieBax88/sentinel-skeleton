// The test files the book-map spec adds, from the test plan of its design section 11, with paths from
// the repository root. Read by the guards MU-G2 and MU-G11. A listed file that does not exist yet is
// skipped by the guards. Files of dead-circuit-check are listed in that app's own list.

export const BOOK_MAP_TEST_FILES: readonly string[] = [
  "packages/book-map/src/BookMap.property.test.tsx",
  "packages/book-map/src/BookMap.test.tsx",
  "packages/book-map/scripts/check-boundary.test.ts",
  "packages/book-map/scripts/packageFacts.test.ts",
  "packages/trail-rung/src/meter.layout.test.ts",
  "midnight-code-hunt/src/alias.book-map.smoke.test.ts",
  "midnight-code-hunt/src/logic/bookMarkers.property.test.ts",
  "midnight-code-hunt/src/logic/bookMarkers.real.property.test.ts",
  "midnight-code-hunt/src/ui/GuidedScreen.bookMap.test.tsx",
  "midnight-code-hunt/src/ui/SpanishTerms.bookMap.test.tsx",
  "midnight-code-hunt/src/ui/bookMap.screens.test.tsx",
  "midnight-code-hunt/src/ui/bookMap.access.test.tsx",
  "midnight-code-hunt/src/ui/bookMap.region.test.tsx",
  "midnight-code-hunt/src/ui/bookMap.placement.test.tsx",
  "midnight-code-hunt/src/ui/DrillPicker.try.test.tsx",
  "midnight-code-hunt/test/data/bookMap.lists.test.ts",
  "midnight-code-hunt/test/content/bookMapSlot.css.test.ts",
  "midnight-code-hunt/test/content/bookMap.copy.test.ts",
  "midnight-code-hunt/test/content/bookMap.meter.test.ts",
  "midnight-code-hunt/test/content/pageIcon.test.ts",
  "midnight-code-hunt/test/content/bookMap.contrast.test.ts",
  "midnight-code-hunt/test/content/bookMap.vocabulary.test.ts",
  "midnight-code-hunt/test/content/bookMap.word.test.ts",
  "midnight-code-hunt/test/content/bookMap.outside.test.ts",
  "midnight-code-hunt/test/content/bookMap.images.test.ts",
  "midnight-code-hunt/test/content/bookMap.purity.test.ts",
  "midnight-code-hunt/test/content/bookMap.rungSelector.test.ts",
  "midnight-code-hunt/test/content/bookMap.hosts.test.ts",
  "midnight-code-hunt/test/content/pageIcon.link.test.ts",
  "midnight-code-hunt/test/content/bookMap.gates.test.ts",
];

/** Files of the list that may read the shipped drills (through test/support/bookMapLists.ts). */
export const MAY_READ_SHIPPED: readonly string[] = [
  "midnight-code-hunt/src/logic/bookMarkers.real.property.test.ts",
  "midnight-code-hunt/test/data/bookMap.lists.test.ts",
  "midnight-code-hunt/test/content/bookMapSlot.css.test.ts",
  "midnight-code-hunt/test/content/bookMap.vocabulary.test.ts",
];
