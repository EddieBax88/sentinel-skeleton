# Design Document: dropped-input-key

Spec type: Bugfix. Phase: Design. This file follows `bugfix.md` of the same folder (Revision 2 and the founder rulings of November 20, 2026). Item numbers such as 2.6 or 3.5 are the items of `bugfix.md`. Paths are relative to the repository root unless they start with `src/` or `test/`, which are under `packages/checked-facts-mcp/`. No tasks are created in this phase.

Status: the founder accepted this design on November 20, 2026. The founder's amendments of the same date are written into the sections they change.

## Overview

The fix in five lines:

1. A new module `src/contracts/keyGuards.ts` holds three small pure functions that read the raw value of a parameter before `zod` parses it.
2. In `src/contracts/inputs.ts`, the `fields` schema and the `trail` schema are each wrapped in `z.preprocess(...)`. The first stage turns the raw findings into issues that carry only a fixed reason. The second stage is the schema that exists today, unchanged.
3. For `fields`, the first stage enforces the key rules (empty, over 64 characters) and refuses an own `__proto__` key at any depth. For `trail`, it refuses an own `__proto__` key at any depth. Every reason comes from the existing set in `src/io/errors.ts`, and none is new.
4. The published tool list does not change, because the first stage is a transform and the schema publisher reads the second stage. Measured: the SHA-256 is identical.
5. Two approved edits to `requirements.md` (A1, A2) and the one approved generator edit in `test/support/arbitraries.ts` (B) go in as separate build tasks. Six new test files and three new test helpers carry the proof.

## Inputs read

All under `packages/checked-facts-mcp` unless a path says otherwise: `src/contracts/inputs.ts`, `src/contracts/outputs.ts`, `src/io/errors.ts`, `src/io/encode.ts`, `src/server.ts`, `src/tools/index.ts`, `src/tools/runCalculator.ts`, `src/tools/validateCodeTrail.ts`, `test/support/arbitraries.ts`, `test/support/oracle.ts`, `test/support/mcpClient.ts`, `test/support/settings.ts`, `test/properties/calculatorPassThrough.property.test.ts`, `test/properties/invalidInput.property.test.ts`, `.kiro/specs/checked-facts-mcp/requirements.md`, and `.kiro/specs/checked-facts-mcp/design.md`. Also opened for this design: `src/scan/tokens.ts`, `src/scan/sourceScan.ts`, `vitest.config.ts`, `tsconfig.json`, `package.json`, `README.md`, `bin/fresh-clone-check.mjs`, `test/edgeCases.test.ts`, `test/protocol.test.ts`, and the head of `test/properties/deterministic.property.test.ts`, `stdoutProtocol.property.test.ts`, `refusedLookups.property.test.ts`, and `repositoryOnly.property.test.ts`. In `node_modules`: `zod/v4/core/schemas.js`, `zod/v4/core/json-schema-processors.js`, and in the SDK `server/mcp.js`, `server/zod-compat.js`, `server/zod-json-schema-compat.js`, `shared/protocol.js`, and `types.js`.

## 1. Root cause, in brief

Defect 1 (an own `__proto__` key dropped inside a declared parameter). `zod` skips an own `__proto__` key in every record and loose-object parse: `node_modules/zod/v4/core/schemas.js` lines 1811 to 1813 (records) and lines 970 to 974, 1067, and 1120 (objects). The package schemas that hold caller objects are the `fields` record (`src/contracts/inputs.ts` lines 45 to 47) and the loose objects of `trail` (lines 74 to 83). The SDK runs those schemas before the handler (`node_modules/@modelcontextprotocol/sdk/dist/esm/server/mcp.js` lines 175, 176, and 228) and hands the handler the parsed copy, so the key is gone with no error. The handler's own re-parse (`src/tools/runCalculator.ts` line 38) uses the original input afterwards, but it never receives the key in the live server.

Defect 2 (a key name echoed in an error, with the wrong reason). A bad `fields` key becomes one `invalid_key` issue whose path is the key (`schemas.js` lines 1843 to 1848). The SDK prints every path segment (`zod-compat.js` lines 122 to 135 and 141 to 153, used at `mcp.js` lines 228 to 232). The reason is "wrong type" because `typeError` (`src/contracts/inputs.ts` lines 19 to 21), passed at line 46, answers "wrong type" for every issue with a defined input, and the nested "too long" or "empty" issues are never printed.

Both defects live in one place for `fields`: the schema at `inputs.ts` lines 45 to 47. For `trail`, only Defect 1 applies, at lines 85 to 103.

## 2. The fix

### 2.1 Files that change and files that are added

| File | Change | Why |
|---|---|---|
| `src/contracts/inputs.ts` (changed) | One import line added. A private function `refuseKeys` added. The `fields` schema and the `trail` schema each wrapped in `z.preprocess`. | The only place where the two schemas are declared (items 2.1 to 2.3, 2.9 to 2.11). |
| `src/contracts/keyGuards.ts` (added) | Three pure functions. | Keeps the raw-value reading out of the schema file, and lets unit tests reach it. |
| `test/support/arbitraries.ts` (changed, Gated Edit B) | One line (171). | The generator must stop producing a key the server now refuses. |
| `.kiro/specs/checked-facts-mcp/requirements.md` (changed, Gated Edits A1 and A2) | One sentence added to Requirement 9 criterion 7 (line 211) and one to Requirement 5 criterion 6 (line 144). | The requirement text must name the new rejection. |
| `test/support/rawSession.ts` (added) | Raw stdio helper. | Needed for the JSON-escaped spelling (item 2.5) and for malformed shapes, which the SDK client cannot send. |
| `test/support/inputErrors.ts` (added) | Parser and builder of the two error shapes. | One place that reads and writes error texts. |
| `test/support/validArgs.ts` (added) | A valid argument object for each of the eight tools, built from the data at run time. | Lets a test replace one parameter at a time. |
| `test/properties/protoKeyFields.property.test.ts` (added) | Tests T01 to T03. | P1. |
| `test/properties/protoKeyDepth.property.test.ts` (added) | Tests T04 to T10. | P2. |
| `test/properties/keyNameErrors.property.test.ts` (added) | Tests T11 to T15. | P6 and part of P7. |
| `test/regression/knownSeeds.test.ts` (added) | Tests T16 to T20. | P3. |
| `test/preservation.test.ts` (added) | Tests T21 to T27. | P4 and P7. |
| `test/keyGuards.test.ts` (added) | Tests T28 to T30. | Unit tests of the new module. |
| `.kiro/specs/dropped-input-key/verification.md` (added by the build) | The records of the build, in plain ASCII (section 7). | One place for the fail-before-fix record, the full runs, the exit code of the root verify, and the outputs of V3 and V4. |

Nothing else changes. In particular these files are not touched: `src/server.ts`, `src/io/errors.ts`, `src/io/encode.ts`, `src/contracts/outputs.ts`, `src/contracts/names.ts`, `src/tools/*`, every `package.json`, `package-lock.json`, `test/support/mcpClient.ts`, `test/support/oracle.ts`, `test/support/settings.ts`, and every existing test file. `README.md` of the package does not describe input rules, so it needs no edit. The older `.kiro/specs/checked-facts-mcp/design.md` and `tasks.md` repeat the wording of Requirement 9 criterion 7 (lines 389, 714; 50, 90, 91, 222) and are not edited, as `bugfix.md` records.

### 2.2 The mechanism and the exact signatures

`z.preprocess(fn, schema)` is a pipe whose first stage is a transform. `fn` receives the raw value of the parameter and a context. It adds issues with a fixed reason and returns the value unchanged. If it adds any issue, the pipe stops there (`schemas.js` lines 2318 to 2324), so the second stage never runs and the caller's key never reaches any issue path. If it adds none, the second stage runs on the unchanged value, and every existing behavior stays.

New module `src/contracts/keyGuards.ts`:

```ts
import { REASONS, type Reason } from "../io/errors";

/** True when the value, or any object or array inside it at any depth, has an own key named __proto__. Iterative, so depth and cycles are safe. */
export function holdsOwnProtoKey(value: unknown): boolean {
  const seen = new Set<object>();
  const pending: unknown[] = [value];
  while (pending.length > 0) {
    const node = pending.pop();
    if (typeof node !== "object" || node === null || seen.has(node)) continue;
    seen.add(node);
    if (Object.hasOwn(node, "__proto__")) return true;
    for (const child of Object.values(node)) pending.push(child);
  }
  return false;
}

/** Reasons a fields value breaks its key rules. Each reason appears at most once, in a fixed order: empty, too long, refused key. */
export function fieldsKeyReasons(value: unknown, maxKeyLength: number): Reason[] {
  const reasons: Reason[] = [];
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    const keys = Object.keys(value);
    if (keys.includes("")) reasons.push(REASONS.empty);
    if (keys.some((key) => key.length > maxKeyLength)) reasons.push(REASONS.tooLong);
  }
  if (holdsOwnProtoKey(value)) reasons.push(REASONS.unsupported);
  return reasons;
}

/** Reasons a trail or drill value is refused. */
export function trailKeyReasons(value: unknown): Reason[] {
  return holdsOwnProtoKey(value) ? [REASONS.unsupported] : [];
}
```

Changes in `src/contracts/inputs.ts`:

```ts
import { REASONS, type Reason } from "../io/errors";           // was: import { REASONS } ...
import { fieldsKeyReasons, trailKeyReasons } from "./keyGuards"; // new line

function refuseKeys(reasonsOf: (value: unknown) => readonly Reason[]) {
  return (value: unknown, ctx: z.core.$RefinementCtx<unknown>): unknown => {
    for (const reason of reasonsOf(value)) ctx.addIssue({ code: "custom", message: reason });
    return value;
  };
}

export const runCalculatorInput = {
  calcId,
  fields: z.preprocess(
    refuseKeys((value) => fieldsKeyReasons(value, BOUNDS.fieldKeyLength)),
    z
      .record(z.string().min(1, REASONS.empty).max(BOUNDS.fieldKeyLength, REASONS.tooLong), fieldValue, typeError)
      .refine((record) => Object.keys(record).length <= BOUNDS.fieldKeys, REASONS.tooLong),
  ),
};

// validateCodeTrailInput.trail becomes
//   z.preprocess(refuseKeys(trailKeyReasons), <the existing z.union([...]).superRefine(...) unchanged>)
```

The schema bodies are the current ones, moved inside the second argument. `calcId`, `fieldValue`, `typeError`, `BOUNDS`, `trailLoose`, and `drillLoose` stay as they are. `src/io/errors.ts` already exports `REASONS` and the type `Reason` (lines 6 to 17), so nothing there changes.

### 2.3 Where the `__proto__` check runs

| Parameter | Where | Depth |
|---|---|---|
| `run_calculator` `fields` | First stage of the `fields` pipe, `fieldsKeyReasons`. | The value, every object and array inside it, at any depth. |
| `validate_code_trail` `trail` (a trail, or a drill with `trails`, `movedFrom`, and their legs and steps) | First stage of the `trail` pipe, `trailKeyReasons`. | The value, every object and array inside it, at any depth. |
| Any other declared parameter that accepts an object | None exists today. `calcId`, `key`, `name`, `edition`, `term`, `text`, and `target` take a string or a number, and an object given to any of them is already rejected (measured, `bugfix.md` tool audit). | Not applicable. |

A rule for later changes: any new declared parameter that accepts an object must be wrapped with `refuseKeys`. Test T05 enforces this. It takes the declared parameters from the published tool list, so a new parameter that is missing from the test's table fails the test, and a new object parameter without the guard fails it too.

The check reads the decoded key. `JSON.parse` has already turned an escaped spelling into the key `__proto__` by the time any schema runs, so the escaped spelling is refused like the plain one (measured; item 2.5).

### 2.4 Where the key rules for `fields` are enforced

The first stage enforces both key rules for the top-level keys of `fields`: empty (reason "empty") and over 64 characters (reason "too long"). The issue added has no path beyond the parameter, so the SDK prints `<reason> at fields` and no key text. The second stage keeps the key schema of the record (`z.string().min(1, ...).max(BOUNDS.fieldKeyLength, ...)`) exactly as it is. After the first stage it can no longer fail for a key, so its `invalid_key` path is unreachable in the server. It stays because the published input schema takes its property-name limits from it, and the published schema must not change (item 3.5). I did not measure a version without it.

### 2.5 The reason text for the `__proto__` rejection

It reuses the existing reason `REASONS.unsupported`, whose text is "not a supported value" (`src/io/errors.ts` line 12). No reason is added, so `REASONS` and the derived set at line 19 are unchanged.

Proof that no existing error text changes: 96 calls were run through the real server on the unpatched source and on the patched source (section 5). 70 texts are byte-identical. The 26 that changed are exactly the calls that hold a refused key or break a key rule: 12 with an own `__proto__` in `fields`, 7 with one inside `trail` or a drill, and 7 with a key that is empty or over 64 characters. Every error text that held no caller text before is among the 70.

### 2.6 Which error shape each rejection uses

Both new rejections use the SDK shape in the live server: `MCP error -32602: Input validation error: Invalid arguments for tool <tool>: <reason> at <parameter>`, returned as an error result. The SDK validates the arguments before the handler runs (`mcp.js` line 175), so the rejection happens there. If a schema is parsed by the handler's own re-parse or called directly, the same issues come out in the package shape through `problemsFromZod` (`src/io/errors.ts` lines 60 to 70). Measured: `input error: field fields: not a supported value`, `input error: field fields: too long`, `input error: field fields: empty`, and `input error: field trail: not a supported value`. The package shape also fixes the wrong reason that Defect 2 gave there. No new shape exists.

### 2.7 Judgment Call 15: one line per bad key, or one line for `fields`

Decision: one line per distinct reason, never one line per key. For `fields` the lines come in the fixed order empty, too long, not a supported value, each at most once.

Why: (1) The size of the error text then depends only on the set of rules broken, not on how many keys the caller sent. One line per key would grow with the input, and a call with thousands of bad keys would produce thousands of lines. (2) It matches the package rule that the text names each broken parameter once (`inputErrorText` in `src/io/errors.ts` lines 48 to 57 keeps one clause per distinct field). (3) It is deterministic, which makes the exact text testable by equality (P6). (4) The caller loses nothing it could use, because the text never names a key anyway (item 2.11).

## 3. Order of checks

For a `run_calculator` call, in this order:

- Stage A. The SDK parses the request. An undeclared top-level key, including `__proto__`, is dropped here (`types.js` line 1336). Unchanged (3.12).
- Stage B. The SDK validates the arguments against the declared parameters (`mcp.js` line 228). Every declared parameter is checked, and the issues are gathered, so a bad `calcId` and a refused key in `fields` are both reported (measured: `too long at calcId` then `not a supported value at fields`). Inside `fields`:
  - B1, the first stage of the pipe: empty key, over-long key, own `__proto__` key at any depth. If it adds any issue, the pipe stops.
  - B2, the second stage: the type of `fields`, the value rules (a string or a number, a string of at most 200 characters), then the count of at most 50 keys.
- Stage C. Only if validation passes does the handler run: the data set lookup, the gate check, the item flags, and the calculator (`src/tools/runCalculator.ts` lines 38 to 56).

Consequences. A call that holds the key is rejected before every lookup and gate check (item 2.6), because stages A and B finish before stage C begins. Measured: a call with an unknown `calcId` and the key gets the input error, not the not-in-checked-data result. A call that holds the key is rejected whatever its size: the key check is in B1, before the value-size and key-count checks in B2, so a 500-character value or a count of 51 keys never changes the outcome. That agrees with Requirement 9 criterion 7, which only requires that a call over those limits is rejected as an input error and that no calculation runs. It also agrees with item 2.6. No conflict.

One visible effect, listed as Judgment Call J1: when a key rule fails, the second stage does not run, so a value error under another key is not reported in the same call. Before the fix both lines were reported. The caller sees it on the next call.

For `validate_code_trail`, the first stage runs before the union parse and before the 20000-character size cap, so a `__proto__` value of any size is refused with the same single line.

## 4. Boundaries, each shown

| Boundary | How it is shown |
|---|---|
| The published tool list stays byte-identical to the SHA-256 in item 3.5 | Measured with the patch in place: `947a0f804f834bf7dd1a6a0d92a899c2835f0060389ca4232e2a44836cca9b07`, equal to the value measured on the unpatched source and to item 3.5. Mechanism: the schema publisher uses the input side of a pipe, and when the first stage is a transform it publishes the second stage (`json-schema-processors.js` lines 730 to 736, with the SDK asking for the input side at `zod-json-schema-compat.js` line 23). The second stage is the schema that exists today. Kept by test T22. |
| No dependency is added or changed | The file list in 2.1 holds no `package.json` and no `package-lock.json`. The fix imports only `zod` and an existing module. Kept by test T23 and by check V3. |
| Nothing changes outside `packages/checked-facts-mcp` except the approved gated edits | The file list in 2.1 holds exactly one path outside the package, `.kiro/specs/checked-facts-mcp/requirements.md` (A1 and A2), besides this spec's own folder. Kept by check V3. |
| The SDK transport is created as it is today | `src/server.ts` is not touched. Line 26 still reads `await server.connect(new StdioServerTransport(process.stdin, protocolOut));`. Measured: an undeclared top-level `__proto__` key is still ignored by all eight tools. Kept by tests T06 and T27. |
| The output guard is unchanged | `src/io/encode.ts` and `src/contracts/outputs.ts` are not touched. The guard still parses a copy and sends the original payload (`encode.ts` lines 15 to 19). Kept by test T26. |
| Nothing changes under `dead-circuit-check/`, `midnight-code-hunt/`, or `packages/skeleton-core/` | The file list in 2.1 holds no such path. Kept by check V3. |

## 5. Measured proof

Method: dependencies were already installed (`node_modules` present, so `npm ci` was not needed). I added `src/contracts/keyGuards.ts` and edited `src/contracts/inputs.ts` exactly as in 2.2, started the real server (`node bin/start.mjs`), and wrote JSON text to its standard input so each key is an own key. 96 cases ran once on the unpatched source and once on the patched source. Node v22.23.4, `zod` 4.6.7, SDK 1.32.2. All temporary edits and probe files were removed afterwards, and the working tree was clean again before this file was written.

### 5.1 Error texts with the patch (the SDK shape is shown as `SDK`)

| Case | Before | After |
|---|---|---|
| Own `__proto__` in `fields`, value empty string, number, object, or 500 characters | Success, result as if the key were absent | `SDK run_calculator: not a supported value at fields` |
| Own `__proto__` in `fields`, escaped spelling `\u005f\u005fproto\u005f\u005f` | Success, key dropped | `not a supported value at fields` |
| `fields` is `{"__proto__":1}` alone | Success, key dropped | `not a supported value at fields` |
| 50 ordinary keys plus `__proto__` | Success | `not a supported value at fields` |
| Unknown `calcId` plus the key | not-in-checked-data result | `not a supported value at fields` |
| `calcId` of 65 characters plus the key | `too long at calcId` | `too long at calcId` then `not a supported value at fields` |
| Own `__proto__` on the trail | Success, key dropped | `SDK validate_code_trail: not a supported value at trail` |
| On a leg step | Success | `not a supported value at trail` |
| Deep inside an extra object of a leg | Success | `not a supported value at trail` |
| On a drill, on `trails[0]`, on `movedFrom` | Success | `not a supported value at trail` (each) |
| A `__proto__` value of 30000 characters on the trail | Success (size cap skipped) | `not a supported value at trail` |
| `fields` key of 65 characters, or 5000 characters | `wrong type at fields.<whole key>` | `too long at fields` |
| `fields` key empty | `wrong type at fields.` | `empty at fields` |
| Key of 30 letters, a newline, other text, 40 letters | Two lines, the second written by the caller | `too long at fields` |
| Two keys over 64 characters | Two lines, each with its key | `too long at fields` |
| 65-character key, empty key, and `__proto__` in one call | Two lines with keys | `empty at fields`, `too long at fields`, `not a supported value at fields` (three lines) |
| 65-character key and a bad value under another key | Two lines | `too long at fields` (one line, see J1) |
| 65-character key and a 65-character `calcId` | Two lines | `too long at calcId`, `too long at fields` |

### 5.2 Unchanged

- An undeclared top-level `__proto__` key is ignored. For `list_calculators`, `get_checked_value`, `run_calculator`, `check_name`, `check_term`, `check_reading_level`, `validate_data_set`, and `validate_code_trail`, the answer with the key equals the answer without it, byte for byte. So do an undeclared key named `other`, the escaped spelling at the top level, and an unknown `calcId` with a top-level key. 19 cases in all, every one identical.
- Other key names still reach the app: `__PROTO__`, `constructor`, `a.__proto__`, and a key with a leading space before `__proto__` give the app's "Unknown field" result, and a key of exactly 64 characters is accepted.
- Existing error texts, all identical: `too long at fields` for 51 ordinary keys; `too long at fields.MARKkey` for a string of 201 characters under a valid key; `wrong type at fields.MARKkey` for a boolean, null, or object value; `empty at calcId` for an empty `calcId`; every text of `get_checked_value`, `check_name`, `check_term`, `check_reading_level`, and `validate_data_set` in the cases run; `not a code trail or drill definition at trail`; `too long at trail` for a 30000-character extra key; the unknown-tool text `MCP error -32602: Tool <name> not found`; and the malformed-shape errors.
- An object holding `__proto__` given to a declared parameter that accepts no object: all eight cases identical (`wrong type at <parameter>` or `not a supported value at <parameter>`).
- A valid call and an invalid call without the key return the app's own results, identical.

### 5.3 Tool list

| | SHA-256 of `JSON.stringify(result.tools)` |
|---|---|
| Unpatched source | `947a0f804f834bf7dd1a6a0d92a899c2835f0060389ca4232e2a44836cca9b07` |
| Patched source | `947a0f804f834bf7dd1a6a0d92a899c2835f0060389ca4232e2a44836cca9b07` |
| Item 3.5 | `947a0f804f834bf7dd1a6a0d92a899c2835f0060389ca4232e2a44836cca9b07` |

All three are equal. The published `fields` and `trail` schemas are inside that hash.

### 5.4 Other measurements with the patch in place

- Package shape, by calling the schemas directly: `input error: field fields: not a supported value`, `... too long`, `... empty`, and `input error: field trail: not a supported value`.
- A trail with a cycle and a trail nested 200000 levels deep were handled without a stack error. The key walk over 200000 levels took 51 ms. Both calls ended with the existing text `not a code trail or drill definition at trail`, because the existing size cap cannot serialize them (`inputs.ts` lines 91 to 96, unchanged).
- Type check: no errors. Source scan (`node bin/run-check.mjs scan`): passed.
- The full suite of `packages/checked-facts-mcp` with the patch and Edit B: 44 of 44 files, 214 of 214 tests, with no existing assertion changed.
- Seeds `112279053` and `-1831620152` on `calculatorPassThrough.property.test.ts`: with the patch alone they still fail (the generator still sends the key and the fixed server refuses it); with the patch and Edit B they pass. Seed `-527119254` on `invalidInput.property.test.ts` passes with the patch alone.
- A test can start `vitest` as a child process with a fixed seed: three such runs (the three seeds) took about 2 seconds each and returned exit code 0 with the patch and Edit B. This is the basis of tests T16 to T18.

### 5.5 Founder-side check

On November 20, 2026 the code of section 2.2 was applied to a separate copy of commit `58698f8` and checked outside this session. The type check, the source scan, and the bundle check passed. The tool list hash equaled item 3.5. Raw calls through the real server gave the texts of section 5.1 for: the key in `fields` (plain, escaped, and nested); the key on a trail, on a leg step, and on `movedFrom`; a key of 65 characters; an empty key; all three together; and the ignored top-level key. The three seeds behaved as section 5.4 says, with the fix alone and with Edit B. Five full default-seed runs of the package suite passed with the fix and Edit B, 214 of 214 each.

## 6. Test plan

All new tests are under `packages/checked-facts-mcp`, follow the existing conventions (real client through `startServer` from `test/support/mcpClient.ts`, `assertProperty` from `test/support/settings.ts` with at least 100 runs, seed and shrunk counterexample printed on failure, a `Feature:` tag comment), and read every data value from the data at run time. The package source scan reads test files too (Requirement 4 criterion 4 and Requirement 15 criterion 5), so no test file may hold a calculator id, a field value, or any other data string as a literal.

### 6.1 Helpers (added, not tests)

- `test/support/rawSession.ts`. `startRawServer(): Promise<RawSession>` starts the real server with `START_PATH` and `HARD_LIMIT_MS` imported from `test/support/mcpClient.ts`. `RawSession` has `callText(toolName: string, argumentsJson: string): Promise<RawOutcome>` (the JSON text is written as given), `callParams(paramsJson: string): Promise<RawOutcome>` (the whole `params` text, for malformed shapes), `toolsListText(): Promise<string>` (`JSON.stringify` of `result.tools`), and `close(): Promise<void>`. `RawOutcome` is `{ kind: "result" | "rpc-error"; isError: boolean; text: string }`. It exists because the SDK client always writes the plain spelling of a key and cannot send an unknown shape. It goes in a new file so that `mcpClient.ts` stays untouched, which keeps Edit B the only change to existing test code.
- `test/support/inputErrors.ts`. `parseInputError(text: string): { shape: "sdk" | "package"; lines: Array<{ reason: string; parameter: string }> } | null`, and `expectedSdkText(tool: string, lines)` and `expectedPackageText(lines)`, which build the exact texts of the two shapes. Reasons are taken from `REASONS` in `src/io/errors.ts`, not typed again.
- `test/support/validArgs.ts`. `toolCases(data: OracleData): ToolCase[]` with `ToolCase = { tool: string; parameters: readonly string[]; valid: Record<string, unknown> }` for all eight tools. The calculator id comes from `arbCalcId`-style selection of `data.calculators`, the valid fields from `arbValidFields`, the name from `arbStoredName`, and the term, text, and trail from small fixed neutral values.

### 6.2 Named tests

"Runs" means fast-check runs per property. The tag format is `Feature: dropped-input-key, Property <id>: <title>`.

The title of every new test starts with its ID (T01 to T30) and a space. Where one planned test is written as several test calls, each call carries that ID.

| ID | Test | File | Kind | Runs |
|---|---|---|---|---|
| T01 | P1: an own `__proto__` key in `fields` is rejected whatever its value, the other fields, and the calculator | `test/properties/protoKeyFields.property.test.ts` | Property | 150 |
| T02 | P1: the bug-report example for each calculator is rejected, and the app called directly answers "unknown field" | same | Example | n/a |
| T03 | P1: the same call without the key returns the app's own result | same | Example | n/a |
| T04 | P2: an own `__proto__` key at any object position of a trail or drill is rejected, and a valid call before and after is byte-identical | `test/properties/protoKeyDepth.property.test.ts` | Property | 150 |
| T05 | P2: an object holding the key, given to any declared parameter of any tool, is rejected, and only that parameter is named | same | Property | 100 |
| T06 | P2: an undeclared top-level key, including `__proto__`, is ignored by all eight tools | same | Property | 100 |
| T07 | P2: the JSON-escaped spelling is refused like the plain one, and ignored at the top level | same | Example (raw) | n/a |
| T08 | P2: the key is refused before any lookup: an unknown `calcId` plus the key gives the input error | same | Property | 100 |
| T09 | P2: the key is refused whatever the size and count of the other keys and values | same | Property | 100 |
| T10 | P2: exact texts for the five positions (`fields`, trail, leg step, drill entry, `movedFrom`) | same | Example | n/a |
| T11 | P6: a `fields` key over 64 characters gives exactly `too long at fields` | `test/properties/keyNameErrors.property.test.ts` | Property | 150 |
| T12 | P6: an empty `fields` key gives exactly `empty at fields` | same | Property | 100 |
| T13 | P6: the no-seed examples (65 letters, 5000 letters, empty, a key with a newline) give the exact texts | same | Example | n/a |
| T14 | P6: mixtures of bad keys, bad values, and a bad `calcId` give the exact expected lines | same | Property | 150 |
| T15 | P7: keys of 1 to 64 characters, other than `__proto__`, reach the app | same | Property | 100 |
| T16 | P3: seed `112279053` on the pass-through property | `test/regression/knownSeeds.test.ts` | Fixed seed | 100 |
| T17 | P3: seed `-1831620152` on the pass-through property | same | Fixed seed | 100 |
| T18 | P3: seed `-527119254` on the invalid-input property | same | Fixed seed | 100 |
| T19 | The invalid-fields generator emits no own `__proto__` key for the two seeds | same | Fixed seed | 100 each |
| T20 | The invalid-fields generator emits no own `__proto__` key for random seeds | same | Property | 200 |
| T21 | P7: error texts that are right today are byte-identical (table) | `test/preservation.test.ts` | Example table | n/a |
| T22 | P4: the published tool list has the SHA-256 of item 3.5 | same | Example | n/a |
| T23 | P4: dependencies and dev dependencies keep their pinned versions | same | Example | n/a |
| T24 | P4: names near the key reach the app | same | Example table | n/a |
| T25 | P7: unknown tool name and malformed `arguments` or `name` keep their texts | same | Example (raw) | n/a |
| T26 | P7: the output guard still sends the original payload | same | Unit | n/a |
| T27 | P4: `src/server.ts` still creates the transport as today | same | Source text | n/a |
| T28 | `holdsOwnProtoKey` finds the key at depth, in arrays, and survives cycles and 200000 levels | `test/keyGuards.test.ts` | Unit | n/a |
| T29 | `fieldsKeyReasons` returns each reason once, in the fixed order, and ignores non-objects for key rules | same | Unit | n/a |
| T30 | `trailKeyReasons` returns only the refused-key reason | same | Unit | n/a |

Thirty tests: 11 properties of at least 100 runs (T01, T04, T05, T06, T08, T09, T11, T12, T14, T15, T20), 4 fixed-seed tests (T16 to T19, with T19 using two seeds), and 15 examples and unit tests (T02, T03, T07, T10, T13, T21 to T30).

### 6.3 Generators and assertions

Shared by T01, T04, T08, T09, T11, T12, T14, and T15. They use the existing `arbCalcId`, `arbAbsentCalcId`, `arbValidFields`, and `arbInvalidFields` from `test/support/arbitraries.ts`, the data from `realData()` and the oracle `expectedCalcResult` from `test/support/oracle.ts`.

- `arbJsonValue`: one of a string up to 300 characters, an integer, a finite double, a boolean, null, an array of integers, or a small dictionary of strings to integers whose keys are not `__proto__`. It is the value placed under the key.
- `withOwnKey(base, key, value, index)`: builds the object with `Object.fromEntries` after inserting the entry at `index`, so the key is an own property. (A computed key works the same way, and an object literal with `__proto__:` does not.)
- T01: `arbCalcId` chained to `fc.oneof(arbValidFields, arbInvalidFields)`, then `withOwnKey(fields, "__proto__", arbJsonValue, index)`. Asserts: `isError` is true; every content item is text; `parseInputError` returns lines equal to `[{ reason: unsupported, parameter: "fields" }]`; the text holds no `"status"`; the text equals `expectedSdkText(runCalculator, lines)`. Before and after the call, a probe call of `list_calculators` returns identical bytes.
- T02: for each calculator in the data, fields from the first option of each select and the smallest value of each number, plus the key. Asserts that the oracle `expectedCalcResult(data, calcId, fieldsWithKey)` is the app's invalid result for the key (so the bug is real), that the server call is an error, and that it is not the result the server gave for the fields without the key. The literal example of `bugfix.md` cannot appear in a test (Conflict C1), so this is built from the data.
- T03: the same fields without the key give `status` calculated and a result equal to `expectedCalcResult`.
- T04: a local `arbTrailLike` builds a valid trail (`keyword` and `legs` of arrays of steps with a level from `ALLOWED_LEVELS` of `@sentinel/skeleton-core` and a string value) or a drill (`trails`, optional `movedFrom`, optional `editionNote`). The test lists every object node of the generated value, picks one by index, and inserts the key with `arbJsonValue` or a string over 20000 characters. Asserts the single line `not a supported value at trail`, no `"status"`, and identical probe bytes before and after.
- T05: `toolCases(data)` gives the valid arguments of each tool. For each declared parameter of each tool (replaced if the valid call already has it, added if not), and each object shape from `fc.oneof` of `{"__proto__": v}`, a nested object holding the key, and an array holding such an object, the test replaces that one parameter (the object is built with `withOwnKey`, because an object literal with `__proto__:` would set a prototype and hold no own key) and asserts an input error that names exactly that parameter. A coverage assertion first checks that the parameters in the table equal the properties of each tool's `inputSchema` from `listTools()`, so a new parameter fails the test until it is covered.
- T06: for each tool in `toolCases`, an undeclared key whose name is drawn from `__proto__`, `other`, and `fc.string({ minLength: 1, maxLength: 12 })` (any name not among the tool's parameters), with any `arbJsonValue`, added at the top level. Asserts that the text equals the text of the call without it. For `__proto__` the key is built as an own key.
- T07 (raw): a call with the escaped spelling inside `fields` gives `not a supported value at fields`. The same escaped spelling inside the trail gives `not a supported value at trail`. The escaped spelling at the top level of a valid call gives the same text as the call without it.
- T08: `arbAbsentCalcId` with fields that hold the key gives the single line `not a supported value at fields`, never the not-in-checked-data result. The gate check sits right after the lookup in `runCalculator.ts` (lines 42 to 44), so the same ordering covers a refused data set. A test with a one-flag mirror of the data (as `refusedLookups.property.test.ts` builds) is not added, because the gate and the lookup both run in the handler, after the input check, and the unknown-calculator case already shows that ordering.
- T09: `fc.array` of up to 80 ordinary keys with values up to 400 characters, plus the key. Asserts exactly one line, `not a supported value at fields`, never a count line or a value-length line. A control call with the same keys and no `__proto__` shows `too long at fields` for more than 50 keys.
- T10: five examples with the exact texts built by `expectedSdkText`.
- T11: `fc.string` with `unit: fc.constantFrom(...)` over a small alphabet that includes a newline, a dot, a space, and the words " at ", length 65 to 3000, as the only key of `fields` (and variants with valid keys beside it). The expected text is built by `expectedSdkText` for the single line `too long at fields`. Equality with that text is the proof that the text holds no part of the key.
- T12: valid fields plus the empty key. Expected exactly `empty at fields`.
- T13: 65 letters, 5000 letters, the empty key, and the key with a newline: the four examples of `bugfix.md` (1.7 to 1.9), with exact texts.
- T14: `fc.array` of one to five keys drawn from over-long, empty, `__proto__`, and ordinary keys, values valid or wrong, and a `calcId` valid or over-long. The expected lines are computed from the generated keys: the `calcId` line first if it is broken, then the `fields` lines in the fixed order (empty, too long, not a supported value) for the rules broken, at most once each; and if no key rule is broken, the test only asserts that no key text is present. Asserts equality with the expected text.
- T15: keys of length 1 to 64 (with the lengths 1, 63, and 64 always possible), not `__proto__`, with values of the existing `arbValidFields` kind. Asserts that the server answer equals `expectedCalcResult` of the same fields, the same check the existing pass-through property makes.

### 6.4 The known seeds as fixed regression cases

`test/regression/knownSeeds.test.ts` runs on every test run.

- T16, T17, T18 start `vitest --run` as a child process (with `process.execPath` and the `vitest` binary found through `createRequire(import.meta.url).resolve("vitest/vitest.mjs")`) on `test/properties/calculatorPassThrough.property.test.ts` with `CHECKED_FACTS_SEED` set to `112279053` and `-1831620152`, and on `test/properties/invalidInput.property.test.ts` with `-527119254`. The environment passed to the child removes every variable that starts with `VITEST`, so the child behaves as a fresh run. Each test asserts exit code 0. Those existing test files are used as they are (no change), which is why a child run is used instead of copying their properties. Each of T16, T17, and T18 sets its own test timeout of 120000 ms. Each child run has a hard limit of 90000 ms: when the limit passes, the test kills the child and fails. The test captures the child's output and prints it when the exit code is not 0 or the child was killed. Reason: on the founder side, a prototype of these tests took about 2.3 seconds per child run inside one full run of the package suite, so the limits are margin for slower machines. These are new tests setting their own limits, which section 6.7 allows. No existing timeout changes.
- T19 runs `fc.check` with the same arbitrary composition as the pass-through test (`arbCalcId` chained to `arbInvalidFields`), seeds `112279053` and `-1831620152`, and 100 runs, and asserts that no generated `fields` has an own `__proto__` key. On the current code it fails for both seeds, because the existing test finds its counterexample with each of them (at run 14 for the first seed).
- T20 asserts the same with random seeds and 200 runs.

After Edit B the seeds in T16 and T17 pass because the generator no longer produces the key. Their value on the current code is that they fail there, and T01 to T14 carry the lasting proof.

### 6.5 The raw-send helper

Item 2.5 needs the JSON text `\u005f\u005fproto\u005f\u005f` to reach the server unchanged. `JSON.stringify` in the SDK client writes `__proto__`, so only `rawSession.ts` can send the escaped form. It is used by T07 and T25 only. Every property test still goes through the real client, as Requirement 15 criterion 6 asks.

### 6.6 How the build will show that the new tests fail on the current code

Order for the build: (1) add the helpers and the test files, with `src/` and `test/support/arbitraries.ts` untouched; (2) run each new file alone and record each result; (3) only then change `src/` and apply Edit B. Expected result on the current code:

| Result on the current code | Tests |
|---|---|
| Fail | T01, T02, T04, T05, T07, T08, T09, T10, T11, T12, T13, T14, T16, T17, T18, T19 |
| Fail at import (module `keyGuards.ts` does not exist yet) | T28, T29, T30 |
| Pass (preservation and control) | T03, T06, T15, T21, T22, T23, T24, T25, T26, T27 |
| Pass almost always (random seeds); T19 is the reliable one | T20 |

The build writes the record into `.kiro/specs/dropped-input-key/verification.md` (section 7). For each failing test the record holds only the test ID, the test title, the first line of the failure message, and the seed if the message prints one. A test in the "Fail" row that passes on the current code is a defect in the test, and the build stops there. Edit B must not be applied before step (2), because it makes T16 and T17 pass on the current code.

### 6.7 Preservation tests

- T21 holds a table of cases recorded on the unfixed code, each with the tool, the arguments, and the exact expected text. The cases are every row of the error-text audit of `bugfix.md` that holds no caller text, the 51-key text, the value-rule texts `<reason> at fields.<key>`, and the package-shape text of `validate_data_set`. The build records the texts from the unfixed code with a temporary recorder and then deletes the recorder. Arguments are built in code (repeated characters), and any calculator id comes from the data.
- T22 asserts the SHA-256 of item 3.5. T23 asserts the pinned dependency and dev dependency maps of `package.json` (read at run time).
- T24 asserts that the key names `__PROTO__`, `constructor`, `toString`, `hasOwnProperty`, `prototype`, `__proto`, `proto__`, `a.__proto__`, a leading-space spelling, and a trailing-space spelling reach the app and give its "Unknown field" result, compared with `expectedCalcResult`.
- T25 (raw) asserts the unknown-tool text and the malformed `arguments` and `name` texts, as recorded on the unfixed code.
- T26 passes a payload with an own `__proto__` key in `result` through `encodeChecked` and `outputSchemas.runCalculator` and asserts that the encoded text still holds the key.
- T27 reads `src/server.ts` and asserts that it still contains `new StdioServerTransport(process.stdin, protocolOut)`.
- Existing tests that keep their role: `calculatorPassThrough` (valid and invalid), `invalidInput`, `deterministic`, `stdoutProtocol`, `refusedLookups`, `repositoryOnly`, `checkTermInput`, `protocol`, and all others. No assertion in any of them changes, and no timeout is raised. New tests use the default test timeout of 30000 ms from `vitest.config.ts`. If a new test needs more, the build sets it on that new test only and records it.

### 6.8 Traceability

Verified in both directions (section 6.9). "V" entries are one-off checks of the final verification (section 7), not permanent tests.

| Item | Tests |
|---|---|
| 2.1 | T01, T04, T05, T16, T17, T28, T30 |
| 2.2 | T01, T02, T09, T16, T17 |
| 2.3 | T04, T10 |
| 2.4 | T05 |
| 2.5 | T07 |
| 2.6 | T08 |
| 2.7 | T01, T04, T10, T11 |
| 2.8 | T01, T04 |
| 2.9 | T11, T13, T18, T29 |
| 2.10 | T12, T13, T18, T29 |
| 2.11 | T14, T29 |
| 2.12 | T11, T12, T14 |
| 3.1 | T03 |
| 3.2 | T03, T15, T19, T20 |
| 3.3 | T15, T24 |
| 3.4 | T21 |
| 3.5 | T22 |
| 3.6 | T10, T21 |
| 3.7 | T23, V3 |
| 3.8 | V3 (Conflict C2) |
| 3.9 | T06, T21 |
| 3.10 | T06 |
| 3.11 | T26 |
| 3.12 | T06, T27 |
| 3.13 | T21, T25 |
| 3.14 | T21 |
| 3.15 | T25 |
| 3.16 | T15 |

### 6.9 Result of the two-way check

Run by a script over this file before it was committed.

- Items to tests: all 28 items (2.1 to 2.12 and 3.1 to 3.16) have a row. 27 of the 28 map to at least one permanent test. Item 3.8 maps only to check V3, because a permanent test for it would need a fixed commit (Conflict C2).
- Tests to plan: the table names 30 distinct tests, T01 to T30. All 30 are defined in section 6.2. The plan defines 30 tests, and all 30 appear in at least one row. No table entry is missing from the plan, and no planned test is missing from the table.

## 7. Final verification the build will run

The build writes its records into one new file, `.kiro/specs/dropped-input-key/verification.md`, in plain ASCII: (a) the fail-before-fix record of section 6.6; (b) every full run of item 1, with its result and test counts; (c) the exit code of the root `npm run verify` (item 2); (d) the outputs of V3 and V4 (items 3 and 4). For a failing test, the record holds only the test ID, the test title, the first line of the failure message, and the seed if the message prints one.

1. The full suite of `packages/checked-facts-mcp` (`npx vitest --run`, default seeds, no `CHECKED_FACTS_SEED`) at least five times in a row. Each run is recorded as pass, or as the failing test with its seed. A failing run is never repeated until it passes. It is investigated, and the seed goes into the readout.
2. The root `npm run verify`, written to a log file, with the exit code read from the command and not from the tail of the output: `npm run verify > <log> 2>&1; echo "exit code: $?"`. The expected exit code is 0. If it is not 0, the build reports which package and check failed, with the failing seed if any.
3. V3 (scope check), against the commit the branch started from, `53ccc98`, and not against a branch name: `git diff --name-only 53ccc98` lists only the files of 2.1 and this spec's folder, and `git diff --numstat 53ccc98 -- dead-circuit-check midnight-code-hunt packages/skeleton-core package.json package-lock.json packages/checked-facts-mcp/package.json` prints nothing.
4. V4 (reproduction): the three seed commands and the three seedless commands of `bugfix.md` Reproduction, run on the unfixed code and on the fixed code, with the outputs recorded.
5. The type check, the source scan (`npm run check:source`), and the bundle check (`npm run check:bundle`) of the package, as `npm run verify` of the package runs them.

## 8. Gated edits, as separate build tasks

The founder approved A1, A2 (as reworded), and B on November 20, 2026 (`bugfix.md`). Each is a separate build task, and each changes only what it names. No assertion in an existing test changes, and no timeout is raised.

### Task G-A1. `.kiro/specs/checked-facts-mcp/requirements.md`, Requirement 9 criterion 7 (line 211)

Add this sentence at the end of the criterion (the sentence starts with a space):

```
 The same applies WHEN the calculator fields hold an own key named `__proto__` at any depth, whatever its value and whatever the count and length of the other keys and values: THE Checked_Facts_Server SHALL reject the call as an input error under Requirement 5 criterion 6, SHALL NOT pass the key to the App_Calculator, run no calculation, return no result value, and leave all stored data sets unchanged.
```

### Task G-A2. `.kiro/specs/checked-facts-mcp/requirements.md`, Requirement 5 criterion 6 (line 144)

Add this text at the end of the criterion (it starts with a space):

```
 An own key named `__proto__`, at any depth inside the value of a declared parameter of any tool, SHALL count as input that does not match the declared input schema, even though the published schema does not list that key. An undeclared top-level key named `__proto__` SHALL be ignored, as every other undeclared top-level key is.
```

Both tasks change nothing else in that file and no other spec file.

### Task G-B. `test/support/arbitraries.ts`, line 171

Current text:

```
        fc.string({ minLength: 1, maxLength: 20 }).filter((k) => !names.has(k)),
```

New text (one line, nothing else in the file changes):

```
        fc.string({ minLength: 1, maxLength: 20 }).filter((k) => !names.has(k) && k !== "__proto__"),
```

Order in the build: G-B only after the tests of 6.6 have been run on the current code. G-A1 and G-A2 can be applied at any point after that.

## 9. Conflicts

Every item carries a founder status dated November 20, 2026.

C1. **The deterministic example of `bugfix.md` cannot be a literal in a test file.** The Reproduction example uses a calculator id, field values, and option names taken from the data. The package source scan flags a plain data string of 12 or more characters in any package file (`src/scan/tokens.ts` line 5, Requirement 4 criteria 4, 5, and 11), and Requirement 15 criterion 5 forbids data literals in property test files. The calculator id alone is 20 characters. The plan builds the same kind of example from the data at run time (T02, T13), and the literal commands are run by hand in check V4. Founder status (November 20, 2026): accepted. The tests build the example from the data at run time, and the literal commands are run in check V4.

C2. **Item 3.8 has no permanent test.** A test that proves nothing changed under the three folders would have to compare against a fixed commit or a stored hash, and it would fail on every later legitimate change to those folders. It is a one-off check (V3) in the final verification. The founder asked that every item maps to a test, so this is an exception. The existing `bin/fresh-clone-check.mjs` is a manual check against a base commit and covers `packages/skeleton-core` and both apps. It does not cover the root `package.json` or the lock file. Founder status (November 20, 2026): accepted. Item 3.8 is covered by the one-off check V3 and has no permanent test.

C3. **The wording of Requirement 4 criterion 2 and Requirement 9 criterion 3 against a rejection.** Requirement 4 criterion 2 says that for the same inputs the returned result equals the app calculator's result, and Requirement 9 criterion 3 says that when the app reports invalid input the server returns that result. For a call that holds the key, the app reports invalid input (an unknown field) when called directly, but the server returns no result. The A1 sentence settles it: the key is refused and never passed to the app, so the app is never called and neither criterion applies to that call. Founder status (November 20, 2026): settled by the approved A1 text, listed here so it is not silent.

## 10. Judgment Calls

J1. **A failing key rule hides value errors in the same call.** Because the first stage stops the pipe, a call with a refused or bad key reports only the key lines for `fields`. Before the fix it also reported value errors under other keys. A way to keep both would need a second, non-stopping check next to the record, which adds a schema branch for a benefit that lasts one more call. Founder status (November 20, 2026): accepted as written.

J2. **The reason for a refused key inside `trail` is "not a supported value", not "not a code trail or drill definition".** The object can be a perfectly valid trail apart from the key, so the second reason would be false. Founder status (November 20, 2026): accepted as written.

J3. **The walk descends into every object and array inside `fields` and `trail`.** A call such as `fields` holding `{"a": {"__proto__": 1}}` used to give `wrong type at fields.a` and now gives `not a supported value at fields`, because item 2.1 says "at any depth". The first text held the key `a`, so it was a Defect 2 text anyway. The same holds when `fields` is an array that holds the key. Founder status (November 20, 2026): accepted as written.

J4. **The walk is iterative and keeps a visited set.** It cannot overflow the stack and cannot loop on a cycle. Measured: 200000 levels in 51 ms. It costs one pass over the value, the same order as the parse that the SDK already does. Founder status (November 20, 2026): accepted as written.

J5. **The record's own key schema stays.** It is unreachable for key failures after the first stage, but the published schema uses it (2.4). Founder status (November 20, 2026): accepted as written.

J6. **T22 and T23 are permanent tests of values that may change on purpose.** A deliberate change to a tool description, a schema, or a dependency pin must update the stored value in the same change. The failure message says so. The alternative is a one-off comparison in the final verification only. I chose permanent tests because items 3.5 and 3.7 are rules this spec wants to keep. Founder status (November 20, 2026): accepted as written.

J7. **New helpers go in new files.** `rawSession.ts`, `inputErrors.ts`, and `validArgs.ts` are added so that `mcpClient.ts`, `oracle.ts`, and `settings.ts` stay untouched and Edit B remains the only change to existing test code. Founder status (November 20, 2026): accepted as written.

J8. **The three seeds run as child test runs.** Copying the two properties into a new file would duplicate about 330 lines of `invalidInput.property.test.ts`, and editing those files to export the properties would change existing test code. The cost is a child process of about 2 seconds per seed. Founder status (November 20, 2026): accepted as written.

J9. **The raw helper is used by example tests only.** Requirement 14 criterion 1 asks for a real client, and Requirement 15 criterion 6 asks that property tests go through it. T07 and T25 start the same real server and write to its standard input, with no mock. They are examples, not properties. Founder status (November 20, 2026): accepted as written.

J10. **A new object-accepting parameter is protected by a test, not by a type.** `refuseKeys` is a function the next author has to remember to use. T05 compares the declared parameters of the published tool list with its own table and refuses any parameter that accepts the key. A stronger guard (a shared helper that every object schema must come from) would be a larger change than this spec needs. Founder status (November 20, 2026): accepted as written.

J11. **No new tool, reason, error shape, dependency, or published schema.** Stated so that the list of what the fix does not do is complete. Founder status (November 20, 2026): accepted as written.

J12. **Item 2.6 also names a calcId that fails the gate, and T08 covers the unknown calcId only.** No one-flag mirror test is added, for the reason section 6.3 already gives under T08. Founder status (November 20, 2026): accepted.
