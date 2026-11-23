import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fixtures } from "../../test/support/arbitraries";
import { okResultOf } from "../../test/support/rungArbitraries";
import { FIXED } from "../copy/strings";
import { buildRungModel } from "../logic/rungModel";
import { availableMethods, defaultMethod, rowsFor } from "../logic/trailSets";
import { TrailPanel } from "./TrailPanel";

// Validates: Requirements 2.1, 2.3, 2.9 (D15)

afterEach(cleanup);

const ds = fixtures.boxFill;
const noResult = { kind: "box", result: { kind: "invalid", message: "" }, sweepId: null } as const;
const within = okResultOf("box", ["within"], { needed: 10 }, { overall: null, usedKeys: {} });

const contactItems = () => Array.from(document.querySelectorAll("ol[data-rung] > li.tr-step"));

describe("TrailPanel with the rung", () => {
  it("keeps the heading, the Method choice, the hint, and the citation", () => {
    render(<TrailPanel dataSet={ds} buildMode="test" calc={noResult} />);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(FIXED.trailPanelHeading);
    expect(screen.getAllByRole("radio").length).toBe(availableMethods(ds.trails).length);
    expect(screen.getByTestId("trail-hint").textContent).toBe(ds.hint);
    expect(screen.getByTestId("trail-citation").textContent).toBe(ds.citation);
  });

  it("keeps the Unconfirmed trail label for a Draft Calculator outside production", () => {
    const draft = { ...ds, founder_checked: false };
    render(<TrailPanel dataSet={draft} buildMode="test" calc={noResult} />);
    expect(screen.getByTestId("unconfirmed-trail").textContent).toBe(FIXED.unconfirmedTrail);
    cleanup();
    render(<TrailPanel dataSet={draft} buildMode="production" calc={noResult} />);
    expect(screen.queryByTestId("unconfirmed-trail")).toBeNull();
  });

  it("replaces the row list with the rung, in a band", () => {
    const { container } = render(<TrailPanel dataSet={ds} buildMode="test" calc={noResult} />);
    expect(screen.queryAllByTestId("trail-row")).toEqual([]);
    expect(container.querySelector('[data-band="rung"] .tr-rung')).not.toBeNull();
    const rows = rowsFor(ds.trails, defaultMethod(ds.trails));
    const model = buildRungModel({ kind: "box", rows, result: noResult.result });
    expect(contactItems().length).toBe(model.contacts.length);
  });

  it("follows the Selected_Method and tells the host when it changes", () => {
    const onMethodChange = vi.fn();
    render(<TrailPanel dataSet={ds} buildMode="test" calc={{ ...noResult, onMethodChange }} />);
    const methods = availableMethods(ds.trails);
    expect(methods.length).toBeGreaterThan(1);
    const labels = (rows: ReturnType<typeof rowsFor>) => rows.map((r) => r.answer);
    const firstRows = rowsFor(ds.trails, methods[0] as "index" | "toc");
    const secondRows = rowsFor(ds.trails, methods[1] as "index" | "toc");
    const picks = () => contactItems().slice(0, firstRows.length).map((li) => li.querySelectorAll(":scope > span")[1]?.textContent);
    expect(picks()).toEqual(labels(firstRows));
    fireEvent.click(screen.getAllByRole("radio")[1] as HTMLElement);
    expect(onMethodChange).toHaveBeenCalledTimes(1);
    expect(contactItems().length).toBe(secondRows.length + 1);
    expect(contactItems().slice(0, secondRows.length).map((li) => li.querySelectorAll(":scope > span")[1]?.textContent)).toEqual(labels(secondRows));
  });

  it("draws the Check_Contacts of the result after the trail", () => {
    render(<TrailPanel dataSet={ds} buildMode="test" calc={{ kind: "box", result: within, sweepId: null }} />);
    const items = contactItems();
    expect(items[items.length - 1]?.getAttribute("data-state")).toBe("closed");
    expect(document.querySelector(".tr-light")?.getAttribute("data-lit")).toBe("true");
  });

  it("takes only the documented props", () => {
    // The type check fails if TrailPanel accepts a prop that the design does not list.
    // @ts-expect-error an undocumented prop is rejected
    const extra = <TrailPanel dataSet={ds} buildMode="test" calc={noResult} undocumented={1} />;
    // @ts-expect-error calc is required
    const missing = <TrailPanel dataSet={ds} buildMode="test" />;
    expect(extra).toBeTruthy();
    expect(missing).toBeTruthy();
  });
});
