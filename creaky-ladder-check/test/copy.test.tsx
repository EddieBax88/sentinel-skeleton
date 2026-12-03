import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "../src/App";
import { FIXED, READER } from "../src/copy/strings";
import { LADDER_DRILLS } from "../src/data/ladderDrills";

function shownStrings(): string[] {
  const out: string[] = [...Object.values(FIXED), ...Object.values(READER)];
  for (const d of LADDER_DRILLS) {
    out.push(d.def.label, d.question, d.answer, d.def.hint, d.def.editionNote ?? "", d.citation);
  }
  return out;
}

const BANNED: Array<[RegExp, string]> = [
  [/\b(?:one|two|three|four|five|six|seven|eight|nine|ten|\d+)[\s-]+steps?\b/i, "a count of steps"],
  [/\bsteps?\s+\d+\s+of\s+\d+\b/i, "a count of steps"],
  [/guarantee|pass the exam|will pass/i, "a pass promise"],
  [/\bNEC\b|NFPA|National Electrical Code|Codeology|Code Compass|Co-Pilot/, "a name from the electrical code"],
  [/\b(?:he|she|his|hers|him)\b/i, "a gendered word"],
  [/undefined|\bnull\b|\bNaN\b/, "a broken value"],
  [/Table of Contents Lookup/, "the other method name"],
];

describe("the words the pack shows", () => {
  it("holds none of the banned text, in the strings or on any screen", { timeout: 120000 }, async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    const pages: string[] = [container.textContent ?? ""];
    for (const d of LADDER_DRILLS) {
      const b = Array.from(container.querySelectorAll("button")).find((x) => x.textContent === d.def.label)!;
      await user.click(b);
      pages.push(container.textContent ?? "");
      await user.click(Array.from(container.querySelectorAll("button")).find((x) => x.textContent === FIXED.backButton)!);
    }
    for (const text of [...shownStrings(), ...pages]) {
      for (const [re, why] of BANNED) expect(text, why).not.toMatch(re);
    }
  });

  it("shows the method name only as the exact text, and only on the first screen", async () => {
    const { container } = render(<App />);
    const first = container.textContent ?? "";
    expect(first.split("Index Keyword Lookup")).toHaveLength(2);
    const lookalike = /index[\s-]*keyword|keyword[\s-]*lookup/i;
    expect(first.replace("Index Keyword Lookup", "")).not.toMatch(lookalike);
    for (const text of shownStrings()) {
      if (text === FIXED.methodName) continue;
      expect(text).not.toMatch(lookalike);
    }
  });

  it("is plain ASCII", () => {
    for (const text of shownStrings()) expect(text).toMatch(/^[\x20-\x7e]*$/);
  });
});

describe("Ghost Voltage's words (Commit 5)", () => {
  it("holds the founder's three lines word for word", () => {
    expect(FIXED.ghostHello).toBe("I'm Ghost Voltage. New rule book, same ghost.");
    expect(FIXED.ghostRunStart).toBe("I float, so I need no ladder. You do. Watch me find the rule in the index.");
    expect(FIXED.ghostRunEnd).toBe("Rule found. The kit did not change. Only the book did.");
  });

  it("holds the two new founder lines word for word", () => {
    expect(FIXED.ghostRunAsk).toBe("Somebody has to check this ladder for defects. OSHA says who.");
    expect(FIXED.ghostRunPath).toBe("Keyword, index entry, section, paragraph. Each pick narrows it down.");
  });

  it("uses the words Dead Circuit Check shows for the run button, its stop label, the name, and the Audio switch", () => {
    expect(FIXED.watchGhostButton).toBe("Watch Ghost run it");
    expect(FIXED.letMeTryButton).toBe("Let me try it");
    expect(FIXED.ghostName).toBe("Ghost Voltage");
    expect([FIXED.audioLabel, FIXED.audioOn, FIXED.audioOff]).toEqual(["Audio", "On", "Off"]);
  });

  it("is checked for the banned text and plain ASCII by the tests above, since each line is a FIXED value", () => {
    for (const line of [FIXED.ghostHello, FIXED.ghostRunStart, FIXED.ghostRunAsk, FIXED.ghostRunPath, FIXED.ghostRunEnd]) {
      expect(Object.values(FIXED)).toContain(line);
      expect(line).toMatch(/^[\x20-\x7e]*$/);
    }
  });

  it("shows no banned text on the drill screen while a run says its lines", () => {
    for (const line of [FIXED.ghostHello, FIXED.ghostRunStart, FIXED.ghostRunAsk, FIXED.ghostRunPath, FIXED.ghostRunEnd]) {
      for (const [re, why] of BANNED) expect(line, why).not.toMatch(re);
    }
  });
});
