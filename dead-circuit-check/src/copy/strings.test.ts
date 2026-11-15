import { describe, expect, it } from "vitest";
import { FIXED, FOOTER_DISCLAIMER, PROSE } from "./strings";

describe("copy strings", () => {
  it("footer disclaimer matches the required text exactly", () => {
    expect(FOOTER_DISCLAIMER).toBe(
      "Sentinel Learning is an independent study aid, not affiliated with the NFPA or any licensing board. NEC\u00AE is a registered trademark of the NFPA.",
    );
  });

  it("mode labels match the required text", () => {
    expect(FIXED.modeLive).toBe("Live calculator");
    expect(FIXED.modeStepByStep).toBe("Work it step by step");
  });

  it("Method labels match the required text and order", () => {
    expect(FIXED.methodIndex).toBe("Index Keyword Lookup");
    expect(FIXED.methodToc).toBe("Table of Contents Lookup");
    expect(FIXED.methodGroupLabel).toBe("Method");
    const labels = [FIXED.methodIndex, FIXED.methodToc];
    expect(labels[0]).toBe("Index Keyword Lookup");
    expect(labels[1]).toBe("Table of Contents Lookup");
  });

  it("empty message and study-aid line are at most 120 characters", () => {
    expect(PROSE.emptyProduction.length).toBeLessThanOrEqual(120);
    expect(PROSE.studyAidLine.length).toBeLessThanOrEqual(120);
  });

  it("Pick the size lines name smallest and largest and promise no pass", () => {
    expect(PROSE.pickSizeSmallest.toLowerCase()).toContain("smallest");
    expect(PROSE.pickSizeLargest.toLowerCase()).toContain("largest");
    for (const line of [PROSE.pickSizeSmallest, PROSE.pickSizeLargest]) {
      expect(line).not.toMatch(/guarantee|promise|you will pass|pass the exam|passing score/i);
    }
  });
});
