import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App, shippedEntries } from "../App";
import { announcement, type PartState } from "../logic/announce";
import { firstPreset } from "../logic/presets";
import { ruleForPart } from "../logic/statusWords";
import { presetItems } from "./LiveCalculator";
import { ThemeProvider } from "./ThemeProvider";

// Validates: Requirements 7.7, 12.8 (D26)
// The existing announcement texts are unchanged, and a change in the rung (a Method change, a Preset
// activation) posts no announcement of its own.

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

beforeEach(() => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  });
});
afterEach(cleanup);

const entries = shippedEntries();
const region = () => screen.getByRole("status");

function partStates(index: number, fields: Record<string, string | number>): PartState[] {
  const entry = entries[index]!;
  const result = entry.plugin.calculate(fields);
  if (result.kind !== "ok") return [];
  const kind = "boxes" in entry.dataSet ? "box" : "conduits" in entry.dataSet ? "conduit" : "motor";
  return result.parts
    .filter((p) => p.status !== null)
    .map((p) => ({ key: p.id, label: p.label, state: p.status as "within" | "over", rule: ruleForPart(kind, p.id) }));
}

describe("announcements and the rung", () => {
  it("announces nothing when the First_Preset loads", () => {
    render(
      <ThemeProvider>
        <App entries={entries} buildMode="test" />
      </ThemeProvider>,
    );
    expect(region().textContent).toBe("");
  });

  it("a Method change posts no announcement", () => {
    render(
      <ThemeProvider>
        <App entries={entries} buildMode="test" />
      </ThemeProvider>,
    );
    const seen: string[] = [];
    const observer = new MutationObserver(() => seen.push(region().textContent ?? ""));
    observer.observe(region(), { childList: true, characterData: true, subtree: true });
    const method = within(screen.getByRole("radiogroup", { name: "Method" }));
    const radios = method.getAllByRole("radio");
    expect(radios.length).toBeGreaterThan(1);
    const before = document.querySelector(".tr-rung")?.getAttribute("data-steps");
    fireEvent.click(radios[1] as HTMLElement);
    fireEvent.click(radios[0] as HTMLElement);
    observer.takeRecords();
    observer.disconnect();
    expect(seen).toEqual([]);
    expect(region().textContent).toBe("");
    expect(document.querySelector(".tr-rung")?.getAttribute("data-steps")).toBe(before);
  });

  it("a Preset activation posts only the existing state-change announcement", () => {
    render(
      <ThemeProvider>
        <App entries={entries} buildMode="test" />
      </ThemeProvider>,
    );
    const items = presetItems(entries[0]!.dataSet);
    const first = firstPreset(items)!;
    const live = items.find((i) => i.liveOnly && i.fields)!;
    fireEvent.click(screen.getByRole("button", { name: new RegExp(live.label) }));
    const expected = announcement(partStates(0, first.fields as Record<string, string | number>), partStates(0, live.fields as Record<string, string | number>));
    expect(expected).not.toBeNull();
    expect(region().textContent).toBe(expected);
    // The words are the existing ones: a Calculator part, "now", and a limit word. No rung word.
    expect(region().textContent).toMatch(/is now (?:over|within) the limit\.$/);
    expect(region().textContent).not.toMatch(/Open|Closed|No power|Result|circuit|contact/i);
  });

  it("a Preset activation that keeps every state posts nothing", () => {
    render(
      <ThemeProvider>
        <App entries={entries} buildMode="test" />
      </ThemeProvider>,
    );
    const items = presetItems(entries[0]!.dataSet);
    const first = firstPreset(items)!;
    fireEvent.click(screen.getByRole("button", { name: new RegExp(first.label) }));
    expect(region().textContent).toBe("");
  });
});
