// Feature: checked-facts-mcp, Property 4: Checked values round-trip exactly
// Validates: Requirements 8.1, 8.2, 8.3, 13.4 (and 15.3, 15.5, 15.6)
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { TOOL_NAMES } from "../../src/contracts/names";
import { STATUS } from "../../src/contracts/names";
import { arbCheckedPath, arbKeyVariation, interiorPaths } from "../support/arbitraries";
import { checkedPaths, oracleValue, realData, sourcedItems } from "../support/oracle";
import { startServer, useSessionCleanup } from "../support/mcpClient";
import { assertProperty } from "../support/settings";

useSessionCleanup();

const data = realData();
const knownPaths = new Set(checkedPaths(data).map((p) => `${p.calcId}\u0000${p.key}`));

type Args = { calcId: string; key: string };

/** The stored item at a path, read by walking the data (independent of the server). */
function storedItem(args: Args): { value: unknown; source: unknown; nfpa_checked: unknown } {
  const entry = data.calculators.find((c) => c.dataSet.calcId === args.calcId);
  const hit = sourcedItems(entry?.dataSet).find((s) => s.path === args.key);
  if (hit === undefined) throw new Error("the checked path is not in the data");
  return { value: hit.item.value, source: hit.item.source, nfpa_checked: hit.item.nfpa_checked };
}

const arbInterior: fc.Arbitrary<Args> = (() => {
  const list = interiorPaths(data);
  return list.length === 0 ? arbKeyVariation(data) : fc.constantFrom(...list);
})();

const arbNotEqual: fc.Arbitrary<Args> = fc
  .oneof(arbKeyVariation(data), arbInterior)
  .filter((a) => !knownPaths.has(`${a.calcId}\u0000${a.key}`));

const arbEmptySegment: fc.Arbitrary<Args> = arbCheckedPath(data).chain(({ calcId, key }) => {
  const parts = key.split(".");
  return fc.integer({ min: 0, max: parts.length }).map((at) => {
    const copy = [...parts];
    copy.splice(at, 0, "");
    return { calcId, key: copy.join(".") };
  });
});

describe("Property 4: Checked values round-trip exactly", () => {
  it("every checked path returns its stored value, source, and flag unchanged", async () => {
    const session = await startServer({ reportTiming: false });
    try {
      await assertProperty(
        fc.asyncProperty(arbCheckedPath(data), async (args) => {
          const outcome = await session.callTool(TOOL_NAMES.getCheckedValue, args);
          expect(outcome.isError).toBe(false);
          const result = JSON.parse(outcome.text) as Record<string, unknown>;
          const stored = storedItem(args);
          expect(result.status).toBe(STATUS.found);
          expect(result.calcId).toBe(args.calcId);
          expect(result.key).toBe(args.key);
          expect(result.value).toEqual(stored.value);
          expect(typeof result.value).toBe(typeof stored.value);
          expect(result.source).toEqual(stored.source);
          expect(result.nfpa_checked).toEqual(stored.nfpa_checked);
          // Digits are unchanged: the value is written in the text the way it is stored.
          expect(outcome.text).toContain(`"value":${JSON.stringify(stored.value)}`);
          // The independent oracle agrees.
          expect(oracleValue(data, args.calcId, args.key)).toEqual({ kind: "found", ...stored });
        }),
      );
    } finally {
      await session.close();
    }
  }, 300_000);

  it("a path that is not equal to a checked path gives the not-in-checked-data result", async () => {
    const session = await startServer({ reportTiming: false });
    try {
      await assertProperty(
        fc.asyncProperty(fc.oneof(arbNotEqual, arbEmptySegment), async (args) => {
          fc.pre(!knownPaths.has(`${args.calcId}\u0000${args.key}`));
          const outcome = await session.callTool(TOOL_NAMES.getCheckedValue, args);
          expect(outcome.isError).toBe(false);
          expect(JSON.parse(outcome.text)).toEqual({ status: STATUS.notInData, input: args });
          expect(oracleValue(data, args.calcId, args.key)).toEqual({ kind: "absent" });
        }),
      );
    } finally {
      await session.close();
    }
  }, 300_000);
});
