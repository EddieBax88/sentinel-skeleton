// Mode navigation tests for the app. Fictional fixture only.
// Validates: Requirements 14.3, 14.4, 14.5, 13.18, 22.5

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fictionalConduit } from "../test/fixtures/fictionalConduit";
import { App } from "./App";
import { FIXED } from "./copy/strings";
import { buildConduitFill } from "./logic/calc/conduitFill";
import type { CalculatorEntry } from "./logic/filterCalculators";
import { defaultMethod, trailFor, trailRows } from "./logic/trailSets";
import { ThemeProvider } from "./ui/ThemeProvider";

vi.mock("./config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

afterEach(cleanup);

const entries: CalculatorEntry[] = [
  { plugin: buildConduitFill(fictionalConduit), dataSet: fictionalConduit },
];

function setup() {
  return render(
    <ThemeProvider>
      <App entries={entries} buildMode="test" />
    </ThemeProvider>,
  );
}

const radio = (name: string) => screen.getByRole("radio", { name: new RegExp(name) });
const checked = (name: string) => radio(name).getAttribute("aria-checked") === "true";
const stageHeading = () => screen.getByRole("heading", { level: 2 }).textContent;

function goToStepMode() {
  fireEvent.click(radio("Work it step by step"));
}

function startPreset() {
  goToStepMode();
  fireEvent.click(radio("Fixture preset"));
}

function walkFindRule() {
  const rows = trailRows(trailFor(fictionalConduit.trails, defaultMethod(fictionalConduit.trails)));
  for (const row of rows) fireEvent.click(screen.getByRole("button", { name: row.answer }));
}

describe("App mode navigation", () => {
  it("starts on the Live calculator", () => {
    setup();
    expect(checked("Live calculator")).toBe(true);
    expect(screen.getByRole("heading", { name: "Result" })).toBeTruthy();
  });

  it("starts the Preset's Stages when step mode has a Preset", () => {
    setup();
    startPreset();
    expect(screen.getByTestId("step-preset-label").textContent).toBe("Fixture preset");
    expect(stageHeading()).toBe("Find the rule");
    expect(screen.queryByTestId("step-choose-preset")).toBeNull();
  });

  it("asks for a Preset and starts no Stage when step mode has none", () => {
    setup();
    goToStepMode();
    expect(screen.getByTestId("step-choose-preset")).toBeTruthy();
    expect(screen.queryByTestId("step-by-step")).toBeNull();
    expect(screen.queryAllByTestId("stage-progress")).toHaveLength(0);
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
  });

  it("keeps Live state when the selected Live mode is chosen again", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Fixture preset" }));
    const before = screen.getByTestId("live-numbers").textContent;
    expect(screen.getByRole("button", { name: "Fixture preset" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(radio("Live calculator"));
    expect(checked("Live calculator")).toBe(true);
    expect(screen.getByRole("button", { name: "Fixture preset" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByTestId("live-numbers").textContent).toBe(before);
  });

  it("keeps Preset and Stage progress when the selected step mode is chosen again", () => {
    setup();
    startPreset();
    walkFindRule();
    expect(stageHeading()).toBe("Look up the value");
    fireEvent.click(radio("Work it step by step"));
    expect(checked("Work it step by step")).toBe(true);
    expect(checked("Fixture preset")).toBe(true);
    expect(stageHeading()).toBe("Look up the value");
    expect(
      screen.getAllByTestId("stage-progress").filter((el) => el.getAttribute("data-status") === "accepted"),
    ).toHaveLength(1);
  });

  it("keeps mode, Calculator, inputs, and Preset in Live when the theme changes", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Fixture preset" }));
    const before = screen.getByTestId("live-numbers").textContent;
    expect(checked(FIXED.themeDark)).toBe(true);
    fireEvent.click(radio(FIXED.themeLight));
    expect(checked(FIXED.themeLight)).toBe(true);
    expect(checked("Live calculator")).toBe(true);
    expect(screen.getAllByText("Fixture conduit fill").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Fixture preset" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByTestId("live-numbers").textContent).toBe(before);
  });

  it("keeps mode, Preset, and Stage progress in step mode when the theme changes", () => {
    setup();
    startPreset();
    walkFindRule();
    fireEvent.click(radio(FIXED.themeLight));
    expect(checked(FIXED.themeLight)).toBe(true);
    expect(checked("Work it step by step")).toBe(true);
    expect(checked("Fixture preset")).toBe(true);
    expect(stageHeading()).toBe("Look up the value");
    expect(
      screen.getAllByTestId("stage-progress").filter((el) => el.getAttribute("data-status") === "accepted"),
    ).toHaveLength(1);
  });

  it("returns to the Live calculator when step mode is left", () => {
    setup();
    startPreset();
    fireEvent.click(screen.getByTestId("step-leave"));
    expect(checked("Live calculator")).toBe(true);
    expect(screen.queryByTestId("step-by-step")).toBeNull();
    expect(screen.getByRole("heading", { name: "Result" })).toBeTruthy();
  });
});
