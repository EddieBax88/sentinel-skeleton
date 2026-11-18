# Implementation Plan: term-pack

## Overview

The plan builds the `defineTermPack` contract, the lookup function, and both validators in `packages/skeleton-core`, then adds the `check_term` tool and the boundary tests in `packages/checked-facts-mcp`. All code is TypeScript, tested with Vitest and fast-check.

The four data files are not created until the founder supplies the exact source book title in writing. Everything that reads them (the ten-file source table, the scan and bundle wiring, the shipped-data tests) is in the GATED task 12. Until then the server's term index is built from an empty list of Pack_Pairs, so the server keeps starting and every test uses Placeholder_Strings only.

No task writes any title or any wording in a language other than English. Tests build all fixtures from Placeholder_Strings.

## Tasks

- [x] 1. Core contract foundation
  - [x] 1.1 Create the term pack types, word helpers, and `defineTermPack`
    - In `packages/skeleton-core/src/termPack/`, create `types.ts` (TermStatus, TermEntry, TermPack, AuditRecord, WordingResult, NoWordingResult, LearnerResult), `words.ts` (`countWords` splitting on Unicode White_Space, `hasEdgeWhiteSpace`; internal, not exported from the index), and `defineTermPack.ts` (returns its argument)
    - Add the type exports and the `defineTermPack` export to `packages/skeleton-core/src/index.ts`
    - Hold no language name, edition year, or label text in Core
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 2.1, 2.2, 2.3, 4.4, 5.21_

  - [x] 1.2 Write property test for `defineTermPack`
    - **Property 1: defineTermPack is the identity**
    - Add unit tests that `defineTermPack` is exported from the index
    - **Validates: Requirements 1.2, 10.11**

- [x] 2. Lookup function
  - [x] 2.1 Implement `lookupTerm`
    - Create `packages/skeleton-core/src/termPack/lookupTerm.ts` and add its export to the core index
    - Wrap the body in a guard so it never throws; non-text term returns the frozen No_Wording_Result
    - Trim Unicode White_Space at both ends only; compare with `===`; return a Wording_Result only for exactly one entry with status `"found"`, `checked` true, and a text `wording`
    - Copy `english` and `wording` from the entry and `editionLabel` from the pack; no audit input, no Read_At
    - _Requirements: 2.6, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.10, 3.11, 3.12, 3.13, 3.14, 4.2, 4.3_

  - [x] 2.2 Write property test for a found, checked, unique entry
    - **Property 2: A found, checked, unique entry yields exactly its stored wording and its pack's label**
    - Generate packs with varied Language_Tags, Source_Edition years, and Edition_Labels from Placeholder_Strings
    - **Validates: Requirements 2.6, 3.1, 3.2, 3.3, 3.11, 4.2, 4.3, 10.6, 10.7**

  - [x] 2.3 Write property test for non-qualifying entries
    - **Property 3: Non-qualifying entries never yield wording**
    - Cover unchecked entries, `"hold"` and `"not_in_book"` entries given wording and a true flag, and duplicate checked entries
    - **Validates: Requirements 3.4, 3.5, 3.6, 3.7, 10.2, 10.3**

  - [x] 2.4 Write property test for inner changes to the term
    - **Property 4: Inner changes to the term never match**
    - Insert, delete, or substitute one Inner_Character
    - **Validates: Requirements 3.4, 3.8, 3.9, 10.4**

  - [x] 2.5 Write property test for end white space
    - **Property 5: White space at the ends of the term is ignored**
    - **Validates: Requirements 3.8, 10.5**

  - [x] 2.6 Write property test for totality and purity
    - **Property 6: lookupTerm is total, pure, and non-mutating**
    - Include non-text terms and a deep copy comparison of the pack
    - **Validates: Requirements 3.10, 3.12, 3.13, 3.14**

- [x] 3. Term pack validator
  - [x] 3.1 Implement `validateTermPack`
    - Create `packages/skeleton-core/src/termPack/validateTermPack.ts` and add its export to the core index
    - Reuse `ValidationFailure` and `ValidationResult` from `trail/validate.ts`
    - Report every failure in fixed order (top-level fields, then entries by index), using fixed message templates and paths built only from fixed names and indexes
    - Cover every rule in the design's rule table, including closed field sets, duplicate English terms (both entries fail), the 15-Word and 6-Word limits, edge white space, and the year digit-run check with lookarounds
    - Never throw, never mutate, never repair
    - _Requirements: 2.4, 2.5, 2.7, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 5.10, 5.11, 5.12, 5.13, 5.14, 5.15, 5.16, 5.17, 5.18, 5.19, 5.20, 5.21, 5.22, 5.23_

  - [x] 3.2 Write property test for valid packs and fault coverage
    - **Property 8: A valid pack is accepted and an invalid one reports every fault**
    - **Validates: Requirements 5.1, 5.3, 10.8**

  - [x] 3.3 Write property test for wording and entry rules
    - **Property 9: Wording and entry rules**
    - One property per rejection listed in the design; include the 15-Word accept and 16-Word reject boundary and the entry field named for a Read_At
    - **Validates: Requirements 2.4, 2.5, 2.7, 5.6, 5.7, 5.8, 5.9, 5.10, 5.11, 5.12, 5.13, 5.14, 5.15, 10.9**

  - [x] 3.4 Write property test for pack-level rules
    - **Property 10: Pack-level rules**
    - Include the 6-Word accept and 7-Word reject boundary and the longer-digit-run case
    - **Validates: Requirements 4.6, 5.16, 5.17, 5.18, 5.19, 5.20, 10.10**

  - [x] 3.5 Write property test for script-independent word counts
    - **Property 12: Word counts do not depend on letter script**
    - Use non-ASCII placeholder letters and mixed Unicode White_Space separators
    - **Validates: Requirements 5.21, 10.12, 11.14**

- [x] 4. Audit validator
  - [x] 4.1 Implement `validateTermPackAudit`
    - Create `packages/skeleton-core/src/termPack/validateTermPackAudit.ts` and add its export to the core index
    - Accept any value for both arguments; check record shape, one record per `"found"` entry (checked or not), `readAt` text of 15 Words or fewer, and no record for a missing or non-`"found"` entry
    - Fixed message templates, no input values in messages, never throw
    - _Requirements: 4.4, 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 11.8, 11.9, 11.10, 11.11, 11.12, 11.13, 11.14, 11.15, 11.16, 12.6_

  - [x] 4.2 Write property test for audit validator rules
    - **Property 11: Audit validator rules**
    - **Validates: Requirements 11.5, 11.6, 11.7, 11.8, 11.9, 11.10, 11.11, 11.12, 11.13, 10.14**

  - [x] 4.3 Write property test for validator totality and fixed messages
    - **Property 7: Both validators are total, pure, non-mutating, and use fixed messages**
    - Cover both `validateTermPack` and `validateTermPackAudit` with arbitrary values
    - **Validates: Requirements 5.2, 5.3, 5.4, 5.5, 5.22, 5.23, 10.8, 11.2, 11.3, 11.15, 11.16**

  - [x] 4.4 Write example tests for the Core boundary
    - Assert the index exports `defineTermPack`, `lookupTerm`, `validateTermPack`, `validateTermPackAudit`, and the types
    - Assert Core exports no function that sets `checked`, imports no audit file, and has no `fast-check` reference in the main entry graph
    - **Validates: Requirements 1.1, 1.7, 1.8, 4.4, 12.6**

- [-] 5. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 6. Server tool `check_term`
  - [x] 6.1 Add the `check_term` contracts
    - In `packages/checked-facts-mcp/src/contracts/`, add `TOOL_NAMES.checkTerm = "check_term"` to `names.ts`, `checkTermInput` to `inputs.ts` (built from the same helper as `check_name`'s `name` field), and the `checkTerm` output union to `outputs.ts` (strict Audit_Result with keys `status`, `english`, `wording`, `editionLabel`, `sources`, or the existing not-in-data schema)
    - _Requirements: 7.1, 7.2, 7.5, 7.13_

  - [x] 6.2 Add the term index and the Pack_Pair type
    - Create `packages/checked-facts-mcp/src/termIndex.ts` with `buildTermIndex(pairs)`: keep only Usable_Packs (both validators pass), write a failure for a dropped pair to standard error, and expose `query(trimmedTerm)` returning checked entries of any status with status, wording, editionLabel, language, packPath, sourceTitle, and Read_At
    - In `src/sources.ts`, add the `PackPair` type and a `termPacks` field on `LoadedSources` that is an empty list until task 12
    - _Requirements: 7.3, 7.17, 8.2_

  - [x] 6.3 Implement and register `check_term`
    - Create `src/tools/checkTerm.ts`: parse input, trim Unicode White_Space at both ends, query the index, and return the Audit_Result, the not-in-data result (echoing the untrimmed term), or throw the existing `AmbiguousMatchError` per the design's decision table; sources ordered by path in code point order
    - Register it in `src/tools/index.ts` with the two-sentence description from the design, and add the term index to `ToolContext`
    - Update `packages/checked-facts-mcp/README.md` to list eight tool names
    - Update only the count assertions: `test/protocol.test.ts` (7 to 8 tools) and `test/packageReadmeApps.test.ts` (seven to eight names)
    - Approved change beyond the counts: `test/protocol.test.ts` gives `check_term` a valid input read from the shipped term packs and expects the not-in-data result when no shipped pack holds a checked found entry
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 7.9, 7.10, 7.11, 7.12, 7.13, 7.14, 7.15, 7.16, 7.17, 7.18, 7.19, 8.11, 8.12, 9.4, 9.5, 9.9_

  - [~] 6.4 Add server test support for fixture packs
    - Create fixture builders that make Pack_Pairs from Placeholder_Strings and inject them into the tool through the same `buildTermIndex`
    - Create `test/support/oracle.ts`, an independent implementation of the multi-pack agreement rule, for Property 14
    - _Requirements: 10.1, 10.16, 10.17_

  - [~] 6.5 Write property test for input rejection
    - **Property 13: check_term rejects bad input before any lookup**
    - Run through a real MCP client with missing, non-string, over-long, and blank terms
    - **Validates: Requirements 7.2, 7.12, 10.20**

  - [~] 6.6 Write property test for the agreement rule
    - **Property 14: check_term follows the multi-pack agreement rule**
    - Compare against the oracle; assert no wording and no Read_At in the ambiguous-match error; assert non-Usable_Packs behave as absent
    - **Validates: Requirements 7.3, 7.4, 7.5, 7.6, 7.9, 7.10, 4.5, 10.18**

  - [~] 6.7 Write property test for not-in-data results
    - **Property 15: Absent, unchecked, and negative-only terms give the same not-in-data result**
    - **Validates: Requirements 7.7, 7.8, 10.15**

  - [~] 6.8 Write property test for determinism
    - **Property 16: check_term is deterministic**
    - **Validates: Requirements 7.15**

  - [~] 6.9 Write property test for unchecked entries
    - **Property 17: Unchecked entries never change the result**
    - Include the case where the term also sits in a conflicting pair of checked entries
    - **Validates: Requirements 7.11, 10.17**

  - [~] 6.10 Write example tests through a real MCP client
    - Cover found, unchecked, `"hold"`, `"not_in_book"`, two-entry conflict, identical wording across two packs (both sources in path order), and the one-character, label, language, and found-against-negative conflicts
    - Assert the tool list has exactly eight names, the Audit_Result holds the Edition_Label and Read_At, no other tool result holds a Read_At, and the `check_term` name, description, and schema hold no NEC number, heading, or Index word
    - **Validates: Requirements 7.1, 7.16, 7.18, 10.16, 10.17, 10.19, 10.23**

- [x] 7. Boundary tests
  - [x] 7.1 Implement the Audit_Import_Test
    - Create `packages/checked-facts-mcp/test/support/auditImports.ts` with the pure function `findAuditImports(files)` and `test/auditImport.test.ts`
    - Find audit files from the `SOURCE_FILES` table and by matching `termPack.*.audit.ts` under every workspace package and app folder, skipping `node_modules`, `dist`, and `.git`
    - Scan every file outside `packages/checked-facts-mcp/` (other than audit files) as text for static import, re-export, dynamic import, and `require` whose final path segment names an audit file
    - No skip, no expiry, no condition tied to this spec
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.6, 6.10_

  - [x] 7.2 Write property test and negative case for audit import detection
    - **Property 18: Audit import detection**
    - Add a negative case that writes a fixture app file importing a fixture audit file into a temporary folder and asserts it is reported
    - **Validates: Requirements 12.2, 12.3, 12.5**

  - [x] 7.3 Implement the reading-level boundary test
    - Create `packages/checked-facts-mcp/test/readingLevelBoundary.test.ts` that fails when any file importing the Reading_Level_Measure also imports a Term_Pack_Data_File or an Audit_Data_File
    - Add no exemption
    - _Requirements: 13.1, 13.2, 13.3, 10.24_

- [~] 8. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. GATED Task 1: steering structure file (founder approved November 17, 2026)
  - [x] 9.1 Edit `.kiro/steering/structure.md`
    - In the Rules section, name the `defineTermPack` contract beside `defineCalcPlugin` and `defineCodeTrail`, and state that term pack data files live in the app folders
    - Change nothing else in the file
    - _Requirements: 9.6_

- [x] 10. GATED Task 2: steering product file (founder approved November 17, 2026)
  - [x] 10.1 Edit `.kiro/steering/product.md`
    - Under Shared Core, item 3 ("Exported extension contracts"), name the third contract and state that the term pack shows Spanish wording from the 2023 Spanish edition beside the English term
    - Change nothing else in the file
    - _Requirements: 9.6_

- [x] 11. GATED Task 3: amend conflicting specs (founder approved November 17, 2026)
  - [x] 11.1 Amend the `checked-facts-mcp` spec
    - Make only these changes: the seven-tool list becomes eight tools; the six-file Source_Data_Files definition becomes ten files; the Fixed_Vocabulary wording is updated to allow values copied from data files; Requirement 17, criterion 9 is amended so the App_Bundle_Check also searches for Read_At values
    - _Requirements: 9.6, 8.7_

  - [x] 11.2 Amend the `skeleton-core` spec
    - Update only the list of exported contracts to include `defineTermPack`
    - _Requirements: 9.6_

- [ ] 12. GATED Task 4: create the four data files and wire them in (GATED on the founder's written book title)
  - [~] 12.1 GATED: Create the four data files
    - Do not start until the founder supplies the exact source book title in writing. Until then no file in the repository holds a title
    - Create `termPack.es2023.ts` and `termPack.es2023.audit.ts` in both `midnight-code-hunt/src/data/` and `dead-circuit-check/src/data/`
    - Term pack files: export `termPackEs2023` via `defineTermPack` with language `"es"`, edition 2023, label `"2023 Spanish edition"`, the founder-supplied title, and empty entries; start with the required comment; import only from the Core index
    - Audit files: export `termPackEs2023Audit` as an empty list; start with the audit-only comment; import only types from the Core index
    - Add no import of these files to any app source file
    - Title rule: the founder-supplied title is written only in these two files, exactly as given: `midnight-code-hunt/src/data/termPack.es2023.ts` and `dead-circuit-check/src/data/termPack.es2023.ts`. It appears in no other file: no audit file, no test, no comment outside those two files, no README, no steering file, and no spec document
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10, 6.11, 8.10_

  - [~] 12.2 GATED: Extend the source table and load the Pack_Pairs
    - In `packages/checked-facts-mcp/src/sources.ts`, add the four `FileEntry` constants so `SOURCE_FILES` holds ten files, load each through `loadExport`, and fill `termPacks` sorted by `packPath` in code point order
    - A load failure writes a reason naming the file to standard error and exits 1 before any standard output byte
    - Update only the count assertion in `test/edgeCases.test.ts` (6 to 10)
    - _Requirements: 8.1, 8.2, 8.3, 9.5, 9.9_

  - [~] 12.3 GATED: Extend the Source_Scan and App_Bundle_Check
    - Source_Scan: read the four new files at run time through the extended table; report a failure naming the file if one cannot be read or parsed
    - App_Bundle_Check: add the `"read-at value"` finding in `src/bundle/checkBundles.ts`, naming the app and the `dist/` file; no finding for an empty audit list; a failure naming the file if an audit file cannot be read or parsed
    - Keep every existing rule and marker string, and add no exemption
    - _Requirements: 8.4, 8.5, 8.6, 8.7, 8.8, 8.9_

  - [~] 12.4 GATED: Write tests that read the shipped data files
    - Test a: each shipped Pack_Pair is a Usable_Pack. It lives in `packages/checked-facts-mcp/test/shippedPackUsable.test.ts` and reads the shipped data through the server's source table, which loads the four data files by import
    - Test b: `check_term` returns the not-in-data result for a Placeholder_String term. It lives in `packages/checked-facts-mcp/test/shippedCheckTerm.test.ts` and runs against the shipped data loaded by the server
    - Test c (Requirement 10 criterion 13): the Core files added by this spec hold none of the shipped Language_Tag, Source_Edition, or Edition_Label as a literal. This is a Core test in `packages/skeleton-core/src/termPack/shippedLiterals.test.ts`. It reads these two files as text by file path: `midnight-code-hunt/src/data/termPack.es2023.ts` and `dead-circuit-check/src/data/termPack.es2023.ts`. It must not import any file from an app folder. If reading the files as text cannot meet criterion 13, do not work around it; stop and tell the user why
    - **Validates: Requirements 6.8, 10.13, 10.21**

  - [~] 12.5 GATED: Write wiring tests for the scan and bundle check
    - Assert `SOURCE_FILES` holds ten files and the README shows the eight tool names
    - Assert Source_Scan and App_Bundle_Check pass with the four files in place, Source_Scan reports a package file holding a string from a fixture term pack and from a fixture audit file, and App_Bundle_Check reports a `dist/` fixture file holding a fixture Read_At and nothing for an empty list
    - **Validates: Requirements 8.4, 8.7, 8.8, 10.22, 10.23**

- [~] 13. Final checkpoint - Run Root_Verify
  - Run `npm run verify` at the repository root. Ensure all tests pass, ask the user if questions arise.

## Notes

- All tasks are required, including every test task. A test task is finished only when its test exists and passes. Requirement 10 requires these tests.
- Tasks 9, 10, and 11 are the founder-approved Gated Tasks 1, 2, and 3. Each changes only what it names.
- Task 12 is GATED on the founder's written book title. Do not create any data file or write any title before then.
- Every fixture, arbitrary, and example uses Placeholder_Strings. No task adds wording in a language other than English.
- Each property test runs at least 100 generated cases and carries a comment in the form `Feature: term-pack, Property N: <title>`.
- Existing assertions change only in their counts (tools 7 to 8, README names seven to eight, source files 6 to 10).

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "7.1", "7.3", "9.1", "10.1", "11.1", "11.2"] },
    { "id": 1, "tasks": ["1.2", "2.1", "7.2"] },
    { "id": 2, "tasks": ["2.2", "2.3", "2.4", "2.5", "2.6", "3.1"] },
    { "id": 3, "tasks": ["3.2", "3.3", "3.4", "3.5", "4.1"] },
    { "id": 4, "tasks": ["4.2", "4.3", "4.4", "6.1"] },
    { "id": 5, "tasks": ["6.2"] },
    { "id": 6, "tasks": ["6.3"] },
    { "id": 7, "tasks": ["6.4"] },
    { "id": 8, "tasks": ["6.5", "6.6", "6.7", "6.8", "6.9", "6.10"] },
    { "id": 9, "tasks": ["12.1"] },
    { "id": 10, "tasks": ["12.2", "12.3"] },
    { "id": 11, "tasks": ["12.4", "12.5"] }
  ]
}
```
