// Feature: checked-facts-mcp, T-timing
// Validates: Requirements 1.3, 2.3, 14.10
import { describe, expect, it } from "vitest";
import { HARD_LIMIT_MS, SOFT_TARGET_MS, startServer, timingLine, useSessionCleanup } from "./support/mcpClient.js";

// T-timing. One initialize exchange through the real client. The helper prints
// the measured line. Only the hard limit fails the test; a time over the soft
// target is marked "exceeded" in the printed line and does not fail.

useSessionCleanup();

describe("initialize timing (T-timing)", () => {
  it("answers initialize in under the hard limit and reports the measured time", async () => {
    const session = await startServer({ reportTiming: false });
    try {
      const ms = session.initializeMs;
      console.log(timingLine(ms));
      expect(ms).toBeGreaterThanOrEqual(0);
      expect(ms).toBeLessThan(HARD_LIMIT_MS);
      expect(timingLine(ms).includes("exceeded")).toBe(ms > SOFT_TARGET_MS);
    } finally {
      await session.close();
    }
  }, HARD_LIMIT_MS + 5000);
});
