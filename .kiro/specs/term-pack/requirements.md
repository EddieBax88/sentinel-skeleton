# Requirements Document

## Introduction

The term-pack feature adds a third building block to the kit, beside `defineCalcPlugin` and `defineCodeTrail`. A term pack lets an app show a code term in English with wording from a published edition of the code book, in the pack's own language, beside it. Each pack names its language, its source edition year, and its own edition label.

The first use is Spanish. Texas offers the journeyman exam in Spanish. The exam is written to the 2026 edition. NFPA has no Spanish 2026 edition, and the newest Spanish edition is 2023. A Spanish-speaking candidate therefore works across two languages. The term pack is the bridge, and it must never show a word that did not come from the book. The contract is not locked to Spanish or to 2023, so the kit can serve another language or another edition later.

This spec covers these things: the `defineTermPack` contract with its lookup function and two validators in `packages/skeleton-core`; four data files, being one term pack and one audit-only data file in each app folder; and one new tool, `check_term`, in `packages/checked-facts-mcp`. It does not cover any screen, any voice feature, any language marking, or any change to how the two apps look. Those are later specs.

The audit-only data file holds the record of where each piece of wording was read in the book. Only the Checked_Facts_Server imports an audit file. A permanent test keeps every app file and every Core file from importing one. Because the read-at record is not in the term pack, a later spec may import a term pack into an app.

Every piece of wording in a language other than English in the repository comes from the founder, who had it read from the source edition. This document and every file produced from it contain no wording in a language other than English, except the founder-supplied data. Where an example is needed, a clearly fake placeholder string is used.

## Glossary

- **Core**: The package `packages/skeleton-core`. It holds contracts and logic and holds no app data.
- **Checked_Facts_Server**: The local, offline MCP server in `packages/checked-facts-mcp`. It is a developer tool, not an app.
- **Term_Pack**: An object that holds the Language_Tag, the source book title, the Source_Edition, the Edition_Label, and a list of Term_Entries. It is created through `defineTermPack`.
- **Language_Tag**: Text that is not blank and names the language of a Term_Pack. The two packs in this spec use `"es"`.
- **Source_Edition**: A whole-number year, the year of the edition the wording was read from. The two packs in this spec use 2023.
- **Edition_Label**: Short English text the founder supplies for one Term_Pack. It is not blank, has 6 Words or fewer, and contains the Source_Edition year. The two packs in this spec use `"2023 Spanish edition"`.
- **Term_Entry**: One record in a Term_Pack. Its fields are defined in Requirement 2.
- **Term_Status**: One of the three strings `"found"`, `"not_in_book"`, or `"hold"`.
- **English_Term**: The English wording of a code term, written exactly as an app uses it.
- **Pack_Wording**: Text the founder had read from the source edition, in the Term_Pack language, stored exactly as printed. It is a term, a heading, or a number, and never a sentence.
- **Read_At**: The record of where the Pack_Wording was read in the source edition. It is for checking only, and it lives in an Audit_Record, never in a Term_Pack.
- **Audit_Record**: One record in an Audit_Data_File. It holds an English_Term and a Read_At.
- **Audit_Data_Files**: The two files `midnight-code-hunt/src/data/termPack.es2023.audit.ts` and `dead-circuit-check/src/data/termPack.es2023.audit.ts`. Each holds a list of Audit_Records and sits beside the Term_Pack_Data_File it belongs to.
- **Term_Pack_Data_Files**: The two files `midnight-code-hunt/src/data/termPack.es2023.ts` and `dead-circuit-check/src/data/termPack.es2023.ts`.
- **Pack_Pair**: One Term_Pack_Data_File together with the Audit_Data_File beside it.
- **Usable_Pack**: A Pack_Pair whose Term_Pack passes the Term_Pack_Validator and whose Audit_Data_File passes the Audit_Validator against that Term_Pack.
- **Checked_Flag**: The boolean field `checked` of a Term_Entry. It starts false. Only the founder sets it to true.
- **Checked_Entry**: A Term_Entry whose Term_Status is `"found"` and whose Checked_Flag is true.
- **Checked_Negative_Entry**: A Term_Entry whose Term_Status is `"not_in_book"` or `"hold"` and whose Checked_Flag is true.
- **Lookup_Function**: The Core function that takes a Term_Pack and an English term and returns a Learner_Result.
- **Learner_Result**: The result of the Lookup_Function. It is either a Wording_Result or a No_Wording_Result.
- **Wording_Result**: A Learner_Result that holds the English term, the Pack_Wording, and the Edition_Label of the Term_Pack it came from, and no other field.
- **No_Wording_Result**: The plain Learner_Result that means "no checked wording". It holds no Pack_Wording and no Read_At.
- **Term_Pack_Validator**: The Core function `validateTermPack`.
- **Audit_Validator**: The Core function `validateTermPackAudit`. It checks one Term_Pack against one list of Audit_Records.
- **Source_Data_Files**: The data files the Checked_Facts_Server loads by import. Before this spec there are six. After this spec the two Term_Pack_Data_Files and the two Audit_Data_Files are also Source_Data_Files, so they number ten.
- **Not_In_Checked_Data_Result**: The one fixed result the Checked_Facts_Server already uses. It carries `status` equal to `"not_in_checked_data"`, the supplied input echoed back, and no other field.
- **Audit_Result**: The `found` result of `check_term`. It is the only result in the repository that may carry a Read_At.
- **Source_Scan**: The existing Checked_Facts_Server check that reads every package file and reports text that duplicates Source_Data_File content, plus its banned-word, pronoun, and number-before-step-word rules.
- **App_Bundle_Check**: The existing Checked_Facts_Server check that builds each app, if needed, and searches the `dist/` files for the server marker strings.
- **Audit_Import_Test**: The test defined in Requirement 12.
- **Reading_Level_Measure**: The existing English reading-level measure, together with the `check_reading_level` tool and every content test that uses the measure.
- **Placeholder_String**: A made-up string that is clearly not a real code term in any language, for example `"placeholder term alpha"`. Tests and examples use Placeholder_Strings only, including for Language_Tags, Source_Edition years, and Edition_Labels.
- **Inner_Character**: A character of an English term that remains after white space is trimmed from both ends.
- **Word**: A maximal run of characters that contains no Unicode White_Space character.
- **Root_Verify**: The command `npm run verify` run at the repository root.

## Requirements

### Requirement 1: The defineTermPack contract

**User Story:** As a developer, I want a third extension contract in the core that works for any language and any edition, so that I can add a term pack without changing the core.

#### Acceptance Criteria

1. THE Core SHALL export a function named `defineTermPack` from the package index, in the same way the Core exports `defineCalcPlugin` and `defineCodeTrail`.
2. WHEN `defineTermPack` receives a Term_Pack definition, THE Core SHALL return the same object reference, with no property added, removed, or changed.
3. THE Core SHALL export the types of a Term_Pack, a Term_Entry, a Term_Status, and an Audit_Record from the package index.
4. THE Term_Pack type SHALL have these fields: the Language_Tag, as text; the source book title, as text; the Source_Edition, as a number; the Edition_Label, as text; and a list of Term_Entries.
5. THE Core SHALL hold no language name, no edition year, and no Edition_Label text of its own, and every result that holds wording SHALL take its Edition_Label from the Term_Pack it came from.
6. THE Core SHALL hold no Term_Pack data and no Audit_Record data, so that the data files live in the app folders only.
7. THE Core SHALL export no function that sets a Checked_Flag to true.
8. THE Core SHALL keep every reference to `fast-check` out of the main entry graph of its built output, as the existing boundary check requires.

### Requirement 2: The Term_Entry fields

**User Story:** As the founder, I want each entry to record its status, its wording, and whether I checked it, so that I can audit every piece of wording before it is used.

#### Acceptance Criteria

1. THE Term_Entry type SHALL have these fields: the English_Term as text; a Term_Status; the Pack_Wording as text, named `wording`; the Checked_Flag as a boolean; and a short English note as text.
2. THE Term_Entry type SHALL mark the Pack_Wording and the note as optional fields, and SHALL mark the English_Term, the Term_Status, and the Checked_Flag as required fields.
3. THE Term_Entry type SHALL have no field for a Read_At.
4. WHERE a Term_Entry has the Term_Status `"found"`, THE Term_Entry SHALL hold a Pack_Wording.
5. WHERE a Term_Entry has the Term_Status `"not_in_book"` or `"hold"`, THE Term_Entry SHALL hold no Pack_Wording.
6. THE Pack_Wording of a Term_Entry SHALL be stored exactly as printed in the source edition, with no change to letters, accents, case, or punctuation.
7. THE note of a Term_Entry SHALL be English text of 15 Words or fewer.
8. THE Core SHALL accept a Term_Entry only as data supplied by the founder, and no Core file, Checked_Facts_Server file, test file, or spec document SHALL hold any Pack_Wording written by anyone else.

### Requirement 3: The lookup function

**User Story:** As an app developer, I want one function that turns an English term into checked wording with its edition label, so that a screen can never show unchecked wording.

#### Acceptance Criteria

1. THE Core SHALL export the Lookup_Function from the package index. It SHALL take a Term_Pack and an English term and SHALL return a Learner_Result.
2. WHEN the supplied English term, after white space is trimmed from both ends, is equal character for character to the English_Term of exactly one Checked_Entry, THE Lookup_Function SHALL return a Wording_Result.
3. THE Wording_Result SHALL hold the English_Term as stored, the Pack_Wording exactly as stored, and the Edition_Label of the Term_Pack, and SHALL hold no other field.
4. WHEN the supplied English term matches no Checked_Entry, THE Lookup_Function SHALL return the No_Wording_Result.
5. WHEN a Term_Entry has a Term_Status other than `"found"`, THE Lookup_Function SHALL return the No_Wording_Result for that entry, whatever its Checked_Flag.
6. WHEN a Term_Entry has a Checked_Flag that is not true, THE Lookup_Function SHALL return the No_Wording_Result for that entry, whatever its Term_Status.
7. WHEN more than one Checked_Entry has an English_Term equal to the trimmed supplied term, THE Lookup_Function SHALL return the No_Wording_Result.
8. THE Lookup_Function SHALL trim only Unicode White_Space at both ends of the supplied term, in the same way as `check_name`, and SHALL apply no case folding, no accent folding, no partial match, no nearest match, and no default.
9. THE Lookup_Function SHALL leave white space inside the supplied term unchanged before it compares.
10. IF the supplied English term is not text, THEN THE Lookup_Function SHALL return the No_Wording_Result and SHALL NOT throw.
11. THE Lookup_Function SHALL take no Audit_Record as input and SHALL return no Read_At in any Learner_Result.
12. WHEN the Lookup_Function is called repeatedly with the same Term_Pack and the same term, THE Lookup_Function SHALL return equal results every time, with no dependence on time, random values, or call count.
13. THE Lookup_Function SHALL leave the supplied Term_Pack unchanged.
14. THE Lookup_Function SHALL NOT throw on any call, and this guarantee is global, applying whether or not the supplied English term is text.

### Requirement 4: The edition label and the read-at boundary

**User Story:** As the founder, I want every result that holds wording to name its edition, and I want the read-at location kept away from learners, so that a learner is never sent to the wrong place in a changed code book.

#### Acceptance Criteria

1. THE Edition_Label SHALL be supplied by the founder for each Term_Pack, so that a screen can always display it.
2. EVERY result that holds Pack_Wording, whether a Wording_Result or an Audit_Result, SHALL also hold the Edition_Label of the Term_Pack it came from.
3. THE Wording_Result SHALL contain no field whose name is Read_At and no value equal to any Read_At of an Audit_Record.
4. THE Core SHALL export no function and no type, other than the Audit_Record type and the Audit_Validator, that accepts or returns a Read_At.
5. THE Checked_Facts_Server SHALL be the only code that returns a Read_At, and SHALL return it only in an Audit_Result.
6. THE Edition_Label of each Term_Pack SHALL contain the Source_Edition year of that Term_Pack, so that the label never states or implies a different edition.
7. THE Edition_Label of each of the two Term_Packs in this spec SHALL be the text `"2023 Spanish edition"`.

### Requirement 5: The term pack validator

**User Story:** As the founder, I want a validator that reports every problem in a term pack and fixes none, so that I can see all faults at once and stay in control of the data.

#### Acceptance Criteria

1. THE Core SHALL export the Term_Pack_Validator named `validateTermPack` from the package index.
2. THE Term_Pack_Validator SHALL accept a value of any type and SHALL return either `{ ok: true }` or `{ ok: false, failures }`, where each failure holds a `field` path and a `message`, in the same shape as the existing `validateCodeTrail` result.
3. THE Term_Pack_Validator SHALL report every problem it finds in one call and SHALL NOT stop at the first problem.
4. THE Term_Pack_Validator SHALL leave its input unchanged and SHALL NOT repair, trim, default, or drop any value.
5. THE Term_Pack_Validator SHALL NOT throw for any input.
6. IF a Pack_Wording has more than 15 Words, THEN THE Term_Pack_Validator SHALL report a failure for that entry.
7. IF a Term_Entry has the Term_Status `"found"` and holds no Pack_Wording, or a Pack_Wording that is blank, THEN THE Term_Pack_Validator SHALL report a failure for that entry.
8. IF a Term_Entry has the Term_Status `"not_in_book"` or `"hold"` and holds a Pack_Wording, THEN THE Term_Pack_Validator SHALL report a failure for that entry, including when the Pack_Wording is an empty string.
9. IF a Term_Entry has a Term_Status that is not one of the three allowed values, THEN THE Term_Pack_Validator SHALL report a failure for that entry.
10. IF a Term_Entry has an English_Term that is not text, is empty, is blank, or has white space at either end, THEN THE Term_Pack_Validator SHALL report a failure for that entry.
11. IF two Term_Entries have equal English_Terms, THEN THE Term_Pack_Validator SHALL report a failure for each of the two entries.
12. IF a Term_Entry has a Checked_Flag that is not a boolean, THEN THE Term_Pack_Validator SHALL report a failure for that entry.
13. IF a Term_Entry has a note that is not text or has more than 15 Words, THEN THE Term_Pack_Validator SHALL report a failure for that entry.
14. IF a Pack_Wording has white space at either end, THEN THE Term_Pack_Validator SHALL report a failure for that entry, because the wording must be stored exactly as printed.
15. IF a Term_Entry holds any field other than the English_Term, the Term_Status, the Pack_Wording, the Checked_Flag, and the note, including a field that holds a Read_At, THEN THE Term_Pack_Validator SHALL report a failure for that entry.
16. IF the Language_Tag is not text, is empty, is blank, or has white space at either end, THEN THE Term_Pack_Validator SHALL report a failure for the Language_Tag field.
17. IF the Source_Edition is not a whole number from 1000 to 9999, THEN THE Term_Pack_Validator SHALL report a failure for the Source_Edition field.
18. IF the Edition_Label is not text, is blank, has white space at either end, or has more than 6 Words, THEN THE Term_Pack_Validator SHALL report a failure for the Edition_Label field.
19. IF the Edition_Label does not contain the decimal digits of the Source_Edition as a run of digits with no digit next to it on either side, THEN THE Term_Pack_Validator SHALL report a failure for the Edition_Label field.
20. IF the source book title is not text or is blank, or the entries are not a list, or the Term_Pack holds any field other than the Language_Tag, the source book title, the Source_Edition, the Edition_Label, and the entries, THEN THE Term_Pack_Validator SHALL report a failure for that field.
21. THE Term_Pack_Validator SHALL count Words by splitting on Unicode White_Space and SHALL NOT use an ASCII-only word pattern.
22. THE Term_Pack_Validator SHALL write every failure message from a fixed template that names the field path and the rule, and SHALL NOT copy any Pack_Wording, English_Term, Language_Tag, Edition_Label, or field name from the input into a message.
23. WHEN the Term_Pack_Validator is called repeatedly with the same input, THE Term_Pack_Validator SHALL return equal results every time.

### Requirement 6: The four data files

**User Story:** As the founder, I want one empty term pack and one empty audit file in each app folder, so that I can add the wording and the read-at records I had read from the book in a later step.

#### Acceptance Criteria

1. THE repository SHALL hold the Term_Pack_Data_Files at `midnight-code-hunt/src/data/termPack.es2023.ts` and `dead-circuit-check/src/data/termPack.es2023.ts`, and the Audit_Data_Files at `midnight-code-hunt/src/data/termPack.es2023.audit.ts` and `dead-circuit-check/src/data/termPack.es2023.audit.ts`.
2. EACH Term_Pack_Data_File SHALL export one Term_Pack created through `defineTermPack`, with the Language_Tag `"es"`, the Source_Edition 2023, the Edition_Label `"2023 Spanish edition"`, the source book title exactly as the founder supplies it in writing, and an empty list of entries.
3. EACH Audit_Data_File SHALL export one list of Audit_Records, and the list SHALL be empty in this spec.
4. THE founder SHALL supply the entries and the Audit_Records in a later step.
5. EACH Term_Pack_Data_File SHALL start with a comment that states the founder adds the entries, that every entry stays unchecked until the founder checks it, and that no wording is invented in the file.
6. EACH Audit_Data_File SHALL start with a comment that states the file is audit-only, that the founder adds the records, and that no app file imports it.
7. THE four data files SHALL live inside their app folders, and THE Core SHALL hold no copy of any of them.
8. EACH Pack_Pair SHALL be a Usable_Pack.
9. EACH Term_Pack_Data_File SHALL import only from the Core package index, and EACH Audit_Data_File SHALL import nothing except types from the Core package index.
10. THE change set of this spec SHALL add no import of a Term_Pack_Data_File into any app source file other than a test file.
11. THE four data files SHALL NOT be created, and no file in the repository SHALL hold the source book title, until the founder supplies the exact title in writing, and the task that creates the four data files SHALL be marked GATED on that written title.

### Requirement 7: The check_term tool

**User Story:** As the founder, I want one server tool that checks an English term against the term packs and returns the audit record, so that I can confirm what the apps may show before any screen uses it.

#### Acceptance Criteria

1. THE Checked_Facts_Server SHALL register a tool named `check_term`, in addition to its seven existing tools, so that it registers eight tools.
2. THE `check_term` tool SHALL take one input field named `term`, a string of at most 200 Unicode code points that is not blank, under the same input checks as the `name` field of `check_name`.
3. THE `check_term` tool SHALL use only Usable_Packs, and SHALL treat a Pack_Pair that is not a Usable_Pack as absent.
4. WHEN the supplied term, after Unicode White_Space is trimmed from both ends, equals the English_Term of at least one Checked_Entry across the Usable_Packs, and no Checked_Negative_Entry across the Usable_Packs has that English_Term, and every one of those Checked_Entries holds a Pack_Wording identical character for character to the others, the same Edition_Label, and the same Language_Tag, THE `check_term` tool SHALL return an Audit_Result with `status` equal to `"found"`.
5. THE Audit_Result SHALL hold the English_Term, the Pack_Wording, the Edition_Label, and a list of sources, and SHALL hold no other field.
6. THE Audit_Result SHALL hold one source for each matching Checked_Entry, in ascending code point order of the repository path, and each source SHALL hold the repository path of the Term_Pack_Data_File, the source book title of that Term_Pack, and the Read_At from the matching Audit_Record, and no other field.
7. IF the trimmed term matches no Checked_Entry and no Checked_Negative_Entry, THEN THE `check_term` tool SHALL return the Not_In_Checked_Data_Result with the input echoed back as the supplied `term`, and SHALL return no stored field.
8. IF the term exists only in Term_Entries whose Checked_Flag is not true, or only in Checked_Negative_Entries, THEN THE `check_term` tool SHALL return the same Not_In_Checked_Data_Result as for an absent term, identical in every field except fields that echo the supplied term.
9. IF the trimmed term equals the English_Term of Checked_Entries whose Pack_Wording differs in any character, whose Edition_Label differs, or whose Language_Tag differs, THEN THE `check_term` tool SHALL return the existing `ambiguous match` error result and SHALL return no Pack_Wording and no Read_At.
10. IF the trimmed term equals the English_Term of a Checked_Entry in one Usable_Pack and of a Checked_Negative_Entry in another Usable_Pack, THEN THE `check_term` tool SHALL return the existing `ambiguous match` error result and SHALL return no Pack_Wording and no Read_At.
11. WHEN `check_term` ignores a Term_Entry whose Checked_Flag is not true, THE `check_term` tool SHALL let that Term_Entry change neither the found result nor the ambiguous result.
12. IF the `term` is missing, is not a string, is longer than 200 Unicode code points, or is blank after trimming, THEN THE `check_term` tool SHALL return the existing input-error result that names the `term` field with the existing fixed reason, and SHALL NOT perform a lookup.
13. THE `check_term` tool SHALL return its result as one compact JSON text item, encoded and checked against its output schema by the same encoder as the existing tools, with the key order of the payload preserved.
14. IF the `check_term` handler throws any other error, THEN THE `check_term` tool SHALL return the existing fixed-template `tool failed` error result and SHALL NOT include any data value in that result.
15. WHEN the `check_term` tool is called repeatedly with the same input and unchanged data files, THE `check_term` tool SHALL return byte-identical output on every call.
16. THE `check_term` tool SHALL give a description of one to three sentences that states what the tool returns and that a missing term returns the Not_In_Checked_Data_Result, with no NEC article, section, or table number, no code-book heading, and no Index word in its name, description, or input schema.
17. THE `check_term` tool SHALL load the four data files by import and SHALL hold no copy of any term, Pack_Wording, Edition_Label, or Read_At in any file under `packages/checked-facts-mcp/`, other than Placeholder_Strings in test files.
18. THE `check_term` tool SHALL write nothing to standard output other than protocol messages, and SHALL write any failure cause to standard error.
19. THE `check_term` tool SHALL leave every data file unchanged.

### Requirement 8: Source scan, bundle check, and the existing server rules

**User Story:** As a maintainer, I want the server's checks to cover the new data files the same way they cover the existing ones, so that the new data cannot leak into a package file or an app bundle.

#### Acceptance Criteria

1. THE Checked_Facts_Server SHALL list the two Term_Pack_Data_Files and the two Audit_Data_Files, with their export names, in the same table as the six existing Source_Data_Files, so that the table holds ten files.
2. WHEN the Checked_Facts_Server starts, THE Checked_Facts_Server SHALL load all four new data files by import, relative to its own location, and SHALL NOT copy any of their content.
3. IF the Checked_Facts_Server cannot load one of the four new data files at startup, THEN THE Checked_Facts_Server SHALL write a reason that names the failing file to standard error and exit with a non-zero code before it writes any byte to standard output.
4. THE Source_Scan SHALL read all four new data files at run time and SHALL include their strings, citation-shaped tokens, and decimal value numbers in its list of values, in the same way as for the existing Source_Data_Files.
5. IF the Source_Scan cannot read or parse one of the four new data files, THEN THE Source_Scan SHALL report a failure that names the file and SHALL NOT report a pass.
6. THE Source_Scan SHALL keep every existing rule at its existing strength, including the banned-word list, the pronoun check, the number-before-step-word rule, the 12-character string floor, and the Rules_File exemption, and this spec SHALL add no exemption to the Source_Scan or to any other check.
7. THE App_Bundle_Check SHALL keep its existing Marker_Strings and its existing behavior, and SHALL also read both Audit_Data_Files at run time and report a finding that names the app and the file for every `dist/` file that holds a Read_At value of an Audit_Record.
8. WHILE an Audit_Data_File holds no Audit_Record, THE App_Bundle_Check SHALL report no finding for that file.
9. IF the App_Bundle_Check cannot read or parse an Audit_Data_File, THEN THE App_Bundle_Check SHALL report a failure that names the file and SHALL NOT report a pass.
10. THE four data files and every Core file added by this spec SHALL contain no import from `packages/checked-facts-mcp` and no reference to `@modelcontextprotocol/sdk`.
11. THE `check_term` tool, its tests, and its README entry SHALL pass the Source_Scan, including the banned-word, pronoun, and number-before-step-word rules.
12. THE Checked_Facts_Server README SHALL list `check_term` by its exact registered name together with the seven existing tools, and SHALL show the eight tool names.

### Requirement 9: Limits and protection of existing behavior

**User Story:** As the founder, I want this spec to leave the existing drills, calculators, data, and checks as they are, so that the repository stays correct.

#### Acceptance Criteria

1. THE repository SHALL gain no fourth workspace package and no new app folder from this spec.
2. THE changes of this spec SHALL leave every existing drill, calculator, data set, and test result unchanged.
3. WHEN Root_Verify runs after the changes of this spec, THE repository SHALL pass it.
4. THE `check_name` tool SHALL keep its existing behavior, and SHALL search only the three Name_Source groups it searches before this spec.
5. WHERE an existing test asserts that the server registers exactly seven tools, that its README lists seven tools, or that the Source_Data_Files number six, THE change set of this spec SHALL update that assertion to the new count of eight tools or ten files.
6. THE founder gave written approval on November 17, 2026 for Gated Tasks 1, 2, and 3 exactly as listed in this document, including item 4 of Gated Task 3 (the amendment of Requirement 17, criterion 9 of the `checked-facts-mcp` spec), and THE change set of this spec SHALL make those edits only as tasks in this spec's task list, at build time, and SHALL change nothing in the named files beyond what those items name.
7. THE four data files, the Core additions, and the `check_term` tool SHALL contain no NEC quotation, no phrase `exact page`, no banned name, no gendered pronoun, no number placed before the word for a step in any method name or copy, and no promise of an exam outcome, as `.kiro/steering/nec-rules.md` requires.
8. THE Core additions and the `check_term` tool SHALL use no runtime AI and no backend, and SHALL be pure and deterministic.
9. THE change set of this spec SHALL change no existing assertion other than the count assertions named in criterion 5 and the one exception named here, as a standing invariant that always holds, independent of any trigger and not limited to the moment a count update happens. The one exception, approved by the founder in writing, is the `check_term` case in the loop of `packages/checked-facts-mcp/test/protocol.test.ts` that calls every tool with a valid input: it reads the shipped term packs at run time, keeps the normal assertions when a checked `"found"` entry exists, and expects exactly the Not_In_Checked_Data_Result when none exists. No other existing assertion may change.

### Requirement 10: Tests

**User Story:** As a maintainer, I want tests, including property-based tests, that prove no unchecked or invented wording can come out, so that the hard rules stay enforced as the data grows.

#### Acceptance Criteria

1. THE test suites SHALL build every test Term_Pack and every test Audit_Record list from Placeholder_Strings, and SHALL hold no real wording and no example of wording in a language other than English in any test, fixture, or arbitrary.
2. THE Core test suite SHALL include a fast-check property that, FOR ALL generated Term_Packs and terms, an entry whose Checked_Flag is not true never yields a Wording_Result.
3. THE Core test suite SHALL include a fast-check property that, FOR ALL generated Term_Packs and terms, an entry whose Term_Status is `"hold"` or `"not_in_book"` never yields a Wording_Result, including when the entry is given a Pack_Wording and a true Checked_Flag.
4. THE Core test suite SHALL include a fast-check property that, FOR ALL generated Checked_Entries and every term made by inserting, deleting, or substituting one Inner_Character of the English_Term, the Lookup_Function returns the No_Wording_Result.
5. THE Core test suite SHALL include a fast-check property that, FOR ALL generated Checked_Entries and every term made by adding white space at either end of the English_Term, the Lookup_Function returns the Wording_Result for that entry.
6. THE Core test suite SHALL include a fast-check property that, FOR ALL generated Term_Packs and terms, a Wording_Result has exactly the three keys of the English term, the Pack_Wording, and the Edition_Label, and a No_Wording_Result has none of them.
7. THE Core test suite SHALL include a fast-check property that, FOR ALL generated Term_Packs with generated Language_Tags, Source_Edition years, and Edition_Labels, the Wording_Result holds the Edition_Label of the Term_Pack it came from.
8. THE Core test suite SHALL include a fast-check property that, FOR ALL generated Term_Packs, the Term_Pack_Validator leaves its input deep-equal to a copy made before the call.
9. THE Core test suite SHALL include tests that the Term_Pack_Validator rejects a Pack_Wording of 16 Words, accepts a Pack_Wording of 15 Words, rejects a `"found"` entry with no Pack_Wording, rejects a Pack_Wording on a `"not_in_book"` entry and on a `"hold"` entry, and rejects an entry that holds a field for a Read_At, and SHALL include a fast-check property for each of these rejections.
10. THE Core test suite SHALL include tests that the Term_Pack_Validator rejects a blank Language_Tag, a Source_Edition that is not a whole number from 1000 to 9999, a blank Edition_Label, an Edition_Label of 7 Words, an Edition_Label without the Source_Edition year, and an Edition_Label whose year digits sit inside a longer run of digits, and accepts an Edition_Label of 6 Words that contains the year, and SHALL include a fast-check property for each of these cases.
11. THE Core test suite SHALL include a test that `defineTermPack` returns the same object reference it receives.
12. THE Core test suite SHALL include a test that a Pack_Wording with accented letters, written as a Placeholder_String built from non-ASCII placeholder letters, is counted as the same Words as the same text with ASCII letters.
13. THE Core test suite SHALL include a test that reads the Language_Tag, the Source_Edition, and the Edition_Label of the shipped Term_Pack_Data_Files at run time and asserts that no Core file added by this spec holds any of the three as a literal.
14. THE Core test suite SHALL include tests and fast-check properties for the Audit_Validator that cover every rule of Requirement 11, including that the Audit_Validator never throws and leaves its inputs deep-equal to copies made before the call.
15. THE Checked_Facts_Server test suite SHALL include a fast-check property that, FOR ALL generated terms that are not in the four data files or in a test fixture Pack_Pair, `check_term` returns the Not_In_Checked_Data_Result with the supplied term echoed back.
16. THE Checked_Facts_Server test suite SHALL include tests, run through a real MCP client against fixture Pack_Pairs built from Placeholder_Strings, that `check_term` returns the Audit_Result for a Checked_Entry, returns the Not_In_Checked_Data_Result for an unchecked entry, for a `"hold"` entry, and for a `"not_in_book"` entry, and returns the ambiguous-match error for a term held by two Checked_Entries with different wording.
17. THE Checked_Facts_Server test suite SHALL include tests, run through a real MCP client against two fixture Pack_Pairs, that cover each of these cases: a term held by Checked_Entries with identical wording, the same Edition_Label, and the same Language_Tag returns the Audit_Result with both sources in ascending path order; the same term with wording that differs in one character returns the ambiguous-match error; the same term with a different Edition_Label returns the ambiguous-match error; the same term with a different Language_Tag returns the ambiguous-match error; a Checked_Entry in one pack against a Checked_Negative_Entry in the other returns the ambiguous-match error; an unchecked entry in one pack never changes the result for the other, and this holds unconditionally, independent of and not overridden by any other ambiguity for that term, including a conflict between a Checked_Entry with the Term_Status `"found"` and a Checked_Negative_Entry; and a Pack_Pair that is not a Usable_Pack is ignored while the other keeps serving.
18. THE Checked_Facts_Server test suite SHALL include a fast-check property that, FOR ALL generated pairs of fixture packs, `check_term` returns the Audit_Result exactly when the multi-pack agreement rule of Requirement 7 holds, and returns no Pack_Wording and no Read_At when it returns the ambiguous-match error.
19. THE Checked_Facts_Server test suite SHALL include a test that the Audit_Result holds the Edition_Label and the Read_At, and that no other tool result holds a Read_At.
20. THE Checked_Facts_Server test suite SHALL include a fast-check property that `check_term` returns an input error that names the `term` field for every missing, non-string, over-long, or blank `term`.
21. THE Checked_Facts_Server test suite SHALL include a test that the shipped, empty data files make `check_term` return the Not_In_Checked_Data_Result for a Placeholder_String term, and a test that each shipped Pack_Pair is a Usable_Pack.
22. THE Checked_Facts_Server test suite SHALL include a test that the Source_Scan and the App_Bundle_Check each pass with the four data files in place, a test that the Source_Scan reports a package file that holds a string from a fixture Term_Pack_Data_File, a test that the Source_Scan reports a package file that holds a string from a fixture Audit_Data_File, and a test that the App_Bundle_Check reports a `dist/` fixture file that holds a fixture Read_At.
23. THE Checked_Facts_Server test suite SHALL include a test that the tool-listing request returns exactly the eight registered tool names, a test that the Source_Data_Files table holds ten files, and a test that the README shows the eight tool names.
24. THE test suites SHALL include the Audit_Import_Test of Requirement 12 and the reading-level boundary test of Requirement 13.
25. EACH property-based test of this spec SHALL run at least 100 generated cases.

### Requirement 11: The audit file and the audit validator

**User Story:** As the founder, I want the read-at record kept in its own audit-only file and checked against the term pack, so that every piece of found wording has one traceable location and no location exists without wording.

#### Acceptance Criteria

1. THE Core SHALL export the Audit_Validator named `validateTermPackAudit` from the package index. It SHALL take a Term_Pack and a list of Audit_Records, and SHALL accept a value of any type for each.
2. THE Audit_Validator SHALL return either `{ ok: true }` or `{ ok: false, failures }`, in the same shape as the Term_Pack_Validator result.
3. THE Audit_Validator SHALL report every problem it finds in one call, SHALL leave its inputs unchanged, SHALL fix nothing, and SHALL NOT throw for any input.
4. THE Audit_Record type SHALL have two fields: the English_Term as text, and the Read_At as text.
5. IF a Term_Entry has the Term_Status `"found"` and no Audit_Record has an English_Term equal to the English_Term of that entry character for character, THEN THE Audit_Validator SHALL report a failure for that entry.
6. IF a Term_Entry has the Term_Status `"found"` and more than one Audit_Record has an English_Term equal to the English_Term of that entry, THEN THE Audit_Validator SHALL report a failure for each of those Audit_Records.
7. IF the Audit_Record for a `"found"` entry holds a Read_At that is not text, is empty, or is blank, THEN THE Audit_Validator SHALL report a failure for that Audit_Record.
8. IF the Audit_Record for a `"found"` entry holds a Read_At of more than 15 Words, THEN THE Audit_Validator SHALL report a failure for that Audit_Record.
9. IF an Audit_Record has an English_Term that equals the English_Term of no Term_Entry, THEN THE Audit_Validator SHALL report a failure for that Audit_Record.
10. IF an Audit_Record has an English_Term that equals the English_Term of a Term_Entry whose Term_Status is not `"found"`, THEN THE Audit_Validator SHALL report a failure for that Audit_Record.
11. IF an Audit_Record is not an object, holds an English_Term that is not text, or holds any field other than the English_Term and the Read_At, THEN THE Audit_Validator SHALL report a failure for that Audit_Record.
12. IF the list of Audit_Records is not a list, or the entries of the Term_Pack are not a list, THEN THE Audit_Validator SHALL report a failure for that list and SHALL NOT throw.
13. THE Audit_Validator SHALL apply rule 5 to every `"found"` entry whatever its Checked_Flag, so that an unchecked `"found"` entry still needs its Audit_Record.
14. THE Audit_Validator SHALL count Words by splitting on Unicode White_Space.
15. THE Audit_Validator SHALL write every failure message from a fixed template that names the field path and the rule, and SHALL NOT copy any English_Term, Read_At, or Pack_Wording into a message.
16. WHEN the Audit_Validator is called repeatedly with the same inputs, THE Audit_Validator SHALL return equal results every time.

### Requirement 12: The audit import boundary

**User Story:** As the founder, I want a permanent test that keeps every audit file away from the apps and the core, so that a read-at location can never reach a learner through a later change.

#### Acceptance Criteria

1. THE Checked_Facts_Server test suite SHALL include the Audit_Import_Test, and THE Audit_Import_Test SHALL run under Root_Verify.
2. THE Audit_Import_Test SHALL find every audit file by reading the Source_Data_Files table and by matching the file name pattern `termPack.*.audit.ts` under every workspace package and app folder, so that an audit file added later is covered.
3. THE Audit_Import_Test SHALL fail WHEN any file in the repository outside `packages/checked-facts-mcp/`, including every app source file, every app test file, every app script, every Core file, and every config file, imports an audit file by static import, re-export, dynamic import, or `require`, whether by relative path, by alias, or by a specifier whose final segment names an audit file, excluding `node_modules`, `dist`, and `.git`, and excluding the audit files themselves.
4. THE Audit_Import_Test SHALL carry no condition tied to this spec, no expiry, and no skip, so that the rule holds for every later spec.
5. THE Audit_Import_Test SHALL include a negative case that creates a fixture app file with an import of a fixture audit file and asserts that the Audit_Import_Test logic reports it.
6. THE Core SHALL contain no import of an audit file, because the Audit_Validator receives its data as arguments.

### Requirement 13: The reading-level boundary

**User Story:** As the founder, I want the English reading-level measure kept away from term-pack wording, so that a measure built for English never grades another language.

#### Acceptance Criteria

1. THE repository SHALL run the Reading_Level_Measure on no Pack_Wording and no Read_At.
2. THE Reading_Level_Measure SHALL receive no exemption, and no check in this spec SHALL gain an exemption for wording in a language other than English.
3. THE Checked_Facts_Server test suite SHALL include a test that fails WHEN any file that imports the Reading_Level_Measure also imports a Term_Pack_Data_File or an Audit_Data_File.
4. WHERE a later screen shows Pack_Wording, THE later screen spec SHALL own the language marking of that wording, and this spec SHALL add none.

## Founder Decisions

The founder decided these points in writing with the approval of November 17, 2026. They were open questions in the earlier draft. Each is settled and is built into the requirements above.

1. **No exemption to any check, and no reading-level run on pack wording.** No exemption is added to any check. The English reading-level measure and `check_reading_level` are never run on term-pack wording. The later screen spec owns language marking. See Requirement 8 criterion 6 and Requirement 13.
2. **The read-at record leaves the term pack.** Each app gets a second, audit-only data file beside its term pack, holding one record per `"found"` entry: the English term and where the wording was read. Only the Checked_Facts_Server imports the audit files. No app source file may import an audit file, ever, and a test enforces that permanently. A later spec may import a term pack into an app. A new validator checks a pack against its audit file, reports every problem, and fixes none. See Requirements 6, 11, and 12.
3. **The same English term in both packs.** When every checked `"found"` entry for the term carries wording identical character for character and the same edition label, `check_term` returns the found result and lists every data file and each read-at. When the wording differs, `check_term` returns the existing ambiguous-match error. Two entries with the same English term inside one pack stay a validator failure. See Requirement 7 criteria 4 to 9 and Requirement 5 criterion 11.
4. **Found against not-in-book or hold.** A term with a checked `"found"` entry in one pack and a checked `"not_in_book"` or `"hold"` entry in the other is a contradiction. `check_term` returns the existing ambiguous-match error and no wording. Unchecked entries are ignored. See Requirement 7 criterion 10.
5. **Source book title.** The founder supplies the exact book title in writing before the data files are created. The task that creates the data files is GATED on that. Until then no file holds a title. See Requirement 6 criterion 11 and Gated Task 4.
6. **Contract for any language and any edition (Change 1).** The Language_Tag is non-blank text. The Source_Edition is a whole-number year. Each pack carries its own founder-supplied Edition_Label of 6 Words or fewer that contains the Source_Edition year. The two packs in this spec use `"es"`, 2023, and `"2023 Spanish edition"`. The Core holds no language name, edition year, or label text. The wording field is named for what it is, the wording in the pack's language. See Requirements 1 to 5.
7. **Counts (Change 2).** With two term packs and two audit files, the Source_Data_Files number ten, and the server's tools number eight. See Requirements 7, 8, and 9.
8. **Bundle-check coverage of Read_At values (Open Question 1, closed).** The founder approved in writing on November 17, 2026 amending the `checked-facts-mcp` spec, Requirement 17, criterion 9, so that the App_Bundle_Check also searches for Read_At values, matching Requirement 8, criterion 7 of this spec. This is item 4 of Gated Task 3. The amendment to the `checked-facts-mcp` spec is made only as a task at build time, not now.

## Judgment Calls

These choices fill gaps in the settled decisions. Each takes the stricter, simpler option. The founder can reverse any of them.

1. **Lookup function name.** The description gives no name for the lookup function. The requirements call it the Lookup_Function and leave the exported name to the design. No Learner_Result field names are fixed here beyond what Requirement 3 states.
2. **Duplicate checked terms in one pack return no wording.** WHEN two Checked_Entries in one pack share one English_Term, the pack fails the Term_Pack_Validator, and the Lookup_Function still returns the No_Wording_Result if it is called on such a pack. This matches the "no guess" rule.
3. **The agreement rule also compares the Language_Tag.** The founder named wording and edition label. Two packs with identical wording and label but different Language_Tags are treated as different, because the stricter choice is the safer one.
4. **Entries and records have a closed set of fields.** The validators reject any field that is not named. This catches a Read_At put back into a term pack. A top-level field outside the named set also fails.
5. **Fifteen-word limit applies to the Read_At and the note.** This keeps a sentence from entering the repository through a side field. The description names the limit for wording only.
6. **Wording with white space at either end is a validator failure.** "Exactly as printed" is read strictly, and the validator fixes nothing.
7. **A checked `"hold"` or `"not_in_book"` entry is allowed by the validator.** The founder may mark that a check was done. Such an entry never yields wording, and a checked one takes part in the contradiction rule.
8. **Word counting uses Unicode White_Space, not the existing `splitWords` helper.** The existing helper matches ASCII letters only and would split accented text into the wrong number of Words.
9. **A Pack_Pair that is not a Usable_Pack is treated as absent by `check_term`.** This works like the existing production gate for calculator data. The check includes the audit file, so that a `"found"` entry without a Read_At can never produce a result.
10. **Field names.** The Checked_Flag is named `checked`, as in the existing names files, and not `nfpa_checked`, because the source is a published edition other than the 2026 source named in nec-rules rule 2. The Read_At field is named `readAt` in code and `Read_At` in this document. The wording field is named `wording`.
11. **The tool echoes the supplied `term` untrimmed in the not-in-data result.** This matches how `check_name` echoes `name`.
12. **Tests use injected fixture packs.** The shipped files are empty, so server tests supply fixture Pack_Pairs made of Placeholder_Strings. The existing rule that tests read expected values from the data at run time cannot apply to an empty data set.
13. **The edition label is held in each pack and in no code.** The earlier plan of one Core constant is dropped. The Core holds no label, so no result can carry a label from the wrong pack.
14. **Source_Edition range.** A whole-number year is read as an integer from 1000 to 9999, so that the year has four digits and can sit in the label as a digit run. The Language_Tag with white space at either end also fails. Both are stricter readings of the founder's text.
15. **Audit file names and shape.** The founder gave no names. The audit files take the name `termPack.es2023.audit.ts` beside each pack, and each holds a plain list of records. No new contract function is added for them. The exported names are left to the design.
16. **Audit_Import_Test reaches every folder.** The test covers the apps, the Core, and every config and script file, and not only app source files, because the founder's rule says only the server imports an audit file.
17. **App_Bundle_Check also searches for Read_At values.** The founder asked for bundle coverage of the audit files. The check reads the audit values at run time and holds no copy. The founder approved this in writing on November 17, 2026 (see Founder Decision 8).
18. **No change to `validate_data_set`.** The new validators are Core functions and are not exposed through an existing tool. The description asks for one new tool only.
19. **The source book title is founder-supplied text, and this document does not write it.** The title is in the pack's language, so the requirements hold no copy of it.
20. **Gated Task 3 carries the new counts.** The founder approved Gated Tasks 1, 2, and 3 as listed and asked for the counts to be updated. Item 3 now names ten files and eight tools. Items 1 and 2 are unchanged word for word.

## Conflicts Found

These conflicts exist between the settled rules and the existing specs or steering. None is resolved silently. Each lists what this spec does for now.

1. **Exactly seven tools.** The `checked-facts-mcp` spec, Requirement 5 criterion 1, says the server registers exactly seven tools and no others. `packages/checked-facts-mcp/test/protocol.test.ts` asserts a count of 7, and `packages/checked-facts-mcp/test/packageReadmeApps.test.ts` asserts that the README lists seven. A new tool breaks all three. Requirement 9 criterion 5 updates the two tests to eight. The old spec wording is amended by Gated Task 3, which the founder approved.
2. **Six Source_Data_Files.** The `checked-facts-mcp` spec glossary defines Source_Data_Files as exactly six files, and `packages/checked-facts-mcp/test/edgeCases.test.ts` asserts `SOURCE_FILES.length` equals 6. Requirement 8 makes the count ten and Requirement 9 criterion 5 updates the test. The old spec wording is amended by Gated Task 3.
3. **Name_Source search is closed.** The `checked-facts-mcp` spec, Requirement 10 criterion 4, says `check_name` searches only drills, calculator data sets, and names files. This spec leaves `check_name` unchanged and puts term packs in a separate tool, so there is no conflict in behavior. The English terms in a pack do not appear in `check_name` results.
4. **Contracts named in steering and in the core spec.** `.kiro/steering/structure.md` says the core holds the `defineCalcPlugin` and `defineCodeTrail` contracts only. `.kiro/steering/product.md` lists two contracts under Shared Core, item 3. The `skeleton-core` spec says the core exports three things. A third contract contradicts all three. The founder approved the edits as Gated Tasks 1, 2, and 3.
5. **Server-written text is limited to the Fixed_Vocabulary.** The `checked-facts-mcp` spec, Requirement 13 criterion 2, allows only Fixed_Vocabulary as server-written text. The Edition_Label, the source book title, the Read_At, and the data-file path are values copied from data files and not written by the server. The old spec's Fixed_Vocabulary wording is amended by Gated Task 3.
6. **Bundle check searches only the Marker_Strings.** The `checked-facts-mcp` spec, Requirement 17 criterion 9, says the App_Bundle_Check searches only the Marker_Strings. Requirement 8 criterion 7 adds a search for Read_At values from the Audit_Data_Files. The founder approved amending this wording in writing on November 17, 2026, as item 4 of Gated Task 3. The amendment is made only as a task at build time.
7. **Source_Scan 12-character floor on founder text.** The scan treats every string of 12 or more characters in a Source_Data_File as a value to find in package files. The founder's wording and Read_At text will enter that list, so any package file that holds the same text will fail the scan. The founder decided that no exemption is added, so this spec keeps that behavior.
8. **nec-rules rule 2 and the verification source.** Rule 2 says each citation and table value is unverified until the founder confirms it against the NFPA 2026 source, and it asks for a `nfpa_checked` flag. Term pack entries are confirmed against another published edition, and use a `checked` flag. See Judgment Call 10.
9. **Page language.** Both app specs set the page language to English and render one level-one heading per screen. A later screen that shows wording in another language will need language marking on that text. The founder assigned language marking to the later screen spec (Requirement 13 criterion 4).
10. **Reading-level rule is English-only.** The syllable counter in `readingLevel.ts` keeps ASCII letters only. The founder decided the measure is never run on pack wording, and Requirement 13 enforces that with a test.
11. **Server test reads other packages.** The Audit_Import_Test lives in `packages/checked-facts-mcp` and reads files in the apps and the Core. `.kiro/steering/structure.md` allows the server to import app data and logic, and the test only reads text files, so no steering text conflicts. It is listed so that the design keeps the test read-only.

## Open Questions

No open questions remain.

Closed: Question 1 (old bundle-check wording). The founder approved the amendment in writing on November 17, 2026. It is recorded as Founder Decision 8 and as item 4 of Gated Task 3.

## Gated Tasks

The founder approved Gated Tasks 1, 2, and 3 in writing on November 17, 2026, exactly as listed here. Do them only as tasks in this spec's task list, at build time, and change nothing beyond what the three items name. Gated Task 4 still waits for the founder's written book title.

1. **GATED: edit `.kiro/steering/structure.md`.** Name the `defineTermPack` contract beside `defineCalcPlugin` and `defineCodeTrail` in the Rules section, and state that term pack data files live in the app folders. (Approved November 17, 2026.)
2. **GATED: edit `.kiro/steering/product.md`.** Name the third contract under Shared Core, item 3 ("Exported extension contracts"), and state that the term pack shows Spanish wording from the 2023 Spanish edition beside the English term. (Approved November 17, 2026.)
3. **GATED: amend the existing specs that conflict.** Make these amendments, and no others, to match this spec. (Approved November 17, 2026.)
   1. Update the `checked-facts-mcp` spec seven-tool list to eight tools.
   2. Update the `checked-facts-mcp` spec six-file definition to ten files.
   3. Update the `checked-facts-mcp` spec Fixed_Vocabulary wording, and update the `skeleton-core` spec list of exported contracts.
   4. Amend the `checked-facts-mcp` spec, Requirement 17, criterion 9, so that the App_Bundle_Check also searches for Read_At values, matching Requirement 8, criterion 7 of this spec. (Approved by the founder in writing, November 17, 2026. The amendment is made only as a task at build time.)
4. **GATED: create the four data files.** Create the two Term_Pack_Data_Files and the two Audit_Data_Files only after the founder supplies the exact source book title in writing. Until then no file in the repository holds a title. (Waiting on the founder.)
