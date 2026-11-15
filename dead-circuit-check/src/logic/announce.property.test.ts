// Feature: dead-circuit-check, Property 19: Announcements only on a state change
import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { announcement, type PartState } from "./announce";

const stateArb = fc.constantFrom<"within" | "over">("within", "over");

// Unique keys and labels; next shares the same keys as prev with generated states.
const pairArb = fc
  .integer({ min: 1, max: 5 })
  .chain((n) =>
    fc.tuple(
      fc.array(stateArb, { minLength: n, maxLength: n }),
      fc.array(stateArb, { minLength: n, maxLength: n }),
    ),
  )
  .map(([a, b]) => {
    const mk = (states: ("within" | "over")[]): PartState[] =>
      states.map((state, i) => ({ key: `k${i}`, label: `Part${i}`, state }));
    return { prev: mk(a), next: mk(b) };
  });

describe("Property 19: Announcements only on a state change", () => {
  it("returns null when prev is null", () => {
    // **Validates: Requirements 11.1, 11.12**
    fc.assert(
      fc.property(pairArb, ({ next }) => {
        expect(announcement(null, next)).toBeNull();
      }),
      { numRuns: 100 },
    );
  });

  it("returns null when no state differs, else a sentence naming a changed part", () => {
    // **Validates: Requirements 11.1, 11.12**
    fc.assert(
      fc.property(pairArb, ({ prev, next }) => {
        const result = announcement(prev, next);
        const changed = next.filter((p, i) => p.state !== prev[i].state);
        if (changed.length === 0) {
          expect(result).toBeNull();
        } else {
          expect(result).not.toBeNull();
          expect(result!.length).toBeGreaterThan(0);
          for (const p of changed) expect(result).toContain(p.label);
          for (const p of next.filter((q, i) => q.state === prev[i].state)) {
            expect(result).not.toContain(p.label);
          }
        }
      }),
      { numRuns: 100 },
    );
  });
});
