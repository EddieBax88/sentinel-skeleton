import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fixtures } from "../../test/support/arbitraries";
import { FIXED } from "../copy/strings";
import { buildBoxFill } from "../logic/calc/boxFill";
import { buildConduitFill } from "../logic/calc/conduitFill";
import { buildMotor } from "../logic/calc/motor";
import type { CalculatorEntry } from "../logic/registry";
import { App } from "../App";
import { ThemeProvider } from "./ThemeProvider";

// Validates: Requirements 4.3, 4.4, 12.3 (D04)

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

const entries: CalculatorEntry[] = [
  { plugin: buildBoxFill(fixtures.boxFill), dataSet: fixtures.boxFill },
  { plugin: buildConduitFill(fixtures.conduit), dataSet: fixtures.conduit },
  { plugin: buildMotor(fixtures.motor), dataSet: fixtures.motor },
];

beforeEach(() => {
  delete document.documentElement.dataset.theme;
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

const theme = () => document.documentElement.dataset.theme;
const checkedIn = (name: string) =>
  within(screen.getByRole("radiogroup", { name }))
    .getAllByRole("radio")
    .map((r) => r.getAttribute("aria-checked"));
const formValues = (c: HTMLElement) =>
  Array.from(c.querySelectorAll("input, select")).map((el) => (el as HTMLInputElement).value);

describe("theme and the rung", () => {
  it("starts dark, goes light through the Theme_Changer, and keeps the screen state", () => {
    const { container } = render(
      <ThemeProvider>
        <App entries={entries} buildMode="test" />
      </ThemeProvider>,
    );
    expect(theme()).toBe("dark");

    const picker = screen.getByRole("radiogroup", { name: "Calculator" });
    fireEvent.click(within(picker).getAllByRole("radio")[1]!);
    fireEvent.click(screen.getByRole("button", { name: /Fixture preset/ }));

    const calcBefore = checkedIn("Calculator");
    const modeBefore = checkedIn("Mode");
    const valuesBefore = formValues(container);
    const pressedBefore = screen.getByRole("button", { name: /Fixture preset/ }).getAttribute("aria-pressed");
    expect(pressedBefore).toBe("true");

    fireEvent.click(screen.getByRole("radio", { name: FIXED.themeLight }));
    expect(theme()).toBe("light");

    expect(checkedIn("Calculator")).toEqual(calcBefore);
    expect(checkedIn("Mode")).toEqual(modeBefore);
    expect(formValues(container)).toEqual(valuesBefore);
    expect(screen.getByRole("button", { name: /Fixture preset/ }).getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(screen.getByRole("radio", { name: FIXED.themeDark }));
    expect(theme()).toBe("dark");
    expect(checkedIn("Calculator")).toEqual(calcBefore);
  });
});

describe("Rung_Tokens in index.css", () => {
  const indexCss = readFileSync(resolve(process.cwd(), "src/styles/index.css"), "utf8");
  const rungCss = readFileSync(resolve(process.cwd(), "../packages/trail-rung/src/rung.css"), "utf8");
  const read = [...new Set([...rungCss.matchAll(/var\((--rung-[a-z-]+)/g)].map((m) => m[1]))];
  const rootBlock = (() => {
    const start = indexCss.indexOf(":root");
    const open = indexCss.indexOf("{", start);
    return indexCss.slice(open + 1, indexCss.indexOf("}", open));
  })();

  it("reads at least the eleven Rung_Tokens from rung.css", () => {
    expect(read.length).toBeGreaterThanOrEqual(11);
  });

  it("sets every Rung_Token under :root as a reference, once, so both themes resolve it", () => {
    for (const name of read) {
      const decls = rootBlock.match(new RegExp(`${name}\\s*:\\s*var\\(--(?:color|font)-[a-z-]+\\)\\s*;`, "g")) ?? [];
      expect(decls, name).toHaveLength(1);
    }
  });

  it("does not set any Rung_Token inside a theme attribute block", () => {
    expect(indexCss).not.toMatch(/\[data-theme[^{]*\{[^}]*--rung-/);
  });
});
