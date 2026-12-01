// DU-L3 and DU-L4: the Preset's count inputs in Do the math, and the spoken why lines.
// Founder change of Dec 1, 2026 (item 16 and the spoken why lines). Speech and sound objects here are fictional.
import { AudioProvider, speakable, type SoundEngine, type SpeechLike } from "@sentinel/ghost-voltage";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { firstStepPreset, walkToEnd } from "../../test/support/stepWalk";
import { makeFakeTicker, setReducedMotion } from "../../test/support/fakeTicker";
import { shippedEntries } from "../App";
import { dataSetFor, createCalcRegistry, type AnyDataSet } from "../logic/registry";
import { lookUpLabel } from "../logic/labels";
import { defaultMethod, trailFor, trailRows } from "../logic/trailSets";
import { metaFor } from "./LiveCalculator";
import { TickContext } from "./providers";
import { StepByStep } from "./StepByStep";

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

class FakeUtterance {
  text: string;
  voice: unknown = null;
  lang = "";
  rate = 1;
  constructor(text: string) {
    this.text = text;
  }
}

beforeEach(() => {
  vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance);
  setReducedMotion(false);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const registry = createCalcRegistry(shippedEntries());
const ids = shippedEntries().map((e) => e.plugin.id);
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

function expectedItems(ds: AnyDataSet): [string, string][] {
  const meta = metaFor(ds);
  return Object.entries(firstStepPreset(ds).fields)
    .filter(([key, value]) => typeof value === "number" && value > 0 && meta[key] !== undefined)
    .map(([key, value]) => [meta[key]?.label ?? key, String(value)]);
}

/** Renders StepByStep on the first step Preset and clicks to the Do the math Stage. */
function walkToMath(calcId: string) {
  const ds = dataSetFor(registry, calcId) as AnyDataSet;
  const preset = firstStepPreset(ds);
  const plugin = shippedEntries().find((e) => e.plugin.id === calcId)!.plugin;
  const result = plugin.calculate(preset.fields);
  if (result.kind !== "ok") throw new Error("the Preset must give an ok result");
  render(<StepByStep registry={registry} calcId={calcId} presetId={preset.id} presetFields={preset.fields} onBackToLive={() => {}} />);
  for (const row of trailRows(trailFor(ds.trails, defaultMethod(ds.trails)))) click(row.answer);
  for (const item of ds.stages.lookUp) {
    const key =
      result.usedKeys[item.usedKeyOutput] ??
      result.usedKeys[Object.keys(result.usedKeys).find((k) => k.startsWith(`${item.usedKeyOutput}:`)) as string];
    click(lookUpLabel(ds, item.group, key as string));
  }
  return { ds, preset };
}

describe("DU-L3: the count inputs in Do the math", () => {
  it.each(ids)("%s lists the Preset's counts above zero, before the number box", (calcId) => {
    const { ds, preset } = walkToMath(calcId);
    const expected = expectedItems(ds);
    if (expected.length === 0) {
      expect(screen.queryByTestId("math-inputs")).toBeNull();
      return;
    }
    const list = screen.getByTestId("math-inputs");
    expect(list.getAttribute("aria-label")).toBe(preset.label);
    const rows = within(list).getAllByRole("listitem");
    expect(rows.map((li) => [li.children[0]?.textContent, li.children[1]?.textContent])).toEqual(expected);
    const box = screen.getByRole("textbox");
    expect(list.compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(list.closest("form")).not.toBeNull();
    expect(list.closest("form")).toBe(box.closest("form"));
  });

  it("box fill lists 13 conductors of 12 AWG, the founder's Preset", () => {
    walkToMath("box-fill");
    const rows = within(screen.getByTestId("math-inputs")).getAllByRole("listitem");
    expect(rows.map((li) => li.textContent)).toEqual(["Conductors, 12 AWG13"]);
  });

  it("shows no list before Do the math", () => {
    const ds = dataSetFor(registry, "box-fill") as AnyDataSet;
    const preset = firstStepPreset(ds);
    render(<StepByStep registry={registry} calcId="box-fill" presetId={preset.id} presetFields={preset.fields} onBackToLive={() => {}} />);
    expect(screen.queryByTestId("math-inputs")).toBeNull();
  });
});

describe("DU-L4: the spoken why lines", () => {
  it.each(ids)("%s says each finished Stage's why line, except the last Stage", (calcId) => {
    const spokenLog: string[] = [];
    const engine: SoundEngine = { unlock: () => {}, play: () => {} };
    const speech: SpeechLike = {
      speak: (u) => {
        spokenLog.push(`speak:${(u as unknown as FakeUtterance).text}`);
      },
      cancel: () => {},
      getVoices: () => [],
    };
    const ticker = makeFakeTicker();
    const Wrapper = ({ children }: { children: ReactNode }) => (
      <TickContext.Provider value={ticker}>
        <AudioProvider engine={engine} speech={speech}>
          {children}
        </AudioProvider>
      </TickContext.Provider>
    );
    const { ds, preset } = walkToEnd(registry, calcId, () => {}, Wrapper);
    const why = (ds.presets as Record<string, { why?: Record<string, string> }>)[preset.id]?.why ?? {};
    const spoken = spokenLog.filter((l) => l.startsWith("speak:"));
    for (const stage of ["findRule", "lookUp", "doMath"]) {
      const line = why[stage];
      if (line !== undefined && line.length > 0) expect(spoken).toContain(`speak:${speakable(`Correct. ${line}`)}`);
    }
    const last = why.pickSize;
    if (last !== undefined && last.length > 0) {
      for (const l of spoken) expect(l).not.toContain(speakable(last));
    }
    expect(spoken).toContain("speak:Correct.");
  });
});
