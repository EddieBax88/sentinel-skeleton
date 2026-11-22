import { act, cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setReducedMotion } from "../../test/support/fakeTicker";
import { walkToEnd } from "../../test/support/stepWalk";
import { shippedEntries } from "../App";
import { createCalcRegistry } from "../logic/registry";

// Validates: Requirements 10.1, 10.9, 12.13 (D14)

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  setReducedMotion(false);
});

const entries = shippedEntries();
const registry = createCalcRegistry(entries);
const rung = () => document.querySelector(".tr-rung") as HTMLElement;

describe.each(entries.map((e) => [e.dataSet.calcLabel, e.dataSet.calcId] as const))("the end screen rung for %s", (_label, calcId) => {
  it("is built from the End_Result: every contact Closed and the Light lit once the sweep ends", () => {
    setReducedMotion(true);
    walkToEnd(registry, calcId);
    expect(rung()).not.toBeNull();
    const states = Array.from(rung().querySelectorAll("li.tr-step")).map((li) => li.getAttribute("data-state"));
    expect(states.length).toBeGreaterThan(0);
    expect(states.every((s) => s === "closed")).toBe(true);
    expect(rung().getAttribute("data-lit")).toBe("true");
    expect(document.querySelector(".tr-light")?.getAttribute("data-lit")).toBe("true");
    expect(document.querySelector(".tr-light-word")).toBeNull();
  });

  it("sits after the heading and before the path list, in a full-width band", () => {
    walkToEnd(registry, calcId);
    const heading = screen.getByRole("heading", { level: 2 });
    const band = rung().closest('[data-band="rung"]') as HTMLElement;
    const path = screen.getByTestId("step-end-path");
    expect(heading.compareDocumentPosition(band) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(band.compareDocumentPosition(path) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByTestId("step-end-screen").contains(band)).toBe(true);
    expect(path.closest('[data-band="rung"]')).toBeNull();
  });

  it("plays the sweep to the lit end with the browser interval", () => {
    vi.useFakeTimers();
    walkToEnd(registry, calcId);
    expect(rung().getAttribute("data-complete")).toBe("false");
    for (let i = 0; i < 40 && rung().getAttribute("data-complete") !== "true"; i++) act(() => void vi.advanceTimersByTime(150));
    expect(rung().getAttribute("data-complete")).toBe("true");
    expect(rung().getAttribute("data-lit")).toBe("true");
  });

  it("keeps the path list, the answer, the citation, the hint, the link, and the button", () => {
    const back = vi.fn();
    const { ds } = walkToEnd(registry, calcId, back);
    expect(screen.getByTestId("step-end-path").querySelectorAll("li").length).toBeGreaterThan(0);
    expect(screen.getByTestId("step-end-answer").textContent?.length).toBeGreaterThan(0);
    expect(screen.getByTestId("step-end-citation").textContent).toContain(ds.citation);
    expect(screen.getByTestId("step-end-hint").textContent).toContain(ds.hint);
    expect(screen.getByTestId("sentinel-link").getAttribute("href")).toMatch(/^https:/);
    screen.getByRole("button", { name: "Back to the Live calculator" }).click();
    expect(back).toHaveBeenCalledTimes(1);
  });

  it("moves focus to the heading within 100 ms while the sweep is running", () => {
    vi.useFakeTimers();
    walkToEnd(registry, calcId);
    act(() => void vi.advanceTimersByTime(99));
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 2 }));
    expect(rung().getAttribute("data-complete")).toBe("false");
  });
});
