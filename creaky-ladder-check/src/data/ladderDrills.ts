import { defineCodeTrail, type CodeTrailDef } from "@sentinel/skeleton-core";

/** Where each fact was read. The second one is the rule text and is shown on the screen. */
export const SOURCES = {
  index: "https://www.govinfo.gov/content/pkg/CFR-2011-title29-vol8/pdf/CFR-2011-title29-vol8-part1926-appA.pdf",
  ruleText: "https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.1053",
  editionCheck: "https://www.govinfo.gov/content/pkg/CFR-2025-title29-vol8/pdf/CFR-2025-title29-vol8-sec1926-1053.pdf",
} as const;

export const EDITION_NOTE = "Index words: Subject Index to Part 1926, July 1, 2011 edition, the last edition that printed it. Section and paragraph checked in the July 1, 2025 edition.";

export const KEYWORD = "Ladders";

export const KEYWORD_OPTIONS: readonly string[] = [
  "Fall protection",
  "Ladders",
  "Scaffolds",
  "Stairways",
];

export interface IndexOption {
  /** The words of the index entry. This is the pick. */
  readonly words: string;
  /** The reference printed beside the entry. It is shown and never picked. */
  readonly reference: string;
}

export const INDEX_OPTIONS: readonly IndexOption[] = [
  { words: "Defects and repairs", reference: ".1053(b)(16)-(18)" },
  { words: "Electric equipment, energized, exposure to", reference: ".1053(b)(12)" },
  { words: "Inspection", reference: ".1053(b)(15)" },
  { words: "Load capabilities", reference: ".1053(a)(1), (b)(3)" },
  { words: "Safety devices", reference: ".1051(b), .1053(a)(18), (19), (22), (23)" },
  { words: "Scaffolds, use on or with", reference: ".1051(a)" },
  { words: "Training requirements", reference: ".1060" },
];

export interface SectionOption {
  /** The section number. This is the pick. */
  readonly value: string;
  /** The heading shown beside the number, when there is one. */
  readonly heading?: string;
}

export const FIRST_SECTION_OPTIONS: readonly SectionOption[] = [
  { value: "1926.1051", heading: "General requirements" },
  { value: "1926.1052", heading: "Stairways" },
  { value: "1926.1053", heading: "Ladders" },
  { value: "1926.1060", heading: "Training requirements" },
];

export const SECOND_SECTION_OPTIONS: readonly SectionOption[] = [
  { value: "1926.1053(a)" },
  { value: "1926.1053(b)" },
];

const THIRD_B: readonly SectionOption[] = [
  { value: "1926.1053(b)(12)" },
  { value: "1926.1053(b)(15)" },
  { value: "1926.1053(b)(16)" },
];

const THIRD_A: readonly SectionOption[] = [
  { value: "1926.1053(a)(1)" },
  { value: "1926.1053(a)(3)" },
  { value: "1926.1053(a)(4)" },
];

/** A drill: the core definition, with everything the screen needs beside it. */
export interface LadderDrill {
  readonly def: CodeTrailDef;
  readonly question: string;
  readonly answer: string;
  readonly citation: string;
  readonly sources: typeof SOURCES;
  readonly keywordOptions: readonly string[];
  readonly indexOptions: readonly IndexOption[];
  /** The option lists for the three Section contacts, in order. */
  readonly sectionOptions: readonly [readonly SectionOption[], readonly SectionOption[], readonly SectionOption[]];
  /** True only after the pack owner reads the rule at the source. The owner checked all four drills on Nov 26, 2026. */
  readonly owner_checked: boolean;
}

export const LADDER_DRILLS: readonly LadderDrill[] = [
  {
    def: defineCodeTrail({
      id: "ladder-inspection",
      label: "Who checks the ladder",
      trails: [
        {
          keyword: "Ladders",
          legs: [
            [
              { level: "index", value: "Inspection" },
              { level: "section", value: "1926.1053" },
              { level: "section", value: "1926.1053(b)" },
              { level: "section", value: "1926.1053(b)(15)" },
            ],
          ],
        },
      ],
      hint: "Think about who looks the ladder over before the crew trusts it.",
      editionNote: EDITION_NOTE,
    }),
    question: "Who must check a ladder for defects you can see?",
    answer: "A competent person. The check is done from time to time. It is also done after anything that could make the ladder unsafe.",
    citation: "1926.1053(b)(15)",
    sources: SOURCES,
    keywordOptions: KEYWORD_OPTIONS,
    indexOptions: INDEX_OPTIONS,
    sectionOptions: [FIRST_SECTION_OPTIONS, SECOND_SECTION_OPTIONS, THIRD_B],
    owner_checked: true,
  },
  {
    def: defineCodeTrail({
      id: "ladder-defect",
      label: "A ladder with a defect",
      trails: [
        {
          keyword: "Ladders",
          legs: [
            [
              { level: "index", value: "Defects and repairs" },
              { level: "section", value: "1926.1053" },
              { level: "section", value: "1926.1053(b)" },
              { level: "section", value: "1926.1053(b)(16)" },
            ],
          ],
        },
      ],
      hint: "A bad ladder gets a tag before anyone climbs it.",
      editionNote: EDITION_NOTE,
    }),
    question: "A portable ladder has a structural defect. What must happen to it?",
    answer: "Mark it as defective or tag it Do Not Use. Take it out of service until it is repaired.",
    citation: "1926.1053(b)(16)",
    sources: SOURCES,
    keywordOptions: KEYWORD_OPTIONS,
    indexOptions: INDEX_OPTIONS,
    sectionOptions: [FIRST_SECTION_OPTIONS, SECOND_SECTION_OPTIONS, THIRD_B],
    owner_checked: true,
  },
  {
    def: defineCodeTrail({
      id: "ladder-live-parts",
      label: "A ladder near live parts",
      trails: [
        {
          keyword: "Ladders",
          legs: [
            [
              { level: "index", value: "Electric equipment, energized, exposure to" },
              { level: "section", value: "1926.1053" },
              { level: "section", value: "1926.1053(b)" },
              { level: "section", value: "1926.1053(b)(12)" },
            ],
          ],
        },
      ],
      hint: "Metal side rails carry current.",
      editionNote: EDITION_NOTE,
    }),
    question: "A ladder could touch exposed live electrical parts. What side rails must it have?",
    answer: "Nonconductive side rails. Sections 1926.955(b) and (c) allow some exceptions.",
    citation: "1926.1053(b)(12)",
    sources: SOURCES,
    keywordOptions: KEYWORD_OPTIONS,
    indexOptions: INDEX_OPTIONS,
    sectionOptions: [FIRST_SECTION_OPTIONS, SECOND_SECTION_OPTIONS, THIRD_B],
    owner_checked: true,
  },
  {
    def: defineCodeTrail({
      id: "ladder-load",
      label: "How much a ladder must hold",
      trails: [
        {
          keyword: "Ladders",
          legs: [
            [
              { level: "index", value: "Load capabilities" },
              { level: "section", value: "1926.1053" },
              { level: "section", value: "1926.1053(a)" },
              { level: "section", value: "1926.1053(a)(1)" },
            ],
          ],
        },
      ],
      hint: "Start with what the ladder itself must be able to do.",
      editionNote: EDITION_NOTE,
    }),
    question: "A portable ladder stands on its own. How many times the maximum intended load must it hold?",
    answer: "At least 4 times. That is the rule for a self-supporting portable ladder. An extra-heavy-duty type 1A metal or plastic ladder must hold at least 3.3 times. The numbers are in paragraph (a)(1)(i).",
    citation: "1926.1053(a)(1)",
    sources: SOURCES,
    keywordOptions: KEYWORD_OPTIONS,
    indexOptions: INDEX_OPTIONS,
    sectionOptions: [FIRST_SECTION_OPTIONS, SECOND_SECTION_OPTIONS, THIRD_A],
    owner_checked: true,
  },
];
