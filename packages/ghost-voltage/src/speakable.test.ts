// Fictional strings only. Not real NEC content.
import { describe, expect, it } from "vitest";
import { speakable } from "./speakable";

describe("speakable", () => {
  it.each([
    ["314.16", "3 14 point 16"],
    ["Table 314.16(A)", "Table 3 14 point 16(A)"],
    ["See 110.26 and 210.52", "See 1 10 point 26 and 2 10 point 52"],
    ["a box 2-1/8 inches deep", "a box 2 and 1/8 inches deep"],
  ])("rewrites %s", (input, expected) => {
    expect(speakable(input)).toBe(expected);
  });

  it.each(["", "Boxes", "12 AWG", "4-inch square", "120 V", "1.5", "2023 edition"])(
    "leaves %j unchanged",
    (input) => {
      expect(speakable(input)).toBe(input);
    },
  );
});
