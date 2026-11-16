// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import type { DiagramVM, PartVM } from "../../logic/diagramModel";
import { MotorDiagram } from "./MotorDiagram";

afterEach(cleanup);

const motor: PartVM = { id: "motor", label: "Motor", state: "idle", stateText: "", marker: "none" };

function part(id: string, label: string, state: "over" | "within"): PartVM {
  return {
    id,
    label,
    state,
    stateText: state === "over" ? "Over the limit" : "Within the limit",
    marker: state === "over" ? "hatch" : "check",
  };
}

function vm(conductors: "over" | "within", breaker: "over" | "within"): DiagramVM {
  return {
    kind: "motor",
    parts: [motor, part("conductors", "Conductors", conductors), part("breaker", "Breaker", breaker)],
    title: "Motor branch circuit",
    description: "Motor: sets the table current. Conductors and breaker are sized from table current.",
  };
}

describe("MotorDiagram", () => {
  it("turns only the conductors block red when only it is over", () => {
    render(<MotorDiagram vm={vm("over", "within")} />);
    expect(screen.getByTestId("conductors-block").getAttribute("data-state")).toBe("over");
    expect(screen.getByTestId("breaker-block").getAttribute("data-state")).toBe("within");
    expect(screen.getByTestId("conductors-block-icon-over")).toBeTruthy();
    expect(screen.queryByTestId("breaker-block-icon-over")).toBeNull();
    expect(screen.getByTestId("breaker-block-icon-within")).toBeTruthy();
  });

  it("turns only the breaker block red when only it is over", () => {
    render(<MotorDiagram vm={vm("within", "over")} />);
    expect(screen.getByTestId("conductors-block").getAttribute("data-state")).toBe("within");
    expect(screen.getByTestId("breaker-block").getAttribute("data-state")).toBe("over");
    expect(screen.queryByTestId("conductors-block-icon-over")).toBeNull();
    expect(screen.getByTestId("breaker-block-icon-over")).toBeTruthy();
  });

  it("gives each block its own words", () => {
    const { container } = render(<MotorDiagram vm={vm("over", "within")} />);
    const conductorsText = screen.getByTestId("conductors-block").textContent ?? "";
    const breakerText = screen.getByTestId("breaker-block").textContent ?? "";
    expect(conductorsText).toContain("Too small");
    expect(breakerText).toContain("Within the maximum");
    expect(screen.getByTestId("motor-block").textContent).toContain("Sets table current");
    expect(container.querySelectorAll('[data-state="over"]').length).toBe(1);
  });

  it("states table current as the sizing basis and never shows a nameplate value", () => {
    const { container } = render(<MotorDiagram vm={vm("over", "over")} />);
    expect(screen.getByTestId("conductors-block-sized-from").textContent).toBe("Sized from table current");
    expect(screen.getByTestId("breaker-block-sized-from").textContent).toBe("Sized from table current");
    const desc = container.querySelector("desc")?.textContent ?? "";
    expect(desc).toContain("Motor: sets the table current.");
    expect(container.textContent?.toLowerCase()).not.toContain("nameplate");
    expect(container.querySelector("svg")?.getAttribute("role")).toBe("img");
  });
});
