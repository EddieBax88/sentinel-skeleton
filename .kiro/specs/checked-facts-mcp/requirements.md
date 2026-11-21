# Requirements Document

## Introduction

`checked-facts-mcp` is a local Model Context Protocol server that gives Kiro a way to ask NEC questions and get answers only from the checked data already in this repository. When a name or value is not in that data, the server says so in a plain, fixed way. It never guesses, never offers a nearest match, and never supplies a default. The purpose is to stop an agent from inventing a code number.

The server lives in a new workspace package at `packages/checked-facts-mcp/`. It talks to Kiro over standard input and output, and it is registered in `.kiro/settings/mcp.json` so Kiro CLI loads it. It imports six existing data files and the existing calculators and validators from the two apps. It does not copy any of them. It adds no NEC content of its own.

The folder Kiro CLI starts the server from is not documented. It is checked once with `/mcp` after the build, and every path inside the package resolves from the location of the file that holds it, so the start folder does not change the result. Windows is out of scope. No CI exists, and the static deploys build only the two apps and never run this server.

This document states what the server does. How the server finds its imports, how the start path stays valid, how the reading-level helper is shared, and what could break each of these belong in the design document.

## Glossary

- **Checked_Facts_Server**: The local stdio MCP server in `packages/checked-facts-mcp/`.
- **Kiro_Client**: Any MCP client that connects to the Checked_Facts_Server, including Kiro CLI and the MCP client used in tests.
- **Source_Data_Files**: The ten files the Checked_Facts_Server reads by import: `dead-circuit-check/src/data/boxFill.data.ts`, `dead-circuit-check/src/data/conduitFill.data.ts`, `dead-circuit-check/src/data/motor.data.ts`, `midnight-code-hunt/src/data/checkedNames2026.ts`, `midnight-code-hunt/src/data/checkedNames2023.ts`, `midnight-code-hunt/src/data/drillLibrary.ts`, `midnight-code-hunt/src/data/termPack.es2023.ts`, `midnight-code-hunt/src/data/termPack.es2023.audit.ts`, `dead-circuit-check/src/data/termPack.es2023.ts`, and `dead-circuit-check/src/data/termPack.es2023.audit.ts`.
- **Calculator_Data_Set**: One of the three data sets exported by the first three Source_Data_Files. Each has a `calcId`, a `founder_checked` flag, and sourced values that carry a `source` field and an `nfpa_checked` flag.
- **Checked_Names_File**: One of the two files `checkedNames2026.ts` and `checkedNames2023.ts`. Each file records its own `edition` (2023 or 2026). Each entry has a `key`, a `shortDescription`, a `checked` flag, and an optional `printed` field.
- **Drill_Library**: The list of drill records exported by `midnight-code-hunt/src/data/drillLibrary.ts`.
- **Production_Gate**: The rule the Dead Circuit Check app applies in production builds, as implemented by the existing `isDraft` function. It governs value lookups (Requirements 6 to 9). It does not govern `check_name`, which uses the checked flags listed under Name_Source. A Calculator_Data_Set passes only when `founder_checked` is true, the data set holds at least one sourced value, and every sourced value has `nfpa_checked` true.
- **Checked_Value**: A sourced value in a Calculator_Data_Set that passes the Production_Gate. It has a value, a `source`, and an `nfpa_checked` flag of true.
- **Checked_Name**: A name that `check_name` can find. It is one of the Name_Sources defined below. Wrong options, moved options, `movedFrom` trails, `tableValues`, answers, and citations are not Checked_Names.
- **Name_Source**: One place a Checked_Name is read from. There are exactly three groups, and no other file or field is searched:
  1. Drill_Library: for each drill record whose `founder_checked` is true, the `keyword` and every step value on its Table_Of_Contents_Trail. WHERE that drill also has `index_checked` true, the `keyword` and every step value on its Index_Trail are included too.
  2. Calculator trails: for each Calculator_Data_Set whose `founder_checked` is true, the `keyword` and every step value on each of its trails (`trails.toc`, and `trails.index` when present).
  3. Checked_Names_File entries: for each entry whose `checked` is true, the entry's `shortDescription`. The name of a Checked_Names_File entry is its `shortDescription`, never its `key`.
- **Correct_Trail_Step**: A step in the `legs` of a trail the founder wrote as the correct path. Options in the drill option trees that are wrong or moved are not Correct_Trail_Steps.
- **Index_Trail**: In a drill record, the trail in `def.trails` whose first step has level `"index"`. In a Calculator_Data_Set, the trail at `trails.index`.
- **Table_Of_Contents_Trail**: In a drill record, a trail in `def.trails` that has no step with level `"index"`. In a Calculator_Data_Set, the trail at `trails.toc`.
- **Lookup_Method**: The label of the way a trail is walked, either `"Index Keyword Lookup"` (an Index_Trail) or `"Table of Contents Lookup"` (a Table_Of_Contents_Trail). A Name_Source from a Checked_Names_File has no trail, so its Lookup_Method is always the fixed label `"not applicable"`, and the Lookup_Method is never read from its `key`.
- **Trail_Level**: The `level` of the step where the name was found (`chapter`, `article`, `part`, `section`, `table`, `notes`, `annex`, or `index`), or the fixed label `"keyword"` WHEN the name is the `keyword` of a trail. The `keyword` of any drill trail or Calculator_Data_Set trail always has the Trail_Level `"keyword"`. A Checked_Names_File entry has no trail, and its `key` is never read for a level, so its Trail_Level is always the fixed label `"not recorded"`.
- **Name_Hit**: One place where a name was found. It has a source kind (`"drill"`, `"calculator"`, or `"names_file"`), an identifier (drill id, `calcId`, or the entry `key`), a Lookup_Method, and an edition marker.
- **Edition_Marker**: The edition the Name_Source records (2023 or 2026), or the fixed label `"not recorded"`. Drill records and Calculator_Data_Sets record no edition, so their Edition_Marker is `"not recorded"`. A Checked_Names_File records its edition. The Checked_Facts_Server never assumes an edition for a Name_Source that records none.
- **Not_In_Checked_Data_Result**: The one fixed tool result that means "not in the checked data". It carries `status` equal to `"not_in_checked_data"`, the requested input echoed back, and no other field. The echoed input of `check_name` is the supplied name and, WHEN supplied, the supplied edition.
- **Plain_Text_Output**: Tool output that contains only labels, headings, Index words, numbers, sources, flags, and validator or calculator messages that already exist in the repository.
- **App_Calculators**: The existing functions `buildBoxFill`, `buildConduitFill`, and `buildMotor` in `dead-circuit-check/src/logic/calc/`.
- **Existing_Validators**: The existing functions `validateCodeTrail` (from `packages/skeleton-core`), `validateDataSet` (from `dead-circuit-check/src/data/validateDataSet.ts`), and `validateDrillData` (from `midnight-code-hunt/src/data/validateDrillData.ts`).
- **Reading_Level_Rule**: The rule implemented by `analyzeText` in `dead-circuit-check/test/support/readingLevel.ts` (Flesch-Kincaid grade, average sentence length), with the limits the existing content tests apply to prose. Those limits live in one constant named `READING_LIMITS`, next to the helper in `dead-circuit-check/test/support/readingLevel.ts`, and the content tests import it.
- **Source_Scan**: The automated check that reads every Package_File and reports any text that duplicates content of the Source_Data_Files.
- **Package_File**: A text file that belongs to the package: any file under `packages/checked-facts-mcp/` that is text, other than files under `node_modules`, files ignored by version control (such as build output), and binary files. This defines what a Package_File is. It is not an exclusion list in the sense of Requirement 4 criterion 14, which concerns suppressing a match.
- **Decimal_Value_Number**: A number that has a decimal point and that is held in a sourced `value` field of a Source_Data_File. Whole numbers and `ranges` are not Decimal_Value_Numbers.
- **Citation_Shaped_Token**: A token that has one of these shapes: (a) a section-number shape, meaning two or more groups of digits joined by dots, optionally followed by one or more parenthesized groups each holding a letter or digits; (b) a table-reference shape, meaning the word "Table" followed by a space and a section-number shape. A token is matched as a whole only.
- **Rules_File**: The one file inside `packages/checked-facts-mcp/` that holds `PRONOUN_WORDS` and `STEP_PHRASE_SAMPLES`, each a plain literal list. It is the only file exempt from Requirement 18 criterion 2 and from the pronoun check of Requirement 18 criterion 4.
- **Fixed_Vocabulary**: The only server-authored strings permitted in a tool result: the `status` values, the field names, `"passes"`, `"does not pass"`, `"keyword"`, `"not recorded"`, `"not applicable"`, and the two Lookup_Method labels. The Lookup_Method labels are imported from the apps and are never typed in the package. Values copied unchanged from a data file at run time are also permitted: the Edition_Label, the source book title, the Read_At, and the data-file path.
- **Build_Readout**: The final message the Build_Task writes when it finishes. It is a message, not a file.
- **Marker_String**: A string the App_Bundle check searches for. The Marker_Strings are the package name of the Checked_Facts_Server and the `@modelcontextprotocol/sdk` name. `zod` is not a Marker_String.
- **Build_Task**: The implementation task that creates the package and its files from this document.
- **Verify_Script**: The root `npm run verify` command, which runs the `verify` script of every workspace package.
- **App_Bundle**: The `dist/` output of `midnight-code-hunt` or `dead-circuit-check` produced by `vite build`.
- **Tool_Name_Limit**: 64 characters.

## Requirements

### Requirement 1: Package and server shape

**User Story:** As a developer using Kiro, I want the server to be a normal workspace package with a local stdio transport, so that Kiro CLI can load it without a network service.

#### Acceptance Criteria

1. THE Checked_Facts_Server SHALL reside in the workspace package `packages/checked-facts-mcp/`, with a `package.json` whose `name` field is unique among the workspace packages and which is listed by `npm ls --workspaces`.
2. THE Checked_Facts_Server SHALL implement the MCP server role using `@modelcontextprotocol/sdk` major version 1 over the stdio transport, reading requests from standard input and writing responses to standard output.
3. WHEN a Kiro CLI client sends an MCP initialize request over stdio, THE Checked_Facts_Server SHALL return an initialize response that includes the server name, a version, and its tools capability, within 10 seconds as the hard limit. The 2000 millisecond figure is a soft target that is measured and reported by Requirement 14 criterion 10 and does not fail a test.
4. THE Checked_Facts_Server SHALL declare `@modelcontextprotocol/sdk` in the `dependencies` of `packages/checked-facts-mcp/package.json` with a version range that stays on major version 1 and excludes major version 2, and in no other `package.json` in the workspace, including the root `package.json`.
5. THE Checked_Facts_Server SHALL write nothing to standard output other than MCP protocol messages, and SHALL write all diagnostic output to standard error.
6. THE Checked_Facts_Server SHALL open no network listener and make no outbound network request during startup, request handling, or shutdown.
7. IF the Checked_Facts_Server fails to start (for example, a required data file is missing or unreadable), THEN THE Checked_Facts_Server SHALL write an error message identifying the cause to standard error and exit with a non-zero exit code, without writing any non-protocol text to standard output.
8. THE Checked_Facts_Server SHALL leave every file under `packages/skeleton-core/` byte-for-byte unchanged.
9. THE Checked_Facts_Server SHALL leave the app source files and the app behavior of `midnight-code-hunt/` and `dead-circuit-check/` unchanged. The only permitted edits under those two folders are the four reading-level test files (`midnight-code-hunt/test/support/readingLevel.ts`, `dead-circuit-check/test/support/readingLevel.ts`, and the two `readingLevel.test.ts` content tests), which MAY add and import a `READING_LIMITS` constant with unchanged limit values. Every test that passed before the change SHALL still pass.

10. THE `packages/checked-facts-mcp/package.json` file SHALL declare `engines.node` as `>=20.6`.

### Requirement 2: Kiro registration

**User Story:** As a developer, I want `.kiro/settings/mcp.json` to register the server, so that Kiro CLI loads it with no manual setup.

#### Acceptance Criteria

1. THE `.kiro/settings/mcp.json` file SHALL contain exactly one server entry for the Checked_Facts_Server, and that entry's command SHALL start the Checked_Facts_Server on the stdio transport.
2. THE server entry SHALL contain no absolute path, no user name, no home-directory reference, and no secret (token, key, or password), and every path in the entry SHALL be relative to the repository root.
3. WHEN Kiro CLI is started from the repository root on a fresh clone after `npm install` has finished, THE Checked_Facts_Server SHALL start and complete the MCP initialize exchange within 10 seconds as the hard limit, with no other build, setup, or manual step. The 2000 millisecond figure is a soft target that Requirement 14 criterion 10 reports and that does not fail a test.
4. WHEN the Checked_Facts_Server is started with any working folder, THE Checked_Facts_Server SHALL resolve every Source_Data_File and every import relative to its own location, so that the MCP initialize exchange completes with the same result whichever working folder is used.
5. IF the Checked_Facts_Server cannot load any Source_Data_File at startup (because the file is missing, unreadable, or fails to parse), THEN THE Checked_Facts_Server SHALL write a reason that names the failing file to stderr and exit with a non-zero code before it writes any byte to stdout.
6. IF the Checked_Facts_Server cannot start for any other reason (for example, a missing dependency), THEN THE Checked_Facts_Server SHALL write the reason to stderr and exit with a non-zero code before it writes any byte to stdout.
7. THE server entry SHALL contain no `autoApprove` entry.
8. WHEN the Build_Task runs, THE Build_Task SHALL create `.kiro/settings/mcp.json` with the one server entry and a path relative to the repository root IF the file does not exist, and SHALL add only the Checked_Facts_Server entry and keep every other server and setting unchanged IF the file exists.
9. THE Checked_Facts_Server SHALL support Linux and macOS, and Windows SHALL be out of scope.

### Requirement 3: Protocol channel and logging

**User Story:** As a developer, I want stdout reserved for the protocol, so that no log line corrupts the MCP session.

#### Acceptance Criteria

1. THE Checked_Facts_Server SHALL write only complete, well-formed MCP protocol messages to stdout, with zero bytes of any other content, from process start until process exit.
2. THE Checked_Facts_Server SHALL write every log line, warning, and error report to stderr.
3. WHEN any imported module writes text to stdout during startup or while a tool runs, THE Checked_Facts_Server SHALL redirect that text to stderr, so that every byte read from stdout parses as an MCP protocol message.
4. IF an unhandled exception or unhandled promise rejection occurs, THEN THE Checked_Facts_Server SHALL write the error report to stderr, leave stdout free of the report, and keep every protocol message already written to stdout intact.
5. IF a tool call fails, THEN THE Checked_Facts_Server SHALL return an MCP error response on stdout for that call and write the failure details to stderr.
6. WHEN the MCP client sends an initialize request, THE Checked_Facts_Server SHALL send the initialize response on stdout as the first byte sequence written to stdout.

### Requirement 4: One source of truth

**User Story:** As the founder, I want the server to read the repo's own checked data by import, so that no second copy of any NEC content can drift from the data I verify.

#### Acceptance Criteria

1. THE Checked_Facts_Server SHALL obtain every NEC number, table value, heading, and Index word it returns from the Source_Data_Files by import, with zero copies of those values held in any file under `packages/checked-facts-mcp/`.
2. THE Checked_Facts_Server SHALL obtain every calculator result it returns from the App_Calculators by import, with zero reimplementations of calculator logic under `packages/checked-facts-mcp/`. For the same inputs, the returned result SHALL equal the result of calling the App_Calculators directly.
3. THE Checked_Facts_Server SHALL obtain every validation result it returns from the Existing_Validators by import, with zero reimplementations of validation logic under `packages/checked-facts-mcp/`. For the same inputs, the returned result SHALL equal the result of calling the Existing_Validators directly.
4. WHEN the Source_Scan runs, THE Source_Scan SHALL scan every Package_File, including source, tests, fixtures, configuration, and documentation, and SHALL apply the 12-character string floor of criterion 11, the Citation_Shaped_Token rule of criterion 16, and the numeric rule of criterion 12.
5. IF a scanned file contains a match, THEN THE Source_Scan SHALL report a failure. A match is any one of:
   - a plain string value from the Source_Data_Files that meets the 12-character floor of criterion 11,
   - a Citation_Shaped_Token that also appears in the Source_Data_Files, matched as a whole token,
   - a Decimal_Value_Number that meets the numeric rule of criterion 12 and also appears in the Source_Data_Files.
6. WHEN the Source_Scan starts, THE Source_Scan SHALL read the Source_Data_Files at run time to build its list of values, with zero values typed in the Source_Scan.
7. IF the Source_Scan cannot read or parse any Source_Data_File, THEN THE Source_Scan SHALL report a failure that names the unreadable file and SHALL NOT report a pass.
8. WHEN the Source_Scan runs, THE Source_Scan SHALL include its own source file in the set of files it scans, and that file SHALL produce no match.
9. WHEN the Source_Scan reports one or more failures (match failures under criterion 5 or read/parse failures under criterion 7), THE Verify_Script SHALL exit with a non-zero exit code.
10. WHEN the Source_Scan reports no failure, THE Verify_Script SHALL continue its remaining checks and SHALL NOT exit non-zero because of the Source_Scan.
11. THE Source_Scan SHALL match a plain string value from the Source_Data_Files only IF the value is at least 12 characters long. Values of 11 characters or fewer SHALL NOT be matched. The 12-character floor applies to plain strings only and SHALL NOT apply to Citation_Shaped_Tokens.
12. THE Source_Scan SHALL match numbers by this numeric rule:
    - it considers only the sourced `value` fields of the Source_Data_Files and SHALL NOT consider `ranges`, which are app input limits and not code values,
    - it matches only numbers that have a decimal point,
    - it ignores every whole number,
    - it matches whole tokens only, so a number that is a substring of a longer numeric token is not a match.
13. IF a match collides with legitimate package text, THEN THE Build_Task SHALL rename the package text so that the match no longer occurs, and SHALL list every such collision in the Build_Readout. IF a collision cannot be avoided by importing the value, THEN THE Build_Task SHALL report it in the Build_Readout and SHALL NOT work around it.
14. THE Source_Scan SHALL read no allow-list, exclusion list, or ignore file to suppress a match. The Package_File definition decides which files are scanned and is not such a list.
15. WHEN the Source_Scan reports a match, THE Source_Scan SHALL print one line to stderr for each match, giving the file path and the matched token.
16. THE Source_Scan SHALL match a Citation_Shaped_Token only IF the whole token is present in the Source_Data_Files, and SHALL apply no length floor to it.
17. THE Checked_Facts_Server and the Source_Scan SHALL build no number or token at run time (for example by joining fragments) to avoid the Source_Scan.

### Requirement 5: Tool set and tool names

**User Story:** As an agent author, I want a small set of clearly named tools, so that Kiro can pick the right one without guessing.

#### Acceptance Criteria

1. THE Checked_Facts_Server SHALL register exactly these eight tools and no others: `list_calculators`, `get_checked_value`, `run_calculator`, `check_name`, `validate_code_trail`, `validate_data_set`, `check_reading_level`, and `check_term`.
2. THE Checked_Facts_Server SHALL give every tool a name whose length in characters is at most the Tool_Name_Limit.
3. THE Checked_Facts_Server SHALL give every tool a description of one to three sentences that states what the tool returns.
4. WHERE a tool looks up checked data, THE Checked_Facts_Server SHALL include in that tool's description a sentence stating that a missing value returns the Not_In_Checked_Data_Result.
5. THE Checked_Facts_Server SHALL declare an input schema for every tool, listing each parameter with its type and marking each parameter as required or optional, and SHALL declare an empty-parameter schema for any tool that takes no input.
6. IF a tool call supplies input that does not match that tool's declared input schema, THEN THE Checked_Facts_Server SHALL reject the call with an error indicating which parameter is missing or invalid, return no result value, and leave all checked data unchanged. An own key named `__proto__`, at any depth inside the value of a declared parameter of any tool, SHALL count as input that does not match the declared input schema, even though the published schema does not list that key. An undeclared top-level key named `__proto__` SHALL be ignored, as every other undeclared top-level key is.
7. THE Checked_Facts_Server SHALL use no step count (a numeral or number word placed directly before the word "step" or "steps") in any tool name or tool description.
8. THE Checked_Facts_Server SHALL include no NEC article, section, or table number, no table value, no code-book heading, and no Index word in any tool name, tool description, or input schema (including parameter names, enum values, defaults, and examples).
9. THE Checked_Facts_Server SHALL declare these input bounds in the input schemas and reject any call that exceeds them under criterion 6: a `name` of at most 200 characters, a fields object of at most 50 keys, field key names of at most 64 characters, and string values of at most 200 characters. These counts are in UTF-16 code units, except that `check_name` counts `name` in code points under Requirement 10 criterion 14.

### Requirement 6: The gate and the "not in the checked data" result

**User Story:** As the founder, I want the server to return a value only when production would show it, so that the agent never repeats a draft or unchecked value.

#### Acceptance Criteria

1. WHEN a value lookup (`get_checked_value` or `run_calculator`) names a Calculator_Data_Set that does not pass the Production_Gate, THE Checked_Facts_Server SHALL return the Not_In_Checked_Data_Result for every value requested from that Calculator_Data_Set, including values whose own `nfpa_checked` flag is the boolean true. This applies whether or not the requested key exists in that Calculator_Data_Set.
2. WHEN a value lookup names a sourced value whose `nfpa_checked` flag is missing, null, a string, a number, or any value other than the boolean true, THE Checked_Facts_Server SHALL return the Not_In_Checked_Data_Result.
3. WHEN `check_name` reads a Name_Source whose governing flag is missing, null, a string, a number, or any value other than the boolean true, THE Checked_Facts_Server SHALL treat that Name_Source as absent and SHALL NOT return a Name_Hit for it. The governing flags are:
   - a drill trail or a Calculator_Data_Set trail: `founder_checked` must be the boolean true;
   - an Index_Trail of a drill: both `founder_checked` and `index_checked` must be the boolean true;
   - a Checked_Names_File entry: `checked` must be the boolean true.

   WHEN no Name_Source remains for the name, THE Checked_Facts_Server SHALL return the Not_In_Checked_Data_Result. WHEN at least one Name_Source remains, THE Checked_Facts_Server SHALL return a Name_Hit built only from the remaining Name_Sources.
4. WHEN a lookup names a calculator, key, or name that has no exact, case-sensitive match in the Source_Data_Files, THE Checked_Facts_Server SHALL return the Not_In_Checked_Data_Result. Matching SHALL NOT trim whitespace or normalize characters in the supplied argument.
5. THE Checked_Facts_Server SHALL return a Not_In_Checked_Data_Result for a request that names an absent entry that is identical, field for field, to the one it returns for a request with the same tool and the same arguments that names an entry refused by the gate or by a flag, so that a caller cannot tell the two cases apart from the response.
6. THE Checked_Facts_Server SHALL NOT return, in place of a requested item, any nearest match, suggestion, default, partial value, fuzzy match, or value belonging to a different entry.
7. THE Checked_Facts_Server SHALL apply the Production_Gate to value lookups by calling the existing `isDraft` function and SHALL contain no second implementation of the draft rule.
8. THE Checked_Facts_Server SHALL give the same Production_Gate result (pass or not pass) as the Dead Circuit Check production build for every Calculator_Data_Set in the Source_Data_Files, for value lookups and for `list_calculators`.
9. IF a lookup request has a `calcId` or `name` argument that is missing, an empty string, not a string, or otherwise unusable, THEN THE Checked_Facts_Server SHALL reject the call as an input error under Requirement 5 criterion 6 and SHALL NOT return any data from the Source_Data_Files. For `get_checked_value`, a missing or non-string key is an input error that names the field under Requirement 8 criterion 4, and an empty-string key is not an input error: under Requirement 8 criterion 3 it returns the Not_In_Checked_Data_Result.
10. IF the Production_Gate check for a Calculator_Data_Set raises an error after startup, THEN THE Checked_Facts_Server SHALL return the Not_In_Checked_Data_Result for every value lookup against that Calculator_Data_Set and SHALL keep serving value lookups against other Calculator_Data_Sets that pass the gate. A Source_Data_File that fails to load at startup is governed by Requirement 2 criterion 5 and the server exits.
11. THE Checked_Facts_Server SHALL NOT apply the Production_Gate to `check_name`, so that a Calculator_Data_Set with `founder_checked` true whose sourced values are not all `nfpa_checked` still contributes its trail names to `check_name`.

### Requirement 7: Tool `list_calculators`

**User Story:** As an agent, I want to see which calculators exist and whether each is founder checked, so that I know what I can ask about.

#### Acceptance Criteria

1. WHEN `list_calculators` is called, THE Checked_Facts_Server SHALL return exactly one entry for each Calculator_Data_Set, and each entry SHALL contain exactly these four fields: `calcId`, the label as stored in the data, the `founder_checked` flag as a boolean, and the Production_Gate result as one of two values, "passes" or "does not pass".
2. WHEN `list_calculators` is called, THE Checked_Facts_Server SHALL return the entries in ascending alphabetical order of `calcId`, so that two calls against unchanged data return identical results.
3. WHEN `list_calculators` is called, THE Checked_Facts_Server SHALL return its result without requiring any input arguments.
4. IF a Calculator_Data_Set has `founder_checked` set to false, THEN THE Checked_Facts_Server SHALL include its entry with `founder_checked` false and the gate result "does not pass", and SHALL NOT omit it.
5. IF a Calculator_Data_Set has `founder_checked` set to true but fails the Production_Gate, THEN THE Checked_Facts_Server SHALL include its entry with `founder_checked` true and the gate result "does not pass".
6. WHEN `list_calculators` is called, THE Checked_Facts_Server SHALL return no sourced entry value, no table value, and no NEC citation text in any field of any entry.
7. IF no Calculator_Data_Set exists, THEN THE Checked_Facts_Server SHALL return an empty list and SHALL NOT return an error.
8. IF a Calculator_Data_Set cannot be read or its gate result cannot be determined after startup, THEN THE Checked_Facts_Server SHALL still return an entry for that calculator, SHALL set every field of that entry to a fixed safe placeholder (the `calcId` taken from the server's own registry key, a null label, `founder_checked` false, and the gate result "does not pass") with no field copied from the unreadable data, and SHALL NOT fail the whole call. A Source_Data_File that fails to load at startup is governed by Requirement 2 criterion 5 and the server exits.

### Requirement 8: Tool `get_checked_value`

**User Story:** As an agent, I want to look up one checked value by calculator and key, so that I cite the exact value and source from the data.

#### Acceptance Criteria

1. WHEN `get_checked_value` is called with a `calcId` and a key that identify a Checked_Value, THE Checked_Facts_Server SHALL return the value, its `source`, and its `nfpa_checked` flag exactly as stored in the Calculator_Data_Set, with the value's type and numeric precision unchanged.
2. WHEN the key is a dotted path into a Calculator_Data_Set, THE Checked_Facts_Server SHALL split the key on each "." character and resolve each segment by case-sensitive exact key match, without trimming, case folding, partial matching, wildcard matching, or fuzzy matching.
3. IF the `calcId` is unknown, the key is unknown, the key is an empty string, or the key names something that is not a Checked_Value, THEN THE Checked_Facts_Server SHALL return the Not_In_Checked_Data_Result, with no value, no `source`, and no suggested nearest match.
4. IF the input is missing `calcId` or the key, has a `calcId` or key that is not a string, has a `calcId` longer than 64 characters, or has a key longer than 200 characters, THEN THE Checked_Facts_Server SHALL return an MCP input error that names the offending field, contains no NEC content, and returns no value.
5. WHEN `get_checked_value` is called repeatedly with the same `calcId` and key, THE Checked_Facts_Server SHALL return identical results each time and leave the Calculator_Data_Set unmodified.

### Requirement 9: Tool `run_calculator`

**User Story:** As an agent, I want to run a calculator with inputs, so that the answer always matches what the app shows.

#### Acceptance Criteria

1. WHEN `run_calculator` is called with a `calcId` of a Calculator_Data_Set that passes the Production_Gate and with calculator fields, THE Checked_Facts_Server SHALL return the result produced by the matching App_Calculator for those fields on that data set, delivered in a single response.
2. FOR ALL valid fields, THE result of `run_calculator` SHALL equal, by deep structural equality, the result of calling the matching App_Calculator directly with the same data set and fields.
3. WHEN the App_Calculator reports invalid input, THE Checked_Facts_Server SHALL return the App_Calculator's own invalid result, including its message and field, with each of the message and field text identical character for character to the App_Calculator's output.
4. IF the `calcId` is unknown or the Calculator_Data_Set does not pass the Production_Gate, THEN THE Checked_Facts_Server SHALL return the Not_In_Checked_Data_Result, run no calculation, and leave all stored data sets unchanged.
5. THE Checked_Facts_Server SHALL return every number in the App_Calculator result with the identical numeric value and digits the App_Calculator produced, with no rounding, no reformatting, and no added numbers or fields.
6. IF the call to `run_calculator` omits `calcId`, omits the calculator fields, or supplies a `calcId` or fields value of the wrong type, THEN THE Checked_Facts_Server SHALL reject the call as an input error under Requirement 5 criterion 6, run no calculation, and leave all stored data sets unchanged.
7. IF the calculator fields have more than 50 keys, a key name longer than 64 characters, or a string value longer than 200 characters, THEN THE Checked_Facts_Server SHALL reject the call as an input error under Requirement 5 criterion 6 and run no calculation. The same applies WHEN the calculator fields hold an own key named `__proto__` at any depth, whatever its value and whatever the count and length of the other keys and values: THE Checked_Facts_Server SHALL reject the call as an input error under Requirement 5 criterion 6, SHALL NOT pass the key to the App_Calculator, run no calculation, return no result value, and leave all stored data sets unchanged.
8. IF the Calculator_Data_Set passes the Production_Gate but a table value that the calculation needs has an `nfpa_checked` flag that is not the boolean true, THEN THE Checked_Facts_Server SHALL refuse the whole call with the Not_In_Checked_Data_Result, run no calculation, and return no partial result.

### Requirement 10: Tool `check_name`

**User Story:** As an agent, I want to check a heading, Index word, or article, section, or table name against the founder-checked names, so that I never invent one and I can see every place the name is used.

#### Acceptance Criteria

1. WHEN `check_name` is called with a name that, after trimming under criterion 5, equals a stored name in at least one in-scope Name_Source, and criterion 15 does not apply, THE Checked_Facts_Server SHALL return `status` equal to `"found"`, the name exactly as stored, and a `matches` list. A Name_Source is in scope when neither the governing flag (Requirement 6 criterion 3) nor the supplied `edition` excludes it.
2. THE Checked_Facts_Server SHALL give the `matches` list one element for each distinct Trail_Level at which the name was found, ordered by this fixed sequence of Trail_Level labels: `keyword`, `chapter`, `article`, `part`, `section`, `table`, `notes`, `annex`, `index`, `not recorded`. Each element SHALL contain the Trail_Level and a `sources` list of every Name_Hit at that level. THE Checked_Facts_Server SHALL NOT return an error because a name appears at more than one Trail_Level.
3. THE Checked_Facts_Server SHALL give each Name_Hit its source kind (`drill`, `calculator`, or `names_file`), its identifier (drill id, `calcId`, or entry `key`), its Lookup_Method, and its Edition_Marker. THE Checked_Facts_Server SHALL order the Name_Hits within an element by source kind (`drill`, `calculator`, `names_file`), then by identifier in ascending code-point order, then by Lookup_Method (`Index Keyword Lookup`, then `Table of Contents Lookup`, then `"not applicable"`).
4. THE Checked_Facts_Server SHALL search only drills, Calculator_Data_Sets, and Checked_Names_Files, and no other file, field, or data. THE Checked_Facts_Server SHALL exclude every wrong option, moved option, `movedFrom` trail step, `tableValues` entry, answer, and citation.
5. THE Checked_Facts_Server SHALL compare names by exact string equality after removing leading and trailing Unicode White_Space characters from the supplied name. The comparison SHALL use no case folding and no partial match, and SHALL NOT change whitespace inside the name.
6. WHEN the same name appears at the same Trail_Level in several drills, several Calculator_Data_Sets, several Checked_Names_Files, or any mix of these, THE Checked_Facts_Server SHALL return one element for that Trail_Level with one Name_Hit per source record and Lookup_Method. THE Checked_Facts_Server SHALL NOT return an error, a duplicate fault, or a repeated element for that Trail_Level, except as criterion 15 requires.
7. WHEN the same name appears more than once on one trail of one source at the same Trail_Level, THE Checked_Facts_Server SHALL return one Name_Hit for that source and Lookup_Method.
8. WHERE the `edition` argument is supplied as 2023 or 2026, THE Checked_Facts_Server SHALL search only Name_Sources whose Edition_Marker equals that edition, and SHALL NOT return a Name_Hit whose Edition_Marker is `"not recorded"`.
9. WHERE the `edition` argument is omitted, THE Checked_Facts_Server SHALL search every Name_Source not excluded by the governing flag and SHALL label every Name_Hit with its Edition_Marker. The `edition` argument is optional.
10. THE Checked_Facts_Server SHALL NOT assume an edition for any Name_Source that records none, and SHALL report every Name_Hit from a drill or a Calculator_Data_Set with the Edition_Marker `"not recorded"`.
11. IF no in-scope Name_Source holds the name, THEN THE Checked_Facts_Server SHALL return the Not_In_Checked_Data_Result and SHALL NOT return a Trail_Level, a Name_Hit, or any stored field.
12. IF the name exists only in a Name_Source that the governing flag excludes (Requirement 6 criterion 3) or that the supplied `edition` excludes, THEN THE Checked_Facts_Server SHALL return the Not_In_Checked_Data_Result, identical in structure and in every field except fields that echo the supplied name or edition to the result returned for an absent name with the same `edition` argument. THE Checked_Facts_Server SHALL NOT return data from the excluded Name_Source.
13. IF the supplied `edition` is present and is not the number 2023 or the number 2026 (including a string such as "2023", and including null), THEN THE Checked_Facts_Server SHALL return an MCP input error that names the `edition` field and SHALL NOT perform a lookup. An omitted `edition` means the field is absent, and is not an error.
14. IF the name is missing, is not a string, is longer than 200 Unicode code points as supplied (counted in code points, not UTF-16 units), or is empty after whitespace trimming under criterion 5, THEN THE Checked_Facts_Server SHALL return an MCP input error that names the `name` field and SHALL NOT perform a lookup. IF both `name` and `edition` are invalid, THEN the error SHALL name both fields.
15. IF two entries with `checked` true in one Checked_Names_File share the same stored name and have different `key` values, THEN WHEN `check_name` is called with that name and the `edition` argument is omitted or equals the edition of that file, THE Checked_Facts_Server SHALL return an MCP error stating that the match is ambiguous and SHALL NOT return any Name_Hit for that name from any Name_Source, including drills and Calculator_Data_Sets. WHEN the supplied `edition` differs from the edition of that file, THE Checked_Facts_Server SHALL NOT apply this error.
16. IF two entries with `checked` true in one Checked_Names_File share the same stored name and the same `key`, THEN THE Checked_Facts_Server SHALL return one Name_Hit for that file and key.
17. WHERE a Checked_Names_File entry that produced a Name_Hit stores `printed` wording, THE Checked_Facts_Server SHALL return that wording unchanged in a `printed` field of that Name_Hit. WHERE the entry stores no `printed` wording, THE Checked_Facts_Server SHALL omit the `printed` field and SHALL NOT supply wording written by the server.
18. IF a Name_Source record cannot be read, or its flags cannot be evaluated, after startup, THEN THE Checked_Facts_Server SHALL treat that record as absent for `check_name`, SHALL write the cause to stderr, and SHALL keep searching the other records. A Source_Data_File that fails to load at startup is governed by Requirement 2 criterion 5 and the server exits.
19. WHEN `check_name` is called repeatedly with the same input and unchanged Source_Data_Files, THE Checked_Facts_Server SHALL return byte-identical results.
20. THE Checked_Facts_Server SHALL report every Name_Hit from a Checked_Names_File entry with the Trail_Level `"not recorded"` and the Lookup_Method `"not applicable"`, SHALL take the name of that entry from its `shortDescription`, and SHALL NOT read a level or a method from its `key`.
21. WHEN the name equals the `keyword` of a trail, THE Checked_Facts_Server SHALL report the Name_Hit from that trail with the Trail_Level `"keyword"`. THE Checked_Facts_Server SHALL treat as the Index_Trail of a drill the trail whose first step has the level `"index"`, and as the Index_Trail of a Calculator_Data_Set the trail at `trails.index`. THE Checked_Facts_Server SHALL report a Name_Hit from an Index_Trail with the Lookup_Method `Index Keyword Lookup`, and a Name_Hit from any other trail with the Lookup_Method `Table of Contents Lookup`.
22. WHEN a name is the `keyword` of a trail and is also a step value on that same trail, THE Checked_Facts_Server SHALL return two Name_Hits for that trail: one at the Trail_Level `"keyword"` and one at the Trail_Level of that step, each in its own element of `matches`.

### Requirement 11: Tools `validate_code_trail` and `validate_data_set`

**User Story:** As a developer, I want to run the repo's own validators on a trail or a data set, so that I get the same findings the tests produce.

#### Acceptance Criteria

1. WHEN `validate_code_trail` is called with a code trail or drill definition, THE Checked_Facts_Server SHALL return the result of `validateCodeTrail` for that input, with every failure reported by `validateCodeTrail` present and unaltered in content and order.
2. IF `validate_code_trail` is called with an input that is missing, is not an object, is not a code trail or drill definition, or is longer than 20000 characters when serialized, THEN THE Checked_Facts_Server SHALL return an input error under Requirement 5 criterion 6 and SHALL NOT call `validateCodeTrail`.
3. WHEN `validate_data_set` is called with the `calcId` of a Calculator_Data_Set, THE Checked_Facts_Server SHALL return the issues reported by `validateDataSet` for that data set, with every issue present and unaltered in content and order.
4. WHEN `validate_data_set` is called with the target `"drills"`, THE Checked_Facts_Server SHALL return the issues reported by `validateDrillData` for the Drill_Library and both Checked_Names_Files, with every issue present and unaltered in content and order.
5. WHEN a validator reports no issue, THE Checked_Facts_Server SHALL return an explicit success result containing an empty issue list.
6. IF `validate_data_set` is called with an unknown `calcId`, THEN THE Checked_Facts_Server SHALL return the Not_In_Checked_Data_Result.
7. IF `validate_data_set` is called with a missing `calcId` and no `"drills"` target, or with a `calcId` that is not a string, THEN THE Checked_Facts_Server SHALL return an input error under Requirement 5 criterion 6 and SHALL NOT call any validator.
8. WHERE a Calculator_Data_Set does not pass the Production_Gate, THE Checked_Facts_Server SHALL still validate it and report its validator issues, because validation reads no value for display.
9. WHILE validating, THE Checked_Facts_Server SHALL leave the input and every Source_Data_File byte-for-byte unchanged.
10. IF `validate_data_set` is called with both a `calcId` and a `target`, or with a `target` other than `"drills"`, THEN THE Checked_Facts_Server SHALL return an input error under Requirement 5 criterion 6 and SHALL NOT call any validator.

### Requirement 12: Tool `check_reading_level`

**User Story:** As a content author, I want to check the reading level of a block of text with the repo's rule, so that new copy meets the same limit as the existing copy.

#### Acceptance Criteria

1. WHEN `check_reading_level` is called with a text block of 1 to 20000 characters, THE Checked_Facts_Server SHALL return the sentence count, word count, syllable count, average sentence length, and Flesch-Kincaid grade computed by `analyzeText` from the Reading_Level_Rule.
2. WHEN `check_reading_level` is called with a text block of 1 to 20000 characters, THE Checked_Facts_Server SHALL return a separate pass or fail verdict for the average sentence length limit and for the grade limit of the Reading_Level_Rule, each reported together with the measured value and the limit value it was compared against.
3. THE Checked_Facts_Server SHALL import the same implementation of `analyzeText` and the limit values from the one `READING_LIMITS` constant that lives next to the helper, and the existing content tests SHALL import that same constant, with no second copy of either.
4. WHEN the text is 1 to 20000 characters and contains no sentence or no word, THE Checked_Facts_Server SHALL return 0 for the average sentence length and the Flesch-Kincaid grade, return the actual counts for any of sentence, word, and syllable that are present, and return a pass verdict for both limits.
5. IF the text is missing, is an empty string, contains only whitespace, is not a string, or is longer than 20000 characters, THEN THE Checked_Facts_Server SHALL return an MCP input error that names the text field and states which of these conditions failed, and THE Checked_Facts_Server SHALL NOT return any computed measure or verdict.
6. WHEN `check_reading_level` is called more than once with identical text, THE Checked_Facts_Server SHALL return identical measures and verdicts on every call.

### Requirement 13: Output content

**User Story:** As the founder, I want tool output to hold only repository data, so that the server cannot be a source of NEC text or invented explanations.

#### Acceptance Criteria

1. WHEN any tool returns a result, THE Checked_Facts_Server SHALL return the result as Plain_Text_Output only, with no markup, binary content, or image content.
2. THE Checked_Facts_Server SHALL write no explanation, summary, advice, or hint text of its own in any tool result. The only server-authored strings permitted in a tool result are the Fixed_Vocabulary.
3. THE Checked_Facts_Server SHALL include in every tool result no NEC wording, quoted or paraphrased, other than wording that appears verbatim in the Source_Data_Files.
4. WHEN a tool result includes a sourced value, THE Checked_Facts_Server SHALL return that value together with its `source` string, copied unchanged from the Source_Data_Files, in the same result.
5. IF a requested value has no entry in the Source_Data_Files, THEN THE Checked_Facts_Server SHALL return the Not_In_Checked_Data_Result and SHALL return no value, estimate, or `source` string for it.
6. WHEN the same tool is called with the same input and the same Source_Data_Files, THE Checked_Facts_Server SHALL return byte-identical output on every call, with no dependence on the current time, random values, call count, or session.

### Requirement 14: Tests through a real client

**User Story:** As a maintainer, I want the tests to drive the real server through a real MCP client, so that protocol and wiring faults show up.

#### Acceptance Criteria

1. THE test suite SHALL start the Checked_Facts_Server as a child process and connect to it with a real MCP client over stdio, with no mock or stub of the server, client, transport, data, or calculators.
2. WHEN the test suite has connected, THE test suite SHALL call the tool-listing request through the client and assert that the returned tool names are exactly the set of tools defined in Requirement 5, with no missing and no extra tools.
3. THE test suite SHALL call every tool defined in Requirement 5 through the client at least once with valid input and assert a non-error result, and at least once with invalid input and assert an error result.
4. WHEN the test suite starts the Checked_Facts_Server from the repository root and from at least one other working folder outside the repository, THE test suite SHALL assert that the initialize exchange completes successfully from each folder, and that the server name and protocol version it reports are identical across folders.
5. WHILE the test suite is running a Checked_Facts_Server child process, THE test suite SHALL capture every line written to the child's stdout and assert that each non-empty line parses as a JSON-RPC 2.0 message, so that a stray log or diagnostic line on stdout fails the test.
6. WHEN the test suite verifies `.kiro/settings/mcp.json`, THE test suite SHALL run from the repository root, read the Checked_Facts_Server entry from that file, launch the child process using exactly the command, arguments, and environment values the entry declares, and assert that the initialize exchange completes successfully.
7. IF `.kiro/settings/mcp.json` has no Checked_Facts_Server entry, THEN THE test suite SHALL fail with a message that names the missing entry and SHALL NOT attempt to launch any process. IF the entry exists and the declared command cannot be launched, THEN THE test suite SHALL fail with a message that names the failed command.
8. IF the child process exits, or the initialize or a tool call receives no response, within 10 seconds, THEN THE test suite SHALL fail that test, report the child's exit code and captured stderr, and terminate the child process.
9. WHEN a test finishes, whether it passes or fails, THE test suite SHALL close the client connection and terminate the child process, so that no Checked_Facts_Server process remains running after the suite ends.
10. WHEN the test suite runs an initialize exchange, THE test suite SHALL record the measured initialize time and report it against the 2000 millisecond soft target, and SHALL fail the test only WHEN the exchange takes 10 seconds or longer.

### Requirement 15: Property tests

**User Story:** As a maintainer, I want property tests for the three guarantees that matter most, so that edge cases are explored beyond hand-picked examples.

#### Acceptance Criteria

1. FOR ALL generated names and keys that are not present in the Source_Data_Files (for `check_name`, not present in any Name_Source), THE tools `get_checked_value`, `check_name`, `run_calculator`, and `validate_data_set` SHALL return the Not_In_Checked_Data_Result, and the response SHALL contain no value, label, or `source` other than those that make up the Not_In_Checked_Data_Result (guarantee a).
2. FOR ALL generated field sets that pass the field validation of the targeted calculator, THE result of `run_calculator` SHALL deep-equal the result of the matching App_Calculator called directly with the same fields (guarantee b).
3. FOR ALL generated calls to `get_checked_value`, `check_name`, and `list_calculators`, including calls whose inputs are invalid or absent from the data, EVERY value, label, heading, Index word, number, and `source` string in the tool result SHALL appear in the Source_Data_Files or be part of the Fixed_Vocabulary, and each returned value SHALL carry the same `source` as its entry in the Source_Data_Files (guarantee c). Computed calculator numbers and validator messages are exempt from this criterion, because guarantee b and Requirements 9 and 11 cover them.
4. THE property tests SHALL use fast-check.
5. THE property tests SHALL read their expected values and their "not in the data" inputs from the Source_Data_Files at run time, and no NEC value, heading, Index word, or number taken from the Source_Data_Files SHALL appear as a literal in any property test file.
6. THE property tests SHALL run each property for at least 100 generated cases, and in every case SHALL call the tool through the real client, not through a mock or a direct function call. The direct App_Calculator call in criterion 2 is the only permitted direct call, and it serves as the expected-value oracle.
7. IF a property test fails with a counterexample, THEN THE property tests SHALL print the fast-check seed and the shrunk counterexample in the test output.
8. WHEN a Calculator_Data_Set fails the Production_Gate in a test fixture built from the real data with exactly one flag changed, THE property tests SHALL assert, for every generated input and for each of `get_checked_value` and `run_calculator`, that the result for that data set equals the Not_In_Checked_Data_Result returned for an absent data set. Requirement 11 criterion 8 governs `validate_data_set` for such a data set, so this criterion does not cover it.
9. WHEN a Name_Source fails its governing flag in a test fixture built from the real data with exactly one flag changed, THE property tests SHALL assert both of the following for `check_name`: (a) for every name that Name_Source held, the result contains no Name_Hit from that Name_Source; (b) for every such name that no other Name_Source holds, the result is the Not_In_Checked_Data_Result.
10. FOR ALL names found in any Name_Source, THE property tests SHALL assert that the `check_name` result lists exactly the set of Name_Hits that a run-time scan of the Source_Data_Files finds for that name (no extra and no missing Name_Hit), and that the returned name equals the stored name character for character.

### Requirement 16: Verify script and fresh clone

**User Story:** As a maintainer, I want the root verify command to cover this package, so that a fresh clone proves itself with one command.

#### Acceptance Criteria

1. THE `packages/checked-facts-mcp/package.json` file SHALL define a `verify` script that is runnable with `npm run verify` from within `packages/checked-facts-mcp/`.
2. WHEN `npm run verify` runs at the repository root on a fresh clone after `npm install`, THE Verify_Script SHALL run the `verify` script of `packages/checked-facts-mcp/` and exit with code 0.
3. WHEN the `verify` script of `packages/checked-facts-mcp/` runs, THE `verify` script SHALL run the type check, the tests, the Source_Scan, and the App_Bundle check, in that order, each exactly once.
4. WHEN the `verify` script of `packages/checked-facts-mcp/` runs on a fresh clone after `npm install` and before any build has run, THE `verify` script SHALL complete with exit code 0 without reading any build output that is excluded from version control, unless an earlier step of the same `verify` run produced that output.
5. IF any check in the `verify` script of `packages/checked-facts-mcp/` fails, THEN THE Verify_Script SHALL exit with a non-zero code, print the name of the failing check and the failure output to stderr, and not report overall success on stdout.
6. WHEN `npm run verify` runs at the repository root, THE Verify_Script SHALL run the `verify` scripts of the existing `packages/skeleton-core`, `midnight-code-hunt`, and `dead-circuit-check` packages in addition to that of `packages/checked-facts-mcp/`, and SHALL exit with code 0 only if all four exit with code 0. This exit-code rule applies only WHILE the root verify script is running, and makes no claim about any other invocation.
7. IF a check in the `verify` script of `packages/checked-facts-mcp/` fails, THEN THE Verify_Script SHALL still run the `verify` scripts of the other three packages and SHALL report each failing package by name in stderr, so that one failure does not hide another.
8. THE Verify_Script SHALL be a local command. No CI workflow is required, and the static deploys SHALL build only the two apps and SHALL NOT run the Checked_Facts_Server.

### Requirement 17: App bundles stay clean

**User Story:** As a maintainer, I want the app bundles to hold no server code, so that the static deploys stay small and free of tooling.

#### Acceptance Criteria

1. THE App_Bundle of `midnight-code-hunt` SHALL contain zero occurrences of any Checked_Facts_Server marker string and zero occurrences of any `@modelcontextprotocol/sdk` marker string.
2. THE App_Bundle of `dead-circuit-check` SHALL contain zero occurrences of any Checked_Facts_Server marker string and zero occurrences of any `@modelcontextprotocol/sdk` marker string.
3. IF either App_Bundle contains at least one marker string from the Checked_Facts_Server or from `@modelcontextprotocol/sdk`, THEN THE App_Bundle check SHALL exit with a non-zero exit code and write to stderr a message naming the app, the offending file, and the marker string found.
4. IF the `dist/` folder of an app is absent, THEN THE App_Bundle check SHALL build that app before scanning it.
5. IF the `dist/` folder of an app is absent AND the build fails, THEN THE App_Bundle check SHALL exit with a non-zero exit code and write to stderr a message naming the app and stating that the build failed.
6. IF a `dist/` folder contains zero scannable files, whether it was present before the check or was just built by the check, THEN THE App_Bundle check SHALL exit with a non-zero exit code and write to stderr a message naming the app and stating that no files were found to scan.
7. THE `package.json` of `midnight-code-hunt` and of `dead-circuit-check` SHALL list no dependency on `packages/checked-facts-mcp` and no dependency on `@modelcontextprotocol/sdk` in any of `dependencies`, `devDependencies`, `peerDependencies`, or `optionalDependencies`.
8. THE source files of `midnight-code-hunt` and of `dead-circuit-check` SHALL contain zero import statements, dynamic imports, or require calls that resolve to `packages/checked-facts-mcp` or to `@modelcontextprotocol/sdk`.
9. THE App_Bundle check SHALL search for the Marker_Strings and for the Read_At values read from the two Audit_Data_Files at run time, and SHALL NOT treat `zod` as a Marker_String.

### Requirement 18: Content rules for this package

**User Story:** As the founder, I want this package to follow the same content rules as the rest of the repo, so that no banned wording or NEC text enters through tooling.

#### Acceptance Criteria

1. THE Build_Task SHALL write the `packages/checked-facts-mcp/` files, including documentation, descriptions, and tests, with no quoted NEC text. Each reference to NEC content SHALL be a paraphrase that cites an article, section, or table. This is a writing rule only, and the Source_Scan SHALL NOT check it. A data string copied into a package file is already caught by the string match of Requirement 4 criterion 5.
2. THE `packages/checked-facts-mcp/` files, other than the Rules_File, SHALL contain no method name, description, documentation, test title, or message that pairs a number (a numeral from 1 to 20, or a number word from "one" to "twenty") with the word "step" or "steps", whether separated by a space or a hyphen and in any letter case.
3. THE `packages/checked-facts-mcp/` files SHALL contain none of the entries extracted from `.kiro/steering/nec-rules.md` as banned words or names, matched case-insensitively. THE Source_Scan SHALL match every entry it extracts from that file, and SHALL NOT use a fixed or hardcoded entry list or entry count. The wording of an exam promise is a writing rule only: THE Build_Task SHALL write no wording that promises a passing outcome, and THE Source_Scan SHALL match only the quoted entries it extracts from the steering file and SHALL NOT apply any promise pattern of its own.
4. THE Source_Scan SHALL check the `packages/checked-facts-mcp/` files for the eight pronouns he, him, his, himself, she, her, hers, and herself. It SHALL match them as whole words (a word bounded by non-letter characters or by the start or end of a line), in any letter case. It SHALL report each occurrence outside the Rules_File. Official credential names, such as Journeyman Electrician, are exempt. THE Source_Scan SHALL NOT match testimonial words (for example, "review" is ordinary).
5. THE Rules_File SHALL be a single file inside `packages/checked-facts-mcp/`. It SHALL hold `PRONOUN_WORDS` and `STEP_PHRASE_SAMPLES` as plain literal lists, and each entry SHALL appear in it as one contiguous literal, not assembled from fragments. THE Source_Scan SHALL exempt that one file, and no other, from criterion 2 and from the pronoun check of criterion 4. THE Rules_File SHALL remain subject to criterion 3. Test files SHALL stay inside the scan.
6. THE test suite SHALL assert that the exemption of criterion 5 covers exactly the Rules_File and no other file. It SHALL do so by running the Source_Scan on a file other than the Rules_File that contains an exempted pattern, and checking that the scan reports it. WHEN a test needs violating text, THE test SHALL read it at run time from the Rules_File or from `.kiro/steering/nec-rules.md` and write it into a temporary folder. No test file SHALL hold a banned word, pronoun, or step phrase as a literal.
7. IF the Source_Scan cannot read `.kiro/steering/nec-rules.md` or cannot extract at least one banned-word entry from it, THEN THE Source_Scan SHALL exit with a nonzero status and print an error stating that the banned-word list is unavailable. It SHALL NOT report a passing result. THE Source_Scan SHALL still run the checks of criteria 2 and 4 in that case and report their results together with the unavailable-list error.
8. IF the Source_Scan finds a violation of criterion 2, 3, or 4, THEN THE Source_Scan SHALL report the file path, line number, and violated rule for each violation, and SHALL exit with a nonzero status. WHEN the Source_Scan reports any violation of criterion 2, 3, or 4 and the banned-word list was read successfully, THE Source_Scan SHALL also list each entry of that list, as read from `.kiro/steering/nec-rules.md` at run time.
9. THE Build_Task SHALL write the `packages/checked-facts-mcp/` files with no gendered terms and with no testimonial (a quote, review, or endorsement attributed to a user, instructor, or other person). These are writing rules, and the Source_Scan SHALL NOT check them beyond the eight pronouns of criterion 4. THE Build_Task SHALL list every judgment call made while building in the Build_Readout. The judgment calls from this document are: the Citation_Shaped_Token shapes in the glossary are described from the design's open definition and not from fixed patterns in the design; a Package_File is any text file in the package folder that is not under `node_modules`, not ignored by version control, and not binary; and a `target` other than `"drills"` is an input error.

### Requirement 19: Documentation

**User Story:** As a developer, I want a short README for the package, so that I can wire it into Kiro and run its checks.

#### Acceptance Criteria

1. THE `packages/checked-facts-mcp/README.md` file SHALL state in at least one sentence what the server does, list all seven tools by their exact registered names, and show the exact command to run the tests in single-run mode (not watch mode) and the exact command to run each check.
2. THE `packages/checked-facts-mcp/README.md` file SHALL state that the server returns the Not_In_Checked_Data_Result for any request whose subject is absent from the checked data and for any request the checked data refuses.
3. THE `packages/checked-facts-mcp/README.md` file SHALL include setup instructions that name the Kiro configuration entry needed to register the server and the command that starts it.
4. THE `packages/checked-facts-mcp/README.md` file SHALL contain zero NEC article, section, or table numbers, zero NEC table values, zero NEC headings, and zero NEC Index words.
5. THE `packages/checked-facts-mcp/README.md` file SHALL follow the content rules of Requirement 18.
