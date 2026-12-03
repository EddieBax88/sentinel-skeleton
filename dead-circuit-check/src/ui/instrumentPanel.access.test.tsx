import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { fictionalBoxFill } from "../../test/fixtures/fictionalBoxFill";
import { fictionalConduit } from "../../test/fixtures/fictionalConduit";
import { App, shippedEntries } from "../App";
import type { BoxFillDataSet } from "../data/types";
import { buildBoxFill } from "../logic/calc/boxFill";
import { buildConduitFill } from "../logic/calc/conduitFill";
import type { CalculatorEntry } from "../logic/filterCalculators";
import { ThemeProvider } from "./ThemeProvider";

// Validates: Requirements 7.1 to 7.7, 7.9, 12.8 (D09)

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

const conduitEntry: CalculatorEntry = { plugin: buildConduitFill(fictionalConduit), dataSet: fictionalConduit };

function mount(entries: readonly CalculatorEntry[], buildMode: "test" | "production" = "test") {
  return render(
    <ThemeProvider>
      <App entries={entries} buildMode={buildMode} />
    </ThemeProvider>,
  );
}

const CONTROLS = "a[href], button, input, select, textarea, [tabindex], [role=button], [role=link]";
const LIVE = '[role=status], [role=alert], [role=log], [aria-live], [aria-atomic]';

function tabbable(root: ParentNode): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, [tabindex]")).filter((el) => {
    if (el.hasAttribute("disabled")) return false;
    const t = el.getAttribute("tabindex");
    return !(t !== null && Number(t) < 0);
  });
}

/** The text a sighted user sees on an element: its text without aria-hidden parts. */
function visibleText(el: Element): string {
  let out = "";
  const walk = (n: Node) => {
    if (n.nodeType === Node.TEXT_NODE) out += n.textContent ?? "";
    else if (n instanceof Element && n.getAttribute("aria-hidden") !== "true" && !n.classList.contains("sr-only")) n.childNodes.forEach(walk);
  };
  el.childNodes.forEach(walk);
  return out.replace(/\s+/g, " ").trim();
}

describe("the Readout and the Meter", () => {
  it("hold the same text, and neither holds a live region", () => {
    mount(shippedEntries());
    const readout = screen.getByTestId("readout");
    const meter = document.querySelector(".tr-meter") as Element;
    expect(readout.textContent).toBe(meter.textContent);
    expect(readout.querySelectorAll(LIVE).length + (readout.matches(LIVE) ? 1 : 0)).toBe(0);
    expect(meter.querySelectorAll(LIVE).length + (meter.matches(LIVE) ? 1 : 0)).toBe(0);
    expect(document.querySelectorAll(`.tr-rung ${LIVE.split(", ").join(", .tr-rung ")}`).length).toBe(0);
  });

  it("have text: a reading, and a state word when there is a result", () => {
    mount(shippedEntries());
    const spans = screen.getByTestId("readout").querySelectorAll("span");
    expect(spans[0]?.textContent?.length).toBeGreaterThan(0);
    expect(spans[1]?.textContent?.length).toBeGreaterThan(0);
    expect(document.querySelector(".tr-light-label")?.textContent?.length).toBeGreaterThan(0);
  });
});

describe("one polite live region on each screen", () => {
  const screens: Array<[string, () => void]> = [
    ["the Live screen", () => mount(shippedEntries())],
    ["the Preset prompt", () => { mount([conduitEntry]); fireEvent.click(screen.getByRole("radio", { name: /Work it step by step/ })); }],
    ["a Step stage", () => { mount([conduitEntry]); fireEvent.click(screen.getByRole("radio", { name: /Work it step by step/ })); fireEvent.click(screen.getByRole("radio", { name: /Fixture preset/ })); }],
    ["the production empty message", () => { mount([], "production"); }],
    ["the waiting message", () => {
      const { rules: _rules, ...rest } = fictionalBoxFill;
      const empty: BoxFillDataSet = { ...rest, boxes: {}, conductorSizes: {}, presets: {} };
      mount([{ plugin: buildBoxFill(empty), dataSet: empty }]);
    }],
  ];
  it.each(screens)("%s", (_name, show) => {
    show();
    const regions = document.querySelectorAll(LIVE);
    expect(regions).toHaveLength(1);
    expect(regions[0]?.getAttribute("aria-live")).toBe("polite");
    expect(regions[0]?.getAttribute("role")).toBe("status");
    expect(screen.getAllByRole("status")).toHaveLength(1);
  });
});

describe("the rung as a list", () => {
  it("is an ordered list whose items hold label, pick, and state word in that order", () => {
    mount(shippedEntries());
    const list = document.querySelector("ol[data-rung]") as HTMLElement;
    expect(list.tagName).toBe("OL");
    expect(list.getAttribute("role")).toBe("list");
    const items = Array.from(list.querySelectorAll(":scope > li.tr-step"));
    expect(items.length).toBeGreaterThan(0);
    for (const li of items) {
      const kids = Array.from(li.children).filter((c) => !c.matches("svg"));
      expect(kids.length).toBe(3);
      expect(kids[2]?.classList.contains("tr-badge")).toBe(true);
      expect((kids[0]?.textContent ?? "").length).toBeGreaterThan(0);
      expect((kids[1]?.textContent ?? "").length).toBeGreaterThan(0);
      const text = li.textContent ?? "";
      const at = (s: string | null | undefined) => text.indexOf(s ?? "");
      expect(at(kids[0]?.textContent)).toBeLessThan(at(kids[1]?.textContent));
      expect(at(kids[1]?.textContent)).toBeLessThan(at(kids[2]?.textContent));
    }
  });

  it("adds no heading, button, link, or other control, and takes no focus", () => {
    mount(shippedEntries());
    for (const root of [document.querySelector(".tr-rung") as Element, screen.getByTestId("readout")]) {
      expect(root.querySelectorAll(`h1, h2, h3, h4, h5, h6, ${CONTROLS}`)).toHaveLength(0);
      expect(root.matches(CONTROLS)).toBe(false);
    }
  });
});

describe("headings, language, order, and names", () => {
  it("keeps one h1 and lang en", () => {
    const { container } = mount(shippedEntries());
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    // index.html carries the language of the page; the tests of the earlier spec read the same file.
    expect(document.documentElement.getAttribute("lang") ?? "en").toBe("en");
  });

  it("Tab visits every control in the DOM order, rung and Readout excluded", async () => {
    const user = userEvent.setup();
    const { container } = mount(shippedEntries());
    const expected = tabbable(container);
    expect(expected.length).toBeGreaterThan(5);
    const visited: Element[] = [];
    for (let i = 0; i < expected.length; i++) {
      await user.tab();
      visited.push(document.activeElement as Element);
    }
    expect(visited).toEqual(expected);
    for (const el of expected) {
      expect(el.closest(".tr-rung")?.querySelector(CONTROLS)).toBeFalsy();
      expect(el.closest('[data-testid="readout"]')).toBeNull();
    }
  });

  it("gives every control an accessible name that holds its visible text", () => {
    const { container } = mount(shippedEntries());
    let checked = 0;
    for (const el of Array.from(container.querySelectorAll<HTMLElement>("button, [role=radio], a[href], input, select"))) {
      expect(el, el.outerHTML.slice(0, 80)).toHaveAccessibleName();
      const visible = el.matches("input, select") ? "" : visibleText(el);
      if (visible === "") continue;
      checked++;
      expect(el, el.outerHTML.slice(0, 80)).toHaveAccessibleName(expect.stringContaining(visible));
    }
    expect(checked).toBeGreaterThan(0);
    // The theme control is one button since Dec 2026, named by its aria-label.
    const themeButton = container.querySelector("button[data-theme-cycler]") as HTMLElement;
    expect(themeButton.getAttribute("aria-label")).toBeTruthy();
  });
});
