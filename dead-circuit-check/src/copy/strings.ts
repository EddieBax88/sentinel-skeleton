/**
 * All user-facing copy lives here.
 *
 * PROSE: sentences checked for reading level. FIXED: dictated text (footer, mode and
 * Method labels, short labels and buttons). ANNOUNCE: live-region text.
 *
 * Generic app text only. No NEC values, no NEC wording, no step counts, no outcome promises.
 */

/** Footer disclaimer, word for word. The registered mark is U+00AE. */
export const FOOTER_DISCLAIMER =
  "Sentinel Learning is an independent study aid, not affiliated with the NFPA or any licensing board. NEC\u00AE is a registered trademark of the NFPA.";

export const PROSE = {
  /** Study-aid line, 120 characters or fewer. */
  studyAidLine: "A study aid for checking your own work against your code book.",
  /** Production empty message, 120 characters or fewer. */
  emptyProduction: "Calculators are coming.",
  waitingForFounderData: "Waiting for founder data. This calculator is not ready yet.",
  noSizeFits: "No listed size fits this load. Check your inputs or pick a larger size by hand.",
  choosePreset: "Choose a preset to fill in the inputs.",

  // Pick the size helpful lines (generic, no NEC content)
  pickSizeSmallest: "Pick the smallest size that still passes.",
  pickSizeLargest: "Pick the largest size that still passes.",
} as const;

export const FIXED = {
  appTitle: "Dead Circuit Check",

  // Modes, in this order
  modeLive: "Live calculator",
  modeStepByStep: "Work it step by step",

  // Stage names, no ordinal
  stageFindRule: "Find the rule",
  stageLookUpValue: "Look up the value",
  stageDoMath: "Do the math",
  stagePickSize: "Pick the size",

  // Methods
  methodIndex: "Index Keyword Lookup",
  methodToc: "Table of Contents Lookup",
  methodGroupLabel: "Method",

  trailPanelHeading: "where this rule lives in the book",
  unconfirmedTrail: "Unconfirmed trail",
  draftBadge: "Draft",

  // Status words
  statusWithinLimit: "within the limit",
  statusOverLimit: "over the limit",

  // Themes
  themeDark: "Dark theme",
  themeLight: "Light theme",

  sentinelLinkText: "Learn more at Sentinel Learning",
  switcherLinkText: "Midnight Code Hunt",
} as const;

/** Result URL for the Sentinel link. */
export const SENTINEL_URL = "https://sentinellearning.com";

/** Live-region text. */
export const ANNOUNCE = {
  darkThemeOn: "Dark theme on.",
  lightThemeOn: "Light theme on.",
} as const;
