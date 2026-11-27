import { validateCodeTrail } from "@sentinel/skeleton-core";
import { describe, expect, it } from "vitest";
import { EDITION_NOTE, LADDER_DRILLS, SOURCES } from "../src/data/ladderDrills";
import { DRILLS } from "../src/logic/pack";

const NOTE =
  "Index words: Subject Index to Part 1926, July 1, 2011 edition, the last edition that printed it. Section and paragraph checked in the July 1, 2025 edition.";

const EXPECTED = [
  { id: "ladder-inspection", label: "Who checks the ladder", index: "Inspection", third: "1926.1053(b)(15)", second: "1926.1053(b)", citation: "1926.1053(b)(15)" },
  { id: "ladder-defect", label: "A ladder with a defect", index: "Defects and repairs", third: "1926.1053(b)(16)", second: "1926.1053(b)", citation: "1926.1053(b)(16)" },
  { id: "ladder-live-parts", label: "A ladder near live parts", index: "Electric equipment, energized, exposure to", third: "1926.1053(b)(12)", second: "1926.1053(b)", citation: "1926.1053(b)(12)" },
  { id: "ladder-load", label: "How much a ladder must hold", index: "Load capabilities", third: "1926.1053(a)(1)", second: "1926.1053(a)", citation: "1926.1053(a)(1)" },
] as const;

describe("ladder drill data", () => {
  it("holds exactly four drills, all listed", () => {
    expect(LADDER_DRILLS).toHaveLength(4);
    expect(DRILLS).toHaveLength(4);
  });

  it.each(EXPECTED.map((e, i) => [e.id, e, i] as const))("%s matches the checked data", (_id, e, i) => {
    const d = LADDER_DRILLS[i]!;
    expect(d.def.id).toBe(e.id);
    expect(d.def.label).toBe(e.label);
    expect(d.def.trails).toHaveLength(1);
    const trail = d.def.trails[0];
    expect(trail.keyword).toBe("Ladders");
    expect(trail.legs).toHaveLength(1);
    expect(trail.legs[0]).toEqual([
      { level: "index", value: e.index },
      { level: "section", value: "1926.1053" },
      { level: "section", value: e.second },
      { level: "section", value: e.third },
    ]);
    expect(d.citation).toBe(e.citation);
    expect(validateCodeTrail(d.def).ok).toBe(true);
    expect(d.owner_checked).toBe(false);
    expect(d.def.editionNote).toBe(NOTE);
    expect(d.sources).toEqual(SOURCES);
  });

  it("keeps the edition note and the three sources", () => {
    expect(EDITION_NOTE).toBe(NOTE);
    expect(SOURCES.index).toBe("https://www.govinfo.gov/content/pkg/CFR-2011-title29-vol8/pdf/CFR-2011-title29-vol8-part1926-appA.pdf");
    expect(SOURCES.ruleText).toBe("https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.1053");
    expect(SOURCES.editionCheck).toBe("https://www.govinfo.gov/content/pkg/CFR-2025-title29-vol8/pdf/CFR-2025-title29-vol8-sec1926-1053.pdf");
  });

  it("holds the option lists in the checked order", () => {
    const d = LADDER_DRILLS[0]!;
    expect(d.keywordOptions).toEqual(["Fall protection", "Ladders", "Scaffolds", "Stairways"]);
    expect(d.indexOptions).toEqual([
      { words: "Defects and repairs", reference: ".1053(b)(16)-(18)" },
      { words: "Electric equipment, energized, exposure to", reference: ".1053(b)(12)" },
      { words: "Inspection", reference: ".1053(b)(15)" },
      { words: "Load capabilities", reference: ".1053(a)(1), (b)(3)" },
      { words: "Safety devices", reference: ".1051(b), .1053(a)(18), (19), (22), (23)" },
      { words: "Scaffolds, use on or with", reference: ".1051(a)" },
      { words: "Training requirements", reference: ".1060" },
    ]);
    expect(d.sectionOptions[0]).toEqual([
      { value: "1926.1051", heading: "General requirements" },
      { value: "1926.1052", heading: "Stairways" },
      { value: "1926.1053", heading: "Ladders" },
      { value: "1926.1060", heading: "Training requirements" },
    ]);
    expect(d.sectionOptions[1].map((o) => o.value)).toEqual(["1926.1053(a)", "1926.1053(b)"]);
    expect(LADDER_DRILLS[0]!.sectionOptions[2].map((o) => o.value)).toEqual(["1926.1053(b)(12)", "1926.1053(b)(15)", "1926.1053(b)(16)"]);
    expect(LADDER_DRILLS[3]!.sectionOptions[2].map((o) => o.value)).toEqual(["1926.1053(a)(1)", "1926.1053(a)(3)", "1926.1053(a)(4)"]);
  });

  it("holds the right pick of every contact exactly once in its option list", () => {
    for (const d of LADDER_DRILLS) {
      const leg = d.def.trails[0].legs[0]!;
      const count = (list: readonly string[], v: string) => list.filter((x) => x === v).length;
      expect(count(d.keywordOptions, d.def.trails[0].keyword)).toBe(1);
      expect(count(d.indexOptions.map((o) => o.words), leg[0]!.value)).toBe(1);
      for (let i = 0; i < 3; i++) {
        expect(count(d.sectionOptions[i]!.map((o) => o.value), leg[i + 1]!.value)).toBe(1);
      }
    }
  });
});
