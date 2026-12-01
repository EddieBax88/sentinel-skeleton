import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App, shippedEntries } from "../App";
import { FIXED } from "../copy/strings";
import { shippedTrailCases } from "../../test/support/bookMapLists";
import { rungEl } from "../../test/support/bookMapScreen";
import { makeFakeTicker, setReducedMotion } from "../../test/support/fakeTicker";
import { TickContext } from "./providers";
import { ThemeProvider } from "./ThemeProvider";
import { TrailPanel } from "./TrailPanel";

// DU-D2. Validates: Requirements 2.9, 3.2, 3.3, 5.5, 9.1, 9.5
// For every shipped Data_Set and Method (read at run time): the Live calculator draws the rung in the band
// and no Strip below it (the founder change of Nov 30, 2026, item 9), and a Method change starts no sweep.

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

beforeEach(() => setReducedMotion(false));
afterEach(cleanup);

function show() {
  const ticker = makeFakeTicker();
  render(
    <TickContext.Provider value={ticker}>
      <ThemeProvider>
        <App entries={shippedEntries()} buildMode="test" />
      </ThemeProvider>
    </TickContext.Provider>,
  );
  return ticker;
}

const choose = (group: string, label: string) =>
  fireEvent.click(within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name: new RegExp(label) }));

const noStrip = () => document.querySelector(".book-map-slot, .bm-strip, .bm-marker");

describe("DU-D2: no Strip under the rung on the Live calculator", () => {
  const cases = shippedTrailCases();

  it("has shipped cases", () => {
    expect(cases.length).toBeGreaterThan(0);
  });

  it.each(cases.map((c) => [c.dataSet.calcLabel, c.method, c] as const))("%s, Method %s: the rung ends the band and no Strip follows", (_l, _m, c) => {
    const ticker = show();
    choose("Calculator", c.dataSet.calcLabel);
    const started = ticker.started.length;
    choose("Method", c.method === "index" ? FIXED.methodIndex : FIXED.methodToc);
    expect(rungEl().parentElement!.getAttribute("data-band")).toBe("rung");
    expect(rungEl().nextElementSibling).toBeNull();
    expect(noStrip()).toBeNull();
    // A Method change starts no sweep.
    expect(ticker.started.length).toBe(started);
  });

  it.each(cases.map((c) => [c.dataSet.calcLabel, c.method, c] as const))("%s, Method %s: an invalid input shows no Strip either", (_l, _m, c) => {
    render(<TrailPanel dataSet={c.dataSet} buildMode="test" calc={{ kind: c.kind, result: { kind: "invalid", message: "" }, sweepId: null }} />);
    choose("Method", c.method === "index" ? FIXED.methodIndex : FIXED.methodToc);
    expect(noStrip()).toBeNull();
  });
});
