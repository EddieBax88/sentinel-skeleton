import { SWEEP_TICK_MS } from "@sentinel/trail-rung";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App, shippedEntries } from "../App";
import { rungContacts, rungEl, stripMarkers } from "../../test/support/bookMapScreen";
import { makeFakeTicker, setReducedMotion } from "../../test/support/fakeTicker";
import { TickContext } from "./providers";
import { ThemeProvider } from "./ThemeProvider";

// DU-D3. Validates: Requirements 2.5, 2.6, 9.4
// At every tick of a sweep, the lit markers are the trail contacts drawn Closed. One interval, as before.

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

const done = () => rungEl().getAttribute("data-complete") === "true";

/** Checks the markers against the drawn contacts at every tick until the sweep is done. Returns the ticks. */
function stepThrough(ticker: ReturnType<typeof makeFakeTicker>): number {
  let ticks = 0;
  for (;;) {
    const markers = stripMarkers();
    expect(markers).toEqual(rungContacts().slice(0, markers.length));
    if (done() || ticks > 100) return ticks;
    act(() => ticker.fire());
    ticks += 1;
  }
}

describe("DU-D3: the markers follow the sweep", () => {
  it("on the first Preset loaded by default, with one interval as before", () => {
    const ticker = show();
    expect(ticker.started.map((s) => s.ms)).toEqual([SWEEP_TICK_MS]);
    expect(stripMarkers().some((m) => !m.closed)).toBe(true);
    expect(stepThrough(ticker)).toBeGreaterThan(0);
    expect(ticker.active()).toBe(0);
  });

  it("on a Preset activation", () => {
    const ticker = show();
    stepThrough(ticker);
    const presets = within(screen.getByRole("group", { name: "Presets" })).getAllByRole("button");
    const before = ticker.started.length;
    fireEvent.click(presets.at(-1)!);
    expect(ticker.started.length).toBe(before + 1);
    expect(stepThrough(ticker)).toBeGreaterThan(0);
  });
});
