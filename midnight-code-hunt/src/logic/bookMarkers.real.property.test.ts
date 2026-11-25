import fc from "fast-check";
import { staticFrame } from "@sentinel/trail-rung";
import { describe, expect, it } from "vitest";
import { shippedGuidedSteps } from "../../test/support/bookMapLists";
import { bookMarkers } from "./bookMarkers";

// ML-P5. Validates: Requirements 2.3, 2.8, 8.8
// Every shipped drill and Method, read at run time, at any step of its correct Guided path.

const steps = shippedGuidedSteps();

describe("ML-P5: the real Guided models", () => {
  it("has shipped steps to check", () => {
    expect(steps.length).toBeGreaterThan(0);
  });

  it("gives the accepted picks, all lit, then the awaiting contact, unlit with no value", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: steps.length - 1 }), (index) => {
        const step = steps[index]!;
        const input = { states: step.contacts.map((c) => c.state), lit: false };
        const markers = bookMarkers(step.contacts, staticFrame(input, false));
        expect(markers).toHaveLength(step.contacts.length);
        const done = step.picks.length;
        markers.forEach((m, i) => {
          if (i < done) {
            expect(m.lit).toBe(true);
            // The value is the option text of the step engine: the English text, never the Spanish wording.
            expect(m.value).toBe(step.pickTexts[i]);
          } else {
            expect(m.lit).toBe(false);
            expect(m.value).toBeUndefined();
          }
        });
        expect(markers.length - done).toBeLessThanOrEqual(1);
      }),
      { numRuns: Math.max(100, steps.length) },
    );
  });
});
