// Property P14: endResult writes each accepted size into the input of PICK_INPUT; with the Minimum_Answers
// accepted, every Check_Status is "within", and the rung built from it is all Closed with the Light lit.
// Validates: Requirements 10.2, 11.15
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { fixtures } from "../../test/support/arbitraries";
import { NUM_RUNS, deepFreeze } from "../../test/support/rungArbitraries";
import { presetItems } from "../ui/LiveCalculator";
import { buildBoxFill } from "./calc/boxFill";
import { buildConduitFill } from "./calc/conduitFill";
import { buildMotor } from "./calc/motor";
import type { CalcResult } from "./calc/result";
import type { DiagramKind } from "./diagramModel";
import { PICK_INPUT, endResult } from "./endResult";
import type { Fields } from "./fields";
import { minimumAnswer } from "./minimumAnswer";
import { buildRungModel } from "./rungModel";
import { rowsFor } from "./trailSets";

const cases = [
  { kind: "box" as DiagramKind, plugin: buildBoxFill(fixtures.boxFill), ds: fixtures.boxFill },
  { kind: "conduit" as DiagramKind, plugin: buildConduitFill(fixtures.conduit), ds: fixtures.conduit },
  { kind: "motor" as DiagramKind, plugin: buildMotor(fixtures.motor), ds: fixtures.motor },
];

function presetFieldsOf(ds: (typeof cases)[number]["ds"]): Fields {
  const first = presetItems(ds).find((p) => p.fields !== null && p.fields !== undefined);
  if (!first?.fields) throw new Error("the fixture holds no usable Preset");
  return first.fields;
}

describe("P14 endResult", () => {
  for (const { kind, plugin, ds } of cases) {
    const pickSize = ds.stages.pickSize;
    const base = presetFieldsOf(ds);

    it(`${kind}: writes each accepted size into the input of PICK_INPUT and nothing else`, () => {
      fc.assert(
        fc.property(fc.array(fc.string({ minLength: 1, maxLength: 12 }), { minLength: pickSize.length, maxLength: pickSize.length }), (accepted) => {
          const frozen = deepFreeze({ ...base });
          let seen: Fields | null = null;
          endResult((f) => {
            seen = f;
            return { kind: "invalid", message: "spy" } as CalcResult;
          }, frozen, pickSize, accepted);
          const expected: Record<string, string | number> = { ...base };
          pickSize.forEach((item, i) => {
            const input = PICK_INPUT[item.candidatesOutput];
            if (input !== undefined) expected[input] = accepted[i] as string;
          });
          expect(seen).toEqual(expected);
          expect(frozen).toEqual(base);
        }),
        { numRuns: NUM_RUNS },
      );
    });

    it(`${kind}: with the Minimum_Answers accepted every Check_Status is within and the rung is all Closed and lit`, () => {
      fc.assert(
        fc.property(fc.constant(null), () => {
          const own = plugin.calculate(base);
          if (own.kind !== "ok") throw new Error("the fixture Preset must give an ok result");
          const accepted = pickSize.map((item) => minimumAnswer(own.candidates[item.candidatesOutput] ?? [], item.direction)?.key ?? "");
          const end = endResult(plugin.calculate, base, pickSize, accepted);
          expect(end.kind).toBe("ok");
          if (end.kind !== "ok") return;
          expect(end.parts.map((p) => p.status)).toEqual(end.parts.map(() => "within"));
          const model = buildRungModel({ kind, rows: rowsFor(ds.trails, "toc"), result: end });
          expect(model.lit).toBe(true);
          expect(model.contacts.every((c) => c.state === "closed")).toBe(true);
        }),
        { numRuns: NUM_RUNS },
      );
    });
  }

  it("writes nothing for a list name with no mapping", () => {
    const base: Fields = { a: 1 };
    let seen: Fields | null = null;
    endResult((f) => ((seen = f), { kind: "invalid", message: "spy" }), base, [{ id: "x", prompt: "p", candidatesOutput: "other", direction: "min" }], ["k"]);
    expect(seen).toEqual(base);
  });
});
