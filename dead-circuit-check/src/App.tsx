import { AudioProvider, GhostSays } from "@sentinel/ghost-voltage";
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
import { GAP_CLASS, TARGET_CLASS } from "./ui/layout";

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
  // A finished run stays on screen at its end. Any route that opens step mode afterward starts fresh, so a
  // finished run is never shown again. "Your turn" is one of those routes. `fresh` counts the fresh starts,
  // and `focusAt` names the start whose first Stage heading takes focus (only "Your turn" asks for it).
  const [fresh, setFresh] = useState(0);
  const [focusAt, setFocusAt] = useState<string | null>(null);
  const [runFinished, setRunFinished] = useState(false);
  // Leaving step mode by any route ends the run, so coming back never restarts it.
  useEffect(() => {
    if (calcMode !== "step") {
      setDemoOn(false);
      setRunFinished(false);
    }
  }, [calcMode]);
  const chooseMode = (next: CalcMode) => {
    // Choosing "Work it step by step" again, while a finished run is on screen, starts the Preset fresh.
    if (next === "step" && calcMode === "step" && runFinished) {
      setFresh((n) => n + 1);
      setRunFinished(false);
      setFocusAt(null);
    }
    setCalcMode(next);
  };
  const startOver = () => {
    setFresh((n) => n + 1);
    setRunFinished(false);
    setDemoOn(false);
    setFocusAt(`${calcId}|${chosen?.id ?? ""}|${demoRun}-${fresh + 1}`);
  };
  const startDemo = () => {
    const first = visible[0];
    if (first === undefined) return;
    setCalcMode("step");
    setPickedCalc(first.entry.plugin.id);
    setPresetId(stepPresets(presetItems(first.entry.dataSet))[0]?.id ?? null);
    setDemoRun((n) => n + 1);
    setDemoOn(true);
    setRunFinished(false);
    setFocusAt(null);
  };
  const stopDemo = (reachedEnd?: boolean) => {
    setDemoOn(false);
    if (reachedEnd === true) setRunFinished(true);
  };

  const pickCalc = (id: string) => {
    if (id === calcId) return;
    setPickedCalc(id);
    setPresetId(null);
    setRunFinished(false);
    setFocusAt(null);
  };
  const pickPreset = (id: string) => {
    setPresetId(id);
    setRunFinished(false);
    setFocusAt(null);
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
      <StepByStep
        registry={registry}
        calcId={calcId}
        presetId={chosen?.id ?? null}
        presetFields={chosen?.fields ?? null}
        onBackToLive={() => setCalcMode("live")}
        // The Preset choice sits in the step screen's right column, above the Preset label and the picture.
        presetChoice={
          <RadioChoice<string>
            variant="segmented"
            label="Preset"
            options={usable.map((c) => ({ value: c.id, label: c.label }))}
            value={chosen?.id ?? ""}
            onChange={pickPreset}
          />
        }
        onRestart={startOver}
        // Choosing the mode (or opening a link, or starting the demo) keeps focus where the viewer is: on
        // the control, or at the top of the page. Later Stages take focus as before. "Your turn" is the
        // one exception: the fresh start puts focus on the first Stage heading.
        runKey={`${demoRun}-${fresh}`}
        focusFirst={focusAt === `${calcId}|${chosen?.id ?? ""}|${demoRun}-${fresh}`}
        {...(demoRunning ? { demo: { runId: demoRun, onEnd: stopDemo } } : {})}
      />
    );
  }

  return (
    <AudioProvider>
      <Shell
        title={FIXED.pageHeadline}
        toolsArea={
          visible.length > 0 ? (
            <div className={`dcc-tools flex items-center ${GAP_CLASS}`}>
              {calcMode === "live" ? (
                // A compact Ghost Voltage with the intro line, from 75rem wide (the stylesheet hides it below).
                // It speaks nothing when the page opens: it is drawn only.
                <GhostSays name={FIXED.ghostName} mood="idle" line="live-intro" className="dcc-title-ghost">
                  <p data-testid="live-ghost-intro" className="dcc-bubble text-ink">
                    {PROSE.ghostIntro}
                  </p>
                </GhostSays>
              ) : null}
              <button
                type="button"
                data-run={demoRunning ? "running" : "off"}
                onClick={demoRunning ? () => stopDemo() : startDemo}
                className={`${TARGET_CLASS} dcc-watch rounded-md border-2 border-muted bg-panel px-4 font-semibold text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary`}
              >
                {demoRunning ? FIXED.letMeTryButton : FIXED.watchGhostButton}
              </button>
            </div>
          ) : null
        }
        modeArea={
          <>
            <ModeControl value={calcMode} onChange={chooseMode} />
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
