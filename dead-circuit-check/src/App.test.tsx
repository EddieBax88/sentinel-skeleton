import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fixtures } from "../test/support/arbitraries";
import { FIXED } from "./copy/strings";
import { buildBoxFill } from "./logic/calc/boxFill";
import { buildConduitFill } from "./logic/calc/conduitFill";
import { buildMotor } from "./logic/calc/motor";
import { createCalcRegistry, listCalculators, type CalculatorEntry } from "./logic/registry";
import { App } from "./App";
import { ThemeProvider } from "./ui/ThemeProvider";

vi.mock("./config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

const entries: CalculatorEntry[] = [
  { plugin: buildBoxFill(fixtures.boxFill), dataSet: fixtures.boxFill },
  { plugin: buildConduitFill(fixtures.conduit), dataSet: fixtures.conduit },
  { plugin: buildMotor(fixtures.motor), dataSet: fixtures.motor },
];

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

function renderApp() {
  return render(
    <ThemeProvider>
      <App entries={entries} buildMode="test" />
    </ThemeProvider>,
  );
}

describe("App flow", () => {
  it("opens on the Live calculator", () => {
    renderApp();
    const modes = screen.getByRole("radiogroup", { name: "Mode" });
    const radios = within(modes).getAllByRole("radio");
    expect(radios[0].textContent).toContain(FIXED.modeLive);
    expect(radios[0].getAttribute("aria-checked")).toBe("true");
    expect(radios[1].getAttribute("aria-checked")).toBe("false");
    expect(screen.getByRole("button", { name: /Fixture preset/ })).toBeTruthy();
    expect(screen.queryByTestId("step-choose-preset")).toBeNull();
    expect(screen.queryByTestId("step-by-step")).toBeNull();
  });

  it("holds all three Calculators in the registry and lists them in the picker", () => {
    const registry = createCalcRegistry(entries);
    expect(listCalculators(registry).map((p) => p.id)).toEqual([
      fixtures.boxFill.calcId,
      fixtures.conduit.calcId,
      fixtures.motor.calcId,
    ]);
    renderApp();
    const picker = screen.getByRole("radiogroup", { name: "Calculator" });
    expect(within(picker).getAllByRole("radio")).toHaveLength(3);
  });

  it("renders exactly one h1", () => {
    const { container } = renderApp();
    const h1s = container.querySelectorAll("h1");
    expect(h1s).toHaveLength(1);
    expect(h1s[0].textContent).toBe(FIXED.pageHeadline);
  });
});
