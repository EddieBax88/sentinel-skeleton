import fc from "fast-check";
import { staticFrame, sweepFrame, sweepLastTick, type StepState } from "@sentinel/trail-rung";
import { describe, expect, it } from "vitest";
import { bookMarkers } from "./bookMarkers";
import type { RungContact } from "./rung";

// ML-P1 to ML-P4. Validates: Requirements 2.1, 2.2, 2.4, 2.6, 2.10, 8.2, 8.3, 8.5, 8.7

const RUNS = { numRuns: 200 };
const stateArb = fc.constantFrom<StepState>("closed", "open", "fault", "unpowered");

const contactsArb: fc.Arbitrary<RungContact[]> = fc
  .array(
    fc.record({
      stepLabel: fc.string({ minLength: 1, maxLength: 12 }),
      pickText: fc.option(fc.string({ minLength: 1, maxLength: 30 }), { nil: undefined }),
      state: stateArb,
    }),
    { maxLength: 10 },
  )
  .map((list) =>
    list.map(({ pickText, ...rest }, i): RungContact => ({
      position: i + 1,
      ...rest,
      ...(pickText !== undefined ? { pickText } : {}),
    })),
  );

const drawnArb = fc.array(stateArb, { maxLength: 12 });

function deepFreeze<T>(v: T): T {
  if (v && typeof v === "object") {
    for (const x of Object.values(v)) deepFreeze(x);
    Object.freeze(v);
  }
  return v;
}

describe("ML-P1: number, order, key, label, value", () => {
  it("gives one marker for each contact, in order, with its key, label, and pick text", () => {
    fc.assert(
      fc.property(contactsArb, drawnArb, (contacts, drawn) => {
        const markers = bookMarkers(contacts, { drawn });
        expect(markers.map((m) => m.key)).toEqual(contacts.map((c) => `c${c.position}`));
        expect(markers.map((m) => m.label)).toEqual(contacts.map((c) => c.stepLabel));
        markers.forEach((m, i) => {
          const c = contacts[i]!;
          if (c.pickText === undefined) expect("value" in m).toBe(false);
          else expect(m.value).toBe(c.pickText);
        });
      }),
      RUNS,
    );
  });
});

describe("ML-P2: lit if and only if drawn Closed", () => {
  it("at every tick of a sweep, in both static frames, and with a short drawn list", () => {
    fc.assert(
      fc.property(contactsArb, fc.boolean(), drawnArb, (contacts, lit, short) => {
        const input = { states: contacts.map((c) => c.state), lit };
        const frames = [staticFrame(input, true), staticFrame(input, false), { drawn: short }];
        for (let t = 0; t <= sweepLastTick(input); t += 1) frames.push(sweepFrame(input, t));
        for (const frame of frames) {
          const markers = bookMarkers(contacts, frame);
          markers.forEach((m, i) => expect(m.lit).toBe((frame.drawn[i] ?? contacts[i]!.state) === "closed"));
        }
      }),
      RUNS,
    );
  });
});

describe("ML-P3: the lit set never shrinks along a sweep", () => {
  it("keeps every lit marker lit at the next tick, and ends on the final state", () => {
    fc.assert(
      fc.property(contactsArb, fc.boolean(), (contacts, lit) => {
        const input = { states: contacts.map((c) => c.state), lit };
        const last = sweepLastTick(input);
        let before = new Set<string>();
        for (let t = 0; t <= last; t += 1) {
          const now = new Set(bookMarkers(contacts, sweepFrame(input, t)).filter((m) => m.lit).map((m) => m.key));
          for (const k of before) expect(now.has(k)).toBe(true);
          before = now;
        }
        const final = bookMarkers(contacts, sweepFrame(input, last)).map((m) => m.lit);
        expect(final).toEqual(contacts.map((c) => c.state === "closed"));
      }),
      RUNS,
    );
  });
});

describe("ML-P4: determinism", () => {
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
