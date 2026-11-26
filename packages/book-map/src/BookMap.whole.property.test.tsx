import { cleanup, render } from "@testing-library/react";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { BookMap } from "./BookMap";

// BM-P6. Validates: Requirement 4 criterion 11 (N5, Decision 1)
// For any generated value, the value element is marked to stay whole exactly when the value has no
// whitespace character or is at most 10 characters (code points) long. The rule is written again here.

const RUNS = { numRuns: 100 };

const WHITESPACE = [" ", "\t", "\u00a0", "\u2003", "\u3000"];
const OTHER = fc.oneof(
  fc.constantFrom(..."abcxyzABC()[].,-/:".split("")),
  fc.integer({ min: 0x1f300, max: 0x1f5ff }).map((c) => String.fromCodePoint(c)),
  fc.integer({ min: 0x00e0, max: 0x00ff }).map((c) => String.fromCodePoint(c)),
);

/** 1 to 24 code points; about one in four is a whitespace character. */
const value = fc
  .array(fc.oneof({ arbitrary: OTHER, weight: 3 }, { arbitrary: fc.constantFrom(...WHITESPACE), weight: 1 }), {
    minLength: 1,
    maxLength: 24,
  })
  .map((chars) => chars.join(""));

/** The rule of N5, written independently of the view. */
function expectedWhole(v: string): boolean {
  const chars = Array.from(v);
  const hasWhitespace = chars.some((c) => /\s/u.test(c));
  return !hasWhitespace || chars.length <= 10;
}

describe("BM-P6: the mark follows the rule for any value", () => {
  it("marks a value to stay whole exactly when the rule says so", () => {
    fc.assert(
      fc.property(value, fc.boolean(), (v, lit) => {
        const { container } = render(<BookMap label="L" note="N." markers={[{ key: "k", label: "L", value: v, lit }]} />);
        const el = container.querySelector(".bm-marker-value")!;
        expect(el.textContent).toBe(v);
        if (expectedWhole(v)) expect(el.getAttribute("data-whole")).toBe("true");
        else expect(el.hasAttribute("data-whole")).toBe(false);
        expect(container.querySelectorAll("[data-whole]").length).toBe(expectedWhole(v) ? 1 : 0);
        cleanup();
      }),
      RUNS,
    );
  });
});
