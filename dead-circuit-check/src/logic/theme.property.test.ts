import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { INITIAL_THEME, nextThemeOnArrow, themeReducer, type ThemeId } from "./theme";
import { arbArrowKey, arbThemeChoices } from "../../test/support/arbitraries.stage";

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

const OTHER: Record<ThemeId, ThemeId> = { dark: "light", light: "dark" };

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

  it("arrow keys always move to the other of the two choices", () => {
    fc.assert(
      fc.property(fc.constantFrom<ThemeId>("dark", "light"), arbArrowKey, (current, key) => {
        expect(nextThemeOnArrow(current, key)).toBe(OTHER[current]);
      }),
      { numRuns: 100 },
    );
  });
});
