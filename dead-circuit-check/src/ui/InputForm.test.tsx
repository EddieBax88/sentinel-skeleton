import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { CalcInput } from "@sentinel/skeleton-core";
import { InputForm } from "./InputForm";

const INPUTS = [
  { name: "count", type: "number" },
  { name: "size", type: "select", options: ["a", "b"] },
] as unknown as readonly CalcInput[];

const META = {
  count: { label: "Conductor count", unit: "wires" },
  size: { label: "Size", unit: "", optional: true },
} as never;

describe("InputForm", () => {
  it("gives each control a visible label and unit text", () => {
    render(<InputForm inputs={INPUTS} meta={META} fields={{ count: 3, size: "a" }} onChange={() => {}} />);
    const input = screen.getByLabelText("Conductor count") as HTMLInputElement;
    expect(input.value).toBe("3");
    expect(screen.getByText("wires")).toBeTruthy();
    expect(input.getAttribute("aria-describedby")).toBe(screen.getByText("wires").id);
    expect(screen.getByLabelText(/Size/).tagName).toBe("SELECT");
  });

  it("ties the error message to its control with aria-describedby", () => {
    render(
      <InputForm
        inputs={INPUTS}
        meta={META}
        fields={{ count: -1, size: "a" }}
        error={{ field: "count", message: "Enter zero or more." }}
        onChange={() => {}}
      />,
    );
    const input = screen.getByLabelText("Conductor count");
    const msg = screen.getByText(/Enter zero or more\./);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect((input.getAttribute("aria-describedby") ?? "").split(" ")).toContain(msg.id);
    expect(screen.getByLabelText(/Size/).getAttribute("aria-invalid")).toBeNull();
  });

  it("reports changes by input name", () => {
    const onChange = vi.fn();
    render(<InputForm inputs={INPUTS} meta={META} fields={{ count: 3, size: "a" }} onChange={onChange} />);
    fireEvent.change(screen.getByLabelText("Conductor count"), { target: { value: "5" } });
    expect(onChange).toHaveBeenCalledWith("count", "5");
    fireEvent.change(screen.getByLabelText(/Size/), { target: { value: "b" } });
    expect(onChange).toHaveBeenCalledWith("size", "b");
  });
});
