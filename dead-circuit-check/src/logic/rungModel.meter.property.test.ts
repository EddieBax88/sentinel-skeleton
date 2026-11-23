// Property P09: the Readout equals the Meter; the reading is "--" with no word iff there is no result;
// the word under an unlit Light is "Open circuit" iff a Fault_Contact exists, else "No result yet";
// the state word is the one of Requirement 1 criterion 7 (with the Change M1 motor words).
// Validates: Requirements 1.7, 1.8, 3.1, 3.6, 11.10
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { FIXED, STATUS_WORDS } from "../copy/strings";
import { NUM_RUNS, PART_IDS, inputArb } from "../../test/support/rungArbitraries";
import { buildRungModel } from "./rungModel";

describe("P09 Meter and Readout", () => {
  it("holds the Readout equal to the Meter", () => {
    fc.assert(
      fc.property(inputArb, (c) => {
        const model = buildRungModel(c);
        expect(model.readout).toEqual(model.meter);
        expect(model.readout.reading).toBe(model.meter.reading);
        expect(model.readout.stateWord).toBe(model.meter.stateWord);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("shows -- and no word iff there is no result", () => {
    fc.assert(
      fc.property(inputArb, (c) => {
        const m = buildRungModel(c).meter;
        const noResult = c.result.kind !== "ok";
        expect(m.reading === FIXED.noValue && m.stateWord === undefined).toBe(noResult);
        if (noResult) expect(Object.keys(m)).toEqual(["reading"]);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("words the unlit Light by the Fault_Contact", () => {
    fc.assert(
      fc.property(inputArb, (c) => {
        const model = buildRungModel(c);
        const hasFault = model.contacts.some((k) => k.state === "fault");
        if (model.lit) {
          expect(model.unlitWord).toBe("");
        } else {
          expect(model.unlitWord).toBe(hasFault ? "Open circuit" : "No result yet");
          expect(model.unlitWord).toBe(hasFault ? FIXED.lightUnlitFault : FIXED.lightUnlitNone);
        }
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("gives the state word of Requirement 1 criterion 7", () => {
    fc.assert(
      fc.property(inputArb, (c) => {
        const model = buildRungModel(c);
        const word = model.meter.stateWord;
        const fault = model.checks.findIndex((k) => k.state === "fault");
        if (model.lit) {
          expect(word).toBe(c.kind === "motor" ? "Both checks clear" : STATUS_WORDS.limit.within);
        } else if (fault >= 0) {
          if (c.kind === "motor") {
            const expected = fault === 0 ? `${FIXED.checkConductor}: ${STATUS_WORDS.min.over}` : `${FIXED.checkBreaker}: ${STATUS_WORDS.max.over}`;
            expect(word).toBe(expected);
            expect(["Conductor check: Too small", "Breaker check: Over the maximum"]).toContain(word);
          } else {
            expect(word).toBe("Over the limit");
          }
        } else {
          expect(word).toBeUndefined();
        }
        expect(PART_IDS[c.kind].length).toBe(model.checks.length);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
