// Feature: spanish-book-terms, P5 (saved choice parsing) and D13 first half (lookup failure).
// Placeholder strings only. The shipped pack is never changed here.
import fc from "fast-check";
import { describe, expect, it, vi } from "vitest";

// Wrap the Core lookup in a spy that calls through. D13 makes one call throw.
vi.mock("@sentinel/skeleton-core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@sentinel/skeleton-core")>();
  return { ...actual, lookupTerm: vi.fn(actual.lookupTerm) };
});

import { lookupTerm } from "@sentinel/skeleton-core";
import {
  SPANISH_CHOICE_KEY,
  lookupDisplayed,
  packLanguage,
  readSpanishChoice,
  writeSpanishChoice,
} from "./spanishTerms";

const RUNS = { numRuns: 200 };

const storedText = fc.oneof(
  fc.string(),
  fc.constantFrom("true", "false", "True", "TRUE", "1", "0", " true", "true ", '"true"', "null", ""),
);

describe("P5: the saved choice is on only for the exact text true", () => {
  it("returns true exactly when the stored text is true, and never throws", () => {
    fc.assert(
      fc.property(storedText, (text) => {
        const storage = { getItem: () => text, setItem: () => {} };
        expect(readSpanishChoice(storage)).toBe(text === "true");
      }),
      RUNS,
    );
  });

  it("returns false for a missing value", () => {
    const storage = { getItem: () => null, setItem: () => {} };
    expect(readSpanishChoice(storage)).toBe(false);
  });

  it("returns false for missing storage and for storage that throws on read", () => {
    expect(readSpanishChoice(undefined)).toBe(false);
    const throwing = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {},
    };
    expect(readSpanishChoice(throwing)).toBe(false);
  });

  it("reads the key it writes, and a write then a read returns the same choice", () => {
    fc.assert(
      fc.property(fc.boolean(), (on) => {
        const data = new Map<string, string>();
        const storage = {
          getItem: (key: string) => data.get(key) ?? null,
          setItem: (key: string, value: string) => void data.set(key, value),
        };
        writeSpanishChoice(storage, on);
        expect([...data.keys()]).toEqual([SPANISH_CHOICE_KEY]);
        expect(data.get(SPANISH_CHOICE_KEY)).toBe(on ? "true" : "false");
        expect(readSpanishChoice(storage)).toBe(on);
      }),
      RUNS,
    );
  });

  it("does not throw when storage is missing or throws on write", () => {
    expect(() => writeSpanishChoice(undefined, true)).not.toThrow();
    const throwing = {
      getItem: () => null,
      setItem: () => {
        throw new Error("quota");
      },
    };
    expect(() => writeSpanishChoice(throwing, true)).not.toThrow();
  });

  it("uses a key that is not a best-time key", () => {
    expect(SPANISH_CHOICE_KEY.startsWith("mch.best.")).toBe(false);
  });
});

describe("D13 (first half): lookupDisplayed when the Core lookup call throws", () => {
  it("returns the no-wording result and does not throw", () => {
    vi.mocked(lookupTerm).mockImplementationOnce(() => {
      throw new Error("stand-in failure");
    });
    let result: ReturnType<typeof lookupDisplayed> | undefined;
    expect(() => {
      result = lookupDisplayed("placeholder term alpha");
    }).not.toThrow();
    expect(result).toEqual({ found: false });
    expect(result !== undefined && "wording" in result).toBe(false);
  });

  it("calls through to the Core lookup in the normal case", () => {
    const result = lookupDisplayed("placeholder term alpha");
    expect(vi.mocked(lookupTerm)).toHaveBeenCalled();
    expect("wording" in result).toBe(false);
  });

  it("exposes the pack language tag as a non-empty string read at run time", () => {
    expect(typeof packLanguage).toBe("string");
    expect(packLanguage.length).toBeGreaterThan(0);
  });
});
