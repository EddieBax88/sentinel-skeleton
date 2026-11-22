import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { SWEEP_TICK_MS, staticFrame, sweepFrame, sweepLastTick } from "./sweep";
import type { StepState, SweepInput } from "./types";

const RUNS = { numRuns: 200 };

const anyStates = fc
  .tuple(
    fc.array(fc.constantFrom<StepState>("closed", "open", "unpowered"), { maxLength: 8 }),
    fc.option(fc.nat({ max: 8 }), { nil: undefined }),
  )
  .map(([states, at]) => {
    const out = [...states];
    if (at !== undefined) out.splice(Math.min(at, out.length), 0, "fault");
    return out;
  });

const anyInput: fc.Arbitrary<SweepInput> = fc.record({ states: anyStates, lit: fc.boolean() });

/** Closed steps, then at most one fault, then steps without power. */
const trailInput = fc
  .tuple(fc.nat({ max: 7 }), fc.boolean(), fc.nat({ max: 5 }))
  .map(([closed, fault, after]): SweepInput => {
    const states: StepState[] = Array<StepState>(closed).fill("closed");
    if (fault) {
      states.push("fault", ...Array<StepState>(after).fill("unpowered"));
    }
    return { states, lit: !fault };
  });

function closedCount(input: SweepInput): number {
  return input.states.filter((s) => s === "closed").length;
}

describe("sweep frames", () => {
  it("uses one tick length inside the 120 to 180 millisecond window", () => {
    expect(SWEEP_TICK_MS).toBeGreaterThanOrEqual(120);
    expect(SWEEP_TICK_MS).toBeLessThanOrEqual(180);
  });

  it("starts unenergized at tick 0", () => {
    fc.assert(
      fc.property(anyInput, (input) => {
        const f = sweepFrame(input, 0);
        if (input.states.length === 0) {
          expect(f.done).toBe(true);
          expect(f.lastTick).toBe(0);
          return;
        }
        expect(f.done).toBe(false);
        expect(f.railOneLive).toBe(false);
        expect(f.railTwoLive).toBe(false);
        expect(f.liveSegments).toBe(0);
        expect(f.lightLit).toBe(false);
        expect(f.cue).toBeUndefined();
        expect(f.drawn.every((d) => d === "unpowered")).toBe(true);
      }),
      RUNS,
    );
  });

  it("closes exactly one more closed step on each later tick, in order", () => {
    fc.assert(
      fc.property(anyInput, (input) => {
        const c = closedCount(input);
        const closedAt = input.states.flatMap((s, i) => (s === "closed" ? [i] : []));
        for (let k = 1; k <= c; k += 1) {
          const f = sweepFrame(input, k);
          const shut = f.drawn.flatMap((d, i) => (d === "closed" ? [i] : []));
          expect(shut).toEqual(closedAt.slice(0, k));
          expect(f.liveSegments).toBe(k + 1);
          expect(f.railOneLive).toBe(true);
          expect(f.lightLit).toBe(false);
          if (k < sweepLastTick(input)) expect(f.cue).toBe("close");
        }
      }),
      RUNS,
    );
  });

  it("ends on the last tick, which is the closed steps plus one", () => {
    fc.assert(
      fc.property(anyInput, (input) => {
        const last = sweepLastTick(input);
        expect(last).toBe(input.states.length === 0 ? 0 : closedCount(input) + 1);
        const f = sweepFrame(input, last);
        expect(f.done).toBe(true);
        expect(f.drawn).toEqual(input.states);
      }),
      RUNS,
    );
  });

  it("makes the wire live up to the near terminal of the fault only", () => {
    fc.assert(
      fc.property(trailInput, (input) => {
        const f = sweepFrame(input, sweepLastTick(input));
        const at = input.states.indexOf("fault");
        if (at >= 0) {
          expect(f.liveSegments).toBe(at + 1);
          expect(f.railTwoLive).toBe(false);
          expect(f.lightLit).toBe(false);
          expect(f.cue).toBe("halt");
        } else if (input.states.length > 0) {
          expect(f.liveSegments).toBe(input.states.length + 1);
          expect(f.railTwoLive).toBe(true);
          expect(f.lightLit).toBe(true);
          expect(f.cue).toBe("energize");
        }
      }),
      RUNS,
    );
  });

  it("never changes after the last tick", () => {
    fc.assert(
      fc.property(anyInput, fc.nat({ max: 20 }), (input, extra) => {
        const last = sweepLastTick(input);
        expect(sweepFrame(input, last + extra)).toEqual(sweepFrame(input, last));
      }),
      RUNS,
    );
  });

  it("raises close once for each closed step, then one energize or halt", () => {
    fc.assert(
      fc.property(trailInput, (input) => {
        const last = sweepLastTick(input);
        const cues: (string | undefined)[] = [];
        for (let t = 0; t <= last; t += 1) cues.push(sweepFrame(input, t).cue);
        if (input.states.length === 0) {
          expect(cues).toEqual([undefined]);
          return;
        }
        const c = closedCount(input);
        expect(cues[0]).toBeUndefined();
        expect(cues.slice(1, c + 1)).toEqual(Array(c).fill("close"));
        expect(cues[last]).toBe(input.lit ? "energize" : "halt");
        expect(cues.length).toBe(last + 1);
      }),
      RUNS,
    );
  });

  it("lights the light only when every step is closed and there is at least one", () => {
    fc.assert(
      fc.property(anyInput, (input) => {
        const f = sweepFrame(input, sweepLastTick(input));
        const allClosed = input.states.length > 0 && input.states.every((s) => s === "closed");
        expect(f.lightLit).toBe(input.lit && allClosed);
      }),
      RUNS,
    );
  });

  it("draws a static picture in each step's own state, with no power when it has none", () => {
    fc.assert(
      fc.property(anyInput, (input) => {
        const f = staticFrame(input, false);
        expect(f.drawn).toEqual(input.states);
        expect(f.done).toBe(true);
        expect(f.liveSegments).toBe(0);
        expect(f.railOneLive || f.railTwoLive || f.lightLit).toBe(false);
        expect(staticFrame(input, true)).toEqual(sweepFrame(input, sweepLastTick(input)));
      }),
      RUNS,
    );
  });
});
