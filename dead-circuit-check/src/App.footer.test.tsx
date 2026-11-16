// Footer, Sentinel link, and switcher link on every screen. Fictional fixture only.
// Validates: Requirements 18.2, 18.5, 19.1, 19.3

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fictionalConduit } from "../test/fixtures/fictionalConduit";
import { App } from "./App";
import { FOOTER_DISCLAIMER, SENTINEL_URL } from "./copy/strings";
import { buildConduitFill } from "./logic/calc/conduitFill";
import type { CalculatorEntry } from "./logic/filterCalculators";
import { minimumAnswer } from "./logic/minimumAnswer";
import { defaultMethod, trailFor, trailRows } from "./logic/trailSets";
import { ThemeProvider } from "./ui/ThemeProvider";

const SWITCHER = "https://example.com/midnight-code-hunt";
vi.mock("./config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

const PRESET_ID = "fixture-preset";
const ds = fictionalConduit;
const plugin = buildConduitFill(ds);
const entries: CalculatorEntry[] = [{ plugin, dataSet: ds }];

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

function footerText(container: HTMLElement): string {
  const footers = container.querySelectorAll("footer");
  expect(footers).toHaveLength(1);
  return footers[0]!.textContent ?? "";
}

function switcherLinks(container: HTMLElement): Element[] {
  return Array.from(container.querySelectorAll("a")).filter(
    (a) => a.getAttribute("href") === SWITCHER,
  );
}

const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

function goToStepMode() {
  fireEvent.click(screen.getByRole("radio", { name: "Work it step by step" }));
  fireEvent.click(screen.getByRole("radio", { name: "Fixture preset" }));
}

function walkToStageScreen() {
  goToStepMode();
  for (const row of trailRows(trailFor(ds.trails, defaultMethod(ds.trails)))) click(row.answer);
}

function walkToEndScreen() {
  walkToStageScreen();
  walkToEndScreenFromStage();
}

describe("footer on every screen", () => {
  it("shows the exact disclaimer on the Live calculator, a Stage screen, and the end screen", () => {
    const view = renderApp();
    const live = footerText(view.container);
    expect(live).toBe(FOOTER_DISCLAIMER);

    walkToStageScreen();
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Look up the value");
    const stage = footerText(view.container);

    walkToEndScreenFromStage();
    expect(screen.getByTestId("step-end-screen")).toBeTruthy();
    const end = footerText(view.container);

    expect(stage).toBe(live);
    expect(end).toBe(live);
  });

  it("links to Sentinel with the required href on the Live calculator and the end screen", () => {
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Fixture preset" }));
    const liveLink = screen.getByTestId("sentinel-link");
    expect(liveLink.getAttribute("href")).toBe(SENTINEL_URL);
    expect(SENTINEL_URL).toBe("https://sentinellearning.com");

    cleanup();
    renderApp();
    walkToEndScreen();
    expect(screen.getByTestId("step-end-screen")).toBeTruthy();
    expect(screen.getByTestId("sentinel-link").getAttribute("href")).toBe(SENTINEL_URL);
  });

  it("shows the switcher link on the Live calculator, a Stage screen, and the end screen", () => {
    const view = renderApp();
    expect(switcherLinks(view.container)).toHaveLength(1);

    walkToStageScreen();
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Look up the value");
    expect(switcherLinks(view.container)).toHaveLength(1);

    walkToEndScreenFromStage();
    expect(screen.getByTestId("step-end-screen")).toBeTruthy();
    expect(switcherLinks(view.container)).toHaveLength(1);
  });
});

/** Continues from the "Look up the value" Stage to the end screen. */
function walkToEndScreenFromStage() {
  click("Fixture wire 1");
  click("Fixture tube 2");
  const preset = ds.presets[PRESET_ID]!;
  const fields: Record<string, string | number> = { conduit: preset.conduit };
  for (const [k, n] of Object.entries(preset.conductors)) fields[`conductors.${k}`] = n;
  const result = plugin.calculate(fields as never);
  if (result.kind !== "ok") throw new Error("expected ok");
  fireEvent.change(screen.getByLabelText("Fixture total area"), {
    target: { value: String(result.numbers.totalArea) },
  });
  fireEvent.click(screen.getByRole("button", { name: "Check" }));
  click(minimumAnswer(result.candidates.conduit ?? [], "min")!.label);
}
