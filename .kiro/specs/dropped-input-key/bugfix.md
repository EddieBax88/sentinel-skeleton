# Bugfix Requirements Document: dropped-input-key

Spec type: Bugfix. Phase: Bugfix Analysis only. This file is the only deliverable of this phase. No design, no tasks, no application code, and no test code were written or changed.

Facts in this document were measured on `main` at commit `53ccc9830892392af3abbfae2f66272a13b8d1f2` on November 20, 2026, with Node v22.23.4, `zod` 4.6.7, and `@modelcontextprotocol/sdk` 1.32.2 (exact pins in `packages/checked-facts-mcp/package.json` lines 19 and 21, and in `package-lock.json`). Paths are relative to the repository root unless they start with `src/` or `test/`, which are under `packages/checked-facts-mcp/`.

## Introduction

The `run_calculator` tool of the Checked Facts server can answer for a different input than the one it was sent. When the `fields` object holds an own key named `__proto__`, the server returns the result it would give if that key had not been sent. The app's own calculator, called directly with the same fields, returns its invalid result for an unknown field. The two answers differ, and the property test "invalid fields return the app's own result after a JSON round trip" fails whenever its generator produces that key.

The same loss happens in every tool. An own `__proto__` key in any tool's arguments is dropped before the tool runs, and nothing tells the caller.

Founder decision (November 19, 2026): the server never answers for a different input than it was sent. An own `__proto__` key in a tool call's arguments, at any depth, for any tool, is rejected as an input error under Requirement 5 criterion 6 of the `checked-facts-mcp` spec. No calculation or validation runs, no result value is returned, and no stored data changes. The key is refused, not passed through to the app.

## Verified before writing

| Check | Result |
|---|---|
| a. Working tree clean, latest commit on `main` starts with `53ccc98`, no branch `fix-dropped-input-key` locally or on origin | True. Branch created from `main`. |
| b. No folder `.kiro/specs/dropped-input-key` | True before this file was added. |
| c. The eight named files under `packages/checked-facts-mcp` exist | True. |
| d. `.kiro/specs/checked-facts-mcp/requirements.md` holds Requirement 4 criterion 2, Requirement 5 criterion 6, Requirement 9 criteria 3 and 7 | True (lines 109, 144, 207, 211). |
| e. The bug reproduces with `CHECKED_FACTS_SEED=112279053` | True. See Reproduction. |

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN `run_calculator` is called with a `fields` object that holds an own key named `__proto__` (any value: empty string, number, object, or a string over 200 characters) THEN the server drops that key before the handler runs, calls the app calculator on the remaining fields, and returns that result as an ordinary success (`isError` false). For the counterexample below, the app called directly answers invalid with the message "Unknown field: __proto__." and the field `__proto__`, and the server answers invalid with the message "Choose a value for Phase." and the field `phase`.

1.2 WHEN `run_calculator` is called with `fields` that hold 50 ordinary keys plus an own `__proto__` key, or an own `__proto__` key whose string value is over 200 characters THEN the server accepts the call. The key is dropped before the Requirement 9 criterion 7 limits are measured, so those limits are never applied to it. The same string under any other key name is rejected ("too long at fields.<name>").

1.3 WHEN any of the eight tools is called with an own `__proto__` key at the top level of its arguments THEN the server drops the key before any code of this package sees it, and returns the same bytes as for the call without the key.

1.4 WHEN `validate_code_trail` is called with a trail or drill definition that holds an own `__proto__` key at any depth (the trail object, a leg step, a drill's `trails` entries, or `movedFrom`) THEN the server drops the key, runs the validator on what remains, and measures the 20000-character size cap on what remains. A `__proto__` value of 30000 characters is accepted. The same value under another key name is rejected ("too long at trail").

1.5 WHEN a key is dropped in any of these ways THEN the server gives no error, no note, and no other sign to the caller.

1.6 WHEN the property test generator produces the key `__proto__` THEN the test fails. This is the random failure the founder saw in `npm run verify`, and whether it appears depends on the fast-check seed. (I ran the package test suite, not the root `npm run verify`.)

### Expected Behavior (Correct)

2.1 WHEN any tool is called with arguments that hold an own key named `__proto__` at any depth THEN the system SHALL reject the call as an input error under Requirement 5 criterion 6, run no calculation or validation, return no result value, and leave all stored data unchanged.

2.2 WHEN `run_calculator` is called with `fields` that hold an own `__proto__` key, whatever its value and whatever the count and length of the other keys and values THEN the system SHALL reject the call as in 2.1 and SHALL NOT pass the key to the app calculator, and SHALL NOT return "Unknown field: __proto__." or any other calculator result.

2.3 WHEN `validate_code_trail` is called with a trail or drill definition that holds an own `__proto__` key at any depth (the trail object, a leg step, a drill's `trails` entries, `movedFrom`, or any object inside them), whatever its value or length THEN the system SHALL reject the call as in 2.1 and SHALL NOT call the validator.

2.4 WHEN `list_calculators`, `get_checked_value`, `check_name`, `check_term`, `check_reading_level`, or `validate_data_set` is called with an own `__proto__` key at the top level of its arguments, or inside any value of those arguments THEN the system SHALL reject the call as in 2.1.

2.5 WHEN the key is written in JSON with escapes (for example `\u005f\u005fproto\u005f\u005f`), which decodes to the same key name THEN the system SHALL treat it as the key `__proto__` and reject the call as in 2.1. The key is identified after JSON decoding, not by searching the raw text.

2.6 WHEN a call holds an own `__proto__` key and also names an unknown `calcId`, a `calcId` that fails the gate, or any other value that would otherwise return the Not_In_Checked_Data_Result THEN the system SHALL still reject the call as in 2.1. The input check comes before every lookup and gate check, as it does for the other input errors.

2.7 WHEN a call is rejected under 2.1 THEN the error text SHALL have one of the two shapes that input errors have today, SHALL be returned as an error result (`isError` true) with text content only, and SHALL hold no value taken from the call.

2.8 WHEN a call is rejected under 2.1 THEN the server SHALL keep running, and the next valid call SHALL return exactly the bytes it would have returned before the rejected call.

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

3.10 WHEN a call holds an extra top-level key with a name other than `__proto__` THEN the system SHALL CONTINUE TO ignore it as it does now. This is outside this bug (see Judgment Calls, item 6).

3.11 WHEN the output guard parses a payload before encoding it THEN `encodeChecked` SHALL CONTINUE TO send the original payload and use the parsed copy only as a check (`src/io/encode.ts` lines 15 to 19). No tool output changes.

## Reproduction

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

## Root cause

Founder point 1: **confirmed.** `JSON.parse('{"a":1,"__proto__":""}')` gives an object where `Object.hasOwn(obj, "__proto__")` is true, `Object.keys(obj)` is `["a","__proto__"]`, and the prototype is still `Object.prototype`. The SDK reads each message with `JSON.parse` (`node_modules/@modelcontextprotocol/sdk/dist/esm/shared/stdio.js` line 35), and the key is still present after the SDK's JSON-RPC message schema runs.

Founder point 2: **confirmed, with one correction.** The validation library (`zod` 4.6.7) drops an own `__proto__` key while parsing a record and still reports success: `z.record(...)` on `{"motor":"x","__proto__":""}` returns `success: true` with the keys `["motor"]`. The correction is that the key is lost in two separate places, and only one of them is in this package:

- Exact place for `fields` (this package): `node_modules/zod/v4/core/schemas.js` lines 1811 to 1813, in the record parser: `for (const key of Reflect.ownKeys(input)) { if (key === "__proto__") continue;`. It is reached through `src/contracts/inputs.ts` lines 45 to 47 (`fields: z.record(...)`), which `McpServer.validateToolInput` runs at `node_modules/@modelcontextprotocol/sdk/dist/esm/server/mcp.js` line 228. Its result is passed on at lines 175 to 176 and 287, so the handler registered at `src/tools/index.ts` lines 123 to 135 receives `fields` without the key. The handler's own re-parse (`src/tools/runCalculator.ts` line 38) throws its parsed copy away and uses `input.fields` (line 55), so the handler would keep the key if it ever received it. Measured: calling the handler directly with the key gives the app's "Unknown field: __proto__." result.
- Exact place for the top level of `arguments` (the SDK, before any package code): `node_modules/@modelcontextprotocol/sdk/dist/esm/types.js` line 1336, `arguments: z.record(z.string(), z.unknown()).optional()`, applied at `node_modules/@modelcontextprotocol/sdk/dist/esm/shared/protocol.js` lines 918 to 919 (`parseWithCompat(requestSchema, request)`). Measured: after this parse the key is gone from `arguments` while a nested `fields.__proto__` is still there. A schema in `src/contracts/inputs.ts` never sees a top-level key.
- Exact place for `validate_code_trail`: the loose objects at `src/contracts/inputs.ts` lines 74 to 83 are parsed by `schemas.js` lines 970 to 974 (a key outside the declared shape, when the catchall is not `never`, is skipped if it is `__proto__`) and lines 1067 and 1120 (declared-shape loops skip it).

Founder point 3: **confirmed.** Counterexample: `calcId` motor-branch-circuit, `motor` 7-1-2-hp, `voltage` 208-v, `nameplate` 356, `chosenBreaker` 30-a, `__proto__` empty string. The app called directly answers `{"kind":"invalid","message":"Unknown field: __proto__.","field":"__proto__"}`. The server answers `{"kind":"invalid","message":"Choose a value for Phase.","field":"phase"}`. The app sees the key because `rejectUnknownKeys` loops over `Object.keys(fields)` (`dead-circuit-check/src/logic/fields.ts` lines 26 to 35).

Founder point 4: **partly confirmed.** The same library behavior reaches every record and loose-object schema in `src/contracts/inputs.ts`: the `fields` record (line 46) and the loose objects (lines 74 to 83, including the nested step object at line 76). It also reaches three schemas in `src/contracts/outputs.ts`: the record at line 117 (`notInDataSchema.input`), the loose object at line 163 (`runCalculator` result), and the record at line 189 (`validateDataSet` issues). The outputs part has no effect on what the server returns: `encodeChecked` parses a copy only to check it and then sends the original payload (`src/io/encode.ts` lines 15 to 19). Measured: a payload with an own `__proto__` key in `result` passes the guard, and the encoded text still holds the key. The strict output schemas do not drop the key, they reject it (`checkReadingLevel` output with an own `__proto__` fails to parse). No output built by this package takes a key name from the caller, so the output side cannot lose a caller's key today.

Why the founder's own test finds it: `test/support/arbitraries.ts` line 171 generates the unknown key with `fc.string({ minLength: 1, maxLength: 20 })`, and fast-check can produce the string `__proto__`. Line 174 puts it into `fields` with a computed key, which makes an own property. The client sends it, the server loses it, and the oracle (`test/support/oracle.ts` lines 173 to 177) calls the app with the key still present.

## Tool audit

Method: raw JSON text written to the real server's standard input (no SDK client in between), comparing the answer to the same call without the key. "Dropped" means the answer was byte-identical to the answer without the key, with no error.

### Input side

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

Expected Behavior covers all eight tools on the input side (2.1 to 2.4). The output side needs no change (3.11).

## Tests the fix will need

Stated as properties. Each calls the real server through the real client (Requirement 15 criterion 6), runs at least 100 cases, and prints the seed and shrunk counterexample on failure. Test file names and helpers are design decisions.

P1. Fails on `main`, passes after the fix. For all calculators that pass the gate, all fields (valid or invalid, from the existing generators) and all values of any JSON type for an own `__proto__` key inserted into `fields`: the call returns an error result in an existing input-error shape, the text holds no `"status":"calculated"`, and the same call without the key returns a normal result. A plain example test beside it uses the exact call from Reproduction (no seed) and asserts the same. On `main`, both fail.

P2. Fails on `main`, passes after the fix. For all eight tools, a valid argument object, and every object position in it (top level, `fields`, a trail, a leg step, a drill entry, `movedFrom`), insert an own `__proto__` key with any JSON value, including a value over every size limit and a nested object that itself holds the key: the call is rejected as an input error, no result value is returned, and a valid call before and after returns identical bytes (stored data unchanged, as Property 13 does today). The JSON-escaped spelling from 2.5 needs the JSON text written directly to the child's standard input, because the SDK client always writes the plain spelling. The test helper has no raw-send function today.

P3. Replay of the founder's seeds. The existing property in `test/properties/calculatorPassThrough.property.test.ts` run with `CHECKED_FACTS_SEED=112279053` and with `CHECKED_FACTS_SEED=-1831620152` fails on `main`. It passes after the fix only together with Gated Edit B below. Without that edit the generator still sends `__proto__`, the fixed server rightly refuses it, and the test's `isError` check fails. P1 does not depend on that edit.

P4. Preservation. Names near the key (the list in 3.3) and random strings other than `__proto__` still reach the app and give its own "Unknown field" result. The size-limit cases of 3.4 give the same error text as on `main`. The `tools/list` output matches the hash in 3.5, either as a permanent test or as one comparison made when the fix is built (a design decision). `package.json` files and `package-lock.json` are unchanged, and `git diff --name-only` against `main` shows nothing under `dead-circuit-check/`, `midnight-code-hunt/`, or `packages/skeleton-core/`.

P5. Every existing test keeps passing. Baseline on `main`: 44 test files and 214 tests in `packages/checked-facts-mcp`. One full run gave 43 files and 213 tests passing and 1 failing, the failure described under Conflicts item 1. No existing assertion changes, and no timeout is raised (the 30000 ms `testTimeout` in `vitest.config.ts`, the per-test limits in the test files, and `HARD_LIMIT_MS` stay as they are).

## Gated edits (proposed only, none made)

Neither edit is made by this phase. Each needs the founder's written approval, as the earlier specs record for edits to existing specs and tests.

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
 An own key named `__proto__`, at any depth of the arguments of any tool, SHALL count as input that does not match the declared input schema, even though the published schema does not list that key.
```

With A2 in place, the input-error criteria of the individual tools (6.9, 8.4, 9.6, 10.13, 10.14, 11.2, 11.7, 11.10, 12.5) need no edit. They describe input errors in general terms, and the new rule in criterion 6 applies to every tool.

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

None of these is resolved here.

1. **"The one random failure" is not the only one.** The founder's report says the `__proto__` failure is the one random failure in `npm run verify`. A full run of `packages/checked-facts-mcp` on `main` (default seed) also failed `test/properties/invalidInput.property.test.ts`, "a violating call returns an error that names every broken field, and the next valid call is unchanged". Seed `-527119254` reproduced it again on a rerun of that one file (`CHECKED_FACTS_SEED=-527119254 npx vitest --run test/properties/invalidInput.property.test.ts`). Counterexample: `run_calculator` with a `calcId` of 65 letters `b` and `fields` with one key of 65 letters `b`. Cause: when a `fields` key name is over 64 characters, the SDK-form error text contains that key name ("wrong type at fields.bbbb...", and the reason says "wrong type", not "too long"). The test's "no data value in the error" check fails when the key name equals the over-long `calcId`. This is a separate defect, with its own cause, and it is not part of this spec. Fixing `__proto__` leaves it in place. It needs its own bugfix spec.

2. **Requirement 5 criterion 6 does not cover the key as written.** The founder decision says to reject under Requirement 5 criterion 6, and also says the published input schemas stay identical. The published schema allows a `fields` key named `__proto__`, so by the letter the call "matches the declared schema" and criterion 6 does not apply. Edit A2 closes the gap. Until it is approved, this document states the decision and the requirement text lags.

3. **"Any depth, any tool" against "no dependency change".** The SDK drops a top-level `__proto__` key in its own request schema (`types.js` line 1336) before `validateToolInput` or any schema of this package runs. A change confined to `src/contracts/inputs.ts` therefore cannot see a top-level key, and can only cover `fields` and `trail`. The key is still present when the message leaves `deserializeMessage` (measured), and `src/server.ts` line 26 creates the transport, so a place to look exists inside this package. I did not test whether a fix there works or what it costs. This is a risk for the design phase, and no choice is made here.

4. **Requirement 5 criterion 6 asks the error to name the parameter, and a top-level key has none.** Both existing error shapes name a declared parameter. For a key in `fields` or `trail` the parameter is `fields` or `trail`. For a top-level key no declared parameter holds it. The package's error rule keeps data values out of errors (`src/io/errors.ts` lines 3 and 4), and the test at `invalidInput.property.test.ts` line 102 shows the convention of naming the object, not the key. What to name for a top-level key is left to design.

5. **Founder points 2 and 4 are right but incomplete.** See Root cause. Point 2: the key is lost in two places, one of them inside the SDK. Point 4: the outputs side has the same library behavior but cannot change a returned value.

## Judgment Calls

1. **Refuse or pass through.** The founder's decision is kept as written: refuse. Passing the key through has one real advantage for `run_calculator`: the app would answer "Unknown field: __proto__." itself, which matches Requirement 4 criterion 2 and Requirement 9 criterion 3 to the letter, and no new rejection rule would be needed. I do not think it is the better choice overall. `zod` strips the key by design, so a pass-through needs a parser that bypasses `zod` for `fields`, and the other seven tools have no app to answer, so they would need a refusal or a silent drop anyway. Refusing gives one rule for all eight tools. It also means no code that copies or merges caller keys, now or after a later change, can be hurt by the key.

2. **Own keys only.** An inherited `__proto__` is not a key and cannot appear in JSON text. Only own keys are in scope.

3. **Keys are judged after JSON decoding.** Measured: the escaped spelling `\u005f\u005fproto\u005f\u005f` is dropped today exactly like the plain one (2.5).

4. **Only `params.arguments` is in scope.** A `__proto__` key elsewhere in the JSON-RPC message (such as `_meta`) is not a tool argument. I did not test it.

5. **Rejection comes before lookups.** A call with the key and an unknown `calcId` gets an input error, not the Not_In_Checked_Data_Result (2.6). This follows how the other input errors already work. Requirement 6 criterion 5 compares calls with the same tool and arguments, so it is not affected.

6. **Other top-level keys are still ignored.** An extra top-level key with another name (for example `"other":1`) is stripped today, and the answer is the same as without it (measured on `run_calculator`, `list_calculators`, `get_checked_value`, `check_name`, `check_term`, `check_reading_level`, and `validate_data_set`). That is also a case of answering for an input other than the one sent, but it is a different behavior and the founder's decision names only `__proto__`. It stays unchanged (3.10). The founder may want a separate decision.

7. **Which error shape and reason.** The new rejection must use an existing shape (3.6). Whether it reuses a reason from the fixed set in `src/io/errors.ts` lines 6 to 15 or adds one is a design question. Adding a reason must not change any existing error text.

8. **Edit A2 instead of one sentence per tool.** One sentence in Requirement 5 criterion 6 covers all eight tools. Naming the rejection in each tool's criterion instead would give more text to keep consistent and the same behavior.

9. **Scope of evidence.** All measurements ran on Node v22.23.4. The package requires Node 20.6 or newer (`engines.node`). `zod` and SDK behavior is library code and `JSON.parse` behavior is fixed by the language, so I expect the same result on Node 20, but I did not run it there.

10. **The second failing seed is left alone** (Conflicts item 1). Fixing it here would widen the scope beyond the founder's decision.
