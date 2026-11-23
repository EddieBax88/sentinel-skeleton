// Walks a shipped Preset through "Work it step by step" to the end screen, using the real screens.

import { fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import type { PluginRegistry } from "@sentinel/skeleton-core";
import { StepByStep } from "../../src/ui/StepByStep";
import { presetItems } from "../../src/ui/LiveCalculator";
import { lookUpLabel } from "../../src/logic/labels";
import { minimumAnswer } from "../../src/logic/minimumAnswer";
import { dataSetFor, listCalculators, type AnyDataSet } from "../../src/logic/registry";
import { stepPresets } from "../../src/logic/presets";
import { defaultMethod, trailFor, trailRows } from "../../src/logic/trailSets";

const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

/** The first Preset that Step_By_Step offers for a Calculator. */
export function firstStepPreset(ds: AnyDataSet) {
  const preset = stepPresets(presetItems(ds))[0];
  if (!preset?.fields) throw new Error("the Data_Set offers no Step_By_Step Preset");
  return { id: preset.id, label: preset.label, fields: preset.fields };
}

/** Renders StepByStep on the first step Preset and clicks through every Stage. Leaves the end screen on the page. */
export function walkToEnd(
  registry: PluginRegistry,
  calcId: string,
  onBackToLive: () => void = () => {},
  wrapper?: ComponentType<{ children: ReactNode }>,
) {
  const ds = dataSetFor(registry, calcId) as AnyDataSet;
  const plugin = listCalculators(registry).find((p) => p.id === calcId)!;
  const preset = firstStepPreset(ds);
  const result = plugin.calculate(preset.fields);
  if (result.kind !== "ok") throw new Error("the Preset must give an ok result");
  const view = render(
    <StepByStep registry={registry} calcId={calcId} presetId={preset.id} presetFields={preset.fields} onBackToLive={onBackToLive} />,
    wrapper ? { wrapper } : {},
  );
  for (const row of trailRows(trailFor(ds.trails, defaultMethod(ds.trails)))) click(row.answer);
  for (const item of ds.stages.lookUp) {
    const key =
      result.usedKeys[item.usedKeyOutput] ??
      result.usedKeys[Object.keys(result.usedKeys).find((k) => k.startsWith(`${item.usedKeyOutput}:`)) as string];
    click(lookUpLabel(ds, item.group, key as string));
  }
  fireEvent.change(screen.getByRole("textbox"), { target: { value: String(result.numbers[ds.stages.doMath.targetOutput]) } });
  click("Check");
  for (const item of ds.stages.pickSize) {
    click(minimumAnswer(result.candidates[item.candidatesOutput] ?? [], item.direction)!.label);
  }
  return { ds, plugin, preset, result, view };
}
