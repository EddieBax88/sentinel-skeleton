import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App, shippedEntries } from "../App";
import { makeFakeTicker, setReducedMotion } from "../../test/support/fakeTicker";
import { okResultOf } from "../../test/support/rungArbitraries";
import { buildRungModel } from "../logic/rungModel";
import { walkToEnd } from "../../test/support/stepWalk";
import { createCalcRegistry } from "../logic/registry";
import { presetItems } from "./LiveCalculator";
import { TickContext } from "./providers";
import { RungPanel } from "./RungPanel";
import { ThemeProvider } from "./ThemeProvider";

// Validates: Requirement 12.6 (D07)
// With reduced motion on: the final state at first render, and no interval started, on a Preset
// activation and on first load.

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

beforeEach(() => setReducedMotion(true));
afterEach(() => {
  cleanup();
  setReducedMotion(false);
});

const rung = () => document.querySelector(".tr-rung") as HTMLElement;

describe("reduced motion", () => {
  it("draws the final state at the first render and starts no interval", () => {
    const ticker = makeFakeTicker();
    const model = buildRungModel({
      kind: "box",
      rows: [{ kind: "keyword", answer: "Fixture keyword" }],
      result: okResultOf("box", ["within"], { needed: 10 }, { overall: null, usedKeys: {} }),
    });
    render(
      <TickContext.Provider value={ticker}>
        <RungPanel model={model} sweepId={1} />
      </TickContext.Provider>,
    );
    expect(rung().getAttribute("data-complete")).toBe("true");
    expect(rung().getAttribute("data-lit")).toBe("true");
    expect(ticker.started).toEqual([]);
  });

  it("stays final on a result that ends unlit, with no interval", () => {
    const ticker = makeFakeTicker();
    const model = buildRungModel({
      kind: "box",
      rows: [{ kind: "keyword", answer: "Fixture keyword" }],
      result: okResultOf("box", ["over"], { needed: 10 }, { overall: null, usedKeys: {} }),
    });
    render(
      <TickContext.Provider value={ticker}>
        <RungPanel model={model} sweepId={1} />
      </TickContext.Provider>,
    );
    expect(rung().getAttribute("data-complete")).toBe("true");
    expect(rung().getAttribute("data-lit")).toBe("false");
    expect(ticker.started).toEqual([]);
  });

  it("starts no interval on the first load of the First_Preset or on a Preset activation", () => {
    const ticker = makeFakeTicker();
    render(
      <TickContext.Provider value={ticker}>
        <ThemeProvider>
          <App entries={shippedEntries()} buildMode="test" />
        </ThemeProvider>
      </TickContext.Provider>,
    );
    expect(rung().getAttribute("data-complete")).toBe("true");
    const items = presetItems(shippedEntries()[0]!.dataSet);
    const other = items.find((i) => i.liveOnly && i.fields)!;
    fireEvent.click(screen.getByRole("button", { name: new RegExp(other.label) }));
    expect(rung().getAttribute("data-complete")).toBe("true");
    act(() => ticker.fire());
    expect(ticker.started).toEqual([]);
  });

  it("draws the final end screen rung at the first render and starts no interval", () => {
    const ticker = makeFakeTicker();
    const entries = shippedEntries();
    const registry = createCalcRegistry(entries);
    const wrapper = ({ children }: { children: ReactNode }) => <TickContext.Provider value={ticker}>{children}</TickContext.Provider>;
    for (const e of entries) {
      walkToEnd(registry, e.dataSet.calcId, () => {}, wrapper);
      expect(rung().getAttribute("data-complete")).toBe("true");
      expect(rung().getAttribute("data-lit")).toBe("true");
      cleanup();
    }
    expect(ticker.started).toEqual([]);
  });
});
