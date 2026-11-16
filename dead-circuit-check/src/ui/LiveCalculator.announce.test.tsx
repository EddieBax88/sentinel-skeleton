// Uses the fictional conduit fixture only. No NEC values.
// Validates: Requirements 11.13, 17.8
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fictionalConduit } from "../../test/fixtures/fictionalConduit";
import { fictionalMotor } from "../../test/fixtures/fictionalMotor";
import { buildConduitFill } from "../logic/calc/conduitFill";
import { buildMotor } from "../logic/calc/motor";
import { createCalcRegistry } from "../logic/registry";
import { LiveCalculator } from "./LiveCalculator";
import { Shell } from "./Shell";
import { ThemeProvider } from "./ThemeProvider";

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

beforeEach(() => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  });
});

afterEach(cleanup);

const registry = createCalcRegistry([
  { plugin: buildConduitFill(fictionalConduit), dataSet: fictionalConduit },
]);

function setup() {
  return render(
    <ThemeProvider>
      <Shell title="Dead Circuit Check">
        <LiveCalculator registry={registry} calcId={fictionalConduit.calcId} buildMode="development" />
      </Shell>
    </ThemeProvider>,
  );
}

const liveRegion = () => document.querySelector('[aria-live="polite"]') as HTMLElement;
const setField = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(new RegExp(`^${label}`)), { target: { value } });

// Fixture: tube 2 holds 6 of wire 1 across more than two wires. 7 is over.
function fillWithin() {
  setField("Conduit", "fixture-tube-2");
  setField("Fixture wire 1", "3");
}

describe("Live announcements", () => {
  it("has exactly one live region on the screen", () => {
    setup();
    expect(document.querySelectorAll("[aria-live]")).toHaveLength(1);
    expect(screen.getAllByRole("status")).toHaveLength(1);
    fillWithin();
    setField("Fixture wire 1", "7");
    expect(document.querySelectorAll("[aria-live]")).toHaveLength(1);
  });

  it("announces nothing on first render", () => {
    setup();
    expect(liveRegion().textContent).toBe("");
  });

  it("announces nothing on the first valid result", () => {
    setup();
    fillWithin();
    expect(screen.getByTestId("live-status-fill").getAttribute("data-state")).toBe("within");
    expect(liveRegion().textContent).toBe("");
  });

  it("announces once when the result moves from within to over, then back", () => {
    setup();
    fillWithin();
    setField("Fixture wire 1", "7");
    expect(screen.getByTestId("live-status-fill").getAttribute("data-state")).toBe("over");
    expect(liveRegion().textContent).toBe("Conduit fill is now over the limit.");

    setField("Fixture wire 1", "4");
    expect(liveRegion().textContent).toBe("Conduit fill is now within the limit.");
  });

  it("does not announce again while the state stays the same", () => {
    setup();
    fillWithin();
    setField("Fixture wire 1", "7");
    const first = liveRegion().textContent;
    expect(first).toBe("Conduit fill is now over the limit.");

    // Clear the region text from a known state by watching for any change in content.
    const seen: string[] = [];
    const observer = new MutationObserver(() => seen.push(liveRegion().textContent ?? ""));
    observer.observe(liveRegion(), { childList: true, characterData: true, subtree: true });
    setField("Fixture wire 1", "8");
    setField("Fixture wire 1", "9");
    observer.takeRecords();
    observer.disconnect();

    expect(seen).toEqual([]);
    expect(liveRegion().textContent).toBe(first);
  });

  it("does not announce while the state stays within", () => {
    setup();
    fillWithin();
    setField("Fixture wire 1", "2");
    setField("Fixture wire 1", "5");
    expect(liveRegion().textContent).toBe("");
  });
});

describe("Live motor announcements", () => {
  it("uses the minimum words for a conductor and the maximum words for a breaker", () => {
    const motorRegistry = createCalcRegistry([
      { plugin: buildMotor(fictionalMotor), dataSet: fictionalMotor },
    ]);
    render(
      <ThemeProvider>
        <Shell title="Dead Circuit Check">
          <LiveCalculator registry={motorRegistry} calcId={fictionalMotor.calcId} buildMode="development" />
        </Shell>
      </ThemeProvider>,
    );
    setField("Motor rating", "fixture-motor-b");
    setField("Voltage", "fixture-volt-a");
    setField("Phase", "fixture-phase-a");
    setField("Chosen conductor size", "fixture-cond-3");
    setField("Chosen breaker rating", "fixture-brk-4");
    expect(liveRegion().textContent).toBe("");

    setField("Chosen conductor size", "fixture-cond-2");
    expect(liveRegion().textContent).toBe("Conductors: Too small.");
    setField("Chosen breaker rating", "fixture-brk-5");
    expect(liveRegion().textContent).toBe("Breaker: Over the maximum.");
    setField("Chosen breaker rating", "fixture-brk-4");
    expect(liveRegion().textContent).toBe("Breaker: Within the maximum.");
  });
});
