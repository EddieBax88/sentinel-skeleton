import { CHAPTER_LABELS } from "../logic/chapters";

/**
 * All user-facing copy lives here.
 *
 * PROSE: sentences that are checked for reading level (average sentence length of 15 words
 * or fewer, grade 5 to 7). FIXED: dictated text (footer, method names, chapter labels, short
 * labels and buttons) that is not scanned for reading level.
 *
 * Content rules apply to every string: no counts in method names, no numeric time-savings
 * figure, no outcome promises, no gendered terms, no NEC wording.
 */

/** Footer disclaimer, word for word. The registered mark is U+00AE. */
export const FOOTER_DISCLAIMER =
  "Sentinel Learning is an independent study aid, not affiliated with the NFPA or any licensing board. NEC\u00AE is a registered trademark of the NFPA.";

export const PROSE = {
  // Picker
  pickerBenefit: "Drills that help you find answers in your own code book in less time.",
  pickerNecNote: "Guided needs no book. Timed is practice with your own book.",
  // The first screen and the end screen (founder copy, word for word)
  heroBubble: "I'm Ghost Voltage. Every answer is in the book. Watch me find one.",
  endBubble: "Lights on. Next time, beat the clock.",
  heroStat: "Texas, fiscal year 2025: about 1 in 4 Journeyman NEC exams passed. The test is open book.",
  // Book map (founder copy, word for word)
  bookMapNote: "Each marker lights when you find that place in the book.",
  pickerComingSoon: "New drills are coming soon.",
  pickerNoDrillsDev: "No drills available.",
  // Shown instead of the list when the search matches no drill (founder line of Dec 2, 2026, word for word).
  noDrillMatch: "No drill matches. Try another word.",

  // Method descriptions: one sentence of 20 words or fewer each
  methodIndexDescription: "The main method. Start at the back with a keyword, even if you do not know the chapter.",
  methodTocDescription: "The second method. Start at the front by chapter when the Index does not list your word.",

  // Result and time messages
  timeRanOut: "Time ran out. Steps with no pick stay open.",
  newBest: "New best time for this drill and method.",
  movedArticle: "Your picks match where this answer was located in the 2023 NEC.",
  verdictsAgainst2023: "These marks compare your picks to the 2026 route.",

  // Storage note (100 characters or fewer)
  storageNote: "Best times will not be saved after this visit.",

  // Unavailable drill
  drillUnavailable: "That drill is not available. Go back and pick another drill.",

  // Row line for a table
  rowLineIntro: "Find the row in the table to read the value.",

  // Guided mode (each sentence 15 words or fewer)
  guidedDescription: "Pick at your own pace. You hear right away if a pick is right.",
  timedDescription: "Work the path against the clock. No hints along the way.",
  guidedCorrectLine: "That pick is correct. Go on to the next step.",
  guidedIncorrectLine: "That pick is not right.",
  guidedPickAgain: "That pick is not right. Pick again at this step.",
  // The short lines that rotate under the plain sentence after a wrong pick in Guided mode.
  wrongPickLine1: "Nothing but dust on that page.",
  wrongPickLine2: "Wrong page. The night is young.",
  wrongPickLine3: "The flashlight found nothing there.",
  guidedPathComplete: "You found the answer. The path is complete.",
  // Timed: shown at any path end, right or dead end, so it never gives the answer away.
  timedPathEnd: "No more picks on this path. Check your answer, or change a pick.",
  // The short lines Ghost Voltage speaks after a pick. The screen keeps the full sentences.
  spokenRight: "Right.",
  spokenWrong: "Not that one.",
  guidedEndIntro: "Here is the full path you followed, with the answer and its citation.",
  // Ghost Voltage's run and the tips for the open group (founder lines of Dec 1, 2026, word for word).
  // Judge demo lines (job of Dec 2026, replacing the founder lines of Dec 1, 2026 for the first screen run).
  ghostRunStart: "Hello, judges. I'm Ghost Voltage, an electrician with no hands. Watch me find a rule with the Index.",
  // Founder line of Dec 2, 2026 (Commit 4), word for word. It follows ghostRunStart.
  ghostRunJobs: "The U.S. expects about 72,700 electrician openings a year. Data centers do not wire themselves, and I have no hands. Most states test you on the code, so learn to find it fast in your own book.",
  // Founder lines of Dec 2, 2026 (Commit 6), word for word. They explain each click of the run.
  ghostRunMethod: "This is Index Keyword Lookup. Start at the back of the book with a keyword.",
  ghostRunKeyword: "Keyword found. The Index lists the rule under that word.",
  ghostRunIndex: "The Index entry gives the section number.",
  ghostRunSection: "Now turn to that section in the book.",
  ghostRunSecond: "The second method is Table of Contents Lookup. It starts at the front, by chapter.",
  ghostRunSpanish: "Spanish Book Terms on. Now the book words show in two languages.",
  ghostRunThemes: "Dark panels or bright job sites. Same app.",
  ghostRunMid: "A wrong pick on purpose. A little grief, then back to the book.",
  ghostRunEnd: "Circuit closed. Your turn to run the book.",
  tipKeyword: "Pick the keyword the whole question is about.",
  tipIndexEntry: "Under that keyword, find the entry that fits the question.",
  tipIndexNumber: "Pick the number the Index lists for that entry.",
  tipChapter: "Pick the chapter that covers this kind of work.",
  tipArticle: "Pick the article that covers this kind of gear or wiring.",
  tipPart: "Pick the part of the article that fits the question.",
  tipSection: "Pick the section that answers the question. Read all of it.",
  tipTable: "Pick the table the section sends you to.",

  // Spanish Book Terms (founder copy, word for word)
  spanishWordingNote: "Show the Spanish wording from the code book beside each English term.",
  spanishEditionNote:
    "The Spanish comes from the 2023 Spanish edition. NFPA has no Spanish 2026 edition yet.",
  spanishScopeNote: "Only code terms have Spanish. Buttons and instructions stay in English.",
} as const;

export const FIXED = {
  appTitle: "Midnight Code Hunt",
  pickerHeading: "Pick a drill",
  // The placeholder and the accessible name of the search box (founder line of Dec 2, 2026, word for word).
  drillSearch: "Search a code topic or question...",
  heroHeading: "Find it in the book.",
  heroStatSource: "Source: Texas Department of Licensing and Regulation",
  ghostName: "Ghost Voltage",
  replayPathButton: "Replay full path",
  listenPathButton: "Listen to full path",
  drillHeadingFallback: "Drill",
  resultHeading: "Result",

  // Methods
  methodIndex: "Index Keyword Lookup",
  methodToc: "Table of Contents Lookup",
  methodGroupLabel: "Method",

  // Chapter labels (nine, in order)
  chapterLabels: CHAPTER_LABELS,

  // Badges and labels
  draftBadge: "Draft",
  movedLabel: "Moved between the 2023 and 2026 editions",
  bestTimeLabel: "Best",

  // Step headings
  stepKeyword: "Keyword",
  stepIndex: "Index",
  stepChapter: "Chapter",
  stepAnnex: "Annex",
  stepArticle: "Article",
  stepPart: "Part",
  stepSection: "Section",
  stepTable: "Table",
  stepRow: "Row",
  indexEntryGroup: "Index entry",
  indexNumberGroup: "Number the Index gives",

  // Verdict labels
  verdictCorrect: "correct",
  verdictIncorrect: "incorrect",
  verdictNotAnswered: "not answered",

  // Overall state
  overallCorrect: "Energized",
  overallIncorrect: "Open circuit",

  // Trail rung. Stored in mixed case; capitals come from the stylesheet only.
  // {n} is the place of the contact on the rung, counted from 1.
  bannerCorrectLine: "Correct. Every step closed, so the answer lit.",
  bannerIncorrectLine: "Incorrect. The path broke at step {n}, the {step label}.",
  contactClosed: "Closed",
  contactOpen: "Open",
  contactFault: "Open \u2014 fault",
  contactNoPower: "No power",
  meterLitReading: "120 V",
  meterOpenReading: "0 V",
  meterOpenWord: "Open at step {n}",
  lightLabel: "Answer",
  lightUnlitWord: "Not reached",
  fixLabel: "Fix step {n} \u00B7 {step label}",
  rightPickLine: "Right pick: {pick}.",
  soundLabel: "Sound",
  soundOff: "Off",
  soundOn: "On",
  voiceLabel: "Voice",
  voiceReady: "Voice is on.",
  // The one switch for the sound cues and the voice (item 3, approved by the founder on Nov 30, 2026).
  audioLabel: "Audio",
  railOneTag: "L1",
  railTwoTag: "L2",

  // Buttons and links
  checkButton: "Check my answer",
  tryAgainButton: "Try again",
  backButton: "Back to drills",
  sentinelLinkText: "Learn more at Sentinel Learning",
  switcherLinkText: "Dead Circuit Check",
  // Short tooltips for the two-app pill (3 to 4 words).
  switcherCurrentTip: "Code book drills",
  switcherLinkTip: "Field code calculators",
  // The third entry of the two-app pill: the example pack on the same kit (Commit 6, Dec 2, 2026).
  creakyLinkText: "Creaky Ladder Check",
  creakyLinkUrl: "https://creaky-ladder-check.vercel.app",
  creakyLinkTip: "Example pack on the same kit",

  // Result labels
  elapsedLabel: "Time",
  answerLabel: "Answer",
  citationLabel: "Citation",
  hintLabel: "Hint",
  rowLineLabel: "Row",
  tableWalkColumn: "Column",
  tableWalkRow: "Row",
  tableWalkValue: "Value",
  noPickText: "No pick",
  timerLabel: "Time left",

  // Book map label and the picker entry (founder copy, word for word)
  bookMapLabel: "Book map",
  tryGuidedButton: "Try a Guided drill",

  // Guided mode. These are modes, never Method names.
  modeGuided: "Guided",
  modeTimed: "Timed",
  showFullPathButton: "See answer and citation",
  nextDrillButton: "Next Drill",
  runTimedButton: "Run this drill Timed",
  guidedEndHeading: "Your full path",
  // The run and the tip buttons (founder change of Dec 1, 2026).
  watchGhostButton: "Watch Ghost run it",
  letMeTryButton: "Let me try it",
  yourTurnButton: "Your turn",
  whereLookButton: "Where do I look?",

  // Spanish Book Terms: the control label and the read-only indicator text.
  spanishBookTerms: "Spanish Book Terms",
} as const;

/** Result URL for the Sentinel link. */
export const SENTINEL_URL = "https://sentinellearning.com";

/** Live-region text builders. Time arguments are already formatted as m:ss. */
export const ANNOUNCE = {
  /** Timer thresholds: 60, 30, 10, 0 seconds left. */
  timer(secondsLeft: number): string {
    return secondsLeft <= 0 ? "Time is up." : `${secondsLeft} seconds left.`;
  },
  /** Result announcement, for example "Correct. 1:05 elapsed." */
  result(correct: boolean, expired: boolean, elapsed: string): string {
    if (expired) {
      return correct ? "Correct. Time ran out." : "Incorrect. Time ran out.";
    }
    return `${correct ? "Correct" : "Incorrect"}. ${elapsed} elapsed.`;
  },
  /** Guided verdict for the newest pick, with the step's reason when one exists. */
  guided(verdict: "correct" | "incorrect", why?: string): string {
    if (verdict === "correct") {
      const base = PROSE.guidedCorrectLine;
      return why ? `${base} ${why}` : base;
    }
    return PROSE.guidedPickAgain;
  },
  /** Announced when the last step of the path is picked. */
  guidedDone: PROSE.guidedPathComplete,
  /** Announced when the last pick closes the path: the complete line, then the pick's reason when there is one. */
  guidedLast(why?: string): string {
    return why ? `${PROSE.guidedPathComplete} ${why}` : PROSE.guidedPathComplete;
  },
} as const;
