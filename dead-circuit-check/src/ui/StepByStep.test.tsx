// "Work it step by step" component tests. Fictional fixture only.
// Validates: Requirements 13.3, 13.4, 13.5, 13.6, 13.7, 13.10, 13.11, 13.12, 13.16, 21.4

import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { fictionalConduit } from "../../test/fixtures/fictionalConduit";
import type { ConduitFillDataSet } from "../data/types";
import { buildConduitFill } from "../logic/calc/conduitFill";
import type { Fields } from "../logic/fields";
import { minimumAnswer } from "../logic/minimumAnswer";
import { createCalcRegistry } from "../logic/registry";
import { defaultMethod, trailFor, trailRows } from "../logic/trailSets";
import { StepByStep } from "./StepByStep";

const PRESET_ID = "fixture-preset";
const WHY_FIND = "Fictional why: the keyword leads to the right article.";

function withWhy(): ConduitFillDataSet {
  const base = fictionalConduit.presets[PRESET_ID]!;
  return {
    ...fictionalConduit,
    presets: { ...fictionalConduit.presets, [PRESET_ID]: { ...base, why: { findRule: WHY_FIND } } },
  };
}

function setup(ds: ConduitFillDataSet = fictionalConduit) {
  const plugin = buildConduitFill(ds);
  const registry = createCalcRegistry([{ plugin, dataSet: ds }]);
  const preset = ds.presets[PRESET_ID]!;
  const fields: Record<string, string | number> = { conduit: preset.conduit };
  for (const [k, n] of Object.entries(preset.conductors)) fields[`conductors.${k}`] = n;
  const onBackToLive = vi.fn();
  const view = render(
    <StepByStep
      registry={registry}
      calcId={ds.calcId}
      presetId={PRESET_ID}
      presetFields={fields as Fields}
      onBackToLive={onBackToLive}
    />,
  );
  const result = plugin.calculate(fields);
  if (result.kind !== "ok") throw new Error("expected ok");
  return { ds, result, view, onBackToLive };
}

const heading = () => screen.getByRole("heading", { level: 2 }).textContent;
const optionButtons = () => within(screen.getByRole("group")).getAllByRole("button");
const optionTexts = () => optionButtons().map((b) => b.textContent as string);
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

function walkFindRule(ds: ConduitFillDataSet) {
  const rows = trailRows(trailFor(ds.trails, defaultMethod(ds.trails)));
  for (const row of rows) click(row.answer);
}

function walkLookUp() {
  click("Fixture wire 1");
  click("Fixture tube 2");
}

function typeAndCheck(text: string) {
  fireEvent.change(screen.getByLabelText("Fixture total area"), { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "Check" }));
}

describe("StepByStep Stages", () => {
  it("starts at Find the rule, accepts each correct pick, and moves on", () => {
    const { ds } = setup();
    expect(heading()).toBe("Find the rule");
    walkFindRule(ds);
    expect(heading()).toBe("Look up the value");
    walkLookUp();
    expect(heading()).toBe("Do the math");
  });

  it("rejects a wrong pick with a message and lets the user try again", () => {
    const { ds } = setup();
    const wrong = optionTexts().find((t) => t !== "Fixture tubes") as string;
    fireEvent.click(screen.getByRole("button", { name: wrong }));
    expect(screen.getByTestId("stage-verdict").getAttribute("data-kind")).toBe("wrong");
    expect(heading()).toBe("Find the rule");
    walkFindRule(ds);
    expect(heading()).toBe("Look up the value");
  });

  it("rejects a wrong look-up pick and accepts the right one on the next try", () => {
    const { ds } = setup();
    walkFindRule(ds);
    const wrong = optionTexts().find((t) => t !== "Fixture wire 1") as string;
    click(wrong);
    expect(screen.getByTestId("stage-verdict").getAttribute("data-kind")).toBe("wrong");
    expect(heading()).toBe("Look up the value");
    click("Fixture wire 1");
    expect(screen.queryByTestId("stage-verdict")?.getAttribute("data-kind")).not.toBe("wrong");
  });

  it("rejects a wrong number and accepts the right one", () => {
    const { ds, result } = setup();
    walkFindRule(ds);
    walkLookUp();
    typeAndCheck(String(result.numbers.totalArea + 1));
    expect(screen.getByTestId("stage-verdict").getAttribute("data-kind")).toBe("wrong");
    expect(heading()).toBe("Do the math");
    typeAndCheck(String(result.numbers.totalArea));
    expect(heading()).toBe("Pick the size");
  });

  it("shows the precision in words", () => {
    const { ds } = setup();
    walkFindRule(ds);
    walkLookUp();
    expect(screen.getByTestId("precision-words").textContent).toBe("three decimal places (fictional)");
  });

  it.each([
    ["no decimals", (n: number) => n.toFixed(0)],
    ["one decimal", (n: number) => n.toFixed(1)],
    ["three decimals", (n: number) => n.toFixed(3)],
  ])("accepts the same number typed with %s", (_name, fmt) => {
    const { ds, result } = setup();
    walkFindRule(ds);
    walkLookUp();
    typeAndCheck(fmt(result.numbers.totalArea as number));
    expect(heading()).toBe("Pick the size");
  });

  it("rejects text that is not a number without advancing", () => {
    const { ds } = setup();
    walkFindRule(ds);
    walkLookUp();
    typeAndCheck("abc");
    expect(screen.getByTestId("number-error")).toBeTruthy();
    expect(heading()).toBe("Do the math");
  });

  it("finishes on the end screen after the smallest passing size", () => {
    const { ds, result, onBackToLive } = setup();
    walkFindRule(ds);
    walkLookUp();
    typeAndCheck(String(result.numbers.totalArea));
    const best = minimumAnswer(result.candidates.conduit ?? [], "min");
    click(best!.label);
    expect(screen.getByTestId("step-end-screen")).toBeTruthy();
    expect(screen.getByTestId("step-end-citation").textContent).toContain(ds.citation);
    fireEvent.click(screen.getByRole("button", { name: "Back to the Live calculator" }));
    expect(onBackToLive).toHaveBeenCalledTimes(1);
  });
});

describe("StepByStep Diagram", () => {
  it("fills in as Stages are accepted", () => {
    const { ds, result } = setup();
    const diagram = () => screen.getByTestId("step-diagram");
    expect(within(diagram()).queryAllByTestId("conductor-circle")).toHaveLength(0);
    walkFindRule(ds);
    expect(within(diagram()).queryAllByTestId("conductor-circle")).toHaveLength(0);
    walkLookUp();
    expect(within(diagram()).queryAllByTestId("conductor-circle")).toHaveLength(0);
    const beforeMath = diagram().textContent;
    typeAndCheck(String(result.numbers.totalArea));
    // The 3 conductors of the Preset are drawn once the math is accepted.
    expect(within(diagram()).getAllByTestId("conductor-circle")).toHaveLength(3);
    expect(diagram().textContent).not.toBe(beforeMath);
  });
});

describe("StepByStep Why_Sentence", () => {
  it("shows no sentence when the Preset has none", () => {
    const { ds } = setup();
    walkFindRule(ds);
    expect(screen.getByTestId("stage-verdict").textContent).toBe("Correct.");
  });

  it("shows the sentence after its Stage when the Preset has one", () => {
    const { ds } = setup(withWhy());
    walkFindRule(ds);
    expect(screen.getByTestId("stage-verdict").textContent).toBe(`Correct. ${WHY_FIND}`);
  });

  it("lists only written sentences on the end screen", () => {
    const { ds, result } = setup(withWhy());
    walkFindRule(ds);
    walkLookUp();
    typeAndCheck(String(result.numbers.totalArea));
    click(minimumAnswer(result.candidates.conduit ?? [], "min")!.label);
    const sentences = screen.getAllByTestId("step-end-why");
    expect(sentences).toHaveLength(1);
    expect(sentences[0]!.textContent).toBe(WHY_FIND);
  });
});

describe("StepByStep wrong options", () => {
  it("draws keyword options only from founder data, with at most three wrong", () => {
    setup();
    const founder = new Set([
      fictionalConduit.trails.toc!.keyword,
      ...(fictionalConduit.extraOptions?.keyword ?? []),
    ]);
    const texts = optionTexts();
    expect(texts).toContain("Fixture tubes");
    for (const t of texts) expect(founder.has(t)).toBe(true);
    expect(texts.length - 1).toBeLessThanOrEqual(3);
    expect(texts.length).toBeGreaterThan(1);
  });

  it("draws look-up options only from the Data_Set entries, with at most three wrong", () => {
    const { ds } = setup();
    walkFindRule(ds);
    const texts = optionTexts();
    expect(texts).toContain("Fixture wire 1");
    const labels = Object.values(ds.conductors).map((c) => c.label);
    for (const t of texts) expect(labels).toContain(t);
    expect(texts.length - 1).toBeLessThanOrEqual(3);
  });

  it("draws size options only from the candidate list, with at most three wrong", () => {
    const { ds, result } = setup();
    walkFindRule(ds);
    walkLookUp();
    typeAndCheck(String(result.numbers.totalArea));
    const labels = (result.candidates.conduit ?? []).map((c) => c.label);
    const texts = optionTexts();
    for (const t of texts) expect(labels).toContain(t);
    expect(texts.length - 1).toBeLessThanOrEqual(3);
    expect(texts).toContain(minimumAnswer(result.candidates.conduit ?? [], "min")!.label);
  });
});
