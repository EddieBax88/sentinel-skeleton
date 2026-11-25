import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App, shippedEntries } from "../App";
import { ThemeProvider } from "./ThemeProvider";

// DU-D7. Validates: Requirements 3.8, 3.9, 3.10, 3.11, 9.9
// On the Live screen: one polite live region, no focus stop added, nothing read twice.

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

afterEach(cleanup);

const FOCUSABLE = "a[href], button, input, select, textarea, [tabindex]:not([tabindex='-1'])";

describe("DU-D7: access on the Live screen", () => {
  it("adds no focus stop and no live region, and hides the book", () => {
    render(
      <ThemeProvider>
        <App entries={shippedEntries()} buildMode="test" />
      </ThemeProvider>,
    );
    const slot = document.querySelector(".book-map-slot")!;
    const strip = slot.querySelector(".bm-strip")!;
    const all = [...document.querySelectorAll<HTMLElement>(FOCUSABLE)];
    expect(all.filter((el) => strip.contains(el))).toEqual([]);
    const parent = slot.parentElement!;
    const next = slot.nextSibling;
    parent.removeChild(slot);
    const without = [...document.querySelectorAll<HTMLElement>(FOCUSABLE)];
    parent.insertBefore(slot, next);
    expect(all).toEqual(without);
    expect(document.querySelectorAll("[aria-live]")).toHaveLength(1);
    expect(document.querySelector("[aria-live]")!.getAttribute("aria-live")).toBe("polite");
    expect(strip.querySelector(".bm-book")!.getAttribute("aria-hidden")).toBe("true");
    expect(strip.querySelectorAll("h1, h2, h3, h4, h5, h6")).toHaveLength(0);
    expect(document.querySelectorAll("h1")).toHaveLength(1);
  });

  it("reads each contact once, in the rung list, and the Strip reads only its head row", () => {
    render(<App entries={shippedEntries()} buildMode="test" />);
    const strip = document.querySelector(".bm-strip")!;
    for (const li of document.querySelectorAll("ol[data-rung] > li.tr-step")) {
      const label = li.firstElementChild!.textContent!;
      expect([...document.querySelectorAll("ol")].filter((ol) => ol.textContent!.includes(label))).toHaveLength(1);
    }
    const readable = [...strip.childNodes].filter((n) => !(n instanceof HTMLElement && n.getAttribute("aria-hidden") === "true"));
    expect(readable.map((n) => n.textContent).join("")).toBe(strip.querySelector(".bm-head")!.textContent);
  });
});
