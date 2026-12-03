import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App, shippedEntries } from "../App";
import { ThemeProvider } from "./ThemeProvider";

// DU-D8. Validates: Requirements 3.12, 4.9
// The control rows above the band keep their labels, names, 44 pixel targets, and 8 pixel gaps;
// the two Trail_Panel gaps are gap-2.

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

afterEach(cleanup);

const tokens = (el: Element) => (el.getAttribute("class") ?? "").split(/\s+/);

describe("DU-D8: the control rows above the band", () => {
  it("keep every label, name, target, and gap", () => {
    render(
      <ThemeProvider>
        <App entries={shippedEntries()} buildMode="test" />
      </ThemeProvider>,
    );
    // The theme control is one button since Dec 2026 (it has its own target check below).
    const themeButton = document.querySelector("button[data-theme-cycler]") as HTMLElement;
    expect(tokens(themeButton)).toEqual(expect.arrayContaining(["min-h-[44px]", "min-w-[44px]"]));
    for (const name of ["Mode", "Calculator", "Method"]) {
      const group = screen.getByRole("radiogroup", { name });
      const radios = within(group).getAllByRole("radio");
      expect(radios.length, name).toBeGreaterThan(0);
      for (const r of radios) {
        expect(tokens(r), name).toEqual(expect.arrayContaining(["min-h-[44px]", "min-w-[44px]"]));
        expect((r.getAttribute("aria-label") ?? r.textContent ?? "").trim().length, name).toBeGreaterThan(0);
      }
      expect(tokens(group).some((t) => /^gap-[2-9]$/.test(t)), name).toBe(true);
      // The group's visible label is the element that names it.
      const labelId = group.getAttribute("aria-labelledby");
      if (labelId) expect(document.getElementById(labelId)?.textContent, name).toBe(name);
    }
    const presets = screen.getByRole("group", { name: "Presets" });
    for (const b of within(presets).getAllByRole("button")) expect(tokens(b)).toEqual(expect.arrayContaining(["min-h-[44px]", "min-w-[44px]"]));
    expect(tokens(presets)).toContain("gap-2");
    const panel = document.querySelector("[data-trail-panel]")!;
    expect(tokens(panel)).toContain("gap-2");
    expect(tokens(panel)).not.toContain("gap-3");
    const head = panel.firstElementChild!;
    expect(tokens(head)).toContain("gap-2");
    expect(tokens(head)).not.toContain("gap-3");
  });
});
