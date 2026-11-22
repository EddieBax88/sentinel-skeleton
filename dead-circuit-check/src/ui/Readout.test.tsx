import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Readout } from "./Readout";

// Validates: Requirements 3.5, 3.8, 3.9, 4.7 (D20)

afterEach(cleanup);

describe("Readout", () => {
  it("holds two spans, the reading and the state word, and reads as one line of text", () => {
    render(<Readout reading="29.25 cu in." stateWord="Within the limit" />);
    const box = screen.getByTestId("readout");
    expect(box.querySelectorAll("span")).toHaveLength(2);
    expect(box.textContent).toBe("29.25 cu in. Within the limit");
  });

  it("holds one span when there is no state word", () => {
    render(<Readout reading="--" />);
    const box = screen.getByTestId("readout");
    expect(box.querySelectorAll("span")).toHaveLength(1);
    expect(box.textContent).toBe("--");
  });

  it("holds no heading, no role, and no aria attribute", () => {
    const { container } = render(<Readout reading="15.2 A" stateWord="Both checks clear" />);
    expect(container.querySelector("h1, h2, h3, h4, h5, h6, [role]")).toBeNull();
    for (const el of Array.from(container.querySelectorAll("*"))) {
      expect(el.getAttributeNames().filter((n) => n.startsWith("aria-"))).toEqual([]);
    }
  });

  it("keeps the class contract of the compact height", () => {
    render(<Readout reading="15.2 A" stateWord="Both checks clear" />);
    const box = screen.getByTestId("readout");
    const [reading, word] = Array.from(box.querySelectorAll("span"));
    for (const c of ["flex", "flex-wrap", "py-2"]) expect(box.className.split(/\s+/)).toContain(c);
    expect(reading?.className).toContain("leading-7");
    expect(reading?.className).toContain("text-xl");
    expect(word?.className).toContain("leading-5");
    expect(word?.className).toContain("text-base");
  });

  it("sets the number in the number font and the word in the label font", () => {
    render(<Readout reading="15.2 A" stateWord="Both checks clear" />);
    const [reading, word] = Array.from(screen.getByTestId("readout").querySelectorAll("span"));
    expect(reading?.className).toContain("font-mono");
    expect(word?.className).toContain("font-label");
    expect(word?.className).toContain("uppercase");
  });
});
