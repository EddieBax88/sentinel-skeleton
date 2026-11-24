# QA report

Date: 2026-11-23. Commit: 89660ea01b268c70ab46a82b1b8cf759cbe88aed (Task A: git status --porcelain printed nothing, tree is clean).

## Verdict

FAIL

Reasons: Task B exited 1, and the box-fill data set returned one entry in its issues list.

## Verify

Task B: npm run verify from the repo root, exit code 1. Test summary lines in the order printed:

1. packages/checked-facts-mcp: Test Files 1 failed | 49 passed (50); Tests 1 failed | 243 passed (244)
2. packages/skeleton-core: Test Files 21 passed (21); Tests 130 passed (130)
3. packages/trail-rung: Test Files 6 passed (6); Tests 49 passed (49)
4. midnight-code-hunt: Test Files 5 failed | 85 passed (90); Tests 15 failed | 813 passed (828)
5. dead-circuit-check: Test Files 156 passed (156); Tests 1079 passed (1079)

An earlier first run also exited 1. The numbers above are from the second run, whose full log was kept at /tmp/verify.log.

## Hook tests

Task C: node --test .kiro/scripts/hook-lib.test.mjs. pass 22, fail 0 (tests 22, cancelled 0, skipped 0, todo 0).

## Checked-facts server

Task D: list_calculators returned box-fill, conduit-fill, motor-branch-circuit (all founder_checked true, gate "passes").

- box-fill: status "validated"; issues: 1
  - dataSet "box-fill", entry "trails.index.legs[0][1]", message: short pick for box-fill, stage "Find the rule": no wrong option for "314.16"
- conduit-fill: status "validated"; issues: none
- motor-branch-circuit: status "validated"; issues: none
- target drills: status "validated"; issues: none

## Release items

Task E:

- LICENSE file naming the MIT License: yes
- .kiro folder at the repo root: yes
- .gitignore does not list .kiro: yes (grep for "kiro" in .gitignore found nothing)
- midnight-code-hunt/ and dead-circuit-check/ both exist: yes

## Problems found

1. Task B, npm run verify exit code 1. Failing packages:
   - packages/checked-facts-mcp, 1 failed test: test/properties/gateMatchesIsDraft.property.test.ts, "Property 3: the gate matches isDraft > one-flag-changed copies: the gate follows isDraft of the copy's own data". Output: "property failed after 29 run(s), 0 shrink(s)", seed 480116510, counterexample [{"file":"boxFill","flag":"nfpa_checked","occurrence":3,"replacement":"false"}], "reason: initialize failed or had no answer within 10 seconds", "cause: MCP error -32001: Request timed out".
   - midnight-code-hunt, 15 failed tests in 5 files. Each printed "Test timed out in 5000ms.":
     - src/ui/App.guided.test.tsx (3 tests)
     - src/ui/SoundSwitch.test.tsx (1 test)
     - src/ui/SpanishTerms.property.test.tsx (4 tests)
     - src/ui/SpanishTerms.shipped.test.tsx (1 test)
     - src/ui/SpanishTerms.test.tsx (6 tests)
   All failures are timeouts, not assertion mismatches. This review did not test whether they pass on a quieter machine.
2. Task D, box-fill issues list is not empty: dataSet "box-fill", entry "trails.index.legs[0][1]", message: short pick for box-fill, stage "Find the rule": no wrong option for "314.16".
