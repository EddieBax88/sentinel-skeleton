import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fictionalBoxFill } from "../../test/fixtures/fictionalBoxFill";
import { App, shippedEntries } from "../App";
import { PROSE } from "../copy/strings";
import type { BoxFillDataSet } from "../data/types";
import { buildBoxFill } from "../logic/calc/boxFill";
import type { CalculatorEntry } from "../logic/filterCalculators";
import { firstPreset, stepPresets } from "../logic/presets";
import { presetItems } from "./LiveCalculator";

// Validates: Requirements 5.4, 5.5, 5.6, 5.9, 12.10 (D12)

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

afterEach(cleanup);

const entries = shippedEntries();
const picker = () => within(screen.getByRole("radiogroup", { name: "Calculator" }));
const pickCalculator = (index: number) => fireEvent.click(picker().getAllByRole("radio")[index] as HTMLElement);
const activeLabels = () => screen.getAllByRole("button", { pressed: true }).map((b) => b.textContent?.replace("\u2713", ""));

describe("the First_Preset default", () => {
  it("loads each time a Calculator is shown: first load, a switch, and a switch back after an edit", () => {
    render(<App entries={entries} buildMode="test" />);
    const labelOf = (i: number) => firstPreset(presetItems(entries[i]!.dataSet))!.label;
    expect(activeLabels()).toEqual([labelOf(0)]);
    pickCalculator(1);
    expect(activeLabels()).toEqual([labelOf(1)]);
    // Edit an input, so the active mark clears, then leave and come back.
    const input = document.querySelector("input[type=number], select") as HTMLElement;
    fireEvent.change(input, { target: { value: (input as HTMLInputElement).value === "1" ? "2" : "1" } });
    pickCalculator(2);
    expect(activeLabels()).toEqual([labelOf(2)]);
    pickCalculator(1);
    expect(activeLabels()).toEqual([labelOf(1)]);
  });

  it("shows the active mark, and clears it as soon as an input is edited", () => {
    render(<App entries={entries} buildMode="test" />);
    expect(screen.getAllByRole("button", { pressed: true }).length).toBeGreaterThan(0);
    const select = screen.getByLabelText(/^Clamps/) as HTMLSelectElement;
    const other = Array.from(select.options).find((o) => o.value !== select.value && o.value !== "");
    expect(other).toBeDefined();
    fireEvent.change(select, { target: { value: other!.value } });
    expect(screen.queryAllByRole("button", { pressed: true })).toEqual([]);
    for (const mark of screen.getAllByTestId("preset-active-mark")) expect(mark.textContent).toBe("");
  });

  it("activating another Preset marks it and unmarks the first", () => {
    render(<App entries={entries} buildMode="test" />);
    const items = presetItems(entries[0]!.dataSet);
    const second = items.find((i) => i.id !== firstPreset(items)!.id && i.fields)!;
    fireEvent.click(screen.getByRole("button", { name: new RegExp(second.label) }));
    expect(activeLabels()).toEqual([second.label]);
  });
});

describe("the choose-a-Preset line", () => {
  it("is hidden while a Preset is active", () => {
    render(<App entries={entries} buildMode="test" />);
    expect(screen.queryByText(PROSE.choosePreset)).toBeNull();
  });

  it("shows for a Data_Set with no Preset, and goes once an input is edited", () => {
    const none: BoxFillDataSet = { ...fictionalBoxFill, presets: {} };
    const entry: CalculatorEntry = { plugin: buildBoxFill(none), dataSet: none };
    render(<App entries={[entry]} buildMode="test" />);
    expect(screen.getByText(PROSE.choosePreset)).toBeTruthy();
    expect(screen.queryAllByRole("button", { pressed: true })).toEqual([]);
    fireEvent.change(screen.getByLabelText(/^Clamps/), { target: { value: "none" } });
    expect(screen.queryByText(PROSE.choosePreset)).toBeNull();
  });
});

describe("Step_By_Step Presets", () => {
  it("offers no Live-only Preset, and keeps its own choice", () => {
    render(<App entries={entries} buildMode="test" />);
    fireEvent.click(screen.getByRole("radio", { name: /Work it step by step/ }));
    const group = screen.getByRole("radiogroup", { name: "Preset" });
    const offered = within(group).getAllByRole("radio").map((r) => r.textContent?.replace("\u2713", "").trim());
    const items = presetItems(entries[0]!.dataSet);
    expect(offered).toEqual(stepPresets(items).map((i) => i.label));
    for (const live of items.filter((i) => i.liveOnly)) expect(offered).not.toContain(live.label);
    // Its own choice (changed Dec 2026): the first Preset is chosen by default, and no empty prompt shows.
    const checkedNow = within(group).getAllByRole("radio").filter((r) => r.getAttribute("aria-checked") === "true");
    expect(checkedNow).toHaveLength(1);
    expect(checkedNow[0]!.textContent?.replace("\u2713", "").trim()).toBe(offered[0]);
    expect(screen.queryByTestId("step-choose-preset")).toBeNull();
  });
});
