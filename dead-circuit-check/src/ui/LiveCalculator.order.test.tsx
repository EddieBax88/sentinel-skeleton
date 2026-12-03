import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderLiveScreen, shippedCount } from "../../test/support/liveScreens";

// Validates: Requirements 5.5, 6.10, 7.1, 9.5, 12.16 (D33)
// The page order of the Live calculator, as changed in Dec 2026 (master polish; it replaces the order of
// fix round 1, N4 F1): the Mode choice and the Calculator choice, the Preset buttons, the two columns (the
// inputs, then the one Result card that holds the Readout), the whole Trail_Panel as proof below, the
// study-aid line, the footer.

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

afterEach(cleanup);

const FOLLOWING = Node.DOCUMENT_POSITION_FOLLOWING;
const CONTROLS = "a[href], button, input, select, textarea, [tabindex]";

/** The landmarks of the Live screen, in the order the founder fixed (N4 F1). */
function landmarks(): Array<[string, Element]> {
  const trail = document.querySelector("[data-trail-panel]") as HTMLElement;
  const columns = document.querySelector("[data-columns]") as HTMLElement;
  return [
    ["Mode choice", screen.getByRole("radiogroup", { name: "Mode" })],
    ["Calculator choice", screen.getByRole("radiogroup", { name: "Calculator" })],
    ["Preset group", screen.getByRole("group", { name: "Presets" })],
    ["controls section", within(columns).getByRole("region", { name: "Inputs" })],
    ["result section", columns.querySelector('section[aria-labelledby="live-result-heading"]') as Element],
    ["Readout", screen.getByTestId("readout")],
    ["Trail_Panel heading", trail.querySelector("#trail-panel-heading") as Element],
    ["Method choice", within(trail).getByRole("radiogroup", { name: "Method" })],
    ["Rung_Band", trail.querySelector('[data-band="rung"]') as Element],
    ["hint", within(trail).getByTestId("trail-hint")],
    ["citation", within(trail).getByTestId("trail-citation")],
    ["study-aid line", screen.getByTestId("study-aid-line")],
    ["footer", document.querySelector("footer") as Element],
  ];
}

describe.each(Array.from({ length: shippedCount() }, (_, i) => i))("Live screen of Calculator %i", (index) => {
  it("keeps the DOM order of N4 F1", () => {
    renderLiveScreen(index);
    const marks = landmarks();
    for (const [name, el] of marks) expect(el, name).toBeTruthy();
    for (let i = 1; i < marks.length; i += 1) {
      const [prevName, prev] = marks[i - 1] as [string, Element];
      const [name, el] = marks[i] as [string, Element];
      expect(prev.compareDocumentPosition(el) & FOLLOWING, `${name} follows ${prevName}`).toBeTruthy();
    }
  });

  it("keeps the Preset buttons out of the columns and out of the controls section", () => {
    renderLiveScreen(index);
    const presets = screen.getByRole("group", { name: "Presets" });
    const columns = document.querySelector("[data-columns]") as HTMLElement;
    const controls = within(columns).getByRole("region", { name: "Inputs" });
    expect(columns.contains(presets)).toBe(false);
    expect(controls.contains(presets)).toBe(false);
    expect(controls.querySelectorAll("[aria-pressed]").length).toBe(0);
    expect(presets.querySelectorAll("button[aria-pressed]").length).toBeGreaterThan(0);
  });

  it("has a tab order equal to the DOM order", () => {
    const container = renderLiveScreen(index);
    const all = Array.from(container.querySelectorAll<HTMLElement>(CONTROLS));
    // No positive tabindex: the keyboard order is the document order.
    for (const el of all) expect(Number(el.getAttribute("tabindex") ?? "0")).toBeLessThanOrEqual(0);
    const indexOf = (el: Element) => all.indexOf(el as HTMLElement);
    const presetButtons = Array.from(screen.getByRole("group", { name: "Presets" }).querySelectorAll<HTMLElement>("button"));
    const trail = document.querySelector("[data-trail-panel]") as HTMLElement;
    const methodControls = Array.from(trail.querySelectorAll<HTMLElement>(CONTROLS));
    const columns = document.querySelector("[data-columns]") as HTMLElement;
    const columnControls = Array.from(columns.querySelectorAll<HTMLElement>(CONTROLS));
    const picker = within(screen.getByRole("radiogroup", { name: "Calculator" })).getAllByRole("radio");
    const lastOf = (list: HTMLElement[]) => Math.max(...list.map(indexOf));
    const firstOf = (list: HTMLElement[]) => Math.min(...list.map(indexOf));
    expect(presetButtons.length).toBeGreaterThan(0);
    expect(methodControls.length).toBeGreaterThan(0);
    expect(columnControls.length).toBeGreaterThan(0);
    expect(lastOf(picker)).toBeLessThan(firstOf(presetButtons));
    expect(lastOf(presetButtons)).toBeLessThan(firstOf(columnControls));
    expect(lastOf(columnControls)).toBeLessThan(firstOf(methodControls));
    // Inside the columns, the controls come before the result section (Requirement 9 criterion 5).
    const controls = within(columns).getByRole("region", { name: "Inputs" });
    const result = columns.querySelector('section[aria-labelledby="live-result-heading"]') as HTMLElement;
    const inControls = Array.from(controls.querySelectorAll<HTMLElement>(CONTROLS));
    const inResult = Array.from(result.querySelectorAll<HTMLElement>(CONTROLS));
    if (inControls.length > 0 && inResult.length > 0) expect(lastOf(inControls)).toBeLessThan(firstOf(inResult));
  });
});
