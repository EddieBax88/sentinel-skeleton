// Property test: the result list never shows a negative Room left or a Used above 100%.
// Fictional fixtures only. No NEC values.

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  boxFillArbitraries,
  conduitArbitraries,
  conduitRoundUpCases,
  fixtures,
} from "../../test/support/arbitraries";
import { LABELS } from "../copy/strings";
import type { ConduitFillDataSet } from "../data/types";
import { buildBoxFill } from "./calc/boxFill";
import { buildConduitFill } from "./calc/conduitFill";
import type { CalcResult } from "./calc/result";
import type { Fields } from "./fields";
import { formatNumber } from "./format";
import { formatOutput, isRoundUpCase, resultRows, roundUpLine, type ResultRow } from "./resultRows";

const get = (rows: ResultRow[], label: string) => rows.find((r) => r.label === label)?.value;
const amount = (text: string | undefined): number => Number.parseFloat(text ?? "NaN");

function checkRows(rows: ResultRow[], over: boolean, roundUp: boolean) {
  for (const r of rows) {
    expect(r.value.trim()).not.toBe("");
    expect(r.value).not.toMatch(/-\d|undefined|null|NaN|\d+\.\d{5,}/);
    expect(r.label).not.toMatch(/rank/i);
    expect(r.label).not.toMatch(/[a-z][A-Z]/);
  }
  const room = get(rows, LABELS.roomLeft);
  const used = get(rows, LABELS.used);
  if (room !== undefined) expect(amount(room)).toBeGreaterThanOrEqual(0);
  if (used !== undefined) expect(amount(used)).toBeLessThanOrEqual(100);
  if (over) {
    expect(get(rows, LABELS.overBy)).toBeDefined();
    expect(room).toBeUndefined();
    expect(used).toBeUndefined();
  } else {
    expect(get(rows, LABELS.overBy)).toBeUndefined();
  }
  if (roundUp) {
    expect(room).toBeUndefined();
    expect(used).toBeUndefined();
    expect(get(rows, LABELS.mostConduitHolds)).toBeDefined();
  }
}

function conduitCase(ds: ConduitFillDataSet, fields: Fields) {
  const r: CalcResult = buildConduitFill(ds).calculate(fields);
  expect(r.kind).toBe("ok");
  if (r.kind !== "ok") return;
  const over = r.parts[0].status === "over";
  const roundUp = isRoundUpCase(r);
  checkRows(resultRows("conduit", r, ds), over, roundUp);
  expect(roundUpLine(r, ds) !== null).toBe(roundUp);
}

describe("Room left and Used stay in range", () => {
  it("box: Room left is never negative; Over by replaces it when over", () => {
    const arb = boxFillArbitraries();
    fc.assert(
      fc.property(fc.oneof(arb.valid, arb.boundary), (fields) => {
        const r = buildBoxFill(fixtures.boxFill).calculate(fields);
        expect(r.kind).toBe("ok");
        if (r.kind !== "ok") return;
        checkRows(resultRows("box", r, fixtures.boxFill), r.parts[0].status === "over", false);
      }),
      { numRuns: 200 },
    );
  });

  it("conduit: Room left is never negative and Used never above 100%", () => {
    const arb = conduitArbitraries();
    fc.assert(
      fc.property(fc.oneof(arb.valid, arb.boundary), (fields) => conduitCase(fixtures.conduit, fields)),
      { numRuns: 300 },
    );
  });

  it("conduit round-up cases: no Room left, no Used, hold count and citation shown", () => {
    let seenRoundUp = false;
    fc.assert(
      fc.property(conduitRoundUpCases(), ({ ds, fields, expectRoundUp }) => {
        const r = buildConduitFill(ds).calculate(fields);
        if (r.kind !== "ok") return;
        if (expectRoundUp) {
          seenRoundUp = true;
          expect(isRoundUpCase(r)).toBe(true);
          const line = roundUpLine(r, ds);
          expect(line).toContain(LABELS.roundUpApplied);
          expect(line).toContain(ds.rules!.roundUp.citation);
        }
        conduitCase(ds, fields);
      }),
      { numRuns: 200 },
    );
    expect(seenRoundUp).toBe(true);
  });
});

describe("formatNumber", () => {
  it("trims noise and keeps at most 4 decimals", () => {
    expect(formatNumber(1.0500000000000007)).toBe("1.05");
    expect(formatNumber(0.0022999999999999965)).toBe("0.0023");
    expect(formatNumber(20.875)).toBe("20.875");
    expect(formatNumber(19)).toBe("19");
    expect(formatNumber(-0.00001)).toBe("0");
    expect(formatNumber(Number.NaN)).toBeNull();
    expect(formatNumber(undefined)).toBeNull();
  });

  it("never shows more than 4 decimals, an exponent, or trailing zeros", () => {
    fc.assert(
      fc.property(fc.double({ min: -1e6, max: 1e6, noNaN: true }), (n) => {
        const text = formatNumber(n) as string;
        expect(text).toMatch(/^-?\d+(\.\d{1,4})?$/);
        expect(text).not.toMatch(/\.\d*0$/);
      }),
      { numRuns: 300 },
    );
  });
});

describe("formatOutput", () => {
  it("adds the unit for each kind of output, as the step-by-step answer line does", () => {
    expect(formatOutput("box", "needed", 12.000000000000002)).toBe("12 cu in.");
    expect(formatOutput("conduit", "totalArea", 1.0500000000000007)).toBe("1.05 sq in.");
    expect(formatOutput("motor", "maxBreaker", 40)).toBe("40 A");
    expect(formatOutput("conduit", "fillShare", 0.98)).toBe("98% of the allowed area");
    expect(formatOutput("conduit", "totalCount", 4)).toBe("4");
    expect(formatOutput("box", "needed", undefined)).toBeNull();
  });
});
