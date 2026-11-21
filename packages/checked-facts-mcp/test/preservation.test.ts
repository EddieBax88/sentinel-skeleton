// Feature: dropped-input-key, Properties P4 and P7: what is right today stays as it is
// Validates: bugfix items 3.3, 3.4, 3.5, 3.6, 3.7, 3.9, 3.11, 3.12, 3.13, 3.14, 3.15
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { STATUS, TOOL_NAMES } from "../src/contracts/names";
import { encodeChecked } from "../src/io/encode";
import { outputSchemas } from "../src/contracts/outputs";
import { calcIdsOf } from "./support/arbitraries";
import { startServer, useSessionCleanup, type ServerSession } from "./support/mcpClient";
import { expectedCalcResult, realData } from "./support/oracle";
import { startRawServer, type RawSession } from "./support/rawSession";
import { validFieldsFor } from "./support/validArgs";

useSessionCleanup();

const data = realData();
const calcId = calcIdsOf(data).slice().sort()[0];

let session: ServerSession;
let raw: RawSession;

beforeAll(async () => {
  session = await startServer({ reportTiming: false });
  raw = await startRawServer();
}, 120_000);

afterAll(async () => {
  await session?.close();
  await raw?.close();
});

/** Argument text with two tokens: $CALC (a calculator id from the data) and $REP:<char>:<n>$ (that character, n times). */
function expand(template: string): string {
  return template
    .replace(/\$CALC/g, () => calcId)
    .replace(/\$REP:(.):(\d+)\$/g, (_match, char: string, count: string) => char.repeat(Number(count)));
}

type ErrorCase = { label: string; tool: string; args: string; expected: string };

// Recorded on the unfixed code (commit 53ccc98 plus this spec's documents) with the real server.
const errorCases: ErrorCase[] = [
  { label: "run_calculator: calcId missing", tool: "run_calculator", args: "{\"fields\":{}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: missing at calcId" },
  { label: "run_calculator: calcId a number", tool: "run_calculator", args: "{\"calcId\":5,\"fields\":{}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: wrong type at calcId" },
  { label: "run_calculator: calcId empty", tool: "run_calculator", args: "{\"calcId\":\"\",\"fields\":{}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: empty at calcId" },
  { label: "run_calculator: calcId 65 characters", tool: "run_calculator", args: "{\"calcId\":\"$REP:Q:65$\",\"fields\":{}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: too long at calcId" },
  { label: "run_calculator: fields missing", tool: "run_calculator", args: "{\"calcId\":\"$CALC\"}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: missing at fields" },
  { label: "run_calculator: fields a string", tool: "run_calculator", args: "{\"calcId\":\"$CALC\",\"fields\":\"text\"}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: wrong type at fields" },
  { label: "run_calculator: fields an array", tool: "run_calculator", args: "{\"calcId\":\"$CALC\",\"fields\":[\"x\"]}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: wrong type at fields" },
  { label: "run_calculator: fields null", tool: "run_calculator", args: "{\"calcId\":\"$CALC\",\"fields\":null}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: wrong type at fields" },
  { label: "run_calculator: calcId and fields both wrong type", tool: "run_calculator", args: "{\"calcId\":5,\"fields\":\"text\"}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: wrong type at calcId\nwrong type at fields" },
  { label: "run_calculator: 51 ordinary keys", tool: "run_calculator", args: "{\"calcId\":\"$CALC\",\"fields\":{\"k0\":1,\"k1\":1,\"k2\":1,\"k3\":1,\"k4\":1,\"k5\":1,\"k6\":1,\"k7\":1,\"k8\":1,\"k9\":1,\"k10\":1,\"k11\":1,\"k12\":1,\"k13\":1,\"k14\":1,\"k15\":1,\"k16\":1,\"k17\":1,\"k18\":1,\"k19\":1,\"k20\":1,\"k21\":1,\"k22\":1,\"k23\":1,\"k24\":1,\"k25\":1,\"k26\":1,\"k27\":1,\"k28\":1,\"k29\":1,\"k30\":1,\"k31\":1,\"k32\":1,\"k33\":1,\"k34\":1,\"k35\":1,\"k36\":1,\"k37\":1,\"k38\":1,\"k39\":1,\"k40\":1,\"k41\":1,\"k42\":1,\"k43\":1,\"k44\":1,\"k45\":1,\"k46\":1,\"k47\":1,\"k48\":1,\"k49\":1,\"k50\":1}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: too long at fields" },
  { label: "run_calculator: string of 201 characters under a valid key", tool: "run_calculator", args: "{\"calcId\":\"$CALC\",\"fields\":{\"keyA\":\"$REP:V:201$\"}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: too long at fields.keyA" },
  { label: "run_calculator: boolean under a valid key", tool: "run_calculator", args: "{\"calcId\":\"$CALC\",\"fields\":{\"keyA\":true}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: wrong type at fields.keyA" },
  { label: "run_calculator: null under a valid key", tool: "run_calculator", args: "{\"calcId\":\"$CALC\",\"fields\":{\"keyA\":null}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: wrong type at fields.keyA" },
  { label: "run_calculator: object under a valid key", tool: "run_calculator", args: "{\"calcId\":\"$CALC\",\"fields\":{\"keyA\":{\"deep\":1}}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: wrong type at fields.keyA" },
  { label: "run_calculator: valid key with a dot, wrong value", tool: "run_calculator", args: "{\"calcId\":\"$CALC\",\"fields\":{\"a.b\":true}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: wrong type at fields.a.b" },
  { label: "run_calculator: calcId an object", tool: "run_calculator", args: "{\"calcId\":{\"__proto__\":1},\"fields\":{}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: wrong type at calcId" },
  { label: "get_checked_value: calcId missing", tool: "get_checked_value", args: "{\"key\":\"\"}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool get_checked_value: missing at calcId" },
  { label: "get_checked_value: calcId a number", tool: "get_checked_value", args: "{\"calcId\":5,\"key\":\"\"}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool get_checked_value: wrong type at calcId" },
  { label: "get_checked_value: calcId empty", tool: "get_checked_value", args: "{\"calcId\":\"\",\"key\":\"\"}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool get_checked_value: empty at calcId" },
  { label: "get_checked_value: calcId 65 characters", tool: "get_checked_value", args: "{\"calcId\":\"$REP:Q:65$\",\"key\":\"\"}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool get_checked_value: too long at calcId" },
  { label: "get_checked_value: key missing", tool: "get_checked_value", args: "{\"calcId\":\"$CALC\"}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool get_checked_value: missing at key" },
  { label: "get_checked_value: key an object", tool: "get_checked_value", args: "{\"calcId\":\"$CALC\",\"key\":{\"deep\":1}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool get_checked_value: wrong type at key" },
  { label: "get_checked_value: key 201 characters", tool: "get_checked_value", args: "{\"calcId\":\"$CALC\",\"key\":\"$REP:Y:201$\"}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool get_checked_value: too long at key" },
  { label: "get_checked_value: key an object holding the refused key", tool: "get_checked_value", args: "{\"calcId\":\"$CALC\",\"key\":{\"__proto__\":1}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool get_checked_value: wrong type at key" },
  { label: "check_name: name missing", tool: "check_name", args: "{}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool check_name: missing at name" },
  { label: "check_name: name a number", tool: "check_name", args: "{\"name\":5}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool check_name: wrong type at name" },
  { label: "check_name: name blank", tool: "check_name", args: "{\"name\":\"   \"}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool check_name: blank at name" },
  { label: "check_name: name 201 characters", tool: "check_name", args: "{\"name\":\"$REP:N:201$\"}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool check_name: too long at name" },
  { label: "check_name: name an object", tool: "check_name", args: "{\"name\":{\"deep\":1}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool check_name: wrong type at name" },
  { label: "check_name: name an object holding the refused key", tool: "check_name", args: "{\"name\":{\"__proto__\":1}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool check_name: wrong type at name" },
  { label: "check_name: edition a string", tool: "check_name", args: "{\"name\":\"x\",\"edition\":\"2023\"}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool check_name: not a supported value at edition" },
  { label: "check_name: edition an unsupported number", tool: "check_name", args: "{\"name\":\"x\",\"edition\":1999}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool check_name: not a supported value at edition" },
  { label: "check_name: edition null", tool: "check_name", args: "{\"name\":\"x\",\"edition\":null}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool check_name: not a supported value at edition" },
  { label: "check_name: edition an object holding the refused key", tool: "check_name", args: "{\"name\":\"x\",\"edition\":{\"__proto__\":1}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool check_name: not a supported value at edition" },
  { label: "check_term: term missing", tool: "check_term", args: "{}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool check_term: missing at term" },
  { label: "check_term: term blank", tool: "check_term", args: "{\"term\":\"  \"}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool check_term: blank at term" },
  { label: "check_term: term 201 characters", tool: "check_term", args: "{\"term\":\"$REP:T:201$\"}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool check_term: too long at term" },
  { label: "check_term: term a number", tool: "check_term", args: "{\"term\":5}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool check_term: wrong type at term" },
  { label: "check_term: term an object holding the refused key", tool: "check_term", args: "{\"term\":{\"__proto__\":1}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool check_term: wrong type at term" },
  { label: "check_reading_level: text missing", tool: "check_reading_level", args: "{}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool check_reading_level: missing at text" },
  { label: "check_reading_level: text empty", tool: "check_reading_level", args: "{\"text\":\"\"}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool check_reading_level: empty at text" },
  { label: "check_reading_level: text blank", tool: "check_reading_level", args: "{\"text\":\"   \"}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool check_reading_level: blank at text" },
  { label: "check_reading_level: text 20001 characters", tool: "check_reading_level", args: "{\"text\":\"$REP:R:20001$\"}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool check_reading_level: too long at text" },
  { label: "check_reading_level: text a number", tool: "check_reading_level", args: "{\"text\":5}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool check_reading_level: wrong type at text" },
  { label: "check_reading_level: text an object holding the refused key", tool: "check_reading_level", args: "{\"text\":{\"__proto__\":1}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool check_reading_level: wrong type at text" },
  { label: "validate_data_set: calcId empty", tool: "validate_data_set", args: "{\"calcId\":\"\"}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool validate_data_set: empty at calcId" },
  { label: "validate_data_set: calcId a number", tool: "validate_data_set", args: "{\"calcId\":5}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool validate_data_set: wrong type at calcId" },
  { label: "validate_data_set: calcId 65 characters", tool: "validate_data_set", args: "{\"calcId\":\"$REP:Q:65$\"}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool validate_data_set: too long at calcId" },
  { label: "validate_data_set: target an unsupported string", tool: "validate_data_set", args: "{\"target\":\"other\"}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool validate_data_set: not a supported value at target" },
  { label: "validate_data_set: target null", tool: "validate_data_set", args: "{\"target\":null}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool validate_data_set: not a supported value at target" },
  { label: "validate_data_set: neither calcId nor target (package shape)", tool: "validate_data_set", args: "{}", expected: "input error: field calcId: missing; field target: missing" },
  { label: "validate_data_set: both calcId and target (package shape)", tool: "validate_data_set", args: "{\"calcId\":\"$CALC\",\"target\":\"drills\"}", expected: "input error: field calcId: use exactly one of calcId or target; field target: use exactly one of calcId or target" },
  { label: "validate_data_set: calcId an object holding the refused key", tool: "validate_data_set", args: "{\"calcId\":{\"__proto__\":1}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool validate_data_set: wrong type at calcId" },
  { label: "validate_data_set: target an object holding the refused key", tool: "validate_data_set", args: "{\"target\":{\"__proto__\":1}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool validate_data_set: not a supported value at target" },
  { label: "validate_code_trail: trail missing", tool: "validate_code_trail", args: "{}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool validate_code_trail: missing at trail" },
  { label: "validate_code_trail: trail a string", tool: "validate_code_trail", args: "{\"trail\":\"text\"}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool validate_code_trail: not a code trail or drill definition at trail" },
  { label: "validate_code_trail: trail a number", tool: "validate_code_trail", args: "{\"trail\":5}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool validate_code_trail: not a code trail or drill definition at trail" },
  { label: "validate_code_trail: trail an array", tool: "validate_code_trail", args: "{\"trail\":[\"x\"]}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool validate_code_trail: not a code trail or drill definition at trail" },
  { label: "validate_code_trail: trail empty object", tool: "validate_code_trail", args: "{\"trail\":{}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool validate_code_trail: not a code trail or drill definition at trail" },
  { label: "validate_code_trail: trail with an unrelated key only", tool: "validate_code_trail", args: "{\"trail\":{\"other\":1}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool validate_code_trail: not a code trail or drill definition at trail" },
  { label: "validate_code_trail: keyword a number", tool: "validate_code_trail", args: "{\"trail\":{\"keyword\":1,\"legs\":[[{\"level\":\"index\",\"value\":\"v\"}]]}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool validate_code_trail: not a code trail or drill definition at trail" },
  { label: "validate_code_trail: legs a string", tool: "validate_code_trail", args: "{\"trail\":{\"keyword\":\"k\",\"legs\":\"x\"}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool validate_code_trail: not a code trail or drill definition at trail" },
  { label: "validate_code_trail: a leg entry a string", tool: "validate_code_trail", args: "{\"trail\":{\"keyword\":\"k\",\"legs\":[[\"x\"]]}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool validate_code_trail: not a code trail or drill definition at trail" },
  { label: "validate_code_trail: a step level a number", tool: "validate_code_trail", args: "{\"trail\":{\"keyword\":\"k\",\"legs\":[[{\"level\":1,\"value\":\"v\"}]]}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool validate_code_trail: not a code trail or drill definition at trail" },
  { label: "validate_code_trail: drill trails a string", tool: "validate_code_trail", args: "{\"trail\":{\"trails\":\"x\"}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool validate_code_trail: not a code trail or drill definition at trail" },
  { label: "validate_code_trail: drill trail entry without legs", tool: "validate_code_trail", args: "{\"trail\":{\"trails\":[{\"keyword\":\"k\"}]}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool validate_code_trail: not a code trail or drill definition at trail" },
  { label: "validate_code_trail: drill movedFrom a string", tool: "validate_code_trail", args: "{\"trail\":{\"trails\":[{\"keyword\":\"k\",\"legs\":[[{\"level\":\"index\",\"value\":\"v\"}]]}],\"movedFrom\":\"x\"}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool validate_code_trail: not a code trail or drill definition at trail" },
  { label: "validate_code_trail: drill editionNote a number", tool: "validate_code_trail", args: "{\"trail\":{\"trails\":[{\"keyword\":\"k\",\"legs\":[[{\"level\":\"index\",\"value\":\"v\"}]]}],\"editionNote\":5}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool validate_code_trail: not a code trail or drill definition at trail" },
  { label: "validate_code_trail: over the size cap through an extra key", tool: "validate_code_trail", args: "{\"trail\":{\"keyword\":\"k\",\"other\":\"$REP:y:30000$\",\"legs\":[[{\"level\":\"index\",\"value\":\"v\"}]]}}", expected: "MCP error -32602: Input validation error: Invalid arguments for tool validate_code_trail: too long at trail" },
];

type RawCase = { label: string; params: string; kind: "result" | "rpc-error"; isError: boolean; expected: string };

// Recorded on the unfixed code, as raw JSON text written to the real server.
const rawCases: RawCase[] = [
  { label: "unknown tool name", params: "{\"name\":\"unknown-tool-name\",\"arguments\":{}}", kind: "result", isError: true, expected: "MCP error -32602: Tool unknown-tool-name not found" },
  { label: "arguments a string", params: "{\"name\":\"list_calculators\",\"arguments\":\"text\"}", kind: "rpc-error", isError: true, expected: "[\n  {\n    \"expected\": \"record\",\n    \"code\": \"invalid_type\",\n    \"path\": [\n      \"params\",\n      \"arguments\"\n    ],\n    \"message\": \"Invalid input: expected record, received string\"\n  }\n]" },
  { label: "arguments an array", params: "{\"name\":\"list_calculators\",\"arguments\":[\"x\"]}", kind: "rpc-error", isError: true, expected: "[\n  {\n    \"expected\": \"record\",\n    \"code\": \"invalid_type\",\n    \"path\": [\n      \"params\",\n      \"arguments\"\n    ],\n    \"message\": \"Invalid input: expected record, received array\"\n  }\n]" },
  { label: "arguments a number", params: "{\"name\":\"list_calculators\",\"arguments\":7}", kind: "rpc-error", isError: true, expected: "[\n  {\n    \"expected\": \"record\",\n    \"code\": \"invalid_type\",\n    \"path\": [\n      \"params\",\n      \"arguments\"\n    ],\n    \"message\": \"Invalid input: expected record, received number\"\n  }\n]" },
  { label: "name missing", params: "{\"arguments\":{}}", kind: "rpc-error", isError: true, expected: "[\n  {\n    \"expected\": \"string\",\n    \"code\": \"invalid_type\",\n    \"path\": [\n      \"params\",\n      \"name\"\n    ],\n    \"message\": \"Invalid input: expected string, received undefined\"\n  }\n]" },
  { label: "name a number", params: "{\"name\":5,\"arguments\":{}}", kind: "rpc-error", isError: true, expected: "[\n  {\n    \"expected\": \"string\",\n    \"code\": \"invalid_type\",\n    \"path\": [\n      \"params\",\n      \"name\"\n    ],\n    \"message\": \"Invalid input: expected string, received number\"\n  }\n]" },
];

describe("P4 and P7: what is right today stays as it is", () => {
  it("T21 P7: error texts that are right today are byte-identical (table)", async () => {
    expect(errorCases.length).toBeGreaterThan(60);
    for (const row of errorCases) {
      const outcome = await session.callTool(row.tool, JSON.parse(expand(row.args)) as Record<string, unknown>);
      expect(outcome.isError, row.label).toBe(true);
      expect(outcome.text, row.label).toBe(row.expected);
    }
  });

  it("T22 P4: the published tool list has the SHA-256 of item 3.5", async () => {
    const text = await raw.toolsListText();
    const hash = createHash("sha256").update(text).digest("hex");
    // A deliberate change to a tool name, description, or input schema must change this value in the same change.
    expect(hash, "the published tool list changed").toBe("947a0f804f834bf7dd1a6a0d92a899c2835f0060389ca4232e2a44836cca9b07");
  });

  it("T23 P4: dependencies and dev dependencies keep their pinned versions", () => {
    const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    expect(manifest.dependencies).toEqual({
      "@modelcontextprotocol/sdk": "1.32.2",
      tsx: "4.23.15",
      zod: "4.6.7",
    });
    expect(manifest.devDependencies).toEqual({
      "@types/node": "20.19.43",
      "fast-check": "4.10.2",
      typescript: "5.9.3",
      vitest: "3.2.7",
    });
  });

  it("T24 P4: names near the key reach the app", async () => {
    const names = ["__PROTO__", "constructor", "toString", "hasOwnProperty", "prototype", "__proto", "proto__", "a.__proto__", " __proto__", "__proto__ "];
    for (const entry of data.calculators) {
      const id = entry.dataSet.calcId;
      for (const name of names) {
        const fields = { ...validFieldsFor(entry), [name]: "" };
        const outcome = await session.callTool(TOOL_NAMES.runCalculator, { calcId: id, fields });
        expect(outcome.isError, name).toBe(false);
        const answer = JSON.parse(outcome.text) as { status: string; result: unknown };
        expect(answer.status, name).toBe(STATUS.calculated);
        expect(answer.result, name).toEqual(expectedCalcResult(data, id, fields));
      }
    }
  });

  it("T25 P7: unknown tool name and malformed `arguments` or `name` keep their texts", async () => {
    expect(rawCases.length).toBe(6);
    for (const row of rawCases) {
      const outcome = await raw.callParams(row.params);
      expect(outcome.kind, row.label).toBe(row.kind);
      expect(outcome.isError, row.label).toBe(row.isError);
      expect(outcome.text, row.label).toBe(row.expected);
    }
  });

  it("T26 P7: the output guard still sends the original payload", () => {
    const result = JSON.parse('{"kind":"invalid","message":"m","field":"f","__proto__":{"leak":1}}') as unknown;
    expect(Object.hasOwn(result as object, "__proto__")).toBe(true);
    const payload = { status: STATUS.calculated, calcId: "c", result };
    const encoded = encodeChecked(outputSchemas.runCalculator, payload as never);
    expect(encoded.content[0].text).toBe(JSON.stringify(payload));
    expect(encoded.content[0].text.includes('"__proto__"')).toBe(true);
  });

  it("T27 P4: `src/server.ts` still creates the transport as today", () => {
    const source = readFileSync(new URL("../src/server.ts", import.meta.url), "utf8");
    expect(source.includes("new StdioServerTransport(process.stdin, protocolOut)")).toBe(true);
  });
});
