import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App, shippedEntries } from "../App";
import { rungContacts, stripMarkers } from "../../test/support/bookMapScreen";
import { makeFakeTicker, setReducedMotion } from "../../test/support/fakeTicker";
import { TickContext } from "./providers";
import { ThemeProvider } from "./ThemeProvider";

// DU-D4. Validates: Requirements 2.6, 9.3
// Reduced motion: the final markers at first render and no interval.

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

beforeEach(() => setReducedMotion(true));
afterEach(() => {
  cleanup();
  setReducedMotion(false);
});

describe("DU-D4: reduced motion", () => {
  it("shows the final markers at first render and starts no interval", () => {
    const ticker = makeFakeTicker();
    render(
      <TickContext.Provider value={ticker}>
        <ThemeProvider>
          <App entries={shippedEntries()} buildMode="test" />
        </ThemeProvider>
      </TickContext.Provider>,
    );
    expect(ticker.started).toEqual([]);
    const markers = stripMarkers();
    expect(markers.length).toBeGreaterThan(0);
    expect(markers).toEqual(rungContacts().slice(0, markers.length));
    expect(markers.every((m) => m.closed)).toBe(true);
  });
});
