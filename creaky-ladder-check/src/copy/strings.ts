/** Every fixed word the screen shows. Each one is its own double-quoted string on one line. */
export const FIXED = {
  pageTitle: "Creaky Ladder Check",
  firstSentence: "Find the rule in the OSHA construction rules, 29 CFR Part 1926. Start in the index.",
  methodName: "Index Keyword Lookup",
  draftLine: "Draft. The pack owner has not checked this drill yet.",
  ruleLinkText: "Read the rule at osha.gov.",
  backButton: "Back to drills",
  wrongPick: "That is not it. Try again.",
  wrongPickLine1: "The ladder creaked. It does that.",
  wrongPickLine2: "Loose rung. Tag it and pick another.",
  wrongPickLine3: "Creak. That rung is not the one.",
  contactKeyword: "Keyword",
  contactIndex: "Index",
  contactSection: "Section",
  stateClosed: "Closed",
  stateOpen: "Open",
  stateFault: "Open - fault",
  stateNoPower: "No power",
  railOneTag: "L1",
  railTwoTag: "L2",
  lightLabel: "Answer",
  lightUnlitWord: "Not reached",
  meterOpenReading: "0 V",
  meterLitReading: "120 V",
  meterLitWord: "Energized",
  bookMapLabel: "Book map",
  bookMapNote: "Each marker lights when you find that place in the book.",
  resultAnswerLabel: "Answer",
  resultRuleLabel: "Rule",
  resultHintLabel: "Hint",
  resultEditionLabel: "Edition",
} as const;

/** Words for a screen reader only. */
export const READER = {
  drillList: "Drills",
  result: "Result",
} as const;
