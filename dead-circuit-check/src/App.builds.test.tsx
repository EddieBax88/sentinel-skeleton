import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fictionalBoxFill } from "../test/fixtures/fictionalBoxFill";
import { FIXED, PROSE } from "./copy/strings";
import type { BoxFillDataSet } from "./data/types";
import { buildBoxFill } from "./logic/calc/boxFill";
import type { CalculatorEntry } from "./logic/filterCalculators";

vi.mock("./config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));
import { App, shippedEntries } from "./App";

afterEach(cleanup);

const entryOf = (ds: BoxFillDataSet): CalculatorEntry => ({
  plugin: buildBoxFill(ds),
  dataSet: ds,
});

/** Every Checked_Item confirmed, but founder_checked left false. */
function allValuesChecked(ds: BoxFillDataSet): BoxFillDataSet {
  const mark = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(mark);
    if (typeof node === "object" && node !== null) {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node)) out[k] = k === "nfpa_checked" ? true : mark(v);
      return out;
    }
    return node;
  };
  return { ...(mark(ds) as BoxFillDataSet), founder_checked: false };
}

describe("App build modes", () => {
  it.each(["development", "test"] as const)(
    "%s build: a Draft Calculator with empty data shows the Draft badge and the waiting message",
    (buildMode) => {
      // The shipped Data_Sets now hold values, so an empty Draft set is built from the fixture.
      const { rules: _rules, ...rest } = fictionalBoxFill;
      const empty: BoxFillDataSet = { ...rest, boxes: {}, conductorSizes: {}, presets: {} };
      render(<App entries={[entryOf(empty)]} buildMode={buildMode} />);
      expect(screen.getAllByText(new RegExp(`\\(${FIXED.draftBadge}\\)`)).length).toBeGreaterThan(0);
      expect(screen.getByTestId("waiting-message").textContent).toBe(PROSE.waitingForFounderData);
      expect(screen.queryByTestId("empty-production")).toBeNull();
    },
  );

  it.each(["development", "test"] as const)(
    "%s build: the shipped Draft Calculators show the Draft badge",
    (buildMode) => {
      render(<App entries={shippedEntries()} buildMode={buildMode} />);
      expect(screen.getAllByText(new RegExp(`\\(${FIXED.draftBadge}\\)`)).length).toBeGreaterThan(0);
      expect(screen.queryByTestId("empty-production")).toBeNull();
    },
  );

  it.each(["development", "test"] as const)(
    "%s build: a Draft Calculator with data shows the Draft badge and the Unconfirmed trail label",
    (buildMode) => {
      render(<App entries={[entryOf(fictionalBoxFill)]} buildMode={buildMode} />);
      expect(screen.getByText(/\(Draft\)/)).toBeTruthy();
      expect(screen.getByTestId("unconfirmed-trail").textContent).toBe(FIXED.unconfirmedTrail);
      expect(screen.queryByTestId("waiting-message")).toBeNull();
    },
  );

  it("production build: a Calculator with every value checked but founder_checked not true is hidden", () => {
    const ds = allValuesChecked(fictionalBoxFill);
    render(<App entries={[entryOf(ds)]} buildMode="production" />);
    expect(screen.queryByText(new RegExp(ds.calcLabel))).toBeNull();
    expect(screen.queryByText(/\(Draft\)/)).toBeNull();
    expect(screen.queryByTestId("unconfirmed-trail")).toBeNull();
    expect(screen.getByTestId("empty-production").textContent).toBe(PROSE.emptyProduction);
  });

  it("production build: an empty list shows the coming-soon message and no badge", () => {
    render(<App entries={[]} buildMode="production" />);
    expect(screen.getByTestId("empty-production").textContent).toBe(PROSE.emptyProduction);
    expect(screen.queryByText(/\(Draft\)/)).toBeNull();
    expect(screen.queryByTestId("waiting-message")).toBeNull();
  });

  it("production build with the shipped (draft) data shows no Draft badge or unconfirmed label", () => {
    render(<App buildMode="production" />);
    expect(screen.queryByText(/\(Draft\)/)).toBeNull();
    expect(screen.queryByTestId("unconfirmed-trail")).toBeNull();
    expect(screen.getByTestId("empty-production")).toBeTruthy();
  });
});
