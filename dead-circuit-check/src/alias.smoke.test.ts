import { describe, expect, it } from "vitest";
import {
  defineCalcPlugin,
  createRegistry,
  makeTableValue,
  validateCodeTrail,
  gradeTrail,
} from "@sentinel/skeleton-core";

describe("Core alias smoke test", () => {
  it("resolves each Core export as a function", () => {
    for (const fn of [
      defineCalcPlugin,
      createRegistry,
      makeTableValue,
      validateCodeTrail,
      gradeTrail,
    ]) {
      expect(typeof fn).toBe("function");
    }
  });
});
