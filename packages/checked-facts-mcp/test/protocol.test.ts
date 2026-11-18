// Feature: checked-facts-mcp, T-protocol, T-tools, T-meta
// Validates: Requirements 1.2, 1.3, 3.6, 5.1, 5.2, 5.3, 5.4, 5.5, 5.7, 5.8, 14.2, 14.3
import { readFileSync } from "node:fs";
import * as fc from "fast-check";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ALLOWED_LEVELS } from "@sentinel/skeleton-core";
import { LEVEL_KEYWORD, MCP_ENTRY_KEY, TOOL_NAME_LIST, TOOL_NAMES, STATUS } from "../src/contracts/names";
import { numberBeforeStepPattern } from "../src/scan/contentRules";
import { loadSources } from "../src/sources";
import { arbValidFields } from "./support/arbitraries";
import { type ServerSession, startServer, useSessionCleanup } from "./support/mcpClient";
import { checkedPaths, nonNameStrings, realData, storedNames } from "./support/oracle";

useSessionCleanup();

const data = realData();

// The English term of a checked found entry in a shipped term pack, read at run time.
// Undefined when no shipped pack holds such an entry.
const shippedCheckedTerm: string | undefined = (await loadSources()).termPacks
  .flatMap((pair) => pair.pack.entries)
  .find((entry) => entry.status === "found" && entry.checked === true)?.english;

type ToolInfo = { name: string; description?: string; inputSchema: unknown };

let session: ServerSession;
let tools: ToolInfo[];

beforeAll(async () => {
  session = await startServer();
  tools = await session.listTools();
});

afterAll(async () => {
  await session?.close();
});

const packageVersion: string = (
  JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string }
).version;

describe("T-protocol", () => {
  it("lists exactly the eight registered tool names", () => {
    expect(tools.map((t) => t.name).sort()).toEqual([...TOOL_NAME_LIST].sort());
    expect(tools).toHaveLength(8);
  });

  it("initialize returns server name, version, and the tools capability", () => {
    const result = session.initializeResult as {
      serverInfo?: { name?: string; version?: string };
      capabilities?: { tools?: unknown };
    };
    expect(result.serverInfo?.name).toBe(MCP_ENTRY_KEY);
    expect(result.serverInfo?.version).toBe(packageVersion);
    expect(result.capabilities?.tools).toBeDefined();
  });

  it("the first stdout line is the initialize response and all lines are protocol", () => {
    const first = JSON.parse(session.nonEmptyStdoutLines[0]) as { result?: { serverInfo?: unknown } };
    expect(first.result?.serverInfo).toBeDefined();
    session.assertStdoutIsProtocol();
  });
});

function validInputs(): Record<string, Record<string, unknown>> {
  const path = checkedPaths(data)[0];
  const calc = data.calculators[0].dataSet.calcId;
  const [fields] = fc.sample(arbValidFields(calc, data), { numRuns: 1, seed: 1 });
  const trail = data.drills[0].def.trails[0];
  return {
    [TOOL_NAMES.listCalculators]: {},
    [TOOL_NAMES.getCheckedValue]: { calcId: path.calcId, key: path.key },
    [TOOL_NAMES.runCalculator]: { calcId: calc, fields },
    [TOOL_NAMES.checkName]: { name: storedNames(data)[0] },
    [TOOL_NAMES.validateCodeTrail]: { trail },
    [TOOL_NAMES.validateDataSet]: { calcId: calc },
    [TOOL_NAMES.checkReadingLevel]: { text: "The box is full. Count each wire." },
    [TOOL_NAMES.checkTerm]: { term: shippedCheckedTerm ?? "placeholder term" },
  };
}

// Each entry names the field the error must mention (none for the no-input tool).
const invalidInputs: Array<[string, Record<string, unknown>, string | undefined]> = [
  [TOOL_NAMES.getCheckedValue, { calcId: 5 }, "calcId"],
  [TOOL_NAMES.runCalculator, { calcId: "x", fields: "not an object" }, "fields"],
  [TOOL_NAMES.checkName, { name: "   " }, "name"],
  [TOOL_NAMES.validateCodeTrail, { trail: 7 }, "trail"],
  [TOOL_NAMES.validateDataSet, { target: "other" }, "target"],
  [TOOL_NAMES.checkReadingLevel, { text: "" }, "text"],
];

describe("T-tools", () => {
  const valid = validInputs();

  for (const name of TOOL_NAME_LIST) {
    it(`${name} accepts valid input without an error`, async () => {
      const outcome = await session.callTool(name, valid[name]);
      expect(outcome.isError, outcome.text).toBe(false);
      const parsed = JSON.parse(outcome.text) as { status?: string };
      expect(typeof parsed.status).toBe("string");
      if (name === TOOL_NAMES.checkTerm && shippedCheckedTerm === undefined) {
        // No shipped pack holds a checked found entry, so not-in-data is the only correct answer.
        expect(parsed.status).toBe(STATUS.notInData);
      } else {
        expect(parsed.status).not.toBe(STATUS.notInData);
      }
    });
  }

  for (const [name, args, field] of invalidInputs) {
    it(`${name} rejects invalid input and names the field`, async () => {
      const outcome = await session.callTool(name, args);
      expect(outcome.isError, outcome.text).toBe(true);
      // The SDK reports schema failures as an ordinary error result whose text
      // is not a fixed template, so only the field name is checked.
      if (field !== undefined) expect(outcome.text).toContain(field);
    });
  }

  it("the no-input tool is not an error when called with no arguments", async () => {
    const outcome = await session.callTool(TOOL_NAMES.listCalculators);
    expect(outcome.isError).toBe(false);
  });

  it("the no-input tool still answers when given an unexpected argument", async () => {
    const outcome = await session.callTool(TOOL_NAMES.listCalculators, { extra: 1 });
    // An unknown key on a no-field shape is stripped by the SDK, so only the
    // absence of a crash is guaranteed: the call must answer with a result.
    expect(typeof outcome.text).toBe("string");
  });
});

function sentenceCount(text: string): number {
  return text.split(/[.!?]+(?:\s|$)/).filter((s) => s.trim() !== "").length;
}

describe("T-meta", () => {
  const byName = (name: string): ToolInfo => {
    const found = tools.find((t) => t.name === name);
    if (found === undefined) throw new Error(`tool not listed: ${name}`);
    return found;
  };

  it("names are at most 64 characters", () => {
    for (const t of tools) expect(t.name.length).toBeLessThanOrEqual(64);
  });

  it("descriptions have one to three sentences", () => {
    for (const t of tools) {
      expect(typeof t.description).toBe("string");
      const n = sentenceCount(t.description ?? "");
      expect(n, t.name).toBeGreaterThanOrEqual(1);
      expect(n, t.name).toBeLessThanOrEqual(3);
    }
  });

  it("lookup tool descriptions state the not-in-checked-data behavior", () => {
    for (const name of [TOOL_NAMES.getCheckedValue, TOOL_NAMES.checkName, TOOL_NAMES.runCalculator]) {
      expect(byName(name).description ?? "").toMatch(/not-in-checked-data/i);
    }
  });

  it("every tool has an object input schema", () => {
    for (const t of tools) {
      const schema = t.inputSchema as { type?: string } | undefined;
      expect(schema, t.name).toBeDefined();
      expect(schema?.type, t.name).toBe("object");
    }
  });

  it("no number-before-step phrase in names, descriptions, or schemas", () => {
    for (const t of tools) {
      const text = [t.name, t.description ?? "", JSON.stringify(t.inputSchema)].join("\n");
      expect(text.match(numberBeforeStepPattern()), t.name).toBeNull();
    }
  });

  it("no data string appears in names, descriptions, or schemas", () => {
    const text = tools.map((t) => [t.name, t.description ?? "", JSON.stringify(t.inputSchema)].join("\n")).join("\n");
    const dataStrings = new Set<string>([
      ...storedNames(data, false),
      ...nonNameStrings(data),
      ...data.calculators.map((c) => c.dataSet.calcId),
    ]);
    // Whole-token, case-sensitive match so common words inside longer text do not count.
    const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // Fixed vocabulary words (level labels) are allowed even though the data also holds them.
    const vocabulary = new Set<string>([LEVEL_KEYWORD, ...ALLOWED_LEVELS]);
    const found = [...dataStrings].filter(
      (s) => !vocabulary.has(s) && s.trim().length >= 3 && new RegExp(`(?<![A-Za-z0-9])${escape(s)}(?![A-Za-z0-9])`).test(text),
    );
    expect(found).toEqual([]);
  });
});
