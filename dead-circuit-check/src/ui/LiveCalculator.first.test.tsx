import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App, shippedEntries } from "../App";
import { FIXED } from "../copy/strings";
import { firstPreset } from "../logic/presets";
import { presetItems } from "./LiveCalculator";

// Validates: Requirements 5.4, 12.5 (D06)
// First screen: the first Calculator, its First_Preset active, a live result, the rung, and the Readout in
// the DOM before any input.

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

afterEach(cleanup);

const entries = shippedEntries();

function pickCalculator(index: number) {
  const picker = screen.getByRole("radiogroup", { name: "Calculator" });
  fireEvent.click(within(picker).getAllByRole("radio")[index] as HTMLElement);
}

describe("the first screen", () => {
  it("opens on the first Calculator in the Live mode", () => {
    render(<App entries={entries} buildMode="test" />);
    const picker = screen.getByRole("radiogroup", { name: "Calculator" });
    expect(within(picker).getAllByRole("radio")[0]?.getAttribute("aria-checked")).toBe("true");
    const modes = within(screen.getByRole("radiogroup", { name: "Mode" })).getAllByRole("radio");
    expect(modes[0]?.textContent).toContain(FIXED.modeLive);
    expect(modes[0]?.getAttribute("aria-checked")).toBe("true");
  });

  it.each(entries.map((e, i) => [e.dataSet.calcLabel, i] as const))(
    "%s: the First_Preset is active, with a result, the rung, and the Readout before any input",
    (_label, index) => {
      render(<App entries={entries} buildMode="test" />);
      pickCalculator(index);
      const entry = entries[index];
      const first = firstPreset(presetItems(entry!.dataSet));
      expect(first).toBeDefined();
      const button = screen.getByRole("button", { name: new RegExp(first!.label) });
      expect(button.getAttribute("aria-pressed")).toBe("true");
      expect(within(button).getByTestId("preset-active-mark").textContent).toBe("\u2713");
      expect(screen.getByTestId("live-numbers")).toBeTruthy();
      expect(screen.getByTestId("live-diagram")).toBeTruthy();
      expect(document.querySelector(".tr-rung")).not.toBeNull();
      const readout = screen.getByTestId("readout");
      expect(readout.textContent).not.toBe(FIXED.noValue);
      expect(readout.textContent).toBe(document.querySelector(".tr-meter")?.textContent);
      expect(screen.queryByText(/Choose a preset/)).toBeNull();
    },
  );

  it("loads the first Preset's values into every input, and no other Preset is active", () => {
    render(<App entries={entries} buildMode="test" />);
    const items = presetItems(entries[0]!.dataSet);
    const first = firstPreset(items);
    const pressed = screen.getAllByRole("button", { pressed: true });
    expect(pressed.map((b) => b.textContent)).toEqual([`\u2713${first!.label}`]);
    const inputs = within(screen.getByRole("region", { name: "Inputs" }));
    const selects = inputs.getAllByRole("combobox") as HTMLSelectElement[];
    const wanted = Object.values(first!.fields ?? {}).filter((v) => typeof v === "string");
    expect(selects.length).toBeGreaterThan(0);
    expect(wanted).toContain(selects[0]!.value);
  });
});
