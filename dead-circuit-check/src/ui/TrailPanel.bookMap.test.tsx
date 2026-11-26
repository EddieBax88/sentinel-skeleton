import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App, shippedEntries } from "../App";
import { FIXED, PROSE } from "../copy/strings";
import { rowLabel, rowsFor } from "../logic/trailSets";
import { shippedTrailCases } from "../../test/support/bookMapLists";
import { rungContacts, rungEl, slotEl, stripMarkers } from "../../test/support/bookMapScreen";
import { makeFakeTicker, setReducedMotion } from "../../test/support/fakeTicker";
import { TickContext } from "./providers";
import { ThemeProvider } from "./ThemeProvider";
import { TrailPanel } from "./TrailPanel";

// DU-D2. Validates: Requirements 2.9, 3.2, 3.3, 5.5, 9.1, 9.5
// For every shipped Data_Set and Method (read at run time): the Strip in the band below the rung,
// one marker for each trail row, no check, and a Method change with no sweep.

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

beforeEach(() => setReducedMotion(false));
afterEach(cleanup);

const CHECK_LABELS = [FIXED.checkFill, FIXED.checkConductor, FIXED.checkBreaker];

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

describe("DU-D2: the Strip in the rung band", () => {
  const cases = shippedTrailCases();

  it("has shipped cases", () => {
    expect(cases.length).toBeGreaterThan(0);
  });

  it.each(cases.map((c) => [c.dataSet.calcLabel, c.method, c] as const))("%s, Method %s: one marker for each trail row, below the rung", (_l, _m, c) => {
    const ticker = show();
    choose("Calculator", c.dataSet.calcLabel);
    const started = ticker.started.length;
    choose("Method", c.method === "index" ? FIXED.methodIndex : FIXED.methodToc);
    expect(rungEl().nextElementSibling).toBe(slotEl());
    expect(slotEl().parentElement!.getAttribute("data-band")).toBe("rung");
    expect(slotEl().getAttribute("data-steps")).toBe(rungEl().getAttribute("data-steps"));
    const rows = rowsFor(c.dataSet.trails, c.method);
    expect(stripMarkers().map((m) => [m.label, m.value])).toEqual(rows.map((r) => [rowLabel(r), r.answer]));
    expect(stripMarkers()).toEqual(rungContacts().slice(0, rows.length));
    const stripText = document.querySelector(".bm-strip")!.textContent ?? "";
    for (const label of CHECK_LABELS) expect(stripText).not.toContain(label);
    // A Method change starts no sweep.
    expect(ticker.started.length).toBe(started);
    const head = slotEl().querySelector(".bm-head")!;
    expect(head.querySelector(".bm-label")!.textContent).toBe(FIXED.bookMapLabel);
    expect(head.querySelector(".bm-note")!.textContent).toBe(PROSE.bookMapNote);
  });

  it.each(cases.map((c) => [c.dataSet.calcLabel, c.method, c] as const))("%s, Method %s: an invalid input keeps the trail markers", (_l, _m, c) => {
    render(<TrailPanel dataSet={c.dataSet} buildMode="test" calc={{ kind: c.kind, result: { kind: "invalid", message: "" }, sweepId: null }} />);
    choose("Method", c.method === "index" ? FIXED.methodIndex : FIXED.methodToc);
    const rows = rowsFor(c.dataSet.trails, c.method);
    expect(stripMarkers().map((m) => [m.label, m.value, m.closed])).toEqual(rows.map((r) => [rowLabel(r), r.answer, true]));
  });
});
