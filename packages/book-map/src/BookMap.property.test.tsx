import { cleanup, render } from "@testing-library/react";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { BookMap } from "./BookMap";
import type { BookMarker } from "./types";

const RUNS = { numRuns: 100 };

function markerList(minLength: number, maxLength: number): fc.Arbitrary<BookMarker[]> {
  return fc
    .uniqueArray(
      fc.record({
        key: fc.string({ minLength: 1, maxLength: 6 }),
        label: fc.oneof(fc.string({ minLength: 1, maxLength: 40 }), fc.constantFrom("<b>x</b>", "\u00e9\u00f1\u00fc", "W".repeat(60))),
        value: fc.option(fc.string({ minLength: 1, maxLength: 60 }), { nil: undefined }),
        lit: fc.boolean(),
      }),
      { minLength, maxLength, selector: (m) => m.key },
    )
    .map((list) => list.map(({ value, ...rest }): BookMarker => (value === undefined ? rest : { ...rest, value })));
}

describe("BM-P5: any list of markers", () => {
  it("draws one marker for each of 0 to 8 entries, in order, with only the supplied words", () => {
    fc.assert(
      fc.property(markerList(0, 8), fc.string({ minLength: 1 }), fc.string({ minLength: 1 }), (list, label, note) => {
        const { container } = render(<BookMap label={label} note={note} markers={list} />);
        const items = [...container.querySelectorAll(".bm-marker")];
        expect(items).toHaveLength(list.length);
        items.forEach((item, i) => {
          const m = list[i]!;
          expect(item.querySelector(".bm-marker-label")!.textContent).toBe(m.label);
          const value = item.querySelector(".bm-marker-value");
          if (m.value === undefined) expect(value).toBeNull();
          else expect(value!.textContent).toBe(m.value);
          expect(item.getAttribute("data-lit")).toBe(String(m.lit));
        });
        expect(container.textContent).toBe(`${label} ${note}${list.map((m) => m.label + (m.value ?? "")).join("")}`);
        expect(container.querySelectorAll("[tabindex], [role], [aria-live], h1, h2, h3, button, a, input")).toHaveLength(0);
        cleanup();
      }),
      RUNS,
    );
  });

  it("draws a list longer than 8 with no error", () => {
    fc.assert(
      fc.property(markerList(9, 20), (list) => {
        const { container } = render(<BookMap label="L" note="N." markers={list} />);
        expect(container.querySelectorAll(".bm-marker")).toHaveLength(list.length);
        cleanup();
      }),
      RUNS,
    );
  });
});
