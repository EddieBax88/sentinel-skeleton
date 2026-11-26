// The test files the book-map spec adds to dead-circuit-check, from the test plan of its design
// section 11. Paths are relative to the dead-circuit-check folder. Read by DU-G2 and DU-G9.
// A listed file that does not exist yet is skipped by the guards.

export const BOOK_MAP_TEST_FILES: readonly string[] = [
  "src/alias.book-map.smoke.test.ts",
  "src/logic/bookMarkers.property.test.ts",
  "src/logic/bookMarkers.real.property.test.ts",
  "src/logic/meterReading.property.test.ts",
  "src/ui/TrailPanel.bookMap.test.tsx",
  "src/ui/RungPanel.bookMap.sweep.test.tsx",
  "src/ui/RungPanel.bookMap.reduced.test.tsx",
  "src/ui/bookMap.screens.test.tsx",
  "src/ui/bookMap.access.test.tsx",
  "src/ui/bookMap.targets.test.tsx",
  "src/ui/Shell.lead.test.tsx",
  "src/ui/theme.bookMap.test.tsx",
  "test/data/bookMap.lists.test.ts",
  "test/content/bookMapSlot.css.test.ts",
  "test/content/bookMap.copy.test.ts",
  "test/content/pageIcon.test.ts",
  "test/content/bookMap.contrast.test.ts",
  "test/guards/bookMapVocabulary.guard.test.ts",
  "test/guards/bookMapWord.guard.test.ts",
  "test/guards/bookMapRegion.guard.test.ts",
  "test/guards/bookMapPurity.guard.test.ts",
  "test/guards/bookMapPlacement.guard.test.ts",
  "test/guards/bookMapHosts.guard.test.ts",
  "test/guards/pageIconLink.guard.test.ts",
  "test/guards/meterFits.guard.test.ts",
  "test/guards/bookMapGates.guard.test.ts",
];
