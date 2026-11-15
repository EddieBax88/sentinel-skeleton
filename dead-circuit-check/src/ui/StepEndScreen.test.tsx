import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SENTINEL_URL } from "../copy/strings";
import { StepEndScreen } from "./StepEndScreen";

const BASE = {
  accepted: {
    findRule: ["Box fill", "Volume"],
    lookUp: ["Table row"],
  },
  why: { findRule: "Start where the box rules live." },
  answer: "The box is within its limit.",
  citation: "Citation text here",
  hint: "Hint text here",
};

describe("StepEndScreen", () => {
  it("shows the path, only the Why_Sentences that exist, answer, citation, and hint", () => {
    render(<StepEndScreen {...BASE} onBackToLive={() => {}} />);
    const rows = screen.getAllByTestId("step-end-row");
    expect(rows).toHaveLength(2);
    expect(screen.getAllByTestId("step-end-picks")[0].textContent).toBe("Box fill > Volume");
    const whys = screen.getAllByTestId("step-end-why");
    expect(whys).toHaveLength(1);
    expect(whys[0].textContent).toBe("Start where the box rules live.");
    expect(screen.getByTestId("step-end-answer").textContent).toBe(BASE.answer);
    expect(screen.getByTestId("step-end-citation").textContent).toContain(BASE.citation);
    expect(screen.getByTestId("step-end-hint").textContent).toContain(BASE.hint);
  });

  it("links to Sentinel Learning", () => {
    render(<StepEndScreen {...BASE} onBackToLive={() => {}} />);
    const link = screen.getByTestId("sentinel-link");
    expect(link.getAttribute("href")).toBe(SENTINEL_URL);
  });

  it("button returns to the Live calculator", () => {
    const onBack = vi.fn();
    render(<StepEndScreen {...BASE} onBackToLive={onBack} />);
    fireEvent.click(screen.getByRole("button", { name: "Back to the Live calculator" }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
