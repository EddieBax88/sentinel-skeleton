import { AudioProvider } from "@sentinel/ghost-voltage";
import { useEffect, useMemo, useState } from "react";
import { FIXED, PROSE } from "./copy/strings";
import { boxFillData } from "./data/boxFill.data";
import { conduitFillData } from "./data/conduitFill.data";
import { motorData } from "./data/motor.data";
import { buildBoxFill } from "./logic/calc/boxFill";
import { buildConduitFill } from "./logic/calc/conduitFill";
import { buildMotor } from "./logic/calc/motor";
import {
  checkedItems,
  filterCalculators,
  getBuildMode,
  type BuildMode,
  type CalculatorEntry,
} from "./logic/filterCalculators";
import { modeFromSearch, pageSearch } from "./logic/deepLink";
import { stepPresets } from "./logic/presets";
import { createCalcRegistry } from "./logic/registry";
import { CalculatorPicker } from "./ui/CalculatorPicker";
import { LiveCalculator, presetItems } from "./ui/LiveCalculator";
import { ModeControl, type CalcMode } from "./ui/ModeControl";
import { PageColumn } from "./ui/PageColumn";
import { RadioChoice } from "./ui/RadioChoice";
import { Shell } from "./ui/Shell";
import { StepByStep } from "./ui/StepByStep";
import { TARGET_CLASS } from "./ui/layout";

/** The three shipped Calculators, built from the shipped Data_Sets. */
export function shippedEntries(): CalculatorEntry[] {
  return [
    { plugin: buildBoxFill(boxFillData), dataSet: boxFillData },
    { plugin: buildConduitFill(conduitFillData), dataSet: conduitFillData },
    { plugin: buildMotor(motorData), dataSet: motorData },
  ];
}

export interface AppProps {
  /** Calculators to register. Defaults to the shipped ones. */
  entries?: readonly CalculatorEntry[];
  /** Build mode. Defaults to the one read from the Vite env. */
  buildMode?: BuildMode;
}

export function App({ entries, buildMode }: AppProps = {}) {
  const mode: BuildMode = buildMode ?? getBuildMode(import.meta.env);
  const all = useMemo(() => entries ?? shippedEntries(), [entries]);
  const registry = useMemo(() => createCalcRegistry(all), [all]);
  const visible = useMemo(() => filterCalculators(all, mode), [all, mode]);

  // "?mode=step" opens Work it step by step on the first Calculator's first step Preset.
  const [linked] = useState(() => modeFromSearch(pageSearch()));
  const [calcMode, setCalcMode] = useState<CalcMode>(linked);
  const [pickedCalc, setPickedCalc] = useState<string | null>(null);
  const [presetId, setPresetId] = useState<string | null>(() => {
    if (linked !== "step") return null;
    const first = visible[0];
    return first === undefined ? null : (stepPresets(presetItems(first.entry.dataSet))[0]?.id ?? null);
  });

  const selected = visible.find((v) => v.entry.plugin.id === pickedCalc) ?? visible[0];
  const calcId = selected?.entry.plugin.id ?? "";

  const choices = useMemo(
    () => (selected ? presetItems(selected.entry.dataSet) : []),
    [selected],
  );
  const usable = stepPresets(choices);
  // Work it step by step always starts on a Preset: the one picked, or the first one the Calculator offers.
  const chosen = usable.find((c) => c.id === presetId) ?? usable[0] ?? null;

  // Ghost Voltage's judge demo: a run number, and whether it is running.
  const [demoRun, setDemoRun] = useState(0);
  const [demoOn, setDemoOn] = useState(false);
  const demoRunning = demoOn && calcMode === "step";
  // Leaving step mode by any route ends the run, so coming back never restarts it.
  useEffect(() => {
    if (calcMode !== "step") setDemoOn(false);
  }, [calcMode]);
  const startDemo = () => {
    const first = visible[0];
    if (first === undefined) return;
    setCalcMode("step");
    setPickedCalc(first.entry.plugin.id);
    setPresetId(stepPresets(presetItems(first.entry.dataSet))[0]?.id ?? null);
    setDemoRun((n) => n + 1);
    setDemoOn(true);
  };
  const stopDemo = () => setDemoOn(false);

  const pickCalc = (id: string) => {
    if (id === calcId) return;
    setPickedCalc(id);
    setPresetId(null);
  };

  const waiting =
    selected !== undefined && selected.draft && checkedItems(selected.entry.dataSet).length === 0;

  let body;
  if (visible.length === 0) {
    body = (
      <PageColumn>
        <p data-testid="empty-production" className="text-ink">
          {PROSE.emptyProduction}
        </p>
      </PageColumn>
    );
  } else if (waiting) {
    body = (
      <PageColumn>
        <p data-testid="waiting-message" className="text-ink">
          {PROSE.waitingForFounderData}
        </p>
      </PageColumn>
    );
  } else if (calcMode === "live") {
    body = <LiveCalculator registry={registry} calcId={calcId} buildMode={mode} />;
  } else {
    body = (
      <>
        <PageColumn>
          <RadioChoice<string>
            variant="segmented"
            label="Preset"
            options={usable.map((c) => ({ value: c.id, label: c.label }))}
            value={chosen?.id ?? ""}
            onChange={setPresetId}
          />
        </PageColumn>
        <StepByStep
          registry={registry}
          calcId={calcId}
          presetId={chosen?.id ?? null}
          presetFields={chosen?.fields ?? null}
          onBackToLive={() => setCalcMode("live")}
          // Choosing the mode (or opening a link, or starting the demo) keeps focus where the viewer is: on
          // the control, or at the top of the page. Later Stages take focus as before.
          runKey={demoRun}
          focusFirst={false}
          {...(demoRunning ? { demo: { runId: demoRun, onEnd: stopDemo } } : {})}
        />
      </>
    );
  }

  return (
    <AudioProvider>
      <Shell
        title={FIXED.appTitle}
        toolsArea={
          visible.length > 0 ? (
            <button
              type="button"
              data-run={demoRunning ? "running" : "off"}
              onClick={demoRunning ? stopDemo : startDemo}
              className={`${TARGET_CLASS} dcc-watch rounded-md border-2 border-muted bg-panel px-4 font-semibold text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary`}
            >
              {demoRunning ? FIXED.letMeTryButton : FIXED.watchGhostButton}
            </button>
          ) : null
        }
        modeArea={
          <>
            <ModeControl value={calcMode} onChange={setCalcMode} />
            {visible.length > 0 ? (
              <CalculatorPicker
                entries={visible}
                value={calcId}
                onChange={pickCalc}
                buildMode={mode}
              />
            ) : null}
          </>
        }
      >
        {body}
      </Shell>
    </AudioProvider>
  );
}

export default App;
