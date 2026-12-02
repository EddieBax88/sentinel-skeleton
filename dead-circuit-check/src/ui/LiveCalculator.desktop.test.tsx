import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App, shippedEntries } from "../App";
import { baseTokens } from "../../test/support/placement";

// Validates: Requirements 9.1, 9.2, 9.3, 9.5, 9.6 (D25)
// The class contract of the desktop columns. The breakpoint is lg, 64rem.

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

afterEach(cleanup);

function renderLive() {
  render(<App entries={shippedEntries()} buildMode="test" />);
  const columns = document.querySelector("[data-columns]") as HTMLElement;
  return { columns, controls: screen.getByRole("region", { name: "Inputs" }), result: document.querySelector('section[aria-labelledby="live-result-heading"]') as HTMLElement };
}

describe("desktop columns", () => {
  it("is one column below lg and two from lg", () => {
    const { columns } = renderLive();
    const classes = (columns.getAttribute("class") ?? "").split(/\s+/);
    expect(classes).toContain("grid-cols-1");
    expect(classes).toContain("lg:grid-cols-2");
    expect(classes.filter((c) => /^(?:[a-z]+:)?grid-cols-/.test(c)).sort()).toEqual(["grid-cols-1", "lg:grid-cols-2"]);
  });

  it("puts the controls first in the DOM and in the left column", () => {
    const { columns, controls, result } = renderLive();
    expect(columns.firstElementChild).toBe(controls);
    expect(controls.nextElementSibling).toBe(result);
    expect(baseTokens(controls)).toContain("flex-col");
    expect((controls.getAttribute("class") ?? "").split(/\s+/)).toContain("lg:col-start-1");
  });

  it("puts the result in the right column, with the Sentinel link inside it", () => {
    const { result } = renderLive();
    expect((result.getAttribute("class") ?? "").split(/\s+/)).toContain("lg:col-start-2");
    expect(result.querySelector('[data-testid="sentinel-link"]')).not.toBeNull();
    expect(result.querySelector('[data-testid="live-diagram"]')).not.toBeNull();
  });

  // Requirement change of Dec 2026: the Readout is the top of the one Result card in the right column, in
  // a sticky bar of its own inside that card (it no longer spans its own grid above the columns).
  it("puts the Readout at the top of the Result card in the right column, as a box in a sticky bar", () => {
    const { result } = renderLive();
    const readout = screen.getByTestId("readout");
    const tokens = (readout.getAttribute("class") ?? "").split(/\s+/);
    expect(tokens).toContain("rounded-md");
    expect(tokens).toContain("border");
    const bar = readout.closest("[data-readout-bar]") as HTMLElement;
    expect(result.contains(bar)).toBe(true);
    expect((bar.getAttribute("class") ?? "").split(/\s+/)).toEqual(expect.arrayContaining(["sticky", "top-0"]));
    expect(result.getAttribute("data-testid")).toBe("result-card");
  });

  it("keeps the Rung_Band a sibling of the columns, not inside them", () => {
    const { columns } = renderLive();
    const band = document.querySelector('[data-band="rung"]') as HTMLElement;
    expect(columns.contains(band)).toBe(false);
    const live = document.querySelector("[data-live]") as HTMLElement;
    expect(live.contains(band)).toBe(true);
    expect(live.contains(columns)).toBe(true);
    // The band is proof below the columns (changed Dec 2026): it follows them.
    expect(columns.compareDocumentPosition(band) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    let el: Element | null = band.parentElement;
    while (el && el !== live) {
      expect(el).not.toBe(columns);
      el = el.parentElement;
    }
  });
});
