import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fictionalBoxFill } from "../../test/fixtures/fictionalBoxFill";
import { walkToEnd } from "../../test/support/stepWalk";
import { App, shippedEntries } from "../App";
import { FIXED, PROSE } from "../copy/strings";
import type { BoxFillDataSet } from "../data/types";
import { buildBoxFill } from "../logic/calc/boxFill";
import { createCalcRegistry } from "../logic/registry";
import { Shell } from "./Shell";
import { ThemeProvider } from "./ThemeProvider";

// DU-D9. Validates: Requirements 4.8, 5.4, 9.7
// The sentence sits right after the app name on every screen; the first screen's order.

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

afterEach(cleanup);

function expectLead() {
  const h1 = screen.getByRole("heading", { level: 1 });
  expect(h1.nextElementSibling?.tagName).toBe("P");
  expect(h1.nextElementSibling?.textContent).toBe(PROSE.appLead);
  expect(h1.closest("header")).not.toBeNull();
  expect(screen.getAllByText(PROSE.appLead)).toHaveLength(1);
}

const app = (el: ReactNode) => render(<ThemeProvider>{el}</ThemeProvider>);

describe("DU-D9: the sentence under the app name", () => {
  it("on the Live screen, in the founder's order down to the rung", () => {
    app(<App entries={shippedEntries()} buildMode="test" />);
    expectLead();
    const order = [
      // Changed Dec 2026: one slim bar first (Audio, theme button, pill), then the title and its lead,
      // then the controls, the presets, the result card with its readout, and the proof below.
      screen.getByRole("switch", { name: FIXED.audioLabel }),
      document.querySelector("button[data-theme-cycler]")!,
      screen.getByRole("link", { name: FIXED.switcherLinkText }),
      screen.getByRole("heading", { level: 1 }),
      screen.getByText(PROSE.appLead),
      screen.getByRole("radiogroup", { name: "Mode" }),
      screen.getByRole("radiogroup", { name: "Calculator" }),
      screen.getByRole("group", { name: "Presets" }),
      screen.getByTestId("readout"),
      screen.getByRole("heading", { level: 2, name: FIXED.trailPanelHeading }),
      screen.getByRole("radiogroup", { name: "Method" }),
      document.querySelector(".tr-rung")!,
    ];
    for (let i = 1; i < order.length; i++) {
      expect(order[i - 1]!.compareDocumentPosition(order[i]!) & Node.DOCUMENT_POSITION_FOLLOWING, `step ${i}`).toBeTruthy();
    }
    expect(document.querySelector(".bm-strip")).toBeNull();
  });

  it("on a step screen", () => {
    app(<App entries={shippedEntries()} buildMode="test" />);
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Mode" })).getAllByRole("radio")[1]!);
    expectLead();
  });

  it("on the step end screen", () => {
    const entries = shippedEntries();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <ThemeProvider>
        <Shell title={FIXED.appTitle}>{children}</Shell>
      </ThemeProvider>
    );
    walkToEnd(createCalcRegistry(entries), entries[0]!.dataSet.calcId, () => {}, wrapper);
    expectLead();
  });

  it("on the production empty message and the waiting message", () => {
    app(<App entries={[]} buildMode="production" />);
    expectLead();
    cleanup();
    const { rules: _rules, ...rest } = fictionalBoxFill;
    const empty: BoxFillDataSet = { ...rest, boxes: {}, conductorSizes: {}, presets: {} };
    app(<App entries={[{ plugin: buildBoxFill(empty), dataSet: empty }]} buildMode="test" />);
    expect(screen.getByTestId("waiting-message")).toBeTruthy();
    expectLead();
  });
});
