# Verification record: dropped-input-key

## A. Fail-before-fix record (design section 6.6)

Each new test file was run alone on the unfixed code (src/ and test/support/arbitraries.ts untouched), with CHECKED_FACTS_SEED unset.

```text
### unfixed (/projects/sandbox/sentinel-skeleton/../dik-scratch/unfixed-keyGuards.test.json): 1 files, 0 tests, 0 passed, 0 failed
- FILE test/keyGuards.test.ts: failed, no test ran. Cannot find module '../src/contracts/keyGuards' imported from '/projects/sandbox/sentinel-skeleton/packages/checked-facts-mcp/test/keyGuards.test.ts'
### unfixed (/projects/sandbox/sentinel-skeleton/../dik-scratch/unfixed-keyNameErrors.property.test.json): 1 files, 5 tests, 1 passed, 4 failed
- FAIL T11 | T11 P6: a `fields` key over 64 characters gives exactly `too long at fields` | Error: property failed after 1 run(s), 63 shrink(s) | seed: -1599356818
- FAIL T12 | T12 P6: an empty `fields` key gives exactly `empty at fields` | Error: property failed after 1 run(s), 3 shrink(s) | seed: -718422612
- FAIL T13 | T13 P6: the no-seed examples (65 letters, 5000 letters, empty, a key with a newline) give the exact texts | AssertionError: 65 letters: expected 'MCP error -32602: Input validation er?' to be 'MCP error -32602: Input validation er?' // Object.is equality | seed: none
- FAIL T14 | T14 P6: mixtures of bad keys, bad values, and a bad `calcId` give the exact expected lines | Error: property failed after 1 run(s), 2 shrink(s) | seed: -506299283
### unfixed (/projects/sandbox/sentinel-skeleton/../dik-scratch/unfixed-knownSeeds.test.json): 1 files, 5 tests, 1 passed, 4 failed
- FAIL T16 | T16 P3: seed `112279053` on the pass-through property | AssertionError: expected 1 to be +0 // Object.is equality | seed: none
- FAIL T17 | T17 P3: seed `-1831620152` on the pass-through property | AssertionError: expected 1 to be +0 // Object.is equality | seed: none
- FAIL T18 | T18 P3: seed `-527119254` on the invalid-input property | AssertionError: expected 1 to be +0 // Object.is equality | seed: none
- FAIL T19 | T19 The invalid-fields generator emits no own `__proto__` key for the two seeds | AssertionError: seed 112279053 produced an own __proto__ key: [{"calcId":"motor-branch-circuit","fields":{"motor":"7-1-2-hp","voltage":"208-v","nameplate":356,"chosenBreaker":"30-a",["__proto__"]:""}}]: expected true to be false // Object.is equality | seed: none
### unfixed (/projects/sandbox/sentinel-skeleton/../dik-scratch/unfixed-preservation.test.json): 1 files, 7 tests, 7 passed, 0 failed
### unfixed (/projects/sandbox/sentinel-skeleton/../dik-scratch/unfixed-protoKeyDepth.property.test.json): 1 files, 7 tests, 1 passed, 6 failed
- FAIL T04 | T04 P2: an own `__proto__` key at any object position of a trail or drill is rejected, and a valid call before and after is byte-identical | Error: STACK_TRACE_ERROR | seed: none
- FAIL T05 | T05 P2: an object holding the key, given to any declared parameter of any tool, is rejected, and only that parameter is named | Error: property failed after 1 run(s), 1 shrink(s) | seed: -651424039
- FAIL T07 | T07 P2: the JSON-escaped spelling is refused like the plain one, and ignored at the top level | AssertionError: expected false to be true // Object.is equality | seed: none
- FAIL T08 | T08 P2: the key is refused before any lookup: an unknown `calcId` plus the key gives the input error | Error: property failed after 1 run(s), 1 shrink(s) | seed: 1702086788
- FAIL T09 | T09 P2: the key is refused whatever the size and count of the other keys and values | Error: STACK_TRACE_ERROR | seed: none
- FAIL T10 | T10 P2: exact texts for the five positions (`fields`, trail, leg step, drill entry, `movedFrom`) | AssertionError: expected false to be true // Object.is equality | seed: none
### unfixed (/projects/sandbox/sentinel-skeleton/../dik-scratch/unfixed-protoKeyFields.property.test.json): 1 files, 3 tests, 1 passed, 2 failed
- FAIL T01 | T01 P1: an own `__proto__` key in `fields` is rejected whatever its value, the other fields, and the calculator | Error: property failed after 1 run(s), 14 shrink(s) | seed: -244743028
- FAIL T02 | T02 P1: the bug-report example for each calculator is rejected, and the app called directly answers "unknown field" | AssertionError: expected false to be true // Object.is equality | seed: none
```

### Gate against the table of design section 6.6

```text
T01 | calls 1 | passed 0 | failed 1 | expected fail | ok
T02 | calls 1 | passed 0 | failed 1 | expected fail | ok
T03 | calls 1 | passed 1 | failed 0 | expected pass | ok
T04 | calls 1 | passed 0 | failed 1 | expected fail | ok
T05 | calls 1 | passed 0 | failed 1 | expected fail | ok
T06 | calls 1 | passed 1 | failed 0 | expected pass | ok
T07 | calls 1 | passed 0 | failed 1 | expected fail | ok
T08 | calls 1 | passed 0 | failed 1 | expected fail | ok
T09 | calls 1 | passed 0 | failed 1 | expected fail | ok
T10 | calls 1 | passed 0 | failed 1 | expected fail | ok
T11 | calls 1 | passed 0 | failed 1 | expected fail | ok
T12 | calls 1 | passed 0 | failed 1 | expected fail | ok
T13 | calls 1 | passed 0 | failed 1 | expected fail | ok
T14 | calls 1 | passed 0 | failed 1 | expected fail | ok
T15 | calls 1 | passed 1 | failed 0 | expected pass | ok
T16 | calls 1 | passed 0 | failed 1 | expected fail | ok
T17 | calls 1 | passed 0 | failed 1 | expected fail | ok
T18 | calls 1 | passed 0 | failed 1 | expected fail | ok
T19 | calls 1 | passed 0 | failed 1 | expected fail | ok
T20 | calls 1 | passed 1 | failed 0 | expected free | ok
T21 | calls 1 | passed 1 | failed 0 | expected pass | ok
T22 | calls 1 | passed 1 | failed 0 | expected pass | ok
T23 | calls 1 | passed 1 | failed 0 | expected pass | ok
T24 | calls 1 | passed 1 | failed 0 | expected pass | ok
T25 | calls 1 | passed 1 | failed 0 | expected pass | ok
T26 | calls 1 | passed 1 | failed 0 | expected pass | ok
T27 | calls 1 | passed 1 | failed 0 | expected pass | ok
T28 | calls 0 | passed 0 | failed 0 | expected fail at import | ok
T29 | calls 0 | passed 0 | failed 0 | expected fail at import | ok
T30 | calls 0 | passed 0 | failed 0 | expected fail at import | ok
GATE (unfixed): OK
gate exit code: 0
```

## D. V3 and V4 (design section 7 items 3 and 4)

### V4, unfixed code

```text
### V4 step 1 (unfixed code), CHECKED_FACTS_SEED=112279053 npx vitest --run test/properties/calculatorPassThrough.property.test.ts: exit code 1, ok
seed: 112279053
shrunk counterexample: [{"calcId":"motor-branch-circuit","fields":{"motor":"7-1-2-hp","voltage":"208-v","nameplate":356,"chosenBreaker":"30-a",["__proto__"]:""}}]
reason: expected { kind: 'invalid', ?(2) } to deeply equal { kind: 'invalid', ?(2) }
 Test Files  1 failed (1)
      Tests  1 failed | 2 passed (3)
seed: 112279053
shrunk counterexample: [{"calcId":"motor-branch-circuit","fields":{"motor":"7-1-2-hp","voltage":"208-v","nameplate":356,"chosenBreaker":"30-a",["__proto__"]:""}}]
reason: expected { kind: 'invalid', ?(2) } to deeply equal { kind: 'invalid', ?(2) }
??????? Failed Tests 1 ???????
seed: 112279053
shrunk counterexample: [{"calcId":"motor-branch-circuit","fields":{"motor":"7-1-2-hp","voltage":"208-v","nameplate":356,"chosenBreaker":"30-a",["__proto__"]:""}}]
reason: expected { kind: 'invalid', ?(2) } to deeply equal { kind: 'invalid', ?(2) }
### V4 step 2 (unfixed code), CHECKED_FACTS_SEED=-1831620152 npx vitest --run test/properties/calculatorPassThrough.property.test.ts: exit code 1, ok
seed: -1831620152
shrunk counterexample: [{"calcId":"box-fill","fields":{"box":"sq-4-1-1-4","clamps":"present","conductors.12-awg":12,"conductors.10-awg":4,"devices.14-awg":6,"devices.12-awg":6,"devices.10-awg":3,"grounds.10-awg":14,["__proto__"]:""}}]
reason: expected { Object (kind, calcId, ...) } to deeply equal { kind: 'invalid', ?(2) }
 Test Files  1 failed (1)
      Tests  1 failed | 2 passed (3)
seed: -1831620152
shrunk counterexample: [{"calcId":"box-fill","fields":{"box":"sq-4-1-1-4","clamps":"present","conductors.12-awg":12,"conductors.10-awg":4,"devices.14-awg":6,"devices.12-awg":6,"devices.10-awg":3,"grounds.10-awg":14,["__proto__"]:""}}]
reason: expected { Object (kind, calcId, ...) } to deeply equal { kind: 'invalid', ?(2) }
??????? Failed Tests 1 ???????
seed: -1831620152
shrunk counterexample: [{"calcId":"box-fill","fields":{"box":"sq-4-1-1-4","clamps":"present","conductors.12-awg":12,"conductors.10-awg":4,"devices.14-awg":6,"devices.12-awg":6,"devices.10-awg":3,"grounds.10-awg":14,["__proto__"]:""}}]
reason: expected { Object (kind, calcId, ...) } to deeply equal { kind: 'invalid', ?(2) }
### V4 step 3 (unfixed code), snippet: ok
{"status":"calculated","calcId":"motor-branch-circuit","result":{"kind":"invalid","message":"Choose a value for Phase.","field":"phase"}}
(expected on unfixed code: the output documented in bugfix.md)
### V4 step 4 (unfixed code), snippet: ok
{"kind":"invalid","message":"Unknown field: __proto__.","field":"__proto__"}
(expected on unfixed code: the output documented in bugfix.md)
### V4 step 5 (unfixed code), CHECKED_FACTS_SEED=-527119254 npx vitest --run test/properties/invalidInput.property.test.ts: exit code 1, ok
seed: -527119254
shrunk counterexample: [{"tool":"run_calculator","args":{"calcId":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","fields":{"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb":1}},"named":["calcId","fields"],"secrets":["bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"],"skipEcho":false},0]
reason: expected true to be false // Object.is equality
 Test Files  1 failed (1)
      Tests  1 failed | 1 passed (2)
seed: -527119254
shrunk counterexample: [{"tool":"run_calculator","args":{"calcId":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","fields":{"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb":1}},"named":["calcId","fields"],"secrets":["bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"],"skipEcho":false},0]
reason: expected true to be false // Object.is equality
??????? Failed Tests 1 ???????
seed: -527119254
shrunk counterexample: [{"tool":"run_calculator","args":{"calcId":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","fields":{"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb":1}},"named":["calcId","fields"],"secrets":["bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"],"skipEcho":false},0]
reason: expected true to be false // Object.is equality
### V4 step 6 (unfixed code), snippet: ok
"MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: wrong type at fields.bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
"MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: wrong type at fields."
(expected on unfixed code: the output documented in bugfix.md)
V4 (unfixed): OK
v4 exit code: 0
```

## A2. Results after the fix alone (Stage 3)

keyGuards.ts added and inputs.ts changed by apply.py; test/support/arbitraries.ts still untouched.

- npm run typecheck: exit code 0
- npm run check:source: exit code 0

```text
### fix (/projects/sandbox/sentinel-skeleton/../dik-scratch/fix-keyGuards.test.json): 1 files, 3 tests, 3 passed, 0 failed
### fix (/projects/sandbox/sentinel-skeleton/../dik-scratch/fix-keyNameErrors.property.test.json): 1 files, 5 tests, 5 passed, 0 failed
### fix (/projects/sandbox/sentinel-skeleton/../dik-scratch/fix-knownSeeds.test.json): 1 files, 5 tests, 2 passed, 3 failed
- FAIL T16 | T16 P3: seed `112279053` on the pass-through property | AssertionError: expected 1 to be +0 // Object.is equality | seed: none
- FAIL T17 | T17 P3: seed `-1831620152` on the pass-through property | AssertionError: expected 1 to be +0 // Object.is equality | seed: none
- FAIL T19 | T19 The invalid-fields generator emits no own `__proto__` key for the two seeds | AssertionError: seed 112279053 produced an own __proto__ key: [{"calcId":"motor-branch-circuit","fields":{"motor":"7-1-2-hp","voltage":"208-v","nameplate":356,"chosenBreaker":"30-a",["__proto__"]:""}}]: expected true to be false // Object.is equality | seed: none
### fix (/projects/sandbox/sentinel-skeleton/../dik-scratch/fix-preservation.test.json): 1 files, 7 tests, 7 passed, 0 failed
### fix (/projects/sandbox/sentinel-skeleton/../dik-scratch/fix-protoKeyDepth.property.test.json): 1 files, 7 tests, 7 passed, 0 failed
### fix (/projects/sandbox/sentinel-skeleton/../dik-scratch/fix-protoKeyFields.property.test.json): 1 files, 3 tests, 3 passed, 0 failed
```

### Gate (fix alone)

```text
T01 | calls 1 | passed 1 | failed 0 | expected pass | ok
T02 | calls 1 | passed 1 | failed 0 | expected pass | ok
T03 | calls 1 | passed 1 | failed 0 | expected pass | ok
T04 | calls 1 | passed 1 | failed 0 | expected pass | ok
T05 | calls 1 | passed 1 | failed 0 | expected pass | ok
T06 | calls 1 | passed 1 | failed 0 | expected pass | ok
T07 | calls 1 | passed 1 | failed 0 | expected pass | ok
T08 | calls 1 | passed 1 | failed 0 | expected pass | ok
T09 | calls 1 | passed 1 | failed 0 | expected pass | ok
T10 | calls 1 | passed 1 | failed 0 | expected pass | ok
T11 | calls 1 | passed 1 | failed 0 | expected pass | ok
T12 | calls 1 | passed 1 | failed 0 | expected pass | ok
T13 | calls 1 | passed 1 | failed 0 | expected pass | ok
T14 | calls 1 | passed 1 | failed 0 | expected pass | ok
T15 | calls 1 | passed 1 | failed 0 | expected pass | ok
T16 | calls 1 | passed 0 | failed 1 | expected fail | ok
T17 | calls 1 | passed 0 | failed 1 | expected fail | ok
T18 | calls 1 | passed 1 | failed 0 | expected pass | ok
T19 | calls 1 | passed 0 | failed 1 | expected fail | ok
T20 | calls 1 | passed 1 | failed 0 | expected free | ok
T21 | calls 1 | passed 1 | failed 0 | expected pass | ok
T22 | calls 1 | passed 1 | failed 0 | expected pass | ok
T23 | calls 1 | passed 1 | failed 0 | expected pass | ok
T24 | calls 1 | passed 1 | failed 0 | expected pass | ok
T25 | calls 1 | passed 1 | failed 0 | expected pass | ok
T26 | calls 1 | passed 1 | failed 0 | expected pass | ok
T27 | calls 1 | passed 1 | failed 0 | expected pass | ok
T28 | calls 1 | passed 1 | failed 0 | expected pass | ok
T29 | calls 1 | passed 1 | failed 0 | expected pass | ok
T30 | calls 1 | passed 1 | failed 0 | expected pass | ok
GATE (fix): OK
gate exit code: 0
```

## A3. Results after Edit B (Stage 4)

Gated Edit B applied (line 171 of test/support/arbitraries.ts, 1 insertion and 1 deletion).

```text
### edit-b (/projects/sandbox/sentinel-skeleton/../dik-scratch/edit-b-keyGuards.test.json): 1 files, 3 tests, 3 passed, 0 failed
### edit-b (/projects/sandbox/sentinel-skeleton/../dik-scratch/edit-b-keyNameErrors.property.test.json): 1 files, 5 tests, 5 passed, 0 failed
### edit-b (/projects/sandbox/sentinel-skeleton/../dik-scratch/edit-b-knownSeeds.test.json): 1 files, 5 tests, 5 passed, 0 failed
### edit-b (/projects/sandbox/sentinel-skeleton/../dik-scratch/edit-b-preservation.test.json): 1 files, 7 tests, 7 passed, 0 failed
### edit-b (/projects/sandbox/sentinel-skeleton/../dik-scratch/edit-b-protoKeyDepth.property.test.json): 1 files, 7 tests, 7 passed, 0 failed
### edit-b (/projects/sandbox/sentinel-skeleton/../dik-scratch/edit-b-protoKeyFields.property.test.json): 1 files, 3 tests, 3 passed, 0 failed
```

### Gate (after Edit B)

```text
T01 | calls 1 | passed 1 | failed 0 | expected pass | ok
T02 | calls 1 | passed 1 | failed 0 | expected pass | ok
T03 | calls 1 | passed 1 | failed 0 | expected pass | ok
T04 | calls 1 | passed 1 | failed 0 | expected pass | ok
T05 | calls 1 | passed 1 | failed 0 | expected pass | ok
T06 | calls 1 | passed 1 | failed 0 | expected pass | ok
T07 | calls 1 | passed 1 | failed 0 | expected pass | ok
T08 | calls 1 | passed 1 | failed 0 | expected pass | ok
T09 | calls 1 | passed 1 | failed 0 | expected pass | ok
T10 | calls 1 | passed 1 | failed 0 | expected pass | ok
T11 | calls 1 | passed 1 | failed 0 | expected pass | ok
T12 | calls 1 | passed 1 | failed 0 | expected pass | ok
T13 | calls 1 | passed 1 | failed 0 | expected pass | ok
T14 | calls 1 | passed 1 | failed 0 | expected pass | ok
T15 | calls 1 | passed 1 | failed 0 | expected pass | ok
T16 | calls 1 | passed 1 | failed 0 | expected pass | ok
T17 | calls 1 | passed 1 | failed 0 | expected pass | ok
T18 | calls 1 | passed 1 | failed 0 | expected pass | ok
T19 | calls 1 | passed 1 | failed 0 | expected pass | ok
T20 | calls 1 | passed 1 | failed 0 | expected pass | ok
T21 | calls 1 | passed 1 | failed 0 | expected pass | ok
T22 | calls 1 | passed 1 | failed 0 | expected pass | ok
T23 | calls 1 | passed 1 | failed 0 | expected pass | ok
T24 | calls 1 | passed 1 | failed 0 | expected pass | ok
T25 | calls 1 | passed 1 | failed 0 | expected pass | ok
T26 | calls 1 | passed 1 | failed 0 | expected pass | ok
T27 | calls 1 | passed 1 | failed 0 | expected pass | ok
T28 | calls 1 | passed 1 | failed 0 | expected pass | ok
T29 | calls 1 | passed 1 | failed 0 | expected pass | ok
T30 | calls 1 | passed 1 | failed 0 | expected pass | ok
GATE (final): OK
gate exit code: 0
```

## B. Full runs of the package suite (design section 7 item 1)

Each run: npx vitest --run in packages/checked-facts-mcp, default seeds (CHECKED_FACTS_SEED unset), after Edit B and Edits A1 and A2.

### Run 1

exit code: 0

```text
### run 1 (/projects/sandbox/sentinel-skeleton/../dik-scratch/full-1.json): 50 files, 244 tests, 244 passed, 0 failed
```

### Run 2

exit code: 0

```text
### run 2 (/projects/sandbox/sentinel-skeleton/../dik-scratch/full-2.json): 50 files, 244 tests, 244 passed, 0 failed
```

### Run 3

exit code: 0

```text
### run 3 (/projects/sandbox/sentinel-skeleton/../dik-scratch/full-3.json): 50 files, 244 tests, 244 passed, 0 failed
```

### Run 4

exit code: 0

```text
### run 4 (/projects/sandbox/sentinel-skeleton/../dik-scratch/full-4.json): 50 files, 244 tests, 244 passed, 0 failed
```

### Run 5

exit code: 0

```text
### run 5 (/projects/sandbox/sentinel-skeleton/../dik-scratch/full-5.json): 50 files, 244 tests, 244 passed, 0 failed
```

## C. Root npm run verify (design section 7 item 2)

Run in the repository root. The log was written outside the repository.

exit code: 0

```text
> @sentinel/checked-facts-mcp@0.1.0 verify
Test Files  50 passed (50)
Tests  244 passed (244)
> @sentinel/skeleton-core@0.1.0 verify
Test Files  21 passed (21)
Tests  130 passed (130)
> midnight-code-hunt@0.1.0 verify
Test Files  75 passed (75)
Tests  545 passed (545)
> dead-circuit-check@0.1.0 verify
Test Files  94 passed (94)
Tests  636 passed (636)
lines shown: 12
```

### V3

```text
$ git diff --name-only 53ccc98
.kiro/specs/checked-facts-mcp/requirements.md
.kiro/specs/dropped-input-key/bugfix.md
.kiro/specs/dropped-input-key/design.md
.kiro/specs/dropped-input-key/tasks.md
packages/checked-facts-mcp/src/contracts/inputs.ts
packages/checked-facts-mcp/test/support/arbitraries.ts

$ git ls-files --others --exclude-standard
.kiro/specs/dropped-input-key/verification.md
packages/checked-facts-mcp/src/contracts/keyGuards.ts
packages/checked-facts-mcp/test/keyGuards.test.ts
packages/checked-facts-mcp/test/preservation.test.ts
packages/checked-facts-mcp/test/properties/keyNameErrors.property.test.ts
packages/checked-facts-mcp/test/properties/protoKeyDepth.property.test.ts
packages/checked-facts-mcp/test/properties/protoKeyFields.property.test.ts
packages/checked-facts-mcp/test/regression/knownSeeds.test.ts
packages/checked-facts-mcp/test/support/inputErrors.ts
packages/checked-facts-mcp/test/support/rawSession.ts
packages/checked-facts-mcp/test/support/validArgs.ts

$ git diff --numstat 53ccc98 -- dead-circuit-check midnight-code-hunt packages/skeleton-core package.json package-lock.json packages/checked-facts-mcp/package.json


V3: OK
v3 exit code: 0
```

### V4, fixed code

```text
### V4 step 1 (fixed code), CHECKED_FACTS_SEED=112279053 npx vitest --run test/properties/calculatorPassThrough.property.test.ts: exit code 0, ok
 Test Files  1 passed (1)
      Tests  3 passed (3)
### V4 step 2 (fixed code), CHECKED_FACTS_SEED=-1831620152 npx vitest --run test/properties/calculatorPassThrough.property.test.ts: exit code 0, ok
 Test Files  1 passed (1)
      Tests  3 passed (3)
### V4 step 3 (fixed code), snippet: ok
MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: not a supported value at fields
(expected on fixed code: an input error with no key text)
### V4 step 4 (fixed code), snippet: ok
{"kind":"invalid","message":"Unknown field: __proto__.","field":"__proto__"}
(expected on fixed code: the output documented in bugfix.md)
### V4 step 5 (fixed code), CHECKED_FACTS_SEED=-527119254 npx vitest --run test/properties/invalidInput.property.test.ts: exit code 0, ok
 Test Files  1 passed (1)
      Tests  2 passed (2)
### V4 step 6 (fixed code), snippet: ok
"MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: too long at fields"
"MCP error -32602: Input validation error: Invalid arguments for tool run_calculator: empty at fields"
(expected on fixed code: an input error with no key text)
V4 (fixed): OK
v4 exit code: 0
```

## E. Type check, source scan, and bundle check (design section 7 item 5)

- npm run typecheck: exit code 0
- npm run check:source: exit code 0
- npm run check:bundle: exit code 0

```text

checked-facts-mcp: source scan passed
> node bin/run-check.mjs bundle

checked-facts-mcp: app bundle check passed
```
