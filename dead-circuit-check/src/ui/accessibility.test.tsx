// Uses the fictional conduit fixture only. Not real NEC content.
// Keyboard, focus, live region, heading, language, label, and name checks.
// Validates: Requirements 17.1, 17.2, 17.3, 17.4, 17.5, 17.6, 17.8, 17.9, 17.10, 17.11, 17.12, 17.13, 17.14
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fictionalConduit } from "../../test/fixtures/fictionalConduit";
import { App } from "../App";
import { FIXED } from "../copy/strings";
import { buildConduitFill } from "../logic/calc/conduitFill";
import type { CalculatorEntry } from "../logic/filterCalculators";
import { ThemeProvider } from "./ThemeProvider";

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

const entries: CalculatorEntry[] = [
  { plugin: buildConduitFill(fictionalConduit), dataSet: fictionalConduit },
];

type User = ReturnType<typeof userEvent.setup>;

function setup() {
  const user = userEvent.setup();
  const view = render(
    <ThemeProvider>
      <App entries={entries} buildMode="test" />
    </ThemeProvider>,
  );
  return { user, ...view };
}

const liveRegion = () => screen.getByRole("status");

/** Elements the Tab key can reach, in document order. */
function tabbable(root: ParentNode): HTMLElement[] {
  const all = Array.from(
    root.querySelectorAll<HTMLElement>(
      'a[href], button, input, select, textarea, [tabindex]',
    ),
  );
  return all.filter((el) => {
    if (el.hasAttribute("disabled")) return false;
    const t = el.getAttribute("tabindex");
    if (t !== null && Number(t) < 0) return false;
    if (t === null && !/^(a|button|input|select|textarea)$/i.test(el.tagName)) return false;
    return true;
  });
}

async function gotoStepMode(user: User) {
  await user.click(screen.getByRole("radio", { name: FIXED.modeStepByStep }));
  await user.click(screen.getByRole("radio", { name: "Fixture preset" }));
}

const press = async (user: User, name: string) => {
  screen.getByRole("button", { name }).focus();
  await user.keyboard("{Enter}");
};

async function walkToDoMath(user: User) {
  await press(user, "Fixture tubes");
  await press(user, "Chapter 6 Fixture Chapter");
  await press(user, "Article 6601 Fixture Article");
  await press(user, "6601.2 Fixture heading");
  await press(user, "Fixture wire 1");
  await press(user, "Fixture tube 2");
}

async function walkToEnd(user: User) {
  await walkToDoMath(user);
  await user.type(screen.getByLabelText("Fixture total area"), "3");
  await user.keyboard("{Enter}");
  await press(user, "Fixture tube 1");
}

describe("Tab order and keyboard operation (17.1, 17.2)", () => {
  it("Tab visits every control in reading order, Shift+Tab goes back", async () => {
    const { user, container } = setup();
    const expected = tabbable(container);
    expect(expected.length).toBeGreaterThan(5);

    const visited: Element[] = [];
    for (let i = 0; i < expected.length; i++) {
      await user.tab();
      visited.push(document.activeElement as Element);
    }
    expect(visited).toEqual(expected);

    await user.tab({ shift: true });
    expect(document.activeElement).toBe(expected[expected.length - 2]);
  });

  it("puts the theme choice before the switcher link, then the mode choice, then the body", () => {
    const { container } = setup();
    const order = tabbable(container);
    const idx = (el: Element | undefined) => order.indexOf(el as HTMLElement);
    const theme = container.querySelector("button[data-theme-cycler]") as HTMLElement;
    const link = container.querySelector('a[href="https://example.com/midnight-code-hunt"]');
    const mode = screen.getByRole("radio", { name: FIXED.modeLive });
    const preset = screen.getByRole("button", { name: "Fixture preset" });
    expect(idx(theme)).toBeLessThan(idx(link ?? undefined));
    expect(idx(link ?? undefined)).toBeLessThan(idx(mode));
    expect(idx(mode)).toBeLessThan(idx(preset));
    for (const el of Array.from(container.querySelectorAll("[tabindex]"))) {
      expect(Number(el.getAttribute("tabindex"))).toBeLessThanOrEqual(0);
    }
  });

  it("operates a button with Enter and with Space", async () => {
    const { user } = setup();
    const preset = screen.getByRole("button", { name: "Fixture preset" });
    preset.focus();
    await user.keyboard("{Enter}");
    expect(preset).toHaveAttribute("aria-pressed", "true");

    const second = userEvent.setup();
    // Change a value so the mark clears, then press with Space.
    const input = screen.getAllByRole("spinbutton")[0] as HTMLInputElement;
    await second.clear(input);
    await second.type(input, "1");
    expect(preset).toHaveAttribute("aria-pressed", "false");
    preset.focus();
    await user.keyboard(" ");
    expect(preset).toHaveAttribute("aria-pressed", "true");
  });

  it("selects a radio choice with Space and with Enter", async () => {
    const { user } = setup();
    const step = screen.getByRole("radio", { name: FIXED.modeStepByStep });
    step.focus();
    await user.keyboard(" ");
    expect(step).toHaveAttribute("aria-checked", "true");

    const live = screen.getByRole("radio", { name: FIXED.modeLive });
    live.focus();
    await user.keyboard("{Enter}");
    expect(live).toHaveAttribute("aria-checked", "true");
  });

  it("operates a Stage pick and the Check button from the keyboard", async () => {
    const { user } = setup();
    await gotoStepMode(user);
    await walkToDoMath(user);
    await user.type(screen.getByLabelText("Fixture total area"), "3");
    await user.keyboard("{Enter}");
    expect(screen.getByRole("heading", { level: 2, name: "Pick the size" })).toBeInTheDocument();
  });
});

describe("Focus indicator (17.3)", () => {
  it("defines a focus-visible outline of at least 2 px in the primary color", () => {
    const css = readFileSync(resolve(__dirname, "../styles/index.css"), "utf8");
    const rule = /:focus-visible\s*\{([^}]*)\}/.exec(css);
    expect(rule).not.toBeNull();
    const width = /outline:\s*(\d+(?:\.\d+)?)px\s+solid\s+var\(--color-primary\)/.exec(rule?.[1] ?? "");
    expect(width).not.toBeNull();
    expect(Number(width?.[1])).toBeGreaterThanOrEqual(2);
  });

  it("does not remove the outline on any control", () => {
    const { container } = setup();
    for (const el of tabbable(container)) {
      const cls = el.getAttribute("class") ?? "";
      expect(cls).not.toMatch(/(^|\s)(outline-none|focus:outline-none|focus-visible:outline-none)(\s|$)/);
    }
  });
});

describe("Arrow keys on radio choices wrap (17.4)", () => {
  it("wraps the mode choice at both ends", async () => {
    const { user } = setup();
    const live = screen.getByRole("radio", { name: FIXED.modeLive });
    live.focus();
    await user.keyboard("{ArrowLeft}");
    const step = screen.getByRole("radio", { name: FIXED.modeStepByStep });
    expect(step).toHaveFocus();
    expect(step).toHaveAttribute("aria-checked", "true");
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: FIXED.modeLive })).toHaveFocus();
    expect(screen.getByRole("radio", { name: FIXED.modeLive })).toHaveAttribute("aria-checked", "true");
  });

  // Requirement change of Dec 2026: the theme is one button that cycles (dark, light, high-contrast) and
  // wraps from the last back to the first. It keeps focus, and Enter and Space both press it.
  it("cycles the theme button through all three themes and wraps, keeping focus on it", async () => {
    const { user } = setup();
    const button = document.querySelector("button[data-theme-cycler]") as HTMLButtonElement;
    button.focus();
    const seen: Array<string | undefined> = [document.documentElement.dataset.theme];
    await user.keyboard("{Enter}");
    seen.push(document.documentElement.dataset.theme);
    await user.keyboard(" ");
    seen.push(document.documentElement.dataset.theme);
    await user.keyboard("{Enter}");
    seen.push(document.documentElement.dataset.theme);
    expect(seen).toEqual(["dark", "light", "high-contrast", "dark"]);
    expect(button).toHaveFocus();
  });

  it("keeps one tab stop per radio group", () => {
    setup();
    for (const group of screen.getAllByRole("radiogroup")) {
      const stops = Array.from(group.querySelectorAll('[role="radio"]')).filter(
        (r) => r.getAttribute("tabindex") === "0",
      );
      expect(stops).toHaveLength(1);
    }
  });
});

describe("Focus moves to headings (17.5, 17.6)", () => {
  it("focuses each Stage heading and then the end heading", async () => {
    const { user } = setup();
    await gotoStepMode(user);
    // Changed Dec 2026: the first Stage opens with the mode, so focus stays on the control the viewer used
    // (no jump, no ring on a heading). Every later Stage heading takes focus, as before.
    expect(screen.getByRole("heading", { level: 2, name: "Find the rule" })).not.toHaveFocus();

    await press(user, "Fixture tubes");
    await press(user, "Chapter 6 Fixture Chapter");
    await press(user, "Article 6601 Fixture Article");
    await press(user, "6601.2 Fixture heading");
    expect(screen.getByRole("heading", { level: 2, name: "Look up the value" })).toHaveFocus();

    await press(user, "Fixture wire 1");
    await press(user, "Fixture tube 2");
    expect(screen.getByRole("heading", { level: 2, name: "Do the math" })).toHaveFocus();

    await user.type(screen.getByLabelText("Fixture total area"), "3");
    await user.keyboard("{Enter}");
    expect(screen.getByRole("heading", { level: 2, name: "Pick the size" })).toHaveFocus();

    await press(user, "Fixture tube 1");
    const end = screen.getByRole("heading", { level: 2, name: "Your path" });
    await waitFor(() => expect(end).toHaveFocus(), { timeout: 100 });
  });
});

describe("One polite live region (17.8)", () => {
  it("exists once on first mount, empty, on every screen", async () => {
    const { user, container } = setup();
    const count = () => container.querySelectorAll("[aria-live]").length;
    expect(count()).toBe(1);
    expect(liveRegion()).toHaveAttribute("aria-live", "polite");
    expect(liveRegion().textContent).toBe("");

    await gotoStepMode(user);
    expect(count()).toBe(1);

    await walkToEnd(user);
    await screen.findByRole("heading", { level: 2, name: "Your path" });
    expect(count()).toBe(1);
    expect(container.querySelectorAll('[role="status"]')).toHaveLength(1);
  });
});

describe("Accessible names contain the visible text (17.9)", () => {
  function visibleText(el: Element): string {
    const clone = el.cloneNode(true) as Element;
    for (const hidden of Array.from(clone.querySelectorAll('[aria-hidden="true"], .sr-only'))) {
      hidden.remove();
    }
    return (clone.textContent ?? "").replace(/\s+/g, " ").trim();
  }

  function checkNames(container: HTMLElement) {
    const controls = Array.from(container.querySelectorAll("button, a[href]"));
    expect(controls.length).toBeGreaterThan(0);
    for (const el of controls) {
      const text = visibleText(el);
      if (text === "") continue;
      const label = el.getAttribute("aria-label");
      if (label !== null) expect(label.toLowerCase()).toContain(text.toLowerCase());
      const role = el.tagName === "A" ? "link" : "button";
      const matches = screen.getAllByRole(role, { name: (name) => name.includes(text) });
      expect(matches).toContain(el);
    }
  }

  it("holds for buttons and links on the live screen", () => {
    const { container } = setup();
    checkNames(container);
  });

  it("holds for buttons and links on the step screens and the end screen", async () => {
    const { user, container } = setup();
    await gotoStepMode(user);
    checkNames(container);
    await walkToEnd(user);
    await screen.findByRole("heading", { level: 2, name: "Your path" });
    checkNames(container);
  });
});

describe("Page language and one level-one heading (17.10)", () => {
  it('sets lang="en" on the page', () => {
    const html = readFileSync(resolve(__dirname, "../../index.html"), "utf8");
    expect(/<html[^>]*\blang="en"/.test(html)).toBe(true);
  });

  it("renders one h1 on the live, step, and end screens", async () => {
    const { user } = setup();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    await gotoStepMode(user);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    await walkToEnd(user);
    await screen.findByRole("heading", { level: 2, name: "Your path" });
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("renders one h1 on the empty production screen", () => {
    render(
      <ThemeProvider>
        <App entries={entries} buildMode="production" />
      </ThemeProvider>,
    );
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByTestId("empty-production")).toBeInTheDocument();
  });
});

describe("Disabled and not-yet-open items (17.11)", () => {
  it("leaves natively disabled controls out of the tab order", () => {
    const { container } = setup();
    const tabs = tabbable(container);
    for (const el of Array.from(container.querySelectorAll("[disabled], [aria-disabled='true']"))) {
      expect(el.hasAttribute("disabled")).toBe(true);
      expect(tabs).not.toContain(el);
    }
  });

  it("shows Stages that are not open yet as plain text, not as controls", async () => {
    const { user } = setup();
    await gotoStepMode(user);
    const notYet = screen
      .getAllByTestId("stage-progress")
      .filter((li) => li.getAttribute("data-status") === "notYet");
    expect(notYet.length).toBeGreaterThan(0);
    for (const li of notYet) {
      expect(li.querySelector("button, a, input, select, [tabindex]")).toBeNull();
      expect(li.textContent).toMatch(/not yet open/);
    }
  });
});

describe("Labels, errors, and precision text (17.12, 17.13)", () => {
  it("gives every input a visible label on the live screen", () => {
    const { container } = setup();
    const fields = Array.from(container.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input, select"));
    expect(fields.length).toBeGreaterThan(0);
    for (const field of fields) {
      expect(field.labels?.length ?? 0).toBeGreaterThan(0);
      expect((field.labels?.[0]?.textContent ?? "").trim()).not.toBe("");
    }
  });

  it("ties an error message to its input with aria-describedby", async () => {
    const { user } = setup();
    await user.selectOptions(screen.getByRole("combobox"), "fixture-tube-2");
    const input = screen.getAllByRole("spinbutton")[0] as HTMLInputElement;
    await user.type(input, "1.5");
    expect(input).toHaveAttribute("aria-invalid", "true");
    const ids = (input.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
    const texts = ids.map((id) => document.getElementById(id)?.textContent ?? "");
    expect(texts.some((t) => t.trim() !== "")).toBe(true);
    const err = ids.map((id) => document.getElementById(id)).find((n) => n?.tagName === "P");
    expect(err).toBeTruthy();
  });

  it("labels the Do the math input and ties the precision text to it", async () => {
    const { user } = setup();
    await gotoStepMode(user);
    await walkToDoMath(user);
    const input = screen.getByLabelText("Fixture total area");
    const precision = screen.getByTestId("precision-words");
    expect(precision.textContent).toBe(fictionalConduit.stages.doMath.precision.words);
    expect((input.getAttribute("aria-describedby") ?? "").split(/\s+/)).toContain(precision.id);
  });

  it("ties the number error to the Do the math input", async () => {
    const { user } = setup();
    await gotoStepMode(user);
    await walkToDoMath(user);
    const input = screen.getByLabelText("Fixture total area");
    await user.type(input, "abc");
    await user.keyboard("{Enter}");
    const error = await screen.findByTestId("number-error");
    const ids = (input.getAttribute("aria-describedby") ?? "").split(/\s+/);
    expect(ids).toContain(error.id);
    expect(ids).toContain(screen.getByTestId("precision-words").id);
    expect(input).toHaveAttribute("aria-invalid", "true");
  });
});
