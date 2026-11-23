// How the Live calculator shows results: formatted numbers, plain trade words, status words
// by rule, and the same-size round-up case. Fictional fixtures only. No NEC values.

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { fictionalBoxFill } from "../../test/fixtures/fictionalBoxFill";
import { fictionalConduit } from "../../test/fixtures/fictionalConduit";
import {
  fictionalConduitNoisy,
  fictionalConduitRoundUp,
  fictionalConduitRoundUpWithNote,
} from "../../test/fixtures/fictionalConduitRoundUp";
import { conduitFillData } from "../data/conduitFill.data";
import { fictionalMotor } from "../../test/fixtures/fictionalMotor";
import { LABELS, PROSE, STATUS_WORDS } from "../copy/strings";
import type { AnyDataSet } from "../logic/registry";
import { buildBoxFill } from "../logic/calc/boxFill";
import { buildConduitFill } from "../logic/calc/conduitFill";
import { buildMotor } from "../logic/calc/motor";
import { createCalcRegistry, type CalculatorEntry } from "../logic/registry";
import { LiveCalculator } from "./LiveCalculator";
import { clearInputs } from "../../test/support/clearInputs";

afterEach(cleanup);

type Build = (ds: never) => CalculatorEntry["plugin"];

function mount(ds: AnyDataSet, build: Build) {
  const registry = createCalcRegistry([{ plugin: build(ds as never), dataSet: ds } as CalculatorEntry]);
  return render(<LiveCalculator registry={registry} calcId={ds.calcId} buildMode="development" />);
}

const box = (ds = fictionalBoxFill) => mount(ds, buildBoxFill as Build);
const conduit = (ds = fictionalConduit) => mount(ds, buildConduitFill as Build);
const motor = () => mount(fictionalMotor, buildMotor as Build);

function set(label: RegExp | string, value: string) {
  const matcher = typeof label === "string" ? new RegExp(`^${label}`) : label;
  fireEvent.change(screen.getByLabelText(matcher), { target: { value } });
}

function rows(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const dt of Array.from(screen.getByTestId("live-numbers").querySelectorAll("dt"))) {
    out[dt.textContent ?? ""] = dt.nextElementSibling?.textContent ?? "";
  }
  return out;
}

/** Checks every rule about text that the result may never break. */
function expectCleanText(container: HTMLElement) {
  const root = container.querySelector('section[aria-labelledby="live-result-heading"]') as HTMLElement;
  expect(root).not.toBeNull();
  // Join text nodes with spaces so neighboring elements do not run together.
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const parts: string[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) parts.push(n.textContent ?? "");
  const text = parts.join(" ");
  expect(text).not.toMatch(/\d+\.\d{5,}/);
  expect(text).not.toMatch(/\bRank\b/i);
  expect(text).not.toMatch(/\b[a-z]+[A-Z][A-Za-z]*\b/);
  expect(text).not.toMatch(/\b(undefined|null|NaN)\b/);
  for (const dd of Array.from(root.querySelectorAll("dd"))) expect((dd.textContent ?? "").trim()).not.toBe("");
  for (const dt of Array.from(root.querySelectorAll("dt"))) expect((dt.textContent ?? "").trim()).not.toBe("");
}

/** Picks a box and a clamp choice so the box result shows. */
function pickBox(key: string) {
  set(/^Box/, key);
  set(/^Clamps/, "none");
}

function motorB() {
  set(/Motor rating/, "fixture-motor-b");
  set(/Voltage/, "fixture-volt-a");
  set(/Phase/, "fixture-phase-a");
}

describe("numbers", () => {
  it("rounds floating-point noise away and shows units", () => {
    const { container } = conduit(fictionalConduitNoisy);
    set(/^Conduit/, "fixture-tube-2");
    set(/Fixture wire 1/, "1");
    set(/Fixture wire 2/, "1");
    set(/Fixture wire 3/, "1");
    const r = rows();
    expect(r[LABELS.totalConductorArea]).toMatch(/^1 sq in\.$/);
    expect(r[LABELS.allowedArea]).toBe("1.1 sq in.");
    expect(r[LABELS.roomLeft]).toBe("0.1 sq in.");
    expect(r[LABELS.used]).toBe("91% of the allowed area");
    expectCleanText(container);
  });

  it("shows whole numbers and short decimals unchanged, with cu in. for the box", () => {
    const { container } = box();
    clearInputs();
    pickBox("fixture-box-b");
    set(/^Conductors, Fixture wire 2/, "3");
    expect(rows()[LABELS.volumeNeeded]).toBe("6 cu in.");
    expect(rows()[LABELS.boxVolume]).toBe("20 cu in.");
    expect(rows()[LABELS.roomLeft]).toBe("14 cu in.");
    expect(rows()[LABELS.largestConductor]).toBe("Fixture wire 2");
    expectCleanText(container);
  });

  it("shows amps beside motor currents and size labels in place of rank numbers", () => {
    const { container } = motor();
    motorB();
    const r = rows();
    expect(r[LABELS.tableCurrent]).toBe("20 A");
    expect(r[LABELS.minConductorAmpacity]).toBe("30 A");
    expect(r[LABELS.smallestConductor]).toBe("Fixture conductor 3");
    expect(r[LABELS.calculatedMaximum]).toBe("40 A");
    expect(r[LABELS.largestBreakerAllowed]).toMatch(/^\d+ A$/);
    expectCleanText(container);
  });

  it("uses plain size headings", () => {
    box();
    pickBox("fixture-box-b");
    set(/^Conductors, Fixture wire 2/, "3");
    expect(screen.getByRole("heading", { name: "Box sizes" })).toBeTruthy();
    cleanup();
    conduit();
    set(/^Conduit/, "fixture-tube-2");
    set(/Fixture wire 1/, "1");
    expect(screen.getByRole("heading", { name: "Conduit sizes" })).toBeTruthy();
    cleanup();
    motor();
    motorB();
    expect(screen.getByRole("heading", { name: "Conductor sizes" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Breaker sizes" })).toBeTruthy();
  });

  it("shows the conduit total count and hold count only for one size", () => {
    conduit();
    set(/^Conduit/, "fixture-tube-3");
    set(/Fixture wire 1/, "2");
    expect(rows()[LABELS.conductors]).toBe("2");
    expect(rows()[LABELS.mostConduitHolds]).toBeDefined();
    set(/Fixture wire 2/, "1");
    expect(rows()[LABELS.conductors]).toBe("3");
    expect(rows()[LABELS.mostConduitHolds]).toBeUndefined();
  });

  it("leaves a row out when nothing applies, and never prints a rank", () => {
    const { container } = box();
    clearInputs();
    pickBox("fixture-box-b");
    // No conductors entered: nothing is the largest conductor.
    expect(rows()[LABELS.largestConductor]).toBeUndefined();
    expectCleanText(container);
  });
});

describe("status words by rule", () => {
  it("uses minimum words for conductors and maximum words for breakers", () => {
    const { container } = motor();
    motorB();
    set(/Chosen conductor size/, "fixture-cond-2");
    set(/Chosen breaker rating/, "fixture-brk-5");

    expect(screen.getByTestId("live-status-conductors").textContent).toContain(STATUS_WORDS.min.over);
    expect(screen.getByTestId("live-status-breaker").textContent).toContain(STATUS_WORDS.max.over);
    expect(screen.getByTestId("conductors-block").textContent).toContain(STATUS_WORDS.min.over);
    expect(screen.getByTestId("breaker-block").textContent).toContain(STATUS_WORDS.max.over);

    set(/Chosen conductor size/, "fixture-cond-3");
    set(/Chosen breaker rating/, "fixture-brk-4");
    expect(screen.getByTestId("live-status-conductors").textContent).toContain(STATUS_WORDS.min.within);
    expect(screen.getByTestId("live-status-breaker").textContent).toContain(STATUS_WORDS.max.within);
    expect(screen.getByTestId("conductors-block").textContent).toContain(STATUS_WORDS.min.within);
    expect(screen.getByTestId("breaker-block").textContent).toContain(STATUS_WORDS.max.within);
    // The main-limit words never appear on a motor part.
    expect(container.textContent).not.toMatch(/within the limit|over the limit/i);
  });

  it("puts minimum words on conductor chips and maximum words on breaker chips", () => {
    motor();
    motorB();
    const conductorChips = within(screen.getByTestId("live-sizes-conductor")).getAllByTestId("live-size-mark");
    const breakerChips = within(screen.getByTestId("live-sizes-breaker")).getAllByTestId("live-size-mark");
    for (const chip of conductorChips) {
      const word = chip.getAttribute("data-status") === "within" ? STATUS_WORDS.min.within : STATUS_WORDS.min.over;
      expect(chip.textContent).toContain(word);
    }
    for (const chip of breakerChips) {
      const word = chip.getAttribute("data-status") === "within" ? STATUS_WORDS.max.within : STATUS_WORDS.max.over;
      expect(chip.textContent).toContain(word);
    }
    expect(conductorChips.some((c) => c.getAttribute("data-status") === "over")).toBe(true);
    expect(breakerChips.some((c) => c.getAttribute("data-status") === "over")).toBe(true);
  });

  it("puts Fits and Too small on box and conduit chips, and keeps the main limit words", () => {
    box();
    clearInputs();
    pickBox("fixture-box-a");
    set(/^Conductors, Fixture wire 2/, "4");
    for (const chip of screen.getAllByTestId("live-size-mark")) {
      const word = chip.getAttribute("data-status") === "within" ? "Fits" : "Too small";
      expect(chip.textContent).toContain(word);
    }
    expect(screen.getByTestId("live-status-fill").textContent).toContain("within the limit");
    set(/^Conductors, Fixture wire 2/, "6");
    expect(screen.getByTestId("live-status-fill").textContent).toContain("over the limit");
    cleanup();

    conduit();
    set(/^Conduit/, "fixture-tube-2");
    set(/Fixture wire 1/, "3");
    set(/Fixture wire 2/, "2");
    const words = screen.getAllByTestId("live-size-mark").map((c) => c.textContent ?? "");
    expect(words.some((w) => w.includes("Fits"))).toBe(true);
    expect(words.some((w) => w.includes("Too small"))).toBe(true);
    expect(words.join(" ")).not.toMatch(/limit|minimum|maximum/i);
  });

  it("shows the no-size wording when no listed size fits", () => {
    box();
    pickBox("fixture-box-a");
    set(/^Conductors, Fixture wire 4/, "10");
    set(/^Conductors, Fixture wire 3/, "10");
    expect(screen.getByTestId("live-no-size-fits").textContent).toBe(PROSE.noSizeFits);
  });
});

describe("Room left, Used, and Over by", () => {
  it("shows Over by and no Room left or Used when the conduit is over", () => {
    conduit();
    set(/^Conduit/, "fixture-tube-2");
    set(/Fixture wire 1/, "3");
    set(/Fixture wire 2/, "2");
    expect(rows()[LABELS.overBy]).toBe("1 sq in.");
    expect(screen.queryByText(LABELS.roomLeft)).toBeNull();
    expect(screen.queryByText(LABELS.used)).toBeNull();
  });

  it("shows Over by and no Room left when the box is over", () => {
    box();
    clearInputs();
    pickBox("fixture-box-a");
    set(/^Conductors, Fixture wire 2/, "6");
    expect(rows()[LABELS.overBy]).toBe("2 cu in.");
    expect(screen.queryByText(LABELS.roomLeft)).toBeNull();
  });

  it("shows Room left and Used (at most 100%) when within the limit", () => {
    conduit();
    set(/^Conduit/, "fixture-tube-2");
    set(/Fixture wire 1/, "3");
    set(/Fixture wire 2/, "1");
    expect(rows()[LABELS.roomLeft]).toBe("1 sq in.");
    expect(rows()[LABELS.used]).toBe("83% of the allowed area");
    set(/Fixture wire 2/, "");
    set(/Fixture wire 1/, "6");
    expect(rows()[LABELS.used]).toBe("100% of the allowed area");
    expect(rows()[LABELS.roomLeft]).toBe("0 sq in.");
  });
});

describe("same-size round-up case", () => {
  const fill = (ds = fictionalConduitRoundUp) => {
    const view = conduit(ds);
    set(/^Conduit/, "fixture-tube-2");
    set(/Fixture wire 1/, "3");
    return view;
  };

  it("drops Room left and Used from the page and shows the hold count and the citation", () => {
    const { container } = fill();
    expect(screen.getByTestId("live-status-fill").textContent).toContain("within the limit");
    expect(screen.queryByText(LABELS.roomLeft)).toBeNull();
    expect(screen.queryByText(LABELS.used)).toBeNull();
    expect(screen.queryByTestId("live-row-remaining")).toBeNull();
    expect(screen.queryByTestId("live-row-fillShare")).toBeNull();
    expect(container.querySelector('[hidden], [style*="display: none"]')).toBeNull();
    expect(rows()[LABELS.mostConduitHolds]).toBe("3");
    expect(screen.getByTestId("live-round-up").textContent).toBe(
      `${LABELS.roundUpApplied}: ${fictionalConduitRoundUp.rules!.roundUp.citation}`,
    );
    for (const value of Object.values(rows())) expect(value.startsWith("-")).toBe(false);
    expectCleanText(container);
  });

  it("adds the founder's note when the Data_Set holds one", () => {
    fill(fictionalConduitRoundUpWithNote);
    const line = screen.getByTestId("live-round-up").textContent ?? "";
    expect(line).toContain(fictionalConduitRoundUpWithNote.rules!.roundUp.citation);
    expect(line).toContain("Fictional founder note.");
  });

  it("goes back to Room left and Used when the count is not rounded up", () => {
    fill();
    set(/Fixture wire 1/, "2");
    expect(screen.queryByTestId("live-round-up")).toBeNull();
    expect(rows()[LABELS.roomLeft]).toBe("1 sq in.");
    expect(rows()[LABELS.used]).toBe("80% of the allowed area");
  });
});

describe("round-up line with the shipped founder note", () => {
  it("shows the label, the citation, then the note directly after it", () => {
    const plugin = buildConduitFill(conduitFillData);
    // Find a same-size count that is within the limit only because of the round-up rule.
    let found: { conduit: string; wire: string; count: number } | null = null;
    for (const conduitKey of Object.keys(conduitFillData.conduits)) {
      for (const wire of Object.keys(conduitFillData.conductors)) {
        for (let count = 3; count <= 40 && found === null; count++) {
          const r = plugin.calculate({ conduit: conduitKey, [`conductors.${wire}`]: count });
          if (r.kind === "ok" && r.numbers.holdCount !== undefined && r.overall === "within" && r.numbers.totalArea > r.numbers.allowedArea) {
            found = { conduit: conduitKey, wire, count };
          }
        }
      }
    }
    expect(found).not.toBeNull();
    conduit(conduitFillData);
    clearInputs();
    set(/^Conduit/, found!.conduit);
    set(new RegExp(`^${conduitFillData.conductors[found!.wire].label}`), String(found!.count));
    const { citation, note } = conduitFillData.rules!.roundUp;
    expect(note).not.toBe("");
    expect(screen.getByTestId("live-round-up").textContent).toBe(`${LABELS.roundUpApplied}: ${citation}. ${note}`);
  });
});
