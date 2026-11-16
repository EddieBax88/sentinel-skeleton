// Step-by-step labels, look-up choices, keyword choices by route, and end-screen units.
// Runs the shipped Data_Sets through the real screens; wrong-choice rules also use the fixtures.

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { fictionalBoxFill } from "../../test/fixtures/fictionalBoxFill";
import { fictionalConduit } from "../../test/fixtures/fictionalConduit";
import { fictionalMotor } from "../../test/fixtures/fictionalMotor";
import { boxFillData } from "../data/boxFill.data";
import { conduitFillData } from "../data/conduitFill.data";
import { motorData } from "../data/motor.data";
import { buildBoxFill } from "../logic/calc/boxFill";
import { buildConduitFill } from "../logic/calc/conduitFill";
import { buildMotor } from "../logic/calc/motor";
import { lookUpLabel } from "../logic/labels";
import { minimumAnswer } from "../logic/minimumAnswer";
import { buildOptions, buildPools, tableRowKey } from "../logic/options";
import { createCalcRegistry, dataSetFor, type AnyDataSet, type CalculatorEntry } from "../logic/registry";
import { availableMethods, defaultMethod, trailFor, trailRows } from "../logic/trailSets";
import { LiveCalculator, presetItems } from "./LiveCalculator";
import { StepByStep } from "./StepByStep";

afterEach(cleanup);

const shipped: CalculatorEntry[] = [
  { plugin: buildBoxFill(boxFillData), dataSet: boxFillData },
  { plugin: buildConduitFill(conduitFillData), dataSet: conduitFillData },
  { plugin: buildMotor(motorData), dataSet: motorData },
];
const registry = createCalcRegistry(shipped);

/** Every Data_Set entry key and preset key of the shipped sets. */
const KEYS: string[] = (() => {
  const out = new Set<string>();
  for (const { dataSet } of shipped) {
    const root = dataSet as unknown as Record<string, unknown>;
    for (const value of Object.values(root)) {
      if (value !== null && typeof value === "object" && !Array.isArray(value)) {
        const v = value as Record<string, unknown>;
        // Entry maps hold objects with a label; presets hold objects with a label too.
        if (Object.values(v).every((e) => typeof e === "object" && e !== null && "label" in (e as object))) {
          for (const k of Object.keys(v)) out.add(k);
        }
      }
    }
  }
  // A key that is also an ordinary phrase in a founder trail (for example "three-phase") is not a leak.
  const trailText = shipped
    .flatMap(({ dataSet }) =>
      [dataSet.trails.index, dataSet.trails.toc].flatMap((t) => (t ? [t.keyword, ...t.legs.flat().map((s) => s.value)] : [])),
    )
    .join(" ")
    .toLowerCase();
  return [...out].filter((k) => !trailText.includes(k.toLowerCase()));
})();

function pageText(): string {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const parts: string[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) parts.push(n.textContent ?? "");
  return parts.join(" ");
}

function expectNoKeys() {
  const text = pageText();
  expect(text).not.toContain("|");
  for (const key of KEYS) {
    expect(text, `key "${key}" on screen`).not.toMatch(new RegExp(`(?<![\\w-])${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`));
  }
}

const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

function buttonTexts(): string[] {
  return screen
    .queryAllByRole("button")
    .map((b) => b.textContent ?? "")
    .filter((t) => t !== "" && !/Back to the Live|Check/.test(t));
}


/** Runs one shipped preset to the end screen, checking the page after every step. */
function runPreset(calcId: string) {
  const ds = dataSetFor(registry, calcId) as AnyDataSet;
  const presets = presetItems(ds);
  const preset = presets[0]!;
  const plugin = shipped.find((e) => e.dataSet === ds)!.plugin;
  const fields = preset.fields!;
  const result = plugin.calculate(fields);
  if (result.kind !== "ok") throw new Error("expected ok");
  render(
    <StepByStep
      registry={registry}
      calcId={calcId}
      presetId={preset.id}
      presetFields={fields}
      onBackToLive={() => {}}
    />,
  );
  expectNoKeys();
  const method = defaultMethod(ds.trails);
  for (const row of trailRows(trailFor(ds.trails, method))) {
    click(row.answer);
    expectNoKeys();
  }
  for (const item of ds.stages.lookUp) {
    const used = result.usedKeys[item.usedKeyOutput] ?? result.usedKeys[Object.keys(result.usedKeys).find((k) => k.startsWith(`${item.usedKeyOutput}:`)) as string];
    click(lookUpLabel(ds, item.group, used as string));
    expectNoKeys();
  }
  fireEvent.change(screen.getByRole("textbox"), { target: { value: String(result.numbers[ds.stages.doMath.targetOutput]) } });
  click("Check");
  expectNoKeys();
  for (const item of ds.stages.pickSize) {
    const best = minimumAnswer(result.candidates[item.candidatesOutput] ?? [], item.direction)!;
    click(best.label);
    expectNoKeys();
  }
  return { ds, result };
}

describe("no Data_Set key on screen", () => {
  it.each(shipped.map((e) => e.dataSet.calcId))("Work it step by step shows no key for %s, start to end", (id) => {
    runPreset(id);
    expect(screen.getByTestId("step-end-screen")).toBeTruthy();
    expectNoKeys();
  });

  it.each(shipped.map((e) => e.dataSet.calcId))("the Live calculator shows no key for %s", (id) => {
    const ds = dataSetFor(registry, id) as AnyDataSet;
    render(<LiveCalculator registry={registry} calcId={id} buildMode="production" />);
    expectNoKeys();
    fireEvent.click(screen.getByRole("button", { name: presetItems(ds)[0]!.label }));
    expectNoKeys();
  });

  it("the end screen path and look-up buttons use labels", () => {
    runPreset(boxFillData.calcId);
    const path = screen.getByTestId("step-end-path").textContent ?? "";
    expect(path).toContain(boxFillData.boxes["sq-4-2-1-8"]!.label);
    expect(path).toContain(boxFillData.conductorSizes["12-awg"]!.label);
  });
});

describe("motor look-up choices", () => {
  it("offers more than one choice, each a row of the Data_Set, labeled by motor, voltage, and phase", () => {
    const ds = motorData;
    const plugin = shipped[2]!.plugin;
    const fields = presetItems(ds)[0]!.fields!;
    const result = plugin.calculate(fields);
    if (result.kind !== "ok") throw new Error("expected ok");
    render(
      <StepByStep registry={registry} calcId={ds.calcId} presetId="five-hp-motor" presetFields={fields} onBackToLive={() => {}} />,
    );
    for (const row of trailRows(trailFor(ds.trails, defaultMethod(ds.trails)))) click(row.answer);
    const rowLabels = ds.tableCurrents.map(
      (r) => `${ds.motors[r.motor]!.label}, ${ds.voltages[r.voltage]!.label}, ${ds.phases[r.phase]!.label}`,
    );
    const choices = buttonTexts().filter((t) => t !== "Back to the Live calculator");
    expect(choices.length).toBeGreaterThan(1);
    expect(choices.length - 1).toBeLessThanOrEqual(3);
    for (const c of choices) expect(rowLabels).toContain(c);
    expect(choices).toContain("5 HP, 230 V, Three-phase");
    // Wrong rows differ from the correct one by voltage or by motor rating.
    for (const c of choices.filter((t) => t !== "5 HP, 230 V, Three-phase")) {
      expect(c.startsWith("5 HP, 230 V")).toBe(false);
    }
  });

  it("keeps the same order for the whole run and uses fixture rows too", () => {
    const pools = buildPools([fictionalMotor], fictionalMotor);
    const row = fictionalMotor.tableCurrents[0]!;
    const correct = tableRowKey(row.motor, row.voltage, row.phase);
    const pool = pools.lookUp("tableCurrents");
    const a = buildOptions(correct, pool, "seed");
    const b = buildOptions(correct, pool, "seed");
    expect(a.values).toEqual(b.values);
    const keys = new Set(fictionalMotor.tableCurrents.map((r) => tableRowKey(r.motor, r.voltage, r.phase)));
    for (const v of a.values) expect(keys.has(v)).toBe(true);
    expect(a.values.length).toBeGreaterThan(1);
  });
});

describe("keyword choices by lookup method", () => {
  const sets: AnyDataSet[][] = [
    [boxFillData, conduitFillData, motorData],
    [fictionalBoxFill, fictionalConduit, fictionalMotor],
  ];
  const norm = (s: string) => s.trim().toLowerCase();

  for (const all of sets) {
    for (const current of all) {
      for (const route of ["index", "toc"] as const) {
        const trail = current.trails[route];
        if (trail === undefined) continue;
        it(`${current.calcId} on the ${route} route offers only same-route keywords`, () => {
          const pools = buildPools(all, current);
          const other = route === "index" ? "toc" : "index";
          const ownOther = current.trails[other]?.keyword;
          const sameRoute = all
            .filter((d) => d !== current)
            .map((d) => d.trails[route]?.keyword)
            .filter((k): k is string => k !== undefined)
            .map(norm);
          const extra = all.flatMap((d) => d.extraOptions?.keyword ?? []).map(norm);
          const otherRoute = all
            .filter((d) => d !== current)
            .map((d) => d.trails[other]?.keyword)
            .filter((k): k is string => k !== undefined)
            .map(norm);
          const { values } = buildOptions(trail.keyword, pools.keyword(route), `${current.calcId}|${route}`);
          const wrong = values.filter((v) => norm(v) !== norm(trail.keyword));
          expect(wrong.length).toBeLessThanOrEqual(3);
          for (const w of wrong) {
            expect([...sameRoute, ...extra]).toContain(norm(w));
            if (ownOther !== undefined) expect(norm(w)).not.toBe(norm(ownOther));
            // A keyword that belongs only to the other method is never offered.
            if (!sameRoute.includes(norm(w)) && !extra.includes(norm(w))) expect(otherRoute).not.toContain(norm(w));
          }
        });
      }
    }
  }

  it("never offers 'box fill' on the Index route for box fill", () => {
    const pools = buildPools([boxFillData, conduitFillData, motorData], boxFillData);
    const { values } = buildOptions(boxFillData.trails.index!.keyword, pools.keyword("index"), "x");
    expect(values.map(norm)).not.toContain("box fill");
    expect(values.map(norm)).not.toContain("motors");
  });

  it("every shipped route has at least one wrong keyword choice", () => {
    const all = [boxFillData, conduitFillData, motorData];
    for (const d of all) {
      const pools = buildPools(all, d);
      for (const route of availableMethods(d.trails)) {
        expect(buildOptions(d.trails[route]!.keyword, pools.keyword(route), "s").short).toBe(false);
      }
    }
  });
});

describe("end screen units", () => {
  const unitOf: Record<string, string> = {
    [boxFillData.calcId]: "cu in.",
    [conduitFillData.calcId]: "sq in.",
    [motorData.calcId]: "A",
  };
  const count = (text: string, unit: string) =>
    (text.match(new RegExp(`(?<![\\w.])${unit.replace(/\./g, "\\.")}(?![\\w])`, "g")) ?? []).length;

  it.each(shipped.map((e) => e.dataSet.calcId))("%s shows the unit once beside the number", (id) => {
    runPreset(id);
    const unit = unitOf[id]!;
    const answer = screen.getByTestId("step-end-answer").textContent ?? "";
    const firstSegment = answer.split("; ")[0]!;
    expect(count(firstSegment, unit)).toBe(1);
    expect(firstSegment).not.toContain("(");
    const row = screen.getAllByTestId("step-end-row").find((r) => (r.textContent ?? "").startsWith("Do the math"))!;
    // The picks span only: the founder's "why" line beside it may name the unit on its own.
    const doMath = row.querySelector('[data-testid="step-end-picks"]')!.textContent ?? "";
    expect(count(doMath, unit)).toBe(1);
    expect(doMath).toMatch(/\d/);
  });

  it("uses plain labels for the size lines", () => {
    runPreset(boxFillData.calcId);
    expect(screen.getByTestId("step-end-answer").textContent).toContain("Smallest box that fits: ");
    expect(screen.getByTestId("step-end-answer").textContent).not.toContain("Pick the");
    cleanup();
    runPreset(conduitFillData.calcId);
    expect(screen.getByTestId("step-end-answer").textContent).toContain("Smallest trade size that fits: ");
    cleanup();
    runPreset(motorData.calcId);
    const a = screen.getByTestId("step-end-answer").textContent ?? "";
    expect(a).toContain("Smallest conductor that passes: ");
    expect(a).toContain("Largest breaker allowed: ");
  });
});

