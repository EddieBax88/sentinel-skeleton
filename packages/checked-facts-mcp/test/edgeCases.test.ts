// Edge cases: empty registry, unreadable records, frozen data, registry keys, finite numbers.
// Covers Requirement 7 (criteria 7 and 8), Requirement 8 (criterion 5), Requirement 10
// (criterion 18), Requirement 11 (criterion 9), and the registry-key and finite-number rules
// of the design.
import { afterEach, describe, expect, it, vi } from "vitest";
import * as fc from "fast-check";
import { GATE_DOES_NOT_PASS, GATE_PASSES, STATUS, TOOL_NAMES } from "../src/contracts/names";
import type { GateState } from "../src/gate";
import { buildGateMap } from "../src/gate";
import { buildNameIndex } from "../src/nameIndex";
import { SOURCE_FILES, type CalcSource } from "../src/sources";
import { listCalculators } from "../src/tools/listCalculators";
import type { AnyDataSet } from "../../../dead-circuit-check/src/logic/filterCalculators";
import { arbValidFields } from "./support/arbitraries";
import { buildMirror, DATA_FILE_IDS, DATA_FILE_PATHS, type Mirror } from "./support/mirror";
import { checkedPaths, realData, storedNames } from "./support/oracle";
import { startServer, useSessionCleanup } from "./support/mcpClient";

useSessionCleanup({ eachTest: true });

const data = realData();

const sources = {
  calculators: data.calculators.map(
    (c, i): CalcSource => ({ registryKey: `registry-${i}`, dataSet: c.dataSet, plugin: c.plugin as CalcSource["plugin"] }),
  ),
  namesFiles: data.namesFiles,
  drills: data.drills,
};

function silenceStderr(): { text: () => string } {
  let captured = "";
  vi.spyOn(process.stderr, "write").mockImplementation(((chunk: unknown) => {
    captured += String(chunk);
    return true;
  }) as typeof process.stderr.write);
  return { text: () => captured };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("empty registry", () => {
  it("list_calculators returns an empty list and no error", () => {
    const answer = listCalculators([], new Map());
    expect(answer).toEqual({ status: STATUS.listed, calculators: [] });
  });

  it("the name index built from nothing answers every query with no match", () => {
    const index = buildNameIndex({ calculators: [], namesFiles: [], drills: [] });
    expect(index.query("anything")).toEqual([]);
    expect(index.editions).toEqual([]);
  });
});

describe("throwing accessor in the registry", () => {
  it("yields the fixed placeholder entry, keeps the other entries, and logs the cause", () => {
    const err = silenceStderr();
    const [first, ...rest] = sources.calculators;
    const broken: CalcSource = {
      registryKey: "broken-registry-key",
      dataSet: {
        get calcId(): string {
          throw new Error("cause-of-failure");
        },
        get calcLabel(): string {
          throw new Error("cause-of-failure");
        },
        founder_checked: true,
      } as unknown as AnyDataSet,
      plugin: first.plugin,
    };
    const all = [broken, first, ...rest];
    const gates = new Map<AnyDataSet, GateState>(buildGateMap(all.map((c) => c.dataSet)));
    gates.set(broken.dataSet, { kind: "passes" });

    const answer = listCalculators(all, gates);

    expect(answer.status).toBe(STATUS.listed);
    expect(answer.calculators).toHaveLength(all.length);
    const placeholder = answer.calculators.find((e) => e.calcId === "broken-registry-key");
    expect(placeholder).toEqual({
      calcId: "broken-registry-key",
      label: null,
      founder_checked: false,
      gate: GATE_DOES_NOT_PASS,
    });
    expect(answer.calculators.filter((e) => e.label !== null)).toHaveLength(all.length - 1);
    expect(err.text()).toContain("cause-of-failure");
  });

  it("an entry whose gate could not be evaluated is the placeholder too", () => {
    silenceStderr();
    const [first] = sources.calculators;
    const gates = new Map<AnyDataSet, GateState>([[first.dataSet, { kind: "error" }]]);
    const answer = listCalculators([first], gates);
    expect(answer.calculators).toEqual([
      { calcId: first.registryKey, label: null, founder_checked: false, gate: GATE_DOES_NOT_PASS },
    ]);
  });

  it("a readable entry that passes the gate is labelled as passing", () => {
    const gates = buildGateMap(sources.calculators.map((c) => c.dataSet));
    const answer = listCalculators(sources.calculators, gates);
    for (const entry of answer.calculators) {
      expect([GATE_PASSES, GATE_DOES_NOT_PASS]).toContain(entry.gate);
      expect(entry.label).not.toBeNull();
    }
  });
});

describe("name index builder skips an unreadable record", () => {
  const boom = (): never => {
    throw new Error("unreadable-record");
  };
  const probes = storedNames(data).slice(0, 60);
  const baseline = buildNameIndex(sources);

  it("skips a throwing drill, calculator, and names entry, keeps the rest, and logs the cause", () => {
    const err = silenceStderr();
    const badDrill = {
      get founder_checked() {
        return boom();
      },
    };
    const badCalc = {
      registryKey: "bad-calc",
      get dataSet() {
        return boom();
      },
      plugin: sources.calculators[0].plugin,
    };
    const badEntry = {
      get checked() {
        return boom();
      },
    };
    const [firstFile, ...otherFiles] = sources.namesFiles;
    const damaged = buildNameIndex({
      drills: [badDrill as never, ...sources.drills],
      calculators: [badCalc as never, ...sources.calculators],
      namesFiles: [{ ...firstFile, entries: [badEntry as never, ...firstFile.entries] }, ...otherFiles],
    });

    expect(probes.length).toBeGreaterThan(0);
    for (const name of probes) expect(damaged.query(name)).toEqual(baseline.query(name));
    expect(err.text()).toContain("unreadable-record");
  });
});

describe("no registry key equals any data string", () => {
  it("the export names used as registry keys are never a data value", () => {
    const strings = new Set<string>();
    const walk = (node: unknown): void => {
      if (typeof node === "string") strings.add(node);
      else if (typeof node === "object" && node !== null) {
        for (const value of Object.values(node)) walk(value);
      }
    };
    walk(data.drills);
    walk(data.namesFiles);
    for (const c of data.calculators) walk(c.dataSet);

    expect(strings.size).toBeGreaterThan(0);
    expect(SOURCE_FILES.length).toBe(10);
    for (const file of SOURCE_FILES) expect(strings.has(file.exportName)).toBe(false);
  });
});

function hasNonFinite(node: unknown): boolean {
  if (typeof node === "number") return !Number.isFinite(node);
  if (typeof node === "object" && node !== null) return Object.values(node).some(hasNonFinite);
  return false;
}

describe("shipped calculators return no non-finite number", () => {
  it("direct results are finite for valid fields", () => {
    for (const entry of data.calculators) {
      const samples = fc.sample(arbValidFields(entry.dataSet.calcId, data), 100);
      for (const fields of samples) {
        expect(hasNonFinite(entry.plugin.calculate(fields))).toBe(false);
      }
    }
  });

  it("results through the real client keep every number (no null from a non-finite value)", async () => {
    const session = await startServer({ reportTiming: false });
    for (const entry of data.calculators) {
      const calcId = entry.dataSet.calcId;
      for (const fields of fc.sample(arbValidFields(calcId, data), 5)) {
        const outcome = await session.callTool(TOOL_NAMES.runCalculator, { calcId, fields });
        if (outcome.isError) throw new Error(outcome.text);
        const answer = JSON.parse(outcome.text) as { status: string; result: unknown };
        if (answer.status !== STATUS.calculated) continue;
        expect(answer.result).toEqual(JSON.parse(JSON.stringify(entry.plugin.calculate(fields))));
        expect(hasNonFinite(answer.result)).toBe(false);
      }
    }
  }, 120_000);
});

const FREEZE_HELPER = `
function __deepFreeze(node: unknown): void {
  if (typeof node !== "object" || node === null || Object.isFrozen(node)) return;
  Object.freeze(node);
  for (const key of Reflect.ownKeys(node)) __deepFreeze((node as Record<PropertyKey, unknown>)[key]);
}
`;

const EXPORT_NAMES: Record<(typeof DATA_FILE_IDS)[number], string> = {
  boxFill: "boxFillData",
  conduitFill: "conduitFillData",
  motor: "motorData",
  names2026: "checkedNames2026",
  names2023: "checkedNames2023",
  drillLibrary: "DRILL_LIBRARY",
};

function freezeAllData(mirror: Mirror): void {
  for (const id of DATA_FILE_IDS) {
    const file = DATA_FILE_PATHS[id];
    mirror.writeText(file, `${mirror.readText(file)}\n${FREEZE_HELPER}\n__deepFreeze(${EXPORT_NAMES[id]});\n`);
  }
}

type Call = { name: string; args: Record<string, unknown> };

function everyHandlerCalls(): Call[] {
  const calls: Call[] = [{ name: TOOL_NAMES.listCalculators, args: {} }];
  for (const p of checkedPaths(data).slice(0, 6)) calls.push({ name: TOOL_NAMES.getCheckedValue, args: p });
  for (const entry of data.calculators) {
    const calcId = entry.dataSet.calcId;
    for (const fields of fc.sample(arbValidFields(calcId, data), 2)) {
      calls.push({ name: TOOL_NAMES.runCalculator, args: { calcId, fields } });
    }
    calls.push({ name: TOOL_NAMES.validateDataSet, args: { calcId } });
  }
  calls.push({ name: TOOL_NAMES.validateDataSet, args: { target: "drills" } });
  for (const name of storedNames(data).slice(0, 4)) calls.push({ name: TOOL_NAMES.checkName, args: { name } });
  calls.push({ name: TOOL_NAMES.validateCodeTrail, args: { trail: data.drills[0].def.trails[0] } });
  calls.push({ name: TOOL_NAMES.checkReadingLevel, args: { text: "Look up the table. Read the row." } });
  return calls;
}

describe("deep-frozen imported data survives every handler", () => {
  it("a server whose six data files are frozen answers every tool the same as the real one", async () => {
    const mirror = buildMirror();
    try {
      freezeAllData(mirror);
      const calls = everyHandlerCalls();
      const frozen = await startServer({ command: process.execPath, args: [mirror.startPath], reportTiming: false });
      const plain = await startServer({ reportTiming: false });

      for (const call of calls) {
        const a = await frozen.callTool(call.name, call.args);
        const b = await plain.callTool(call.name, call.args);
        expect(a.isError, `${call.name} on frozen data: ${a.text}`).toBe(false);
        expect(a.text).toBe(b.text);
      }
      expect(frozen.stderr).not.toMatch(/TypeError|Cannot assign|read only|not extensible/i);
    } finally {
      mirror.dispose();
    }
  }, 180_000);
});
