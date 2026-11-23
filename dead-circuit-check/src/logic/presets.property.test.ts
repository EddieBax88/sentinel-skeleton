// Property test: firstPreset and stepPresets.
// Validates: Requirement 5.8 (P16)

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { firstPreset, stepPresets } from "./presets";

const item = fc.record({
  id: fc.uuid(),
  fields: fc.oneof(fc.constant(null), fc.constant(undefined), fc.constant({ a: 1 })),
  liveOnly: fc.constantFrom<boolean | undefined>(true, false, undefined),
});
const items = fc.array(item, { maxLength: 12 });
const hasButton = (i: { fields: unknown }) => i.fields !== null && i.fields !== undefined;

describe("P16 firstPreset and stepPresets", () => {
  it("firstPreset returns the first item with a button, or nothing", () => {
    fc.assert(
      fc.property(items, (list) => {
        const first = firstPreset(list);
        const expected = list.find(hasButton);
        expect(first).toBe(expected);
        if (!list.some(hasButton)) expect(first).toBeUndefined();
      }),
      { numRuns: 200 },
    );
  });

  it("stepPresets returns every item with a button and not liveOnly, in order", () => {
    fc.assert(
      fc.property(items, (list) => {
        const out = stepPresets(list);
        expect(out).toEqual(list.filter((i) => hasButton(i) && i.liveOnly !== true));
        for (const o of out) expect(o.liveOnly).not.toBe(true);
      }),
      { numRuns: 200 },
    );
  });
});
