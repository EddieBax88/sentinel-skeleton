import fc from "fast-check";
import { staticFrame, sweepFrame, sweepLastTick, type StepState } from "@sentinel/trail-rung";
import { describe, expect, it } from "vitest";
import { deepFreeze } from "../../test/support/rungArbitraries";
import { bookMarkers } from "./bookMarkers";
import type { RungContact } from "./rungModel";

// DL-P1 to DL-P4. Validates: Requirements 2.1, 2.2, 2.4, 2.6, 2.9, 2.10, 8.2, 8.3, 8.4, 8.5, 8.7

const RUNS = { numRuns: 200 };
const stateArb = fc.constantFrom<StepState>("closed", "open", "fault", "unpowered");

const contactsArb: fc.Arbitrary<RungContact[]> = fc
  .array(
    fc.record({
      kind: fc.constantFrom<"trail" | "check">("trail", "check"),
      label: fc.string({ minLength: 1, maxLength: 12 }),
      pick: fc.string({ maxLength: 20 }),
      state: stateArb,
    }),
    { maxLength: 10 },
  )
  .map((list) => list.map((c, i): RungContact => ({ ...c, key: `${c.kind === "trail" ? "t" : "c"}${i}` })));

const drawnArb = fc.array(stateArb, { maxLength: 12 });

describe("DL-P1: number, order, key, label, value", () => {
  it("gives one marker for each trail contact, in order, with its key, label, and pick", () => {
    fc.assert(
      fc.property(contactsArb, drawnArb, (contacts, drawn) => {
        const trail = contacts.filter((c) => c.kind === "trail");
        const markers = bookMarkers(contacts, { drawn });
        expect(markers.map((m) => [m.key, m.label, m.value])).toEqual(trail.map((c) => [c.key, c.label, c.pick]));
      }),
      RUNS,
    );
  });
});

describe("DL-P2: lit if and only if drawn Closed", () => {
  it("at every tick of a sweep and in both static frames; the lit set never shrinks; the last tick is final", () => {
    fc.assert(
      fc.property(contactsArb, fc.boolean(), (contacts, lit) => {
        const input = { states: contacts.map((c) => c.state), lit };
        const at = (frame: { drawn: readonly StepState[] }) => {
          const markers = bookMarkers(contacts, frame);
          const trailIndexes = contacts.map((c, i) => [c, i] as const).filter(([c]) => c.kind === "trail");
          markers.forEach((m, j) => {
            const [c, i] = trailIndexes[j]!;
            expect(m.lit).toBe((frame.drawn[i] ?? c.state) === "closed");
          });
          return markers;
        };
        at(staticFrame(input, true));
        at(staticFrame(input, false));
        let before = new Set<string>();
        const last = sweepLastTick(input);
        for (let t = 0; t <= last; t += 1) {
          const now = new Set(at(sweepFrame(input, t)).filter((m) => m.lit).map((m) => m.key));
          for (const k of before) expect(now.has(k)).toBe(true);
          before = now;
        }
        const final = bookMarkers(contacts, sweepFrame(input, last)).map((m) => m.lit);
        expect(final).toEqual(contacts.filter((c) => c.kind === "trail").map((c) => c.state === "closed"));
      }),
      RUNS,
    );
  });
});

describe("DL-P3: a check contact never yields a marker", () => {
  it("carries no key or label of a check contact, in any state", () => {
    fc.assert(
      fc.property(contactsArb, drawnArb, (contacts, drawn) => {
        const markers = bookMarkers(contacts, { drawn });
        const checkKeys = new Set(contacts.filter((c) => c.kind === "check").map((c) => c.key));
        for (const m of markers) expect(checkKeys.has(m.key)).toBe(false);
        expect(markers).toHaveLength(contacts.filter((c) => c.kind === "trail").length);
      }),
      RUNS,
    );
  });
});

describe("DL-P4: determinism", () => {
  it("gives equal output for the same input and leaves a frozen input unchanged", () => {
    fc.assert(
      fc.property(contactsArb, drawnArb, (contacts, drawn) => {
        const copy = JSON.parse(JSON.stringify(contacts));
        const frozen = deepFreeze(contacts);
        const frame = deepFreeze({ drawn });
        expect(bookMarkers(frozen, frame)).toEqual(bookMarkers(frozen, frame));
        expect(frozen).toEqual(copy);
      }),
      RUNS,
    );
  });
});
