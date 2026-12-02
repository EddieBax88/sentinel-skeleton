import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { INITIAL_THEME, nextTheme, themeReducer, type ThemeId } from "./theme";
import { arbThemeChoices } from "../../test/support/arbitraries.stage";

// Feature: dead-circuit-check, Property 29: Theme state
// **Validates: Requirements 22.1, 22.2, 22.3, 22.5**

type AppState = {
  mode: "live" | "step";
  calculator: string;
  inputs: Record<string, number>;
  preset: string | null;
  stage: number;
};

const arbAppState: fc.Arbitrary<AppState> = fc.record({
  mode: fc.constantFrom<"live" | "step">("live", "step"),
  calculator: fc.constantFrom("box-fill", "conduit-fill", "motor"),
  inputs: fc.dictionary(fc.stringMatching(/^[a-z]{1,8}$/), fc.integer({ min: 0, max: 1000 })),
  preset: fc.option(fc.constantFrom("4-inch square box", "#12 in 1/2-inch EMT", "5 HP motor"), { nil: null }),
  stage: fc.integer({ min: 0, max: 10 }),
});

const ALL: readonly ThemeId[] = ["dark", "light", "high-contrast"];

describe("Property 29: Theme state", () => {
  it("resulting theme is the last choice, dark when empty; app state is unchanged", () => {
    fc.assert(
      fc.property(arbThemeChoices, arbAppState, (choices, state) => {
        const before = structuredClone(state);
        const result = choices.reduce<ThemeId>(themeReducer, INITIAL_THEME);
        expect(result).toBe(choices.length === 0 ? "dark" : choices[choices.length - 1]);
        expect(state).toEqual(before);
      }),
      { numRuns: 100 },
    );
  });

  // Requirement change of Dec 2026: three themes and one cycle button replace the two-way radio group
  // and its arrow keys. Each click moves to the next theme, and three clicks come back to the start.
  it("each click moves to the next of the three themes, and three clicks return to the start", () => {
    fc.assert(
      fc.property(fc.constantFrom<ThemeId>(...ALL), (current) => {
        expect(nextTheme(current)).not.toBe(current);
        expect(nextTheme(nextTheme(nextTheme(current)))).toBe(current);
        expect(new Set([current, nextTheme(current), nextTheme(nextTheme(current))]).size).toBe(3);
      }),
      { numRuns: 100 },
    );
  });
});
