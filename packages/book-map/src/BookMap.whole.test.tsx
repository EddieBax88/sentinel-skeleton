import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BookMap } from "./BookMap";
import type { BookMarker } from "./types";

// BM-D5. Validates: Requirement 4 criterion 11 (N5, Decision 1)
// A value with no whitespace, or of 10 characters or fewer, is marked to stay whole; a value of 11 characters
// or more with whitespace is not. Every value here is made from letters at run time.

/** A string of n code points with no whitespace. */
const solid = (n: number): string => "x".repeat(n);
/** A string of n code points that holds one space (n >= 3). */
const spaced = (n: number): string => `${"a".repeat(n - 2)} b`;

/** The value element of the one marker drawn for `value`, or null. */
function valueOf(value: string | undefined): Element | null {
  const marker: BookMarker = value === undefined ? { key: "k", label: "L", lit: false } : { key: "k", label: "L", value, lit: true };
  const { container } = render(<BookMap label="L" note="N." markers={[marker]} />);
  return container.querySelector(".bm-marker-value");
}

const whole = (value: string): string | null => valueOf(value)!.getAttribute("data-whole");

describe("BM-D5: which marker values are kept whole", () => {
  it("keeps a value with no whitespace whole at any length", () => {
    for (const n of [1, 10, 11, 40]) {
      expect(solid(n)).toHaveLength(n);
      expect(whole(solid(n)), `length ${n}`).toBe("true");
    }
  });

  it("keeps a value of exactly 10 characters with whitespace whole", () => {
    expect(spaced(10)).toHaveLength(10);
    expect(whole(spaced(10))).toBe("true");
  });

  it("does not keep a value of 11 characters with whitespace whole", () => {
    expect(spaced(11)).toHaveLength(11);
    expect(valueOf(spaced(11))!.hasAttribute("data-whole")).toBe(false);
  });

  it("counts code points, not UTF-16 units", () => {
    const wide = String.fromCodePoint(0x1f600);
    const ten = `${wide.repeat(8)} ${wide}`;
    expect([...ten]).toHaveLength(10);
    expect(ten.length).toBeGreaterThan(10);
    expect(whole(ten)).toBe("true");
    expect(valueOf(`${ten}${wide}`)!.hasAttribute("data-whole")).toBe(false);
  });

  it("takes any whitespace character, not only the space", () => {
    for (const ws of ["\t", "\u00a0", "\u2003"]) {
      const v = `${"a".repeat(9)}${ws}b`;
      expect(valueOf(v)!.hasAttribute("data-whole"), JSON.stringify(ws)).toBe(false);
    }
  });

  it("draws the value text unchanged in both cases", () => {
    expect(valueOf(solid(40))!.textContent).toBe(solid(40));
    expect(valueOf(spaced(11))!.textContent).toBe(spaced(11));
  });

  it("renders no value element for a marker with no value", () => {
    expect(valueOf(undefined)).toBeNull();
  });
});
