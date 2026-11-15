import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RadioChoice } from "./RadioChoice";

const OPTIONS = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Bravo", description: "second" },
  { value: "c", label: "Charlie" },
] as const;

function Harness({ initial = "a" }: { initial?: string }) {
  const [v, setV] = useState(initial);
  return (
    <RadioChoice label="Pick one" options={OPTIONS} value={v} onChange={setV} />
  );
}

function radios() {
  return screen.getAllByRole("radio");
}

describe("RadioChoice", () => {
  it("has exactly one selected radio in a labelled group", () => {
    render(<Harness initial="b" />);
    expect(screen.getByRole("radiogroup", { name: "Pick one" })).toBeTruthy();
    const checked = radios().filter(
      (r) => r.getAttribute("aria-checked") === "true",
    );
    expect(checked).toHaveLength(1);
    expect(checked[0]?.textContent).toContain("Bravo");
  });

  it("wraps with ArrowRight from the last and ArrowLeft from the first", () => {
    render(<Harness initial="c" />);
    fireEvent.keyDown(radios()[2]!, { key: "ArrowRight" });
    expect(radios()[0]!.getAttribute("aria-checked")).toBe("true");
    expect(document.activeElement).toBe(radios()[0]);
    fireEvent.keyDown(radios()[0]!, { key: "ArrowLeft" });
    expect(radios()[2]!.getAttribute("aria-checked")).toBe("true");
    expect(document.activeElement).toBe(radios()[2]);
  });

  it("moves with ArrowDown and ArrowUp", () => {
    render(<Harness />);
    fireEvent.keyDown(radios()[0]!, { key: "ArrowDown" });
    expect(radios()[1]!.getAttribute("aria-checked")).toBe("true");
    fireEvent.keyDown(radios()[1]!, { key: "ArrowUp" });
    expect(radios()[0]!.getAttribute("aria-checked")).toBe("true");
  });

  it("selects the focused choice with Space and Enter", () => {
    const onChange = vi.fn();
    render(
      <RadioChoice
        label="Pick one"
        options={OPTIONS}
        value="a"
        onChange={onChange}
      />,
    );
    fireEvent.keyDown(radios()[1]!, { key: " " });
    expect(onChange).toHaveBeenLastCalledWith("b");
    fireEvent.keyDown(radios()[2]!, { key: "Enter" });
    expect(onChange).toHaveBeenLastCalledWith("c");
  });

  it("shows a check mark only on the selected choice", () => {
    render(<Harness initial="b" />);
    const marks = screen.getAllByTestId("radio-check");
    expect(marks.map((m) => m.textContent)).toEqual(["", "\u2713", ""]);
  });

  it("keeps a roving tab stop on the selected choice", () => {
    render(<Harness initial="c" />);
    expect(radios().map((r) => r.getAttribute("tabindex"))).toEqual([
      "-1",
      "-1",
      "0",
    ]);
    fireEvent.click(radios()[1]!);
    expect(radios().map((r) => r.getAttribute("tabindex"))).toEqual([
      "-1",
      "0",
      "-1",
    ]);
  });

  it("falls back to the first choice as tab stop when no value matches", () => {
    render(<Harness initial="zzz" />);
    expect(radios()[0]!.getAttribute("tabindex")).toBe("0");
    expect(radios()[1]!.getAttribute("tabindex")).toBe("-1");
  });
});
