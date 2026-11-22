// Trail rung copy (Requirement 7 criterion 16, Requirement 12 criterion 11).
// The expected strings below are the founder's words, written here once so the
// stored copy is compared with them code point for code point.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FIXED, PROSE } from "../../src/copy/strings";
import { APP_ROOT, read, sourceFiles } from "../support/files";

const D1: Record<string, string> = {
  overallCorrect: "Energized",
  overallIncorrect: "Open circuit",
  bannerCorrectLine: "Correct. Every step closed, so the answer lit.",
  bannerIncorrectLine: "Incorrect. The path broke at step {n}, the {step label}.",
  contactClosed: "Closed",
  contactOpen: "Open",
  contactFault: "Open \u2014 fault",
  contactNoPower: "No power",
  meterLitReading: "120 V",
  meterOpenReading: "0 V",
  meterOpenWord: "Open at step {n}",
  lightLabel: "Answer",
  lightUnlitWord: "Not reached",
  fixLabel: "Fix step {n} \u00B7 {step label}",
  rightPickLine: "Right pick: {pick}.",
  soundLabel: "Sound",
  soundOff: "Off",
  soundOn: "On",
  railOneTag: "L1",
  railTwoTag: "L2",
};

const codePoints = (s: string): number[] => [...s].map((c) => c.codePointAt(0)!);

describe("MU-D7: the D1 strings", () => {
  it.each(Object.entries(D1))("%s equals its stored value, code point for code point", (key, expected) => {
    const stored = (FIXED as Record<string, unknown>)[key];
    expect(typeof stored).toBe("string");
    expect(codePoints(stored as string)).toEqual(codePoints(expected));
  });

  it("keeps the two special characters as U+2014 and U+00B7, written as escapes in source", () => {
    expect(codePoints(FIXED.contactFault)).toContain(0x2014);
    expect(codePoints(FIXED.fixLabel)).toContain(0x00b7);
    const source = readFileSync(join(APP_ROOT, "src", "copy", "strings.ts"), "utf8");
    expect(source).toContain('contactFault: "Open \\u2014 fault"');
    expect(source).toContain('fixLabel: "Fix step {n} \\u00B7 {step label}"');
  });

  it("stores each word string in mixed case, never in capitals", () => {
    for (const [key, value] of Object.entries(D1)) {
      if (/^(railOneTag|railTwoTag)$/.test(key)) continue; // tags such as L1 are the founder's own capitals
      if (/[a-z]/.test(value)) expect(value, key).not.toBe(value.toUpperCase());
    }
    expect(FIXED.overallCorrect).not.toBe("ENERGIZED");
  });

  it("holds the new time-ran-out and verdict-route sentences", () => {
    expect(PROSE.timeRanOut).toBe("Time ran out. Steps with no pick stay open.");
    expect(PROSE.verdictsAgainst2023).toBe("These marks compare your picks to the 2026 route.");
  });

  it("holds no digit before the word step in any new string (the placeholder is {n})", () => {
    for (const [key, value] of Object.entries(D1)) {
      expect(value, key).not.toMatch(/\d\s*steps?\b/i);
      expect(value, key).not.toMatch(/step\s+\d+\s+of\s+\d+/i);
    }
  });
});

describe("MU-D7: capitals come from a style only", () => {
  it("calls toUpperCase nowhere in src", () => {
    for (const f of sourceFiles()) expect(read(f), f).not.toMatch(/toUpperCase|toLocaleUpperCase/);
  });

  it("capitalizes in the shared stylesheet only the labels, badges, tags, and the meter", () => {
    const css = readFileSync(join(APP_ROOT, "..", "packages", "trail-rung", "src", "rung.css"), "utf8");
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
    const upper = new Set<string>();
    for (const [, selector, body] of rules) {
      if (/text-transform:\s*uppercase/.test(body!)) {
        for (const sel of selector!.split(",")) upper.add(sel.trim().replace(/\s+/g, " "));
      }
    }
    const allowed = [
      ".tr-rail",
      ".tr-step > span:first-child",
      ".tr-badge",
      ".tr-light-label",
      ".tr-light-word",
      ".tr-meter",
    ];
    expect([...upper].sort()).toEqual([...allowed].sort());
    // No rule capitalizes a pick, a detail line, or the trailing note.
    for (const picked of [".tr-step > span:nth-child(2)", ".tr-note"]) expect(upper.has(picked)).toBe(false);
  });
});
