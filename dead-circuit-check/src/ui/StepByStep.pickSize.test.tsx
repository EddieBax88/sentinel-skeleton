// Pick the size Stage: smallest passing size advances, a size that fits but is not the
// smallest gets the helpful line (and an announcement) without advancing, a size that does
// not fit gets the wrong message, and the breaker uses the largest-passing direction.
// Fictional fixtures only.
// Validates: Requirements 13.9, 23.1, 23.2, 23.3, 23.4, 23.6, 21.12

import { fireEvent, render, screen } from "@testing-library/react";
import { useReducer } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fictionalConduit } from "../../test/fixtures/fictionalConduit";
import { fictionalMotor } from "../../test/fixtures/fictionalMotor";
import { PROSE } from "../copy/strings";
import { resetWrongPickLines } from "../logic/wrongPickLine";
import { buildConduitFill } from "../logic/calc/conduitFill";
import { buildMotor } from "../logic/calc/motor";
import type { Candidate } from "../logic/calc/result";
import { lookUpLabel } from "../logic/labels";
import { minimumAnswer } from "../logic/minimumAnswer";
import { buildPools } from "../logic/options";
import type { AnyDataSet } from "../logic/registry";
import { initialStepState, stepReducer } from "../logic/stageEngine";
import type { CalcOk, StepContext, StepEvent, StepState } from "../logic/stageEngine";
import { AnnouncerContext } from "./providers";
import { StepStage } from "./StepStage";

const WRONG = "That is not it. Try again.";

beforeEach(() => resetWrongPickLines());

function okResult(r: ReturnType<ReturnType<typeof buildConduitFill>["calculate"]>): CalcOk {
  if (r.kind !== "ok") throw new Error("expected ok");
  return r;
}

function Harness({ ctx, ds, start }: { ctx: StepContext; ds: AnyDataSet; start: StepState }) {
  const [state, dispatch] = useReducer((s: StepState, e: StepEvent) => stepReducer(s, e, ctx), start);
  const pools = buildPools([ds], ds);
  return (
    <>
      <output data-testid="probe" data-stage={state.stage} data-within={state.within.length} />
      <StepStage state={state} ctx={ctx} pools={pools} dispatch={dispatch} lookUpLabel={(g, k) => lookUpLabel(ds, g, k)} />
    </>
  );
}

function mount(ctx: StepContext, ds: AnyDataSet) {
  const announce = vi.fn();
  const start: StepState = {
    ...initialStepState(ds.calcId, "fixture-preset", "toc" in ds.trails && !ds.trails.index ? "toc" : "index"),
    stage: "pickSize",
  };
  render(
    <AnnouncerContext.Provider value={announce}>
      <Harness ctx={ctx} ds={ds} start={start} />
    </AnnouncerContext.Provider>,
  );
  return announce;
}

const probe = () => screen.getByTestId("probe");
const click = (label: string) => fireEvent.click(screen.getByRole("button", { name: label }));
const verdict = () => screen.queryByTestId("stage-verdict");

/** Labels of the candidate options that are shown, split by whether they fit. */
function optionLabels(): string[] {
  return screen.getAllByRole("button").map((b) => b.textContent ?? "");
}

describe("Pick the size: conduit (smallest passing size)", () => {
  const ds = fictionalConduit;
  const plugin = buildConduitFill(ds);
  // 3 x wire-1 + 2 x wire-2: tubes 1 and 2 are over; 3, 4, 5 fit. Smallest passing is tube 3.
  const result = okResult(
    plugin.calculate({
      conduit: "fixture-tube-2",
      "conductors.fixture-wire-1": 3,
      "conductors.fixture-wire-2": 2,
    }),
  );
  const ctx: StepContext = { result, trails: ds.trails, stages: ds.stages };
  const cands = result.candidates.conduit as Candidate[];
  const labelOf = (key: string) => (cands.find((c) => c.key === key) as Candidate).label;

  it("starts from a result where the smallest passing size is not the only fitting size", () => {
    expect(minimumAnswer(cands, "min")?.key).toBe("fixture-tube-3");
    expect(cands.filter((c) => c.status === "within").length).toBeGreaterThan(1);
    expect(cands.some((c) => c.status !== "within")).toBe(true);
  });

  it("accepts the smallest passing size and the Stage advances", () => {
    const announce = mount(ctx, ds);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Pick the size");
    click(labelOf("fixture-tube-3"));
    expect(probe().getAttribute("data-stage")).toBe("done");
    expect(announce).toHaveBeenCalledWith("Correct.");
  });

  it("shows the helpful line, announces it, and does not advance for a fitting size that is not the smallest", () => {
    const announce = mount(ctx, ds);
    expect(optionLabels()).toContain(labelOf("fixture-tube-4"));
    click(labelOf("fixture-tube-4"));
    expect(verdict()?.textContent).toBe(PROSE.pickSizeSmallest);
    expect(verdict()?.getAttribute("data-kind")).toBe("notMinimum");
    expect(announce).toHaveBeenCalledWith(PROSE.pickSizeSmallest);
    expect(probe().getAttribute("data-stage")).toBe("pickSize");
    expect(probe().getAttribute("data-within")).toBe("0");
    // The user can pick again and then advance.
    click(labelOf("fixture-tube-3"));
    expect(probe().getAttribute("data-stage")).toBe("done");
  });

  it("shows the wrong message for a size that does not fit, and does not advance", () => {
    const announce = mount(ctx, ds);
    expect(optionLabels()).toContain(labelOf("fixture-tube-2"));
    click(labelOf("fixture-tube-2"));
    expect(verdict()?.textContent).toBe(`${WRONG} ${PROSE.wrongPickLine1}`);
    expect(verdict()?.getAttribute("data-kind")).toBe("wrong");
    expect(screen.getByTestId("wrong-pick-extra").textContent).toBe(PROSE.wrongPickLine1);
    expect(announce).toHaveBeenCalledWith(`${WRONG} ${PROSE.wrongPickLine1}`);
    expect(probe().getAttribute("data-stage")).toBe("pickSize");
    click(labelOf("fixture-tube-2"));
    expect(verdict()?.textContent).toBe(`${WRONG} ${PROSE.wrongPickLine2}`);
    expect(screen.getByTestId("wrong-pick-extra").textContent).toBe(PROSE.wrongPickLine2);
    expect(announce).toHaveBeenCalledWith(`${WRONG} ${PROSE.wrongPickLine2}`);
  });
});

describe("Pick the size: motor (smallest conductor, largest breaker)", () => {
  const ds = fictionalMotor;
  const plugin = buildMotor(ds);
  const result = okResult(
    plugin.calculate({ motor: "fixture-motor-a", voltage: "fixture-volt-a", phase: "fixture-phase-a" }),
  );
  const ctx: StepContext = { result, trails: ds.trails, stages: ds.stages };
  const conductors = result.candidates.conductor as Candidate[];
  const breakers = result.candidates.breaker as Candidate[];
  const bestConductor = minimumAnswer(conductors, "min") as Candidate;
  const bestBreaker = minimumAnswer(breakers, "max") as Candidate;

  it("uses the smallest-passing direction for the conductor and the largest-passing direction for the breaker", () => {
    expect(ds.stages.pickSize.map((p) => p.direction)).toEqual(["min", "max"]);
    const fitBreakers = breakers.filter((b) => b.status === "within");
    expect(fitBreakers.length).toBeGreaterThan(1);
    expect(bestBreaker.order).toBe(Math.max(...fitBreakers.map((b) => b.order)));
    const fitConductors = conductors.filter((c) => c.status === "within");
    expect(bestConductor.order).toBe(Math.min(...fitConductors.map((c) => c.order)));
  });

  it("accepts the smallest conductor, then opens the breaker pick", () => {
    mount(ctx, ds);
    click(bestConductor.label);
    expect(probe().getAttribute("data-stage")).toBe("pickSize");
    expect(probe().getAttribute("data-within")).toBe("1");
    expect(screen.getByText(ds.stages.pickSize[1]!.prompt)).toBeTruthy();
  });

  it("accepts the largest passing breaker and finishes", () => {
    mount(ctx, ds);
    click(bestConductor.label);
    click(bestBreaker.label);
    expect(probe().getAttribute("data-stage")).toBe("done");
  });

  it("gives the largest-size helpful line for a passing breaker that is not the largest", () => {
    const announce = mount(ctx, ds);
    click(bestConductor.label);
    const smallerFit = breakers.find((b) => b.status === "within" && b.key !== bestBreaker.key) as Candidate;
    expect(optionLabels()).toContain(smallerFit.label);
    click(smallerFit.label);
    expect(verdict()?.textContent).toBe(PROSE.pickSizeLargest);
    expect(announce).toHaveBeenCalledWith(PROSE.pickSizeLargest);
    expect(probe().getAttribute("data-stage")).toBe("pickSize");
    expect(probe().getAttribute("data-within")).toBe("1");
  });

  it("shows the wrong message for a breaker that does not pass", () => {
    mount(ctx, ds);
    click(bestConductor.label);
    const over = breakers.find((b) => b.status !== "within") as Candidate;
    expect(over).toBeDefined();
    expect(optionLabels()).toContain(over.label);
    click(over.label);
    expect(verdict()?.textContent).toBe(`${WRONG} ${PROSE.wrongPickLine1}`);
    expect(probe().getAttribute("data-stage")).toBe("pickSize");
  });
});
