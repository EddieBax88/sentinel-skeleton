import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ModeControl, type CalcMode } from "./ModeControl";

function Harness({ initial = "live" }: { initial?: CalcMode }) {
  const [v, setV] = useState<CalcMode>(initial);
  return <ModeControl value={v} onChange={setV} />;
}

const radios = () => screen.getAllByRole("radio");

describe("ModeControl", () => {
  it("lists Live calculator first and Work it step by step second", () => {
    render(<Harness />);
    expect(radios().map((r) => r.textContent?.replace("\u2713", "").trim())).toEqual([
      "Live calculator",
      "Work it step by step",
    ]);
  });

  it("selects Live calculator by default", () => {
    render(<Harness />);
    expect(radios()[0]!.getAttribute("aria-checked")).toBe("true");
  });

  it("wraps with arrow keys in both directions", () => {
    render(<Harness initial="step" />);
    fireEvent.keyDown(radios()[1]!, { key: "ArrowRight" });
    expect(radios()[0]!.getAttribute("aria-checked")).toBe("true");
    fireEvent.keyDown(radios()[0]!, { key: "ArrowLeft" });
    expect(radios()[1]!.getAttribute("aria-checked")).toBe("true");
  });

  it("never shows Guided or Timed", () => {
    const { container } = render(<Harness />);
    expect(container.textContent).not.toMatch(/guided|timed/i);
  });
});
