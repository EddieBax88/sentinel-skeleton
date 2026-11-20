# Bugfix Requirements Document: dropped-input-key

Spec type: Bugfix. Phase: Bugfix Analysis only. This file is the only deliverable of this phase. No design, no tasks, no application code, and no test code were written or changed.

Revision 2 (November 20, 2026). The founder gave feedback on the first version of this analysis. (A) The rule is narrowed to declared parameters. (B) A second defect, a key name echoed in an input error, is added as Defect 2, because the goal of this spec is that `npm run verify` cannot fail at random. (C) Every conflict and judgment call has a founder status, and Gated Edits A1, A2, and B are approved. Where this revision and the first version differ, the revision wins.

Facts in this document were measured on `main` at commit `53ccc9830892392af3abbfae2f66272a13b8d1f2` on November 20, 2026, with Node v22.23.4, `zod` 4.6.7, and `@modelcontextprotocol/sdk` 1.32.2 (exact pins in `packages/checked-facts-mcp/package.json` lines 19 and 21, and in `package-lock.json`). Paths are relative to the repository root unless they start with `src/` or `test/`, which are under `packages/checked-facts-mcp/`.

## Introduction

The `run_calculator` tool of the Checked Facts server can answer for a different input than the one it was sent. When the `fields` object holds an own key named `__proto__`, the server returns the result it would give if that key had not been sent. The app's own calculator, called directly with the same fields, returns its invalid result for an unknown field. The two answers differ, and the property test "invalid fields return the app's own result after a JSON round trip" fails whenever its generator produces that key.

The same loss happens inside the value of any declared parameter that accepts an object: the `fields` object of `run_calculator`, and the `trail` object of `validate_code_trail`. An own `__proto__` key there is dropped before the tool runs, and nothing tells the caller. This is Defect 1.

Founder decision (November 19, 2026, revised November 20, 2026): the server never drops or alters, without an error, a key or a value inside an argument it accepts. In this document an argument is the value of a declared parameter. An own key named `__proto__` inside the value of any declared parameter, at any depth, is rejected as an input error under Requirement 5 criterion 6 of the `checked-facts-mcp` spec. Today that means the `fields` object of `run_calculator` and the trail and drill objects of `validate_code_trail`. The other six tools declare no parameter that accepts an object, and they already reject an object value (see the tool audit). No calculation or validation runs, no result value is returned, and no stored data changes. The key is refused, not passed through to the app. An undeclared top-level key named `__proto__` keeps being ignored, exactly as every other undeclared top-level key is ignored today (see 3.10 and 3.12). It is not part of this defect, and the fix needs no change to how the SDK transport is created.

Defect 2 (added by the founder on November 20, 2026): when a `fields` key name breaks a key rule (longer than 64 characters, or empty), the error text holds the whole key name and gives the reason "wrong type" instead of the reason that fits the rule. It is the cause of the second random failure in the package tests (Conflicts item 1). The goal of this spec is that `npm run verify` cannot fail at random, so both defects are in scope.

## Verified before writing

| Check | Result |
|---|---|
| a. Working tree clean, latest commit on `main` starts with `53ccc98`, no branch `fix-dropped-input-key` locally or on origin | True. Branch created from `main`. |
| b. No folder `.kiro/specs/dropped-input-key` | True before this file was added. |
| c. The eight named files under `packages/checked-facts-mcp` exist | True. |
| d. `.kiro/specs/checked-facts-mcp/requirements.md` holds Requirement 4 criterion 2, Requirement 5 criterion 6, Requirement 9 criteria 3 and 7 | True (lines 109, 144, 207, 211). |
| e. The bug reproduces with `CHECKED_FACTS_SEED=112279053` | True. See Reproduction. |

Verified before Revision 2 (November 20, 2026): (a) the branch is `fix-dropped-input-key`, the tree was clean, and the latest commit was `502442005ceba1c6071b33e414a806cec5fa6c54`; (b) this file held items 1.1 to 1.6, 2.1 to 2.8, 3.1 to 3.11, P1 to P5, Gated Edits A1, A2, and B, Conflicts 1 to 5, and Judgment Calls 1 to 10; (c) `CHECKED_FACTS_SEED=-527119254 npx vitest --run test/properties/invalidInput.property.test.ts` fails in "a violating call returns an error that names every broken field, and the next valid call is unchanged".

## Bug Analysis

### Current Behavior (Defect)

Defect 1: an own `__proto__` key is dropped inside a declared parameter.

1.1 WHEN `run_calculator` is called with a `fields` object that holds an own key named `__proto__` (any value: empty string, number, object, or a string over 200 characters) THEN the server drops that key before the handler runs, calls the app calculator on the remaining fields, and returns that result as an ordinary success (`isError` false). For the counterexample below, the app called directly answers invalid with the message "Unknown field: __proto__." and the field `__proto__`, and the server answers invalid with the message "Choose a value for Phase." and the field `phase`.

1.2 WHEN `run_calculator` is called with `fields` that hold 50 ordinary keys plus an own `__proto__` key, or an own `__proto__` key whose string value is over 200 characters THEN the server accepts the call. The key is dropped before the Requirement 9 criterion 7 limits are measured, so those limits are never applied to it. The same string under any other key name is rejected ("too long at fields.<name>").

1.3 Moved to Unchanged Behavior 3.12 by the founder's revision of November 20, 2026. An own `__proto__` key at the top level of a call's arguments is not inside a declared parameter. The SDK drops it as it drops every other undeclared top-level key, and that is not a defect.

1.4 WHEN `validate_code_trail` is called with a trail or drill definition that holds an own `__proto__` key at any depth (the trail object, a leg step, a drill's `trails` entries, or `movedFrom`) THEN the server drops the key, runs the validator on what remains, and measures the 20000-character size cap on what remains. A `__proto__` value of 30000 characters is accepted. The same value under another key name is rejected ("too long at trail").

1.5 WHEN a key is dropped in any of these ways THEN the server gives no error, no note, and no other sign to the caller.

1.6 WHEN the property test generator produces the key `__proto__` THEN the test fails. This is the random failure the founder saw in `npm run verify`, and whether it appears depends on the fast-check seed. (I ran the package test suite, not the root `npm run verify`.)

Defect 2: an input error holds the key name and the wrong reason.

1.7 WHEN `run_calculator` is called with a `fields` key name longer than 64 characters THEN the server returns an error result whose text holds the whole key name and gives the reason "wrong type": `MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: wrong type at fields.<the whole key name>`. The rule broken is Requirement 9 criterion 7, and the reason that fits it is "too long". A key of 5000 characters is echoed in full.

1.8 WHEN a `fields` key name is empty THEN the server returns the same text with an empty key, `wrong type at fields.`, where the reason that fits the rule is "empty".

1.9 WHEN a `fields` key name holds a newline THEN the newline goes into the error text, so the caller decides the line structure of the error. Measured: a key made of 30 letters, a newline, the words "INJECTED line", and 40 letters gave an error text with a second line that starts with those words.

1.10 WHEN the property test "a violating call returns an error that names every broken field, and the next valid call is unchanged" builds a call whose `calcId` and `fields` key are both over-long and made of the same letter, with the key at least as long as the `calcId`, THEN the over-long `calcId` text appears in the error text as part of the key name, and the test's check that no data value is held fails. This is a random failure of the package tests. Seed `-527119254` reproduces it.

### Expected Behavior (Correct)

Defect 1: an own `__proto__` key inside a declared parameter.

2.1 WHEN any tool is called with a declared parameter whose value holds an own key named `__proto__` at any depth THEN the system SHALL reject the call as an input error under Requirement 5 criterion 6, run no calculation or validation, return no result value, and leave all stored data unchanged.

2.2 WHEN `run_calculator` is called with `fields` that hold an own `__proto__` key, whatever its value and whatever the count and length of the other keys and values THEN the system SHALL reject the call as in 2.1 and SHALL NOT pass the key to the app calculator, and SHALL NOT return "Unknown field: __proto__." or any other calculator result.

2.3 WHEN `validate_code_trail` is called with a trail or drill definition that holds an own `__proto__` key at any depth (the trail object, a leg step, a drill's `trails` entries, `movedFrom`, or any object inside them), whatever its value or length THEN the system SHALL reject the call as in 2.1 and SHALL NOT call the validator.

2.4 WHEN `get_checked_value`, `check_name`, `check_term`, `check_reading_level`, or `validate_data_set` is given an object as the value of any declared parameter, with or without an own `__proto__` key inside it THEN the system SHALL CONTINUE TO reject the call as an input error, with the parameter name and reason it gives today, as 2.1 requires. None of these tools declares a parameter that accepts an object. `list_calculators` declares no parameter. Measured on `main`: an object holding `__proto__` was rejected in every declared parameter of these tools that accepts no object (see the tool audit).

2.5 WHEN the key, inside the value of a declared parameter, is written in JSON with escapes (for example `\u005f\u005fproto\u005f\u005f`), which decodes to the same key name THEN the system SHALL treat it as the key `__proto__` and reject the call as in 2.1. The key is identified after JSON decoding, not by searching the raw text.

2.6 WHEN the value of a declared parameter holds an own `__proto__` key and the call also names an unknown `calcId`, a `calcId` that fails the gate, or any other value that would otherwise return the Not_In_Checked_Data_Result THEN the system SHALL still reject the call as in 2.1. The input check comes before every lookup and gate check, as it does for the other input errors.

2.7 WHEN a call is rejected under 2.1 THEN the error text SHALL have one of the two shapes that input errors have today, SHALL be returned as an error result (`isError` true) with text content only, and SHALL hold no value taken from the call.

2.8 WHEN a call is rejected under 2.1 THEN the server SHALL keep running, and the next valid call SHALL return exactly the bytes it would have returned before the rejected call.

Defect 2: a key name that breaks a key rule.

2.9 WHEN a `fields` key name is longer than 64 characters THEN the system SHALL reject the call as an input error that names the parameter `fields`, gives the reason "too long", and holds no part of the key name (Requirement 9 criterion 7, Requirement 5 criterion 6, and the package rule that error texts hold no data value).

2.10 WHEN a `fields` key name is empty THEN the system SHALL reject the call as an input error that names the parameter `fields`, gives the reason "empty", and holds no part of the key name.

2.11 WHEN a call breaks a key rule and also breaks another rule, or holds several keys that break key rules, THEN the part of the error text that reports a key-rule failure SHALL hold no part of any key name. A key name that breaks no key rule is outside this item (Judgment Call 11).

2.12 WHEN a call is rejected under 2.9 to 2.11 THEN the error SHALL have one of the two existing shapes, SHALL be an error result with text content only, SHALL return no result value, SHALL leave all stored data unchanged, and SHALL leave the server running, as 2.7 and 2.8 require for Defect 1.

### Unchanged Behavior (Regression Prevention)

3.1 WHEN `run_calculator` is called with valid fields THEN the system SHALL CONTINUE TO return the app's own result, equal by deep structural equality to calling the app calculator directly (Requirement 9 criteria 1, 2, and 5).

3.2 WHEN `run_calculator` is called with invalid fields that hold no `__proto__` key THEN the system SHALL CONTINUE TO return the app's own invalid result, with the message and field text identical character for character (Requirement 9 criterion 3).

3.3 WHEN `fields` hold an unknown key with any name other than `__proto__` THEN the system SHALL CONTINUE TO pass the key to the app and return its "Unknown field: <name>." result. Measured on `main`, these names all reach the app today and must keep doing so: `constructor`, `toString`, `hasOwnProperty`, `prototype`, `__PROTO__`, `__proto`, `proto__`, `a.__proto__`, a name with a leading space before `__proto__`, and a name with a trailing space after `__proto__`.

3.4 WHEN a call exceeds the size limits of Requirement 9 criterion 7 (more than 50 keys, a key name over 64 characters, a string value over 200 characters), or any other input limit of Requirement 5 criterion 9 or Requirement 11 criterion 2, and holds no `__proto__` key THEN the system SHALL CONTINUE TO reject it with the same error text as now.

3.5 WHEN a client asks for the tool list THEN the system SHALL CONTINUE TO return the same tool names, descriptions, and input schemas, byte for byte. Measured on `main`: SHA-256 of `JSON.stringify(result.tools)` from `tools/list` is `947a0f804f834bf7dd1a6a0d92a899c2835f0060389ca4232e2a44836cca9b07`.

3.6 WHEN any input error is returned for a reason other than this bug THEN the system SHALL CONTINUE TO return it in its existing shape, either the SDK form (`MCP error -32602: Input validation error: Invalid arguments for tool <tool>: <reason> at <parameter>`) or the package form (`input error: field <name>: <reason>`). The new rejection uses one of these two shapes.

3.7 WHEN the fix is built THEN the system SHALL CONTINUE TO use the same dependencies at the same versions. No dependency is added, removed, or changed in any `package.json` or in `package-lock.json`, and nothing under `node_modules` is patched.

3.8 WHEN the fix is built THEN nothing under `dead-circuit-check/`, `midnight-code-hunt/`, or `packages/skeleton-core/` SHALL change (Requirement 1 criteria 8 and 9).

3.9 WHEN a call holds no own `__proto__` key THEN every tool SHALL CONTINUE TO return the same bytes as now, including for the not-in-checked-data results, the gate, and the validators.

3.10 WHEN a call holds an extra top-level key with any name, including `__proto__`, THEN the system SHALL CONTINUE TO ignore it as it does now (see 3.12 and Judgment Calls, item 6). This is outside both defects.

3.11 WHEN the output guard parses a payload before encoding it THEN `encodeChecked` SHALL CONTINUE TO send the original payload and use the parsed copy only as a check (`src/io/encode.ts` lines 15 to 19). No tool output changes.

3.12 WHEN a call holds an own key named `__proto__` at the top level of its arguments, beside the declared parameters, THEN the system SHALL CONTINUE TO ignore it exactly as it ignores any other undeclared top-level key, and SHALL CONTINUE TO return the same bytes as the call without it. The fix SHALL NOT change how the SDK transport is created (`src/server.ts` line 26). Evidence, measured on `main` by writing the JSON text to the server: the answer with the key and the answer without it were byte-identical for `list_calculators` (307 characters), `get_checked_value` (83), `check_name` (55), `check_term` (55), `check_reading_level` (193), `validate_data_set` (56 and 52), `validate_code_trail` (165), and `run_calculator` ("Choose a value for Phase."). The same holds for an undeclared key named `other` on seven of these tools. The SDK drops the key in its own request schema (`types.js` line 1336), before any code of this package runs.

Defect 2 preservation.

3.13 WHEN an input error holds no caller text today THEN the system SHALL CONTINUE TO return exactly the same text. This covers every error of `get_checked_value`, `check_name`, `check_term`, `check_reading_level`, `validate_data_set`, and `validate_code_trail`, every `calcId` and `fields` error of `run_calculator` that is not about a key name or a value under a key (including "too long at fields" for more than 50 keys), and the shape errors for a malformed `arguments` or `name` (see the error-text audit).

3.14 WHEN a value under a `fields` key breaks a value rule (a string over 200 characters, a boolean, null, or an object) and the key name breaks no key rule THEN the system SHALL CONTINUE TO return `<reason> at fields.<key>` as now. This is not widened (Judgment Call 11).

3.15 WHEN a call names an unknown tool THEN the system SHALL CONTINUE TO return `MCP error -32602: Tool <name> not found` as now (Judgment Call 12).

3.16 WHEN a `fields` key name is 1 to 64 characters long, and is not `__proto__` THEN the system SHALL CONTINUE TO accept it and pass it to the app. The key rules themselves (not empty, at most 64 characters, at most 50 keys) do not change. Measured: a key of exactly 64 characters reaches the app and gets its "Unknown field" result.

## Reproduction

The first two subsections reproduce Defect 1. The last subsection reproduces Defect 2.

### Command with the seed

```
cd packages/checked-facts-mcp
CHECKED_FACTS_SEED=112279053 npx vitest --run test/properties/calculatorPassThrough.property.test.ts
```

Observed: 2 tests pass and 1 fails, "invalid fields return the app's own result after a JSON round trip", after 14 runs and 1 shrink (path `13:92`).

```
shrunk counterexample: [{"calcId":"motor-branch-circuit","fields":{"motor":"7-1-2-hp","voltage":"208-v","nameplate":356,"chosenBreaker":"30-a",["__proto__"]:""}}]
reason: expected { kind: 'invalid', ... } to deeply equal { kind: 'invalid', ... }
```

The second seed from the founder also fails, with a different calculator:

```
CHECKED_FACTS_SEED=-1831620152 (same command)
shrunk counterexample: [{"calcId":"box-fill","fields":{"box":"sq-4-1-1-4","clamps":"present","conductors.12-awg":12,"conductors.10-awg":4,"devices.14-awg":6,"devices.12-awg":6,"devices.10-awg":3,"grounds.10-awg":14,["__proto__"]:""}}]
```

### Deterministic example, no seed

Two commands, run from `packages/checked-facts-mcp`. The first sends the call to the real server as raw JSON text. The second calls the app calculator directly with the same fields.

Server (writes the JSON text itself, so the key is sent as an own key):

```
node --input-type=module -e '
import { spawn } from "node:child_process";
const child = spawn(process.execPath, ["bin/start.mjs"], { stdio: ["pipe", "pipe", "inherit"] });
let buffer = "";
child.stdout.on("data", (chunk) => {
  buffer += chunk;
  for (const line of buffer.split("\n")) if (line.includes("\"id\":2")) { console.log(JSON.parse(line).result.content[0].text); child.kill(); }
});
const send = (text) => child.stdin.write(text + "\n");
send(`{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"repro","version":"0"}}}`);
send(`{"jsonrpc":"2.0","method":"notifications/initialized"}`);
send(`{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"run_calculator","arguments":{"calcId":"motor-branch-circuit","fields":{"motor":"7-1-2-hp","voltage":"208-v","nameplate":356,"chosenBreaker":"30-a","__proto__":""}}}}`);
'
```

Output on `main`:

```
{"status":"calculated","calcId":"motor-branch-circuit","result":{"kind":"invalid","message":"Choose a value for Phase.","field":"phase"}}
```

App called directly:

```
npx tsx -e 'import { buildMotor } from "../../dead-circuit-check/src/logic/calc/motor"; import { motorData } from "../../dead-circuit-check/src/data/motor.data"; const fields = JSON.parse("{\"motor\":\"7-1-2-hp\",\"voltage\":\"208-v\",\"nameplate\":356,\"chosenBreaker\":\"30-a\",\"__proto__\":\"\"}"); console.log(JSON.stringify(buildMotor(motorData as never).calculate(fields)));'
```

Output on `main`:

```
{"kind":"invalid","message":"Unknown field: __proto__.","field":"__proto__"}
```

The two answers differ. After the fix, the server command must return an input error and no `"status":"calculated"` text.

Note: the test file's counterexample prints `["__proto__"]` because fast-check builds the object with a computed key, which makes an own property. An object literal `{ __proto__: "" }` sets the prototype instead and holds no own key, so a probe must use `JSON.parse` or a computed key.

### Defect 2: command with the seed

```
cd packages/checked-facts-mcp
CHECKED_FACTS_SEED=-527119254 npx vitest --run test/properties/invalidInput.property.test.ts
```

Observed: 1 of 2 tests fails, "a violating call returns an error that names every broken field, and the next valid call is unchanged", after 42 runs and 3 shrinks (path `41:2:2:2`), with `reason: expected true to be false`. The check that fails is `expect(outcome.text.includes(secret)).toBe(false)` at `test/properties/invalidInput.property.test.ts` line 301. In the counterexample below, `<65 b>` stands for a string of 65 letters b:

```
shrunk counterexample: [{"tool":"run_calculator","args":{"calcId":"<65 b>","fields":{"<65 b>":1}},"named":["calcId","fields"],"secrets":["<65 b>"],"skipEcho":false},0]
```

Both the `calcId` and the one `fields` key are 65 letters b. The `calcId` text is the test's "secret", and it appears in the error text because the key name is in it.

### Defect 2: deterministic example, no seed

Run from `packages/checked-facts-mcp`. It sends one call with a 65-character key and one with an empty key:

```
node --input-type=module -e '
import { spawn } from "node:child_process";
const child = spawn(process.execPath, ["bin/start.mjs"], { stdio: ["pipe", "pipe", "inherit"] });
let buffer = ""; const waiting = new Map();
child.stdout.on("data", (chunk) => { buffer += chunk; let i; while ((i = buffer.indexOf("\n")) >= 0) { const line = buffer.slice(0, i); buffer = buffer.slice(i + 1); if (!line.trim()) continue; const m = JSON.parse(line); const w = waiting.get(m.id); if (w) { waiting.delete(m.id); w(m); } } });
let id = 1;
const rpc = (method, params) => new Promise((resolve) => { const n = id++; waiting.set(n, resolve); child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: n, method, params }) + "\n"); });
await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "repro", version: "0" } });
child.stdin.write(`{"jsonrpc":"2.0","method":"notifications/initialized"}\n`);
for (const key of ["b".repeat(65), ""]) {
  const r = await rpc("tools/call", { name: "run_calculator", arguments: { calcId: "motor-branch-circuit", fields: { [key]: 1 } } });
  console.log(JSON.stringify(r.result.content[0].text));
}
child.kill();
'
```

Output on `main` (the first key is 65 letters b):

```
"MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: wrong type at fields.bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
"MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: wrong type at fields."
```

After the fix, the first text must read "too long at fields" and the second "empty at fields" (or the same facts in the other existing shape), with no part of the key name.

## Root cause

Founder point 1: **confirmed.** `JSON.parse('{"a":1,"__proto__":""}')` gives an object where `Object.hasOwn(obj, "__proto__")` is true, `Object.keys(obj)` is `["a","__proto__"]`, and the prototype is still `Object.prototype`. The SDK reads each message with `JSON.parse` (`node_modules/@modelcontextprotocol/sdk/dist/esm/shared/stdio.js` line 35), and the key is still present after the SDK's JSON-RPC message schema runs.

Founder point 2: **confirmed, with one correction.** The validation library (`zod` 4.6.7) drops an own `__proto__` key while parsing a record and still reports success: `z.record(...)` on `{"motor":"x","__proto__":""}` returns `success: true` with the keys `["motor"]`. The correction is that the key is lost in two separate places, and only one of them is in this package:

- Exact place for `fields` (this package): `node_modules/zod/v4/core/schemas.js` lines 1811 to 1813, in the record parser: `for (const key of Reflect.ownKeys(input)) { if (key === "__proto__") continue;`. It is reached through `src/contracts/inputs.ts` lines 45 to 47 (`fields: z.record(...)`), which `McpServer.validateToolInput` runs at `node_modules/@modelcontextprotocol/sdk/dist/esm/server/mcp.js` line 228. Its result is passed on at lines 175 to 176 and 287, so the handler registered at `src/tools/index.ts` lines 123 to 135 receives `fields` without the key. The handler's own re-parse (`src/tools/runCalculator.ts` line 38) throws its parsed copy away and uses `input.fields` (line 55), so the handler would keep the key if it ever received it. Measured: calling the handler directly with the key gives the app's "Unknown field: __proto__." result.
- Exact place for the top level of `arguments` (the SDK, before any package code): `node_modules/@modelcontextprotocol/sdk/dist/esm/types.js` line 1336, `arguments: z.record(z.string(), z.unknown()).optional()`, applied at `node_modules/@modelcontextprotocol/sdk/dist/esm/shared/protocol.js` lines 918 to 919 (`parseWithCompat(requestSchema, request)`). Measured: after this parse the key is gone from `arguments` while a nested `fields.__proto__` is still there. A schema in `src/contracts/inputs.ts` never sees a top-level key. Under the founder's revision of November 20, 2026 this place is not a defect: a top-level key is not inside a declared parameter (see 3.12).
- Exact place for `validate_code_trail`: the loose objects at `src/contracts/inputs.ts` lines 74 to 83 are parsed by `schemas.js` lines 970 to 974 (a key outside the declared shape, when the catchall is not `never`, is skipped if it is `__proto__`) and lines 1067 and 1120 (declared-shape loops skip it).

Founder point 3: **confirmed.** Counterexample: `calcId` motor-branch-circuit, `motor` 7-1-2-hp, `voltage` 208-v, `nameplate` 356, `chosenBreaker` 30-a, `__proto__` empty string. The app called directly answers `{"kind":"invalid","message":"Unknown field: __proto__.","field":"__proto__"}`. The server answers `{"kind":"invalid","message":"Choose a value for Phase.","field":"phase"}`. The app sees the key because `rejectUnknownKeys` loops over `Object.keys(fields)` (`dead-circuit-check/src/logic/fields.ts` lines 26 to 35).

Founder point 4: **partly confirmed.** The same library behavior reaches every record and loose-object schema in `src/contracts/inputs.ts`: the `fields` record (line 46) and the loose objects (lines 74 to 83, including the nested step object at line 76). It also reaches three schemas in `src/contracts/outputs.ts`: the record at line 117 (`notInDataSchema.input`), the loose object at line 163 (`runCalculator` result), and the record at line 189 (`validateDataSet` issues). The outputs part has no effect on what the server returns: `encodeChecked` parses a copy only to check it and then sends the original payload (`src/io/encode.ts` lines 15 to 19). Measured: a payload with an own `__proto__` key in `result` passes the guard, and the encoded text still holds the key. The strict output schemas do not drop the key, they reject it (`checkReadingLevel` output with an own `__proto__` fails to parse). No output built by this package takes a key name from the caller, so the output side cannot lose a caller's key today.

Why the founder's own test finds it: `test/support/arbitraries.ts` line 171 generates the unknown key with `fc.string({ minLength: 1, maxLength: 20 })`, and fast-check can produce the string `__proto__`. Line 174 puts it into `fields` with a computed key, which makes an own property. The client sends it, the server loses it, and the oracle (`test/support/oracle.ts` lines 173 to 177) calls the app with the key still present.

### Defect 2 root cause

Where the key name enters the error text. A `fields` key name that breaks a key rule fails inside the key schema of the `fields` record (`src/contracts/inputs.ts` line 46: `z.string().min(1, REASONS.empty).max(BOUNDS.fieldKeyLength, REASONS.tooLong)`). `zod` reports that as one `invalid_key` issue whose `path` is `[key]`, the caller's key name (`node_modules/zod/v4/core/schemas.js` lines 1843 to 1848). The SDK builds its error text as `<message> at <dot path>` from every segment of the path (`node_modules/@modelcontextprotocol/sdk/dist/esm/server/zod-compat.js` lines 141 to 153, with `getDotPath` at lines 122 to 135), inside `validateToolInput` (`node_modules/@modelcontextprotocol/sdk/dist/esm/server/mcp.js` lines 228 to 232). So the key name lands in the text. A bad value under a valid key reaches the same path code through `prefixIssues(key, ...)` (`schemas.js` lines 1861 and 1868), which is why that error also names its key (Judgment Call 11).

Why the reason reads "wrong type". The `invalid_key` issue holds the real reasons ("too long", "empty") only in its nested `issues` list, and the SDK prints only the outer message. The outer message comes from `typeError` (`src/contracts/inputs.ts` lines 19 to 21), which line 46 passes to `z.record(...)` as its error option. That function answers "wrong type" for every issue whose input is defined, and the input of an `invalid_key` issue is the key. Measured: with the third argument the outer message is "wrong type" and the nested messages are "too long" and "empty". The same record without it gives zod's own "Invalid key in record".

The package form has the same wrong reason but never holds the key. `problemsFromZod` (`src/io/errors.ts` lines 60 to 70) names only `issue.path[0]`, which is `fields`, so the schema called directly gives `input error: field fields: wrong type` for both a 65-character key and an empty key (measured). The handler's own re-parse (`src/tools/runCalculator.ts` line 38) reaches that form only if a call skips the SDK layer. In the live server the SDK form comes first.

### One change or two (not a design)

For `fields`, both defects arise at one place: the schema at `src/contracts/inputs.ts` lines 45 to 47, which the SDK runs before the handler. A throwaway test (deleted) put a schema on `fields` that reads the raw key names and adds one issue per bad key with a fixed reason. Through the real SDK it gave `not a supported value at fields` for an own `__proto__` key, `too long at fields` for a 65-character key, and `empty at fields` for an empty key, with no key text, and the handler did not run. So one change to how `fields` is validated can fix Defect 1 for `fields` and all of Defect 2. One change cannot fix all of Defect 1: `validate_code_trail` needs its own check inside `trail` (`inputs.ts` lines 74 to 103), which Defect 2 does not touch. The throwaway checked only the top of `fields`, not a deeper level, and I did not check whether this approach keeps the published input schema byte-identical (3.5). Both are design questions, and so is whether the build is one task or two.

## Tool audit

Method: raw JSON text written to the real server's standard input (no SDK client in between), comparing the answer to the same call without the key. "Dropped" means the answer was byte-identical to the answer without the key, with no error.

### Input side

Reading note (Revision 2): the rows say what happens today. Under the founder's revision, only the cases inside a declared parameter (`fields` and `trail`) are defects. The top-level cases are Unchanged Behavior 3.12.

| Tool | Own `__proto__` in arguments, dropped silently today? | Evidence |
|---|---|---|
| `list_calculators` | Yes, top level. | Same 307-character answer with and without the key. Lost in the SDK request schema (`types.js` line 1336). |
| `get_checked_value` | Yes, top level. `calcId` and `key` are strings, so an object in them is already refused as wrong type. | Same 83-character answer. |
| `run_calculator` | Yes, at the top level, and in `fields`. Limits are skipped for the key (1.2). | Top level: same answer as without the key. In `fields`: "Choose a value for Phase." instead of "Unknown field: __proto__." Also: 50 keys plus `__proto__` accepted, 51 ordinary keys rejected. |
| `check_name` | Yes, top level. `name` is a string and `edition` is a number. | Same 55-character answer. |
| `check_term` | Yes, top level. | Same 55-character answer. |
| `check_reading_level` | Yes, top level. | Same 193-character answer. |
| `validate_data_set` | Yes, top level (with `calcId` and with `target`). A call with only the key still fails as "missing", as without it. | Same 56-character and 52-character answers. |
| `validate_code_trail` | Yes, at the top level, on the trail, on a leg step, on a drill, and on `movedFrom`. The 20000-character cap skips the key (1.4). | Same answer at each depth: 165 characters for a plain trail, 175 for a drill (`__proto__` on the drill and on `trails[0]`), 304 for a drill with `movedFrom`. A 30000-character `__proto__` value is accepted. |

### Output side

| Output schema | Drops an own `__proto__` key? | Changes what is returned? |
|---|---|---|
| `notInDataSchema.input` (`outputs.ts` line 117), used by `get_checked_value`, `run_calculator`, `check_name`, `check_term`, `validate_data_set` | Yes, in the guard's parsed copy. | No. The payload is sent, not the copy. No caller key reaches it. |
| `runCalculator.result` loose object (`outputs.ts` line 163) | Yes, in the guard's parsed copy. | No. |
| `validateDataSet.issues` record (`outputs.ts` line 189) | Yes, in the guard's parsed copy. | No. |
| `listCalculators`, `checkName`, `checkTerm`, `validateCodeTrail`, `checkReadingLevel` and the found/validated variants (strict objects) | No. A strict object rejects the key, which would become "tool failed". | No. |

Under the revised decision, Defect 1 sits in two declared parameters: `fields` of `run_calculator`, and `trail` of `validate_code_trail`. The "top level" answers above are evidence for 3.12 and are not defects. The other tools declare no parameter that accepts an object. Measured on `main`, by giving each such parameter the object `{"__proto__":1}` (written as JSON text), every call was already rejected:

| Tool and parameter | Text today |
|---|---|
| `run_calculator` `calcId` | wrong type at calcId |
| `run_calculator` a value under the key `a` of `fields` | wrong type at fields.a |
| `get_checked_value` `calcId` | wrong type at calcId |
| `get_checked_value` `key` | wrong type at key |
| `check_name` `name` | wrong type at name |
| `check_name` `edition` | not a supported value at edition |
| `check_term` `term` | wrong type at term |
| `check_reading_level` `text` | wrong type at text |
| `validate_data_set` `calcId` | wrong type at calcId |
| `validate_data_set` `target` | not a supported value at target |

Expected Behavior 2.1 to 2.4 cover these tools. The output side needs no change (3.11).

### Error-text audit (Defect 2)

Method: for every tool, one call per rejection reason, with a recognizable marker in each caller-supplied position (a key name, a value, a long string), written as JSON text to the real server. "Holds caller text" means the marker appears in the error text. A key name that breaks a key rule means a name over 64 characters or empty (Defect 1 adds `__proto__`). The existing rule is that error texts hold field names that are code identifiers and reasons from a fixed set, and never a data value (`src/io/errors.ts` lines 3 and 4, `design.md` line 305, and Property 13 at `design.md` line 712).

| Tool | Input errors that hold caller text today | Evidence | Breaks an existing rule? |
|---|---|---|---|
| `list_calculators` | None. It declares no parameter. | A call with extra keys is answered normally. | No. |
| `get_checked_value` | None. | `calcId` missing, a number, empty, 65 characters; `key` missing, an object, 201 characters. All read `<reason> at calcId` or `<reason> at key`. | No. |
| `run_calculator`, key rule failures | Yes. The whole key name. | A 65-character key, a 5000-character key, and a key with a newline are all echoed. An empty key echoes nothing. Reason is "wrong type" in all of them. | Yes: the package rule (no data value), and the reason does not fit Requirement 9 criterion 7. This is Defect 2. |
| `run_calculator`, value failures under a valid key | Yes. The key name, which breaks no key rule. | A 201-character string, a boolean, null, and an object under the key `MARKkey` all read `<reason> at fields.MARKkey`. A key with a dot reads `fields.a.b`. | Only if a key name counts as a data value. No requirement says so, and the package rule does. Not widened (Judgment Call 11). |
| `run_calculator`, other | None. | `calcId` missing, a number, empty, 65 characters; `fields` missing, a string, an array, null; 51 ordinary keys reads `too long at fields`. | No. |
| `check_name` | None. | `name` missing, a number, blank, 201 characters, an object; `edition` a string, 1999, null. | No. |
| `check_term` | None. | `term` missing, blank, 201 characters, a number. | No. |
| `check_reading_level` | None. | `text` missing, empty, blank, 20001 characters, a number. | No. |
| `validate_data_set` | None. | SDK form: `calcId` empty, a number, 65 characters; `target` a string or null. Package form: `input error: field calcId: ...; field target: ...` with fixed names and reasons. | No. |
| `validate_code_trail` | None. | Fifteen malformed or oversized trails and drills (wrong types at every depth, an unrelated key, an extra key holding 20001 characters) all read `not a code trail or drill definition at trail`, `missing at trail`, or `too long at trail`. The path stops at `trail`. | No. |
| Not a tool parameter: unknown tool name | Yes. The tool name. | `MCP error -32602: Tool <name> not found`, from `mcp.js` line 154. | Not an input error of a tool. Not widened (Judgment Call 12). |
| Not a tool parameter: malformed `arguments` or `name` | No. | A JSON-RPC error with code -32603 whose text is the `zod` issue list, holding the path and "received <type>" and no caller value. | Shape is neither of the two existing shapes (Judgment Call 13). |

Key rule failures are the only input errors that hold caller text and also break an existing rule. Those are the scope of Defect 2.

## Tests the fix will need

Stated as properties. Each calls the real server through the real client (Requirement 15 criterion 6), runs at least 100 cases, and prints the seed and shrunk counterexample on failure. Test file names and helpers are design decisions.

P1. Fails on `main`, passes after the fix. For all calculators that pass the gate, all fields (valid or invalid, from the existing generators) and all values of any JSON type for an own `__proto__` key inserted into `fields`: the call returns an error result in an existing input-error shape, the text holds no `"status":"calculated"`, and the same call without the key returns a normal result. A plain example test beside it uses the exact call from Reproduction (no seed) and asserts the same. On `main`, both fail.

P2. Fails on `main`, passes after the fix. For `run_calculator` and `validate_code_trail`, a valid argument object, and every object position inside their declared parameters (`fields`, a trail, a leg step, a drill entry, `movedFrom`, and any object inside them), insert an own `__proto__` key with any JSON value, including a value over every size limit and a nested object that itself holds the key: the call is rejected as an input error, no result value is returned, and a valid call before and after returns identical bytes (stored data unchanged, as Property 13 does today). For the other tools, give each declared parameter an object holding the key: the call is rejected as it is today. Negative control, passing on `main` and after the fix: the same key at the top level of the arguments of all eight tools is ignored, and the answer equals the answer without it (3.12). The JSON-escaped spelling from 2.5 needs the JSON text written directly to the child's standard input, because the SDK client always writes the plain spelling. The test helper has no raw-send function today.

P3. Replay of the founder's seeds. The existing property in `test/properties/calculatorPassThrough.property.test.ts` run with `CHECKED_FACTS_SEED=112279053` and with `CHECKED_FACTS_SEED=-1831620152` fails on `main`. It passes after the fix only together with Gated Edit B below. Without that edit the generator still sends `__proto__`, the fixed server rightly refuses it, and the test's `isError` check fails. P1 does not depend on that edit.

P4. Preservation. Names near the key (the list in 3.3) and random strings other than `__proto__` still reach the app and give its own "Unknown field" result. The size-limit cases of 3.4 give the same error text as on `main`. The `tools/list` output matches the hash in 3.5, either as a permanent test or as one comparison made when the fix is built (a design decision). `package.json` files and `package-lock.json` are unchanged, and `git diff --name-only` against `main` shows nothing under `dead-circuit-check/`, `midnight-code-hunt/`, or `packages/skeleton-core/`.

P5. Every existing test keeps passing. Baseline on `main`: 44 test files and 214 tests in `packages/checked-facts-mcp`. One full run gave 43 files and 213 tests passing and 1 failing, the failure described under Defect 2 (and Conflicts item 1). No existing assertion changes, and no timeout is raised (the 30000 ms `testTimeout` in `vitest.config.ts`, the per-test limits in the test files, and `HARD_LIMIT_MS` stay as they are).

P6. Fails on `main`, passes after the fix (Defect 2). For all calculators, and all `fields` objects that hold one key that breaks a key rule (any length from 65 to a few thousand characters, made of any characters including newlines, dots, and the words " at ", and also the empty key): the call is rejected as an input error; the text names `fields`; the reason is "too long" for a key over 64 characters and "empty" for the empty key; the text holds no run of 8 or more consecutive characters of the key; and the text has one line per broken parameter, so a newline in a key adds no line. A plain example test beside it uses the no-seed example from Reproduction. The replay of the existing property with `CHECKED_FACTS_SEED=-527119254` fails on `main` and passes after the fix with no change to that test. On `main`, P6 fails because the text holds the key and says "wrong type".

P7. Preservation of the error texts that are right today (Defect 2). Record the texts on `main`, and compare after the fix, byte for byte: every row of the error-text audit that holds no caller text (3.13), "too long at fields" for 51 keys, the value-rule texts `<reason> at fields.<key>` (3.14), the unknown-tool text (3.15), and the malformed-shape errors. The existing tests `invalidInput.property.test.ts`, `checkTermInput.property.test.ts` (which asserts the reasons of `check_term`), and `protocol.test.ts` keep passing with no assertion changed. No existing test asserts the reason of a key-name failure (a search of `test/` for the key bounds found only `invalidInput.property.test.ts` line 104, which checks the named field), so the new reasons change no assertion.

### Suite runs and random failures

Full runs of `packages/checked-facts-mcp` with default seeds (`npx vitest --run`), on `main`:

| Run | Result |
|---|---|
| Revision 1, run 1 | 43 of 44 files and 213 of 214 tests passed. Failed: `invalidInput.property.test.ts`, "a violating call returns an error that names every broken field, and the next valid call is unchanged", seed `-527119254` (Defect 2). |
| Revision 2, run 1 | 44 of 44 files and 214 of 214 tests passed (112 s). |
| Revision 2, run 2 | 44 of 44 files and 214 of 214 tests passed (113 s). |

I know of no third random failure. The evidence is limited. It is three full runs of this package (one failed, two passed), a search of `test/` for generators that build object keys from random text (only `arbitraries.ts` lines 171 and 174 and `invalidInput.property.test.ts` lines 95 and 108 build keys, and line 95 already filters `__proto__`), and the error-text audit. I did not run the root `npm run verify`, and I did not run the suites of the two apps or `packages/skeleton-core`. A failure that needs a rare seed can hide in three runs. Nothing was changed to make any run pass.

## Gated edits (proposed only, none made)

None of these edits is made by this phase. They stay separate build tasks.

**Founder approval.** The founder approved Gated Edits A1, A2, and B in writing on November 20, 2026, strictly as scoped in this document. A1 and A2 are worded under the founder's revision of the same date. A1 needed no rewording, because it names only the calculator fields. A2 now limits the rule to declared parameters and says an undeclared top-level key is ignored. Both match the meaning of the revision, so the approval is recorded for them. Edit B is unchanged.

The founder approved the text of A2 as it now reads in this document in writing on November 20, 2026, and this text replaces the earlier text of A2. A1 and B stay approved as written.

### Edit A. `.kiro/specs/checked-facts-mcp/requirements.md`

A1. Requirement 9 criterion 7 (line 211). Current text:

```
7. IF the calculator fields have more than 50 keys, a key name longer than 64 characters, or a string value longer than 200 characters, THEN THE Checked_Facts_Server SHALL reject the call as an input error under Requirement 5 criterion 6 and run no calculation.
```

Sentence to add at the end of that criterion:

```
 The same applies WHEN the calculator fields hold an own key named `__proto__` at any depth, whatever its value and whatever the count and length of the other keys and values: THE Checked_Facts_Server SHALL reject the call as an input error under Requirement 5 criterion 6, SHALL NOT pass the key to the App_Calculator, run no calculation, return no result value, and leave all stored data sets unchanged.
```

A2. Requirement 5 criterion 6 (line 144), the other criterion that must name the rejection, because the published schema does not list the key and Requirement 5 criterion 6 only covers input that "does not match that tool's declared input schema" (see Conflicts item 2). Current text:

```
6. IF a tool call supplies input that does not match that tool's declared input schema, THEN THE Checked_Facts_Server SHALL reject the call with an error indicating which parameter is missing or invalid, return no result value, and leave all checked data unchanged.
```

Sentence to add at the end of that criterion:

```
 An own key named `__proto__`, at any depth inside the value of a declared parameter of any tool, SHALL count as input that does not match the declared input schema, even though the published schema does not list that key. An undeclared top-level key named `__proto__` SHALL be ignored, as every other undeclared top-level key is.
```

With A2 in place, the input-error criteria of the individual tools (6.9, 8.4, 9.6, 10.13, 10.14, 11.2, 11.7, 11.10, 12.5) need no edit. They describe input errors in general terms, and the new rule in criterion 6 applies to every tool.

### Edit needed by Defect 2: none

Defect 2 needs no gated edit. Its Expected Behavior (2.9 to 2.12) rests on rules that already exist: Requirement 9 criterion 7 (key names of at most 64 characters), Requirement 5 criterion 6 (an error that indicates which parameter is invalid), and the package rule that error texts hold no data value (`design.md` line 305, Property 13 at line 712, and `src/io/errors.ts` lines 3 and 4). That last rule is not written in `requirements.md`. Whether to add it there is Judgment Call 17, and no text is proposed for it. No test code needs an edit for Defect 2 either (P7).

### Edit B. `packages/checked-facts-mcp/test/support/arbitraries.ts`, the one change to existing test code

The unknown-key generator stops producing `__proto__`, because that input now has its own property (P1 and P2). Line 171, current text:

```
        fc.string({ minLength: 1, maxLength: 20 }).filter((k) => !names.has(k)),
```

Proposed text (one line, no other change in the file):

```
        fc.string({ minLength: 1, maxLength: 20 }).filter((k) => !names.has(k) && k !== "__proto__"),
```

This is the same form that `test/properties/invalidInput.property.test.ts` line 95 already uses for its `fields` dictionary. That line needs no edit, and it stays. No assertion changes. Five test files use `arbInvalidFields`: `calculatorPassThrough`, `deterministic`, `refusedLookups`, `repositoryOnly`, and `stdoutProtocol`. No other generator in `test/` can produce an object key from random text (checked with a search for `fc.dictionary`, `fc.object`, `fc.json`, `fc.anything`, `Object.fromEntries`, and computed keys).

### Search of older specs and steering for sentences that forbid either edit

No sentence forbids either edit by name. Steering (`.kiro/steering/*.md`) holds nothing about editing specs or tests. These are the closest sentences, listed so the founder can rule on them:

- `.kiro/specs/checked-facts-mcp/tasks.md` line 11: "Nothing else outside the new package may be edited, except the file created by task 5.2." It governs the original build, which is complete. Edit A is outside the package. Related: `design.md` line 224 ("Outside this package, the only edits are ...").
- `.kiro/specs/checked-facts-mcp/tasks.md` line 344: "Do not weaken a check to make it pass." It belongs to task 14.2 (the fresh-clone run). Edit B narrows a generator and adds P1 and P2, which cover the key.
- `.kiro/specs/term-pack/requirements.md` line 228 (criterion 9): "THE change set of this spec SHALL change no existing assertion other than ..." and "as a standing invariant that always holds". Its subject is that spec's change set. Edit B changes a generator, not an assertion (`arbitraries.ts` holds no `expect(` call).
- `.kiro/specs/spanish-book-terms/requirements.md` lines 229 and 230: "THE change set SHALL change no existing test assertion ..." and "... each edit there needs the founder's written approval". Scoped to that spec. They show the house rule that edits to existing specs and tests wait for written approval.
- `.kiro/specs/midnight-code-hunt/requirements.md` line 518 (Requirement 22 criterion 11): limits edits to the Midnight Code Hunt Timed tests. Not this package.
- `.kiro/specs/checked-facts-mcp/requirements.md` lines 68 and 69 (Requirement 1 criteria 8 and 9): no change to `packages/skeleton-core/` or the two apps. Edits A and B touch neither.

Other places that repeat the wording of Requirement 9 criterion 7 or Requirement 5 criterion 9 and that are not edited here: `.kiro/specs/checked-facts-mcp/design.md` lines 389 and 714, and `tasks.md` lines 50, 90, 91, and 222. They are listed for the founder, as the earlier C7 amendment did.

## Conflicts

Every item carries a founder status dated November 20, 2026. Items 1 to 6 are decided or accepted.

1. **"The one random failure" is not the only one.** The founder's report says the `__proto__` failure is the one random failure in `npm run verify`. A full run of `packages/checked-facts-mcp` on `main` (default seed) also failed `test/properties/invalidInput.property.test.ts`, "a violating call returns an error that names every broken field, and the next valid call is unchanged". Seed `-527119254` reproduced it again on a rerun of that one file (`CHECKED_FACTS_SEED=-527119254 npx vitest --run test/properties/invalidInput.property.test.ts`). Counterexample: `run_calculator` with a `calcId` of 65 letters `b` and `fields` with one key of 65 letters `b`. Cause: when a `fields` key name is over 64 characters, the SDK-form error text contains that key name ("wrong type at fields.bbbb...", and the reason says "wrong type", not "too long"). The test's "no data value in the error" check fails when the key name equals the over-long `calcId`. This is a separate defect, with its own cause, and it is not part of this spec. Fixing `__proto__` leaves it in place. It needs its own bugfix spec. Founder status (November 20, 2026): resolved. The second defect is in scope (change B). It is Defect 2 of this spec.

2. **Requirement 5 criterion 6 does not cover the key as written.** The founder decision says to reject under Requirement 5 criterion 6, and also says the published input schemas stay identical. The published schema allows a `fields` key named `__proto__`, so by the letter the call "matches the declared schema" and criterion 6 does not apply. Edit A2 closes the gap. Until it is approved, this document states the decision and the requirement text lags. Founder status (November 20, 2026): settled by the approval of Gated Edit A2.

3. **"Any depth, any tool" against "no dependency change".** The SDK drops a top-level `__proto__` key in its own request schema (`types.js` line 1336) before `validateToolInput` or any schema of this package runs. A change confined to `src/contracts/inputs.ts` therefore cannot see a top-level key, and can only cover `fields` and `trail`. The key is still present when the message leaves `deserializeMessage` (measured), and `src/server.ts` line 26 creates the transport, so a place to look exists inside this package. I did not test whether a fix there works or what it costs. This is a risk for the design phase, and no choice is made here. Founder status (November 20, 2026): decided by change A. The rule is narrowed to declared parameters, so an undeclared top-level `__proto__` key keeps being ignored, and the fix needs no change to how the SDK transport is created.

4. **Requirement 5 criterion 6 asks the error to name the parameter, and a top-level key has none.** Both existing error shapes name a declared parameter. For a key in `fields` or `trail` the parameter is `fields` or `trail`. For a top-level key no declared parameter holds it. The package's error rule keeps data values out of errors (`src/io/errors.ts` lines 3 and 4), and the test at `invalidInput.property.test.ts` line 102 shows the convention of naming the object, not the key. What to name for a top-level key is left to design. Founder status (November 20, 2026): decided by change A. The error names the declared parameter that holds the key (`fields` or `trail`). A top-level key is no longer rejected, so the question does not arise.

5. **Founder points 2 and 4 are right but incomplete.** See Root cause. Point 2: the key is lost in two places, one of them inside the SDK. Point 4: the outputs side has the same library behavior but cannot change a returned value. Founder status (November 20, 2026): accepted. The analysis stands as corrected.

6. **"The server never drops or alters, without an error, a key or a value inside an argument it accepts" against the trimming that two requirements ask for.** `check_name` and `check_term` remove white space from both ends of the supplied text before matching, as Requirement 10 criterion 5 of the `checked-facts-mcp` spec (line 224) and Requirement 3 criterion 8 of the `term-pack` spec (line 99) require, and a found result returns the trimmed text (`src/tools/checkName.ts` lines 24 and 29, `src/tools/checkTerm.ts` lines 37 and 61). Read literally, the earlier wording of the rule forbade that trimming. I read the rule as covering keys and values that are lost or altered without a trace, not the trimming that two requirements name, and nothing in this spec changes the trimming. Founder status (November 20, 2026): decided by the founder. My reading is right. The rule now reads "the server never drops or alters, without an error, a key or a value inside an argument it accepts". The trimming required by Requirement 10 criterion 5 of the `checked-facts-mcp` spec and Requirement 3 criterion 8 of the `term-pack` spec is not such a change and stays as it is.

## Judgment Calls

1. **Refuse or pass through.** The founder's decision is kept as written: refuse. Passing the key through has one real advantage for `run_calculator`: the app would answer "Unknown field: __proto__." itself, which matches Requirement 4 criterion 2 and Requirement 9 criterion 3 to the letter, and no new rejection rule would be needed. I do not think it is the better choice overall. `zod` strips the key by design, so a pass-through needs a parser that bypasses `zod` for `fields`, and the other seven tools have no app to answer, so they would need a refusal or a silent drop anyway. Refusing gives one rule for all eight tools. It also means no code that copies or merges caller keys, now or after a later change, can be hurt by the key. Founder status (November 20, 2026): accepted as written.

2. **Own keys only.** An inherited `__proto__` is not a key and cannot appear in JSON text. Only own keys are in scope. Founder status (November 20, 2026): accepted as written.

3. **Keys are judged after JSON decoding.** Measured: the escaped spelling `\u005f\u005fproto\u005f\u005f` is dropped today exactly like the plain one (2.5). Founder status (November 20, 2026): accepted as written.

4. **Only `params.arguments` is in scope.** A `__proto__` key elsewhere in the JSON-RPC message (such as `_meta`) is not a tool argument. I did not test it. Founder status (November 20, 2026): accepted as written.

5. **Rejection comes before lookups.** A call with the key and an unknown `calcId` gets an input error, not the Not_In_Checked_Data_Result (2.6). This follows how the other input errors already work. Requirement 6 criterion 5 compares calls with the same tool and arguments, so it is not affected. Founder status (November 20, 2026): accepted as written.

6. **Other top-level keys are still ignored.** An extra top-level key with another name (for example `"other":1`) is stripped today, and the answer is the same as without it (measured on `run_calculator`, `list_calculators`, `get_checked_value`, `check_name`, `check_term`, `check_reading_level`, and `validate_data_set`). That is also a case of answering for an input other than the one sent, but it is a different behavior and the founder's decision names only `__proto__`. It stays unchanged (3.10). The founder may want a separate decision. Founder status (November 20, 2026): now the decision itself (change A): an undeclared top-level key named `__proto__` is ignored like every other undeclared top-level key (3.10 and 3.12).

7. **Which error shape and reason.** The new rejection must use an existing shape (3.6). Whether it reuses a reason from the fixed set in `src/io/errors.ts` lines 6 to 15 or adds one is a design question. Adding a reason must not change any existing error text. Founder status (November 20, 2026): accepted as written.

8. **Edit A2 instead of one sentence per tool.** One sentence in Requirement 5 criterion 6 covers all eight tools. Naming the rejection in each tool's criterion instead would give more text to keep consistent and the same behavior. Founder status (November 20, 2026): accepted as written.

9. **Scope of evidence.** All measurements ran on Node v22.23.4. The package requires Node 20.6 or newer (`engines.node`). `zod` and SDK behavior is library code and `JSON.parse` behavior is fixed by the language, so I expect the same result on Node 20, but I did not run it there. Founder status (November 20, 2026): accepted as written.

10. **The second failing seed is left alone** (Conflicts item 1). Fixing it here would widen the scope beyond the founder's decision. Founder status (November 20, 2026): replaced by change B. The second failing seed is now Defect 2 of this spec.

11. **Value failures under a valid key still echo the key name.** `run_calculator` errors about a value under a key that breaks no key rule read `<reason> at fields.<key>`, and hold the key name, including a key with a newline or a dot (error-text audit). Defect 2 does not change them (3.14), because the founder limited the fix to key names that fail a key rule. If a key name counts as a data value under the package rule, these texts break it too. The founder decides whether to widen the fix, now or in a later spec. Founder status (November 20, 2026): accepted as written. The fix is not widened in this spec, and the item is kept for a later spec.

12. **An unknown tool name is echoed.** The SDK answers `Tool <name> not found` with the name the caller sent (`mcp.js` line 154). It is not an input error of a tool, no tool schema is involved, and the fix does not touch it (3.15). Founder status (November 20, 2026): accepted as written. It is outside this spec.

13. **Malformed `arguments` or `name` use a third error shape.** When `arguments` is not an object or `name` is missing, the SDK returns a JSON-RPC error with code -32603 whose text is the `zod` issue list. It holds the path and the received type, and no caller value. It is neither of the two shapes in 3.6, and it stays as it is (3.13). Founder status (November 20, 2026): accepted as written. It is outside this spec.

14. **What "argument" means.** In the revised rule I take an argument to be the value of a declared parameter. An undeclared top-level key is not an argument the server accepts, which is why ignoring it does not break the rule. Founder status (November 20, 2026): confirmed.

15. **Several bad keys in one call.** Expected Behavior 2.11 asks only that no key text appears. Whether the error gives one line per bad key or one line for `fields` is left to design. Founder status (November 20, 2026): a design question. The design decides it and says why (see `design.md`).

16. **What counts as a key rule.** Here a key rule is: not empty, at most 64 characters, and (from Defect 1) not `__proto__`. The limit of 50 keys is about the count, holds no key text, and stays as it is (3.13). Founder status (November 20, 2026): confirmed.

17. **The no-data-value rule is not in `requirements.md`.** It lives in `design.md` (line 305, Property 13 at line 712) and in `src/io/errors.ts` (lines 3 and 4). Defect 2 rests on it, and no gated edit is proposed for it. If the founder wants it written into the requirements, that would be a new gated edit with its own approval. Founder status (November 20, 2026): accepted as written. No edit is proposed.
