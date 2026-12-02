import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fictionalBoxFill } from "../../test/fixtures/fictionalBoxFill";
import { fictionalConduit } from "../../test/fixtures/fictionalConduit";
import type { BoxFillDataSet } from "../data/types";
import { buildBoxFill } from "../logic/calc/boxFill";
import { buildConduitFill } from "../logic/calc/conduitFill";
import type { Fields } from "../logic/fields";
import { minimumAnswer } from "../logic/minimumAnswer";
import { createCalcRegistry, type CalculatorEntry } from "../logic/registry";
import { defaultMethod, trailFor, trailRows } from "../logic/trailSets";
import { App } from "../App";
import { StepByStep } from "./StepByStep";

// Validates: Requirements 4.6, 4.14 (D32). One check runs on each screen.

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

afterEach(cleanup);

const REMOVED_TOKEN = /(?:^|[\s"'`])(?:fill|stroke|bg|text|border|outline)-(?:ok|motif|motif-warm|surface)(?=$|[\s"'`])/;
const STATE_OR_PRIMARY_ON_HEADING = /\btext-(?:primary|primary-text|live|fault|over|dead|dead-text|ok|motif)\b/;
const ART = /(?:cobweb|moon|bat|pumpkin)/i;

/** The look rules of requirement 4, run on whatever is on screen. */
function expectLook(root: HTMLElement = document.body): void {
  const html = root.innerHTML;
  expect(html).not.toMatch(/energized/i);
  expect(html).not.toMatch(REMOVED_TOKEN);
  for (const el of Array.from(root.querySelectorAll("svg"))) {
    const cls = el.getAttribute("class") ?? "";
    expect(cls).not.toMatch(/text-motif/);
    expect(el.getAttribute("data-testid") ?? "").not.toMatch(ART);
  }
  for (const h of Array.from(root.querySelectorAll("h1, h2, h3"))) {
    expect(h.getAttribute("class") ?? "", h.textContent ?? "").not.toMatch(STATE_OR_PRIMARY_ON_HEADING);
  }
  for (const h of Array.from(root.querySelectorAll("h1"))) {
    expect(h.getAttribute("class") ?? "").toContain("text-ink");
  }
}

const boxEntry = (ds: BoxFillDataSet): CalculatorEntry => ({ plugin: buildBoxFill(ds), dataSet: ds });
const conduitEntry: CalculatorEntry = { plugin: buildConduitFill(fictionalConduit), dataSet: fictionalConduit };

const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const radio = (name: RegExp) => screen.getByRole("radio", { name });

describe("the look rules hold on every screen", () => {
  it("Live calculator", () => {
    render(<App entries={[conduitEntry]} buildMode="test" />);
    fireEvent.click(screen.getByRole("button", { name: "Fixture preset" }));
    expectLook();
  });

  // Changed Dec 2026: step mode opens on the first Preset, so the empty Preset prompt no longer shows.
  // The first Stage screen takes its place in the look checks.
  it("the first Stage screen when step mode opens", () => {
    render(<App entries={[conduitEntry]} buildMode="test" />);
    fireEvent.click(radio(/Work it step by step/));
    expect(screen.queryByTestId("step-choose-preset")).toBeNull();
    expect(screen.getByTestId("step-by-step")).toBeTruthy();
    expectLook();
  });

  it("each Step stage and the end screen", () => {
    render(<App entries={[conduitEntry]} buildMode="test" />);
    fireEvent.click(radio(/Work it step by step/));
    fireEvent.click(radio(/Fixture preset/));
    const ds = fictionalConduit;
    const plugin = conduitEntry.plugin;
    const preset = ds.presets["fixture-preset"]!;
    const fields: Record<string, string | number> = { conduit: preset.conduit };
    for (const [k, n] of Object.entries(preset.conductors)) fields[`conductors.${k}`] = n;
    const result = plugin.calculate(fields as Fields);
    if (result.kind !== "ok") throw new Error("expected ok");

    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Find the rule");
    expectLook();
    for (const row of trailRows(trailFor(ds.trails, defaultMethod(ds.trails)))) click(row.answer);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Look up the value");
    expectLook();
    click("Fixture wire 1");
    click("Fixture tube 2");
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Do the math");
    expectLook();
    fireEvent.change(screen.getByLabelText("Fixture total area"), { target: { value: String(result.numbers.totalArea) } });
    click("Check");
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Pick the size");
    expectLook();
    click(minimumAnswer(result.candidates.conduit ?? [], "min")!.label);
    expect(screen.getByTestId("step-end-screen")).toBeTruthy();
    expectLook();
  });

  it("cannot-start message", () => {
    const registry = createCalcRegistry([conduitEntry]);
    render(
      <StepByStep
        registry={registry}
        calcId={fictionalConduit.calcId}
        presetId="broken"
        presetFields={{ conduit: "no-such-conduit" }}
        onBackToLive={() => {}}
      />,
    );
    expect(screen.getByTestId("step-cannot-start")).toBeTruthy();
    expectLook();
  });

  it("production empty message", () => {
    render(<App entries={[]} buildMode="production" />);
    expect(screen.getByTestId("empty-production")).toBeTruthy();
    expectLook();
  });

  it("waiting message", () => {
    const { rules: _rules, ...rest } = fictionalBoxFill;
    const empty: BoxFillDataSet = { ...rest, boxes: {}, conductorSizes: {}, presets: {} };
    render(<App entries={[boxEntry(empty)]} buildMode="test" />);
    expect(screen.getByTestId("waiting-message")).toBeTruthy();
    expectLook();
  });
});
