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
  /** Under the app name on every screen (founder copy, word for word). */
  appLead: "Work a code calculation and see where its rule lives in the book.",
  /** Book map sentence (founder copy, word for word). */
  bookMapNote: "Each marker lights when you find that place in the book.",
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
  // The short lines that rotate under the plain sentence after a wrong pick.
  wrongPickLine1: "Still dead. The meter did not twitch.",
  wrongPickLine2: "No continuity. Check the book, not the breaker.",
  wrongPickLine3: "Open circuit. The night shift goes on.",
  // Ghost Voltage in "Work it step by step" (founder copy, Nov 30, 2026, word for word).
  ghostIntro: "I'm Ghost Voltage. Find the rule, then do the math.",
  ghostEnd: "Lights on. That one checks out.",
  // Judge demo lines (Dec 2026).
  ghostDemoStart: "Hello, judges. I'm Ghost Voltage, an electrician with no hands. Watch me work a box fill.",
  ghostDemoMath: "Now add up the total space needed. Typing is hard with no fingers.",
  // Founder lines of Dec 2, 2026 (Commit 7), word for word. They come in this order: start, help, find, look, math, Kiro, pick, end.
  ghostDemoHelp: "Box fill is how many wires fit in one box. This app shows where each number comes from in the book.",
  ghostDemoFind: "First, find the rule. Same lookup as Midnight Code Hunt.",
  ghostDemoLook: "Next, look up how much space each wire takes.",
  ghostDemoPick: "Last, pick the smallest box that holds them all.",
  ghostDemoKiro: "Kiro built this from specs, steering, and hooks. I walk through walls, and I still cannot get past the commit gate.",
} as const;

export const FIXED = {
  appTitle: "Dead Circuit Check",
  // The page's one h1 (founder line of Dec 2, 2026, word for word). The app name is the small brand in the top bar.
  pageHeadline: "Check it against the book.",
  bookMapLabel: "Book map",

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

  examplesLabel: "Examples:",
  resetButton: "Reset",

  trailPanelHeading: "Where this rule lives in the book",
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
  // Short tooltips for the two-app pill and the two modes (3 to 4 words).
  switcherCurrentTip: "Field code calculators",
  switcherLinkTip: "Code book drills",
  // The third entry of the two-app pill: the example pack on the same kit (Commit 6, Dec 2, 2026).
  creakyLinkText: "Creaky Ladder Check",
  creakyLinkUrl: "https://creaky-ladder-check.vercel.app",
  creakyLinkTip: "Example pack on the same kit",
  modeLiveTip: "Instant code check",
  modeStepTip: "Guided math practice",

  // The shared guide and the one Audio switch (items 3 and 7, approved by the founder on Nov 30, 2026).
  ghostName: "Ghost Voltage",
  audioLabel: "Audio",
  audioOn: "On",
  audioOff: "Off",
  replayPathButton: "Replay full path",
  // The judge demo button, and the button that stops it.
  watchGhostButton: "Watch Ghost run it",
  letMeTryButton: "Let me try it",
  // The end screen's one primary button after a run (founder line of Dec 2, 2026, the same words Midnight Code Hunt uses).
  yourTurnButton: "Your turn",

  // Rung contact words
  contactClosed: "Closed",
  contactOpen: "Open",
  contactFault: "Open \u2014 fault",
  contactNoPower: "No power",
  railOneTag: "L1",
  railTwoTag: "L2",
  checkFill: "Fill check",
  checkConductor: "Conductor check",
  checkBreaker: "Breaker check",
  lightLabel: "Result",
  lightUnlitFault: "Open circuit",
  lightUnlitNone: "No result yet",
  meterBothClear: "Both checks clear",
  noValue: "--",

  // Preset labels, stored once
  presetFourInchSquareBox: "4-inch square box",
  presetOverfilledBox: "Overfilled box",
  presetTwelveAwgInHalfInchEmt: "#12 in 1/2-inch EMT",
  presetFiveHpMotor: "5 HP motor",
  presetUndersizedConductor: "Undersized conductor",
} as const;

/** Result URL for the Sentinel link. */
export const SENTINEL_URL = "https://sentinellearning.com";

/** Live-region text. */
export const ANNOUNCE = {
  darkThemeOn: "Dark theme on.",
  lightThemeOn: "Light theme on.",
  highContrastThemeOn: "High contrast theme on.",
} as const;

/** Units shown beside numbers. */
export const UNITS = {
  boxVolume: "cu in.",
  conduitArea: "sq in.",
  current: "A",
} as const;

/**
 * Plain trade words for the result list, the size headings, and the status words.
 * Display text only. No NEC values, no NEC wording.
 */
export const LABELS = {
  // Box fill
  volumeNeeded: "Volume needed",
  boxVolume: "Box volume",
  roomLeft: "Room left",
  largestConductor: "Largest conductor",
  overBy: "Over by",
  // Conduit fill
  totalConductorArea: "Total conductor area",
  allowedArea: "Allowed area",
  used: "Used",
  conductors: "Conductors",
  mostConduitHolds: "Most this conduit holds",
  roundUpApplied: "Round-up rule applied",
  // Motor
  tableCurrent: "Table current",
  minConductorAmpacity: "Minimum conductor ampacity",
  smallestConductor: "Smallest conductor",
  calculatedMaximum: "Calculated maximum",
  largestBreakerAllowed: "Largest breaker allowed",
  // Section headings for the size chips
  sizeHeadings: {
    box: "Box sizes",
    conduit: "Conduit sizes",
    conductor: "Conductor sizes",
    breaker: "Breaker sizes",
  },
  // Diagram text
  sizedFromTable: "Sized from table current",
  setsTableCurrent: "Sets table current",
  nothingToJudge: "Nothing to judge yet",
  // Plain labels for the answer line on the end screen
  answerBox: "Smallest box that fits",
  answerConduit: "Smallest trade size that fits",
  answerConductor: "Smallest conductor that passes",
  answerBreaker: "Largest breaker allowed",
  /** Shown only if a Data_Set entry has no label. Never a key. */
  unlabeledEntry: "Entry not listed",
  // Motor notes callout
  motorNotesHeading: "Motor circuit notes",
} as const;

/** Share of the allowed area, for example "98% of the allowed area". */
export const usedPercentText = (percent: string): string => `${percent}% of the allowed area`;

/** Drawing note when the picture shows fewer circles than there are conductors. */
export const drawnCountText = (drawn: number, total: number): string =>
  `The drawing fits ${drawn} conductors. The total is ${total}.`;

export type StatusRule = "limit" | "min" | "max" | "fit";

/**
 * Status words by the kind of rule that was checked.
 * limit: the main box or conduit result. min: a conductor against a minimum ampacity.
 * max: a breaker against a maximum rating. fit: a box or conduit size chip.
 */
export const STATUS_WORDS: Readonly<Record<StatusRule, { within: string; over: string }>> = {
  limit: { within: "Within the limit", over: "Over the limit" },
  min: { within: "Meets the minimum", over: "Too small" },
  max: { within: "Within the maximum", over: "Over the maximum" },
  fit: { within: "Fits", over: "Too small" },
};
