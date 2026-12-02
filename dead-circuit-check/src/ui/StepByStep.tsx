import { useAudio } from "@sentinel/ghost-voltage";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { PluginRegistry } from "@sentinel/skeleton-core";
import { PROSE } from "../copy/strings";
import type { ConduitFillDataSet } from "../data/types";
import { toDiagramVM } from "../logic/diagramModel";
import type { CalcOk, DiagramKind } from "../logic/diagramModel";
import { parseFields as parseConduitFields } from "../logic/calc/conduitFill";
import type { CalcResult } from "../logic/calc/result";
import type { Fields } from "../logic/fields";
import { answerLabel, labelAccepted, lookUpLabel } from "../logic/labels";
import { parseTypedNumber } from "../logic/numberCompare";
import { formatOutput, unitFor } from "../logic/resultRows";
import { minimumAnswer } from "../logic/minimumAnswer";
import { buildPools } from "../logic/options";
import { dataSetFor, listCalculators } from "../logic/registry";
import type { AnyDataSet } from "../logic/registry";
import { endResult } from "../logic/endResult";
import { buildRungModel } from "../logic/rungModel";
import { initialStepState, stepReducer } from "../logic/stageEngine";
import type { StageId, StepContext, StepEvent, StepState } from "../logic/stageEngine";
import { METHOD_LABELS, availableMethods, defaultMethod, rowsFor } from "../logic/trailSets";
import type { Method } from "../logic/trailSets";
import { BoxDiagram } from "./diagrams/BoxDiagram";
import { ConduitDiagram } from "./diagrams/ConduitDiagram";
import { MotorDiagram } from "./diagrams/MotorDiagram";
import { metaFor } from "./LiveCalculator";
import { useLights } from "./lights";
import { RadioChoice } from "./RadioChoice";
import { PageColumn } from "./PageColumn";
import { followParts, scrollToTop } from "./followRun";
import { useReducedMotion } from "./useReducedMotion";
import { RungPanel } from "./RungPanel";
import { StepEndScreen } from "./StepEndScreen";
import { StepStage } from "./StepStage";
import { RUN_HOLD_MS, RUN_POLL_MS, lineDone } from "../logic/ghostRun";
import { useStepDemo, type DemoBinding } from "./useStepDemo";
import { TARGET_CLASS } from "./layout";

// Screen-local generic copy. No NEC content, no step counts, no outcome promises.
const COPY = {
  choosePreset: "Choose a preset to start.",
  cannotStart: "This preset cannot be worked step by step right now.",
  leave: "Back to the Live calculator",
  methodLabel: "Method",
  answerJoin: "; ",
} as const;

export interface StepByStepProps {
  /** Calculators are read from this registry only. */
  registry: PluginRegistry;
  calcId: string;
  /** Key of the Preset in the Data_Set. The only kind of problem this screen accepts. */
  presetId: string | null;
  /** The form values of that Preset. Typed or edited values are never passed in. */
  presetFields: Fields | null;
  /** Returns to the Live calculator with the same Preset. */
  onBackToLive: () => void;
  /** Focus the first Stage heading on open. App turns it off for a page opened by a link. */
  focusFirst?: boolean;
  /** Gives the screen the run controls of the judge demo, when set. */
  demo?: DemoBinding;
  /** Changes with each demo run (or fresh start), so a new run starts a fresh screen. It stays after the run ends. */
  runKey?: number | string;
  /** The Preset choice. It sits in the right column, above the Preset label and the picture. */
  presetChoice?: ReactNode;
  /** Starts this Preset fresh. Given to the end screen's "Your turn" button, which shows only after a run. */
  onRestart?: () => void;
}

function kindOf(ds: AnyDataSet): DiagramKind {
  if ("boxes" in ds) return "box";
  if ("conduits" in ds) return "conduit";
  return "motor";
}

/** Reached: the Stage is accepted, or the whole flow is done. */
function reached(state: StepState, stage: StageId): boolean {
  return state.stage === "done" || state.accepted[stage] !== undefined;
}

/**
 * The result as the user has earned it so far. Numbers and part states stay hidden
 * until the Stage that produces them is accepted, so the Diagram fills in step by step.
 */
function revealedResult(full: CalcOk, state: StepState, kind: DiagramKind): CalcOk {
  const mathDone = reached(state, "doMath");
  const sizeDone = reached(state, "pickSize");
  const lookedUp = reached(state, "lookUp");
  const statusShown = kind === "motor" ? sizeDone : mathDone;

  const numbers: Record<string, number> = {};
  if (mathDone) Object.assign(numbers, full.numbers);
  else if (kind === "motor" && lookedUp && full.numbers.tableCurrent !== undefined) {
    numbers.tableCurrent = full.numbers.tableCurrent;
  }

  const base = {
    ...full,
    numbers,
    parts: full.parts.map((p) => ({ ...p, status: statusShown ? p.status : null })),
    overall: statusShown ? full.overall : null,
  };
  if (full.breakdown === undefined) return base;
  return { ...base, breakdown: mathDone ? full.breakdown : {} };
}

/** The label without a trailing "(unit)" when that bracket only repeats the unit shown beside the number. */
function withoutUnit(label: string, unit: string): string {
  if (unit === "") return label;
  const match = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(label);
  return match !== null && match[2].trim() === unit ? (match[1] as string) : label;
}

/** The typed Do the math number, shown with its unit and formatted like the result list. */
function withUnitOnNumber(
  accepted: StepState["accepted"],
  ctx: StepContext,
  kind: DiagramKind,
): StepState["accepted"] {
  const typed = accepted.doMath;
  if (typed === undefined) return accepted;
  const target = ctx.stages.doMath.targetOutput;
  return {
    ...accepted,
    doMath: typed.map((text) => {
      const parsed = parseTypedNumber(text);
      return parsed.ok ? (formatOutput(kind, target, parsed.value) ?? text) : text;
    }),
  };
}

/** One line for the end screen: the typed number and each minimum size. */
function answerLine(full: CalcOk, ctx: StepContext, kind: DiagramKind): string {
  const parts: string[] = [];
  const target = ctx.stages.doMath;
  const shownValue = formatOutput(kind, target.targetOutput, full.numbers[target.targetOutput]);
  if (shownValue !== null) {
    parts.push(`${withoutUnit(target.targetLabel, unitFor(kind, target.targetOutput))}: ${shownValue}`);
  }
  for (const item of ctx.stages.pickSize) {
    const best = minimumAnswer(full.candidates[item.candidatesOutput] ?? [], item.direction);
    if (best !== null) parts.push(`${answerLabel(item.candidatesOutput) ?? item.prompt}: ${best.label}`);
  }
  return parts.join(COPY.answerJoin);
}

/** "Work it step by step" screen for one Preset. No timer, no best time, no storage. */
export function StepByStep(props: StepByStepProps) {
  const plugin = listCalculators(props.registry).find((p) => p.id === props.calcId);
  const dataSet = dataSetFor(props.registry, props.calcId);
  if (!plugin || !dataSet || props.presetId === null || props.presetFields === null) {
    return (
      <PageColumn>
        {props.presetChoice}
        <p data-testid="step-choose-preset" className="text-ink">{COPY.choosePreset}</p>
      </PageColumn>
    );
  }
  const result: CalcResult = plugin.calculate(props.presetFields);
  if (result.kind !== "ok") {
    return (
      <PageColumn>
        {props.presetChoice}
        <p data-testid="step-cannot-start" className="text-ink">{COPY.cannotStart}</p>
      </PageColumn>
    );
  }
  return (
    <StepBody
      // A different Calculator or Preset starts a fresh run.
      key={`${props.calcId}|${props.presetId}|${props.runKey ?? 0}`}
      registry={props.registry}
      calcId={props.calcId}
      presetId={props.presetId}
      dataSet={dataSet}
      result={result}
      presetFields={props.presetFields}
      onBackToLive={props.onBackToLive}
      focusFirst={props.focusFirst !== false}
      demo={props.demo}
      presetChoice={props.presetChoice}
      onRestart={props.onRestart}
    />
  );
}

interface StepBodyProps {
  registry: PluginRegistry;
  calcId: string;
  presetId: string;
  dataSet: AnyDataSet;
  result: CalcOk;
  presetFields: Fields;
  onBackToLive: () => void;
  focusFirst: boolean;
  demo: DemoBinding | undefined;
  presetChoice: ReactNode;
  onRestart: (() => void) | undefined;
}

function StepBody({
  registry,
  calcId,
  presetId,
  dataSet,
  result,
  presetFields,
  onBackToLive,
  focusFirst,
  demo,
  presetChoice,
  onRestart,
}: StepBodyProps) {
  const kind = kindOf(dataSet);
  const why = (dataSet.presets as Record<string, { why?: StepContext["why"] }>)[presetId]?.why;

  const ctx: StepContext = useMemo(
    () => ({
      result,
      trails: dataSet.trails,
      stages: dataSet.stages,
      ...(why !== undefined ? { why } : {}),
    }),
    [result, dataSet, why],
  );

  const pools = useMemo(() => {
    const all = listCalculators(registry)
      .map((p) => dataSetFor(registry, p.id))
      .filter((d): d is AnyDataSet => d !== undefined);
    return buildPools(all, dataSet);
  }, [registry, dataSet]);

  const [state, setState] = useState<StepState>(() =>
    initialStepState(calcId, presetId, defaultMethod(dataSet.trails)),
  );
  const dispatch = useCallback(
    (event: StepEvent) => setState((s) => stepReducer(s, event, ctx)),
    [ctx],
  );

  // True once a run has played the whole path to its end screen. A learner's own finish never sets it,
  // and neither does a run that was stopped. A new run, Preset, Calculator, or Mode starts a new body.
  const [ranToEnd, setRanToEnd] = useState(false);
  const bound = useMemo<DemoBinding | undefined>(
    () =>
      demo === undefined
        ? undefined
        : {
            runId: demo.runId,
            onEnd: (reachedEnd?: boolean) => {
              if (reachedEnd === true) setRanToEnd(true);
              demo.onEnd(reachedEnd);
            },
          },
    [demo],
  );
  const demoView = useStepDemo(bound, state, ctx, dispatch);

  const leave = () => {
    // Drops picks that were not accepted, then returns to the Live calculator.
    dispatch({ type: "leave" });
    onBackToLive();
  };

  const lookUpLabelOf = useCallback(
    (group: string, key: string) => lookUpLabel(dataSet, group, key),
    [dataSet],
  );
  const pathPicks = labelAccepted(dataSet, result, dataSet.stages, withUnitOnNumber(state.accepted, ctx, kind));
  const methods = availableMethods(dataSet.trails);
  const shown = revealedResult(result, state, kind);

  let diagram = null;
  if (kind === "box") {
    diagram = <BoxDiagram result={shown} calcLabel={dataSet.calcLabel} />;
  } else {
    const vm = toDiagramVM(shown, { kind, calcLabel: dataSet.calcLabel });
    if (kind === "conduit") {
      const ds = dataSet as ConduitFillDataSet;
      const parsed = parseConduitFields(ds, presetFields);
      const counts = parsed.ok ? parsed.value.counts : {};
      const conductors = reached(state, "lookUp")
        ? Object.entries(ds.conductors)
            .filter(([key]) => (counts[key] ?? 0) > 0)
            .map(([key, c]) => ({ key, label: c.label, count: counts[key] ?? 0, area: c.area.value }))
        : [];
      diagram = (
        <ConduitDiagram vm={vm} allowedArea={shown.numbers.allowedArea ?? 0} conductors={conductors} />
      );
    } else {
      diagram = <MotorDiagram vm={vm} />;
    }
  }

  const presetLabel = (dataSet.presets as Record<string, { label: string }>)[presetId]?.label ?? presetId;

  // The Preset's count inputs, with the labels the Live calculator gives them, for Do the math
  // (founder change of Dec 1, 2026, item 16). Only counts above zero.
  const mathInputs = useMemo(() => {
    const meta = metaFor(dataSet);
    return Object.entries(presetFields)
      .filter(([key, value]) => typeof value === "number" && value > 0 && meta[key] !== undefined)
      .map(([key, value]) => ({ label: meta[key]?.label ?? key, value: String(value) }));
  }, [dataSet, presetFields]);

  const rung = useMemo(() => {
    if (state.stage !== "done") return null;
    const plugin = listCalculators(registry).find((p) => p.id === calcId);
    if (!plugin) return null;
    const end = endResult(plugin.calculate, presetFields, dataSet.stages.pickSize, state.accepted.pickSize ?? []);
    return buildRungModel({ kind, rows: rowsFor(dataSet.trails, state.method), result: end });
  }, [state.stage, state.method, state.accepted.pickSize, registry, calcId, presetFields, dataSet, kind]);

  // The end of the run: the sweep lights the Light, the page's lights come on, Ghost Voltage
  // says the end line, and Replay plays the sweep again. The lights go out when the screen goes.
  const lights = useLights();
  const audio = useAudio();
  const { say } = audio;
  const [run, setRun] = useState(1);
  const [lit, setLit] = useState(false);
  const onEnergize = useCallback(() => {
    setLit(true);
    lights.set(true);
  }, [lights]);
  const replay = () => {
    setLit(false);
    lights.set(false);
    setRun((n) => n + 1);
  };
  useEffect(() => {
    if (lit) say(PROSE.ghostEnd);
  }, [lit, say]);
  useEffect(() => () => lights.set(false), [lights]);

  // Page follow, for the run only: when the run opens a Stage, rings an Option, types, or ends, the page
  // scrolls just enough to keep Ghost Voltage's bubble and that control inside the window. A learner working
  // by hand never reaches this.
  const rootRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const following = demo !== undefined || ranToEnd;
  const aimedValue = demoView.aim?.value ?? null;
  const typing = demoView.typed !== null;
  useEffect(() => {
    if (!following) return;
    const root = rootRef.current;
    if (root === null || state.stage === "done") return;
    const control =
      root.querySelector("[data-ghost-aim]") ??
      root.querySelector("input[readonly]") ??
      root.querySelector('[role="group"] button, form input');
    followParts([root.querySelector(".dcc-say"), control], reducedMotion);
    // The Stage, the ringed Option, and the first typed character are the triggers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [following, state.stage, aimedValue, typing]);
  const ended = state.stage === "done";
  useEffect(() => {
    if (!following || !ended) return;
    const root = rootRef.current;
    if (root === null) return;
    followParts(
      [root.querySelector("#step-end-heading"), root.querySelector('[data-band="rung"]'), root.querySelector(".dcc-end-row")],
      reducedMotion,
    );
    // The end of the path, and the Light coming on, are the triggers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [following, ended, lit]);

  // The end of a run (Commit 6): when Ghost Voltage has said the end line (or after the bubble's hold with
  // Audio Off or no voice), the page scrolls once so the end bubble, the Answer, and the whole picture are
  // inside the window. A click or key press during the end line stops it, with no scroll. Never after a
  // learner's own finish, and never twice.
  const endScrolled = useRef(false);
  const latestAudio = useRef(audio);
  latestAudio.current = audio;
  useEffect(() => {
    if (!ranToEnd || !lit || endScrolled.current) return undefined;
    const startedAt = Date.now();
    const stop = () => {
      window.clearInterval(poll);
      document.removeEventListener("pointerdown", halt, true);
      document.removeEventListener("keydown", halt, true);
    };
    const halt = () => {
      stop();
      endScrolled.current = true;
      latestAudio.current.say([]);
    };
    const poll = window.setInterval(() => {
      const a = latestAudio.current;
      const speaking = a.on && a.canSpeak;
      if (!lineDone(PROSE.ghostEnd, Date.now() - startedAt, speaking, a.busy(), RUN_HOLD_MS)) return;
      stop();
      endScrolled.current = true;
      const root = rootRef.current;
      if (root === null) return;
      const answer = root.querySelector('[data-testid="step-end-answer"]');
      followParts([root.querySelector(".dcc-say"), answer?.parentElement, root.querySelector('[data-testid="step-diagram"]')], reducedMotion);
    }, RUN_POLL_MS);
    document.addEventListener("pointerdown", halt, true);
    document.addEventListener("keydown", halt, true);
    return stop;
    // The end of a run and the Light coming on are the triggers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ranToEnd, lit]);

  const presetLabelLine = (
    <p className="font-semibold text-ink" data-testid="step-preset-label">
      {presetLabel}
    </p>
  );
  const picture = <div data-testid="step-diagram">{diagram}</div>;
  const side = (
    <>
      {presetChoice}
      {presetLabelLine}
      {picture}
    </>
  );
  // On the end screen the picture comes first in the side column, above the Preset choice.
  const endSide = (
    <>
      {picture}
      {presetChoice}
      {presetLabelLine}
    </>
  );

  if (state.stage === "done") {
    return (
      <div className="flex w-full flex-col" data-testid="step-by-step" ref={rootRef}>
        <StepEndScreen
          accepted={pathPicks}
          {...(ctx.why !== undefined ? { why: ctx.why } : {})}
          answer={answerLine(result, ctx, kind)}
          citation={dataSet.citation}
          hint={dataSet.hint}
          onBackToLive={onBackToLive}
          lit={lit}
          onReplay={replay}
          aside={endSide}
          {...(ranToEnd && onRestart !== undefined
            ? {
                onYourTurn: () => {
                  // "Your turn" starts the Preset fresh and puts the page back at the top.
                  scrollToTop();
                  onRestart();
                },
              }
            : {})}
          {...(rung !== null ? { rung: <RungPanel model={rung} sweepId={run} sound onEnergize={onEnergize} /> } : {})}
        />
      </div>
    );
  }

  return (
    <div className="dcc-step mx-auto w-full max-w-6xl px-4 py-2" data-testid="step-by-step" ref={rootRef}>
      <div className="dcc-step-side flex min-w-0 flex-col gap-2">{side}</div>
      <div className="dcc-step-work flex min-w-0 flex-col gap-3">
        {state.stage === "findRule" && methods.length > 1 ? (
          <RadioChoice<Method>
            label={COPY.methodLabel}
            options={methods.map((m) => ({ value: m, label: METHOD_LABELS[m] }))}
            value={state.method}
            onChange={(method) => dispatch({ type: "setMethod", method })}
          />
        ) : null}
        <StepStage
          state={state}
          ctx={ctx}
          pools={pools}
          dispatch={dispatch}
          lookUpLabel={lookUpLabelOf}
          mathInputs={mathInputs}
          mathInputsLabel={presetLabel}
          focusFirst={focusFirst}
          {...(demo !== undefined ? { demo: demoView } : {})}
        />
      </div>
      <div className="dcc-step-back">
        <button
          type="button"
          onClick={leave}
          data-testid="step-leave"
          className={`${TARGET_CLASS} rounded-md border-2 border-muted bg-panel px-4 font-semibold text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary`}
        >
          {COPY.leave}
        </button>
      </div>
    </div>
  );
}

export default StepByStep;
