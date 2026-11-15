import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Fields } from "../logic/fields";
import { PresetButtons } from "./PresetButtons";
import type { PresetItem } from "./PresetButtons";

const PRESETS: PresetItem[] = [
  { id: "one", label: "First preset", fields: { count: 3 } },
  { id: "two", label: "Second preset", fields: { count: 7 } },
  { id: "dangling", label: "Dangling preset", fields: null },
];

function Harness() {
  const [fields, setFields] = useState<Fields>({ count: 0 });
  return (
    <>
      <PresetButtons presets={PRESETS} current={fields} onApply={(f) => setFields(f)} />
      <button type="button" onClick={() => setFields({ count: 99 })}>
        edit
      </button>
    </>
  );
}

describe("PresetButtons", () => {
  it("renders no button for a Preset with a dangling key", () => {
    render(<Harness />);
    expect(screen.getByRole("button", { name: /First preset/ })).toBeTruthy();
    expect(screen.queryByText("Dangling preset")).toBeNull();
    expect(screen.getAllByRole("button", { name: /preset/ })).toHaveLength(2);
  });

  it("shows the active mark after applying and clears it when a value changes", () => {
    render(<Harness />);
    const first = screen.getByRole("button", { name: /First preset/ });
    expect(first.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(first);
    expect(first.getAttribute("aria-pressed")).toBe("true");
    expect(first.textContent).toContain("\u2713");
    fireEvent.click(screen.getByRole("button", { name: "edit" }));
    expect(first.getAttribute("aria-pressed")).toBe("false");
    expect(first.textContent).not.toContain("\u2713");
  });

  it("marks only the most recently applied Preset", () => {
    render(<Harness />);
    const first = screen.getByRole("button", { name: /First preset/ });
    const second = screen.getByRole("button", { name: /Second preset/ });
    fireEvent.click(first);
    fireEvent.click(second);
    expect(first.getAttribute("aria-pressed")).toBe("false");
    expect(second.getAttribute("aria-pressed")).toBe("true");
  });
});
