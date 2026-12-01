// DU-L2: the step link. Only mode=step opens Work it step by step; every other query string opens the Live calculator.
// Founder change of Dec 1, 2026.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { modeFromSearch } from "./deepLink";

describe("DU-L2: modeFromSearch", () => {
  it.each([
    ["?mode=step", "step"],
    ["mode=step", "step"],
    ["?calc=box&mode=step", "step"],
    ["?mode=step&mode=live", "step"],
    ["?mode=%73tep", "step"],
    ["", "live"],
    ["?", "live"],
    ["?mode=live", "live"],
    ["?mode=Step", "live"],
    ["?mode=steps", "live"],
    ["?mode=", "live"],
    ["?modes=step", "live"],
    ["?mode=step%20", "live"],
  ] as const)("%j opens %s", (search, expected) => {
    expect(modeFromSearch(search)).toBe(expected);
  });

  it("opens step exactly when the key is mode and the value is step", () => {
    fc.assert(
      fc.property(fc.string(), fc.string(), (key, value) => {
        const search = `?${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
        expect(modeFromSearch(search) === "step").toBe(key === "mode" && value === "step");
      }),
    );
  });

  it("gives live or step for any string", () => {
    fc.assert(
      fc.property(fc.string(), (search) => {
        expect(["live", "step"]).toContain(modeFromSearch(search));
      }),
    );
  });
});
