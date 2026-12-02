import { SWEEP_TICK_MS } from "@sentinel/trail-rung";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App, shippedEntries } from "../App";
import { makeFakeTicker, setReducedMotion } from "../../test/support/fakeTicker";
import { walkToEnd } from "../../test/support/stepWalk";
import { createCalcRegistry } from "../logic/registry";
import { presetItems } from "./LiveCalculator";
import { TickContext } from "./providers";
import { ThemeProvider } from "./ThemeProvider";
import { goToTheme } from "../../test/support/themeButton";

// Validates: Requirements 10.3, 10.4, 10.5, 10.7, 10.8, 10.10, 10.11, 12.7 (D08)
// The sweep with a fake Tick_Source, tick by tick.

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

beforeEach(() => setReducedMotion(false));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const entries = shippedEntries();
const rung = () => document.querySelector(".tr-rung") as HTMLElement;
const complete = () => rung().getAttribute("data-complete") === "true";
const drawn = () => Array.from(rung().querySelectorAll("li.tr-step .tr-contact")).map((s) => s.getAttribute("data-shape"));
const finalStates = () => Array.from(rung().querySelectorAll("li.tr-step")).map((li) => li.getAttribute("data-state"));

function show() {
  const ticker = makeFakeTicker();
  const view = render(
    <TickContext.Provider value={ticker}>
      <ThemeProvider>
        <App entries={entries} buildMode="test" />
      </ThemeProvider>
    </TickContext.Provider>,
  );
  return { ticker, ...view };
}

/** Fires ticks until the sweep is done. Returns the number of ticks it took. */
function runToEnd(ticker: ReturnType<typeof makeFakeTicker>): number {
  let n = 0;
  while (!complete() && n < 100) {
    act(() => ticker.fire());
    n++;
  }
  return n;
}

describe("the sweep plays", () => {
  it("on the First_Preset default load, one interval of one tick length, cancelled at the last tick", () => {
    const { ticker } = show();
    expect(ticker.started.map((s) => s.ms)).toEqual([SWEEP_TICK_MS]);
    expect(complete()).toBe(false);
    const ticks = runToEnd(ticker);
    expect(ticks).toBeGreaterThan(0);
    expect(complete()).toBe(true);
    expect(ticker.started[0]?.cancelled).toBe(true);
    expect(ticker.active()).toBe(0);
    // Once done, the drawing equals the final states.
    expect(drawn()).toEqual(finalStates());
  });

  it("draws each tick from the closed contacts so far, then the final states", () => {
    const { ticker } = show();
    const final = finalStates();
    const before = drawn();
    expect(before.every((d) => d === "unpowered")).toBe(true);
    const closedCount = final.filter((s) => s === "closed").length;
    act(() => ticker.fire());
    expect(drawn().filter((d) => d === "closed").length).toBe(Math.min(1, closedCount));
    const ticks = runToEnd(ticker) + 1;
    expect(ticks).toBe(closedCount + 1);
  });

  it("on a Preset activation, a new sweep, and at most one interval at a time", () => {
    const { ticker } = show();
    runToEnd(ticker);
    const items = presetItems(entries[0]!.dataSet);
    const next = items.find((i) => i.liveOnly && i.fields)!;
    fireEvent.click(screen.getByRole("button", { name: new RegExp(next.label) }));
    expect(ticker.started.length).toBe(2);
    expect(ticker.active()).toBe(1);
    expect(complete()).toBe(false);
    // Activating again before it ends replays it, with the old interval cancelled.
    fireEvent.click(screen.getByRole("button", { name: new RegExp(next.label) }));
    expect(ticker.active()).toBe(1);
    runToEnd(ticker);
    expect(ticker.active()).toBe(0);
  });

  it("on a Calculator switch, the First_Preset sweeps again", () => {
    const { ticker } = show();
    runToEnd(ticker);
    const picker = within(screen.getByRole("radiogroup", { name: "Calculator" }));
    fireEvent.click(picker.getAllByRole("radio")[1] as HTMLElement);
    expect(ticker.started.length).toBe(2);
    expect(complete()).toBe(false);
    expect(ticker.active()).toBe(1);
  });
});

describe("the end screen", () => {
  it("plays the sweep, one interval of one tick length, one tick at a time, cancelled at the last tick", () => {
    const registry = createCalcRegistry(entries);
    for (const e of entries) {
      const ticker = makeFakeTicker();
      const wrapper = ({ children }: { children: ReactNode }) => <TickContext.Provider value={ticker}>{children}</TickContext.Provider>;
      walkToEnd(registry, e.dataSet.calcId, () => {}, wrapper);
      expect(ticker.started.map((s) => s.ms)).toEqual([SWEEP_TICK_MS]);
      expect(complete()).toBe(false);
      expect(ticker.active()).toBe(1);
      const ticks = runToEnd(ticker);
      expect(ticks).toBe(finalStates().length + 1);
      expect(rung().getAttribute("data-lit")).toBe("true");
      expect(ticker.active()).toBe(0);
      cleanup();
    }
  });
});

describe("no sweep", () => {
  it("on an input change, a Method change, or a theme change", () => {
    const { ticker } = show();
    runToEnd(ticker);
    const startedBefore = ticker.started.length;

    const select = screen.getByLabelText(/^Clamps/) as HTMLSelectElement;
    const other = Array.from(select.options).find((o) => o.value !== select.value && o.value !== "")!;
    fireEvent.change(select, { target: { value: other.value } });
    expect(ticker.started.length).toBe(startedBefore);
    expect(complete()).toBe(true);

    const methods = within(screen.getByRole("radiogroup", { name: "Method" })).getAllByRole("radio");
    fireEvent.click(methods[1] as HTMLElement);
    expect(ticker.started.length).toBe(startedBefore);
    expect(complete()).toBe(true);

    goToTheme("light");
    expect(ticker.started.length).toBe(startedBefore);
    expect(complete()).toBe(true);
  });

  it("an input change during a sweep shows the final state at once and cancels the interval", () => {
    const { ticker } = show();
    expect(complete()).toBe(false);
    const select = screen.getByLabelText(/^Clamps/) as HTMLSelectElement;
    const other = Array.from(select.options).find((o) => o.value !== select.value && o.value !== "")!;
    fireEvent.change(select, { target: { value: other.value } });
    expect(complete()).toBe(true);
    expect(ticker.active()).toBe(0);
  });
});

describe("words are final from the first render", () => {
  it("the Meter, the Readout, and the state words never change during the sweep", () => {
    const { ticker } = show();
    const words = () => ({
      meter: document.querySelector(".tr-meter")?.textContent,
      readout: screen.getByTestId("readout").textContent,
      badges: Array.from(rung().querySelectorAll(".tr-badge")).map((b) => b.textContent),
      pending: document.querySelector(".tr-meter")?.getAttribute("data-pending"),
    });
    const first = words();
    expect(first.meter).toBe(first.readout);
    while (!complete()) {
      act(() => ticker.fire());
      const now = words();
      expect(now.meter).toBe(first.meter);
      expect(now.readout).toBe(first.readout);
      expect(now.badges).toEqual(first.badges);
    }
  });
});

describe("cancel and the default Tick_Source", () => {
  it("cancels the interval on unmount", () => {
    const { ticker, unmount } = show();
    expect(ticker.active()).toBe(1);
    unmount();
    expect(ticker.active()).toBe(0);
  });

  it("uses the browser interval when no Tick_Source is provided", () => {
    vi.useFakeTimers();
    const spy = vi.spyOn(window, "setInterval");
    render(
      <ThemeProvider>
        <App entries={entries} buildMode="test" />
      </ThemeProvider>,
    );
    expect(spy).toHaveBeenCalledWith(expect.any(Function), SWEEP_TICK_MS);
    expect(complete()).toBe(false);
    for (let i = 0; i < 40 && !complete(); i++) act(() => void vi.advanceTimersByTime(SWEEP_TICK_MS));
    expect(complete()).toBe(true);
    spy.mockRestore();
  });
});
