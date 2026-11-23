import { describe, expect, it } from "vitest";
import {
  RungView,
  SWEEP_TICK_MS,
  staticFrame,
  sweepFrame,
  useRungSweep,
} from "@sentinel/trail-rung";

describe("Rung package alias smoke test", () => {
  it("resolves each rung export", () => {
    for (const value of [RungView, staticFrame, sweepFrame, useRungSweep, SWEEP_TICK_MS]) {
      expect(value).toBeDefined();
    }
    expect(typeof RungView).toBe("function");
    expect(typeof staticFrame).toBe("function");
    expect(typeof sweepFrame).toBe("function");
    expect(typeof useRungSweep).toBe("function");
    expect(typeof SWEEP_TICK_MS).toBe("number");
  });
});
