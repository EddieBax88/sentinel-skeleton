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
    // Each choice carries a short subtitle (added Dec 2026), and its accessible name is the mode name alone.
    expect(radios().map((r) => r.getAttribute("aria-label"))).toEqual(["Live calculator", "Work it step by step"]);
    expect(radios().map((r) => r.textContent?.replace("\u2713", "").trim())).toEqual([
      "Live calculatorInstant code check",
      "Work it step by stepGuided math practice",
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
    // Requirement change of Dec 2026: the approved subtitle "Guided math practice" is the only place
    // the word appears. Timed never shows.
    expect(container.textContent).not.toMatch(/timed/i);
    expect(container.textContent?.replace("Guided math practice", "")).not.toMatch(/guided/i);
  });
});
