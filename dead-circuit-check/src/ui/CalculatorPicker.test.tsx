import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { FilteredEntry } from "../logic/filterCalculators";
import { CalculatorPicker } from "./CalculatorPicker";

function fe(id: string, label: string, draft: boolean): FilteredEntry {
  return {
    entry: { plugin: { id, label }, dataSet: {} },
    draft,
  } as unknown as FilteredEntry;
}

const ENTRIES = [
  fe("box", "Box fill", false),
  fe("conduit", "Conduit fill", true),
  fe("motor", "Motor branch circuit", false),
];

const labels = () =>
  screen.getAllByRole("radio").map((r) => r.textContent?.replace("\u2713", "").trim());

describe("CalculatorPicker", () => {
  it("lists Calculators in the order given", () => {
    render(<CalculatorPicker entries={ENTRIES} value="box" onChange={() => {}} buildMode="production" />);
    expect(labels()).toEqual(["Box fill", "Conduit fill", "Motor branch circuit"]);
  });

  it("hides the Draft badge in production", () => {
    const { container } = render(
      <CalculatorPicker entries={ENTRIES} value="box" onChange={() => {}} buildMode="production" />,
    );
    expect(container.textContent).not.toContain("Draft");
  });

  it.each(["development", "test"] as const)("shows the Draft badge only on drafts in %s", (mode) => {
    render(<CalculatorPicker entries={ENTRIES} value="box" onChange={() => {}} buildMode={mode} />);
    expect(labels()).toEqual(["Box fill", "Conduit fill (Draft)", "Motor branch circuit"]);
  });

  it("reports the chosen id", () => {
    const onChange = vi.fn();
    render(<CalculatorPicker entries={ENTRIES} value="box" onChange={onChange} buildMode="production" />);
    fireEvent.click(screen.getAllByRole("radio")[2]!);
    expect(onChange).toHaveBeenCalledWith("motor");
  });
});
