# Requirements Document

## Introduction

The term-pack feature adds a third building block to the kit, beside `defineCalcPlugin` and `defineCodeTrail`. A term pack lets an app show a code term in English with the Spanish wording from NFPA's own Spanish edition beside it.

Texas offers the journeyman exam in Spanish. The exam is written to the 2026 edition. NFPA has no Spanish 2026 edition, and the newest Spanish edition is 2023. A Spanish-speaking candidate therefore works across two languages. The term pack is the bridge, and it must never show a Spanish word that did not come from the book.

This spec covers four things: the `defineTermPack` contract with its lookup function and validator in `packages/skeleton-core`, two empty data files (one in each app folder), and one new tool, `check_term`, in `packages/checked-facts-mcp`. It does not cover any screen, any voice feature, or any change to how the two apps look. Those are later specs.

Every Spanish word in the repository comes from the founder, who had it read from NFPA 70, 2023 edition in Spanish. This document and every file produced from it contain no Spanish wording. Where an example is needed, a clearly fake placeholder string is used.

## Glossary

- **Core**: The package `packages/skeleton-core`. It holds contracts and logic and holds no app data.
- **Checked_Facts_Server**: The local, offline MCP server in `packages/checked-facts-mcp`. It is a developer tool, not an app.
- **Term_Pack**: An object that holds the language, the source book title, the source edition, and a list of Term_Entries. It is created through `defineTermPack`.
- **Term_Entry**: One record in a Term_Pack. Its fields are defined in Requirement 2.
- **Term_Status**: One of the three strings `"found"`, `"not_in_book"`, or `"hold"`.
- **English_Term**: The English wording of a code term, written exactly as an app uses it.
- **Spanish_Wording**: Text the founder had read from the 2023 Spanish edition, stored exactly as printed. It is a term, a heading, or a number, and never a sentence.
- **Read_At**: The record of where the Spanish_Wording was read in the 2023 Spanish edition. It is for checking only.
- **Checked_Flag**: The boolean field `checked` of a Term_Entry. It starts false. Only the founder sets it to true.
- **Checked_Entry**: A Term_Entry whose Term_Status is `"found"` and whose Checked_Flag is true.
- **Edition_Label**: The fixed text `"2023 Spanish edition"`, built from the Term_Pack language `"es"` and source edition 2023.
- **Lookup_Function**: The Core function that takes a Term_Pack and an English term and returns a Learner_Result.
- **Learner_Result**: The result of the Lookup_Function. It is either a Wording_Result or a No_Wording_Result.
- **Wording_Result**: A Learner_Result that holds the English term, the Spanish_Wording, and the Edition_Label, and no other field.
- **No_Wording_Result**: The plain Learner_Result that means "no checked wording". It holds no Spanish_Wording and no Read_At.
- **Term_Pack_Validator**: The Core function `validateTermPack`.
- **Term_Pack_Data_Files**: The two files `midnight-code-hunt/src/data/termPack.es2023.ts` and `dead-circuit-check/src/data/termPack.es2023.ts`.
- **Source_Data_Files**: The data files the Checked_Facts_Server loads by import. Before this spec there are six. After this spec the two Term_Pack_Data_Files are also Source_Data_Files.
- **Not_In_Checked_Data_Result**: The one fixed result the Checked_Facts_Server already uses. It carries `status` equal to `"not_in_checked_data"`, the supplied input echoed back, and no other field.
- **Audit_Result**: The `found` result of `check_term`. It is the only result in the repository that may carry a Read_At.
- **Source_Scan**: The existing Checked_Facts_Server check that reads every package file and reports text that duplicates Source_Data_File content, plus its banned-word, pronoun, and number-before-step-word rules.
- **App_Bundle_Check**: The existing Checked_Facts_Server check that builds each app, if needed, and searches the `dist/` files for the server marker strings.
- **Placeholder_String**: A made-up string that is clearly not a Spanish code term, for example `"placeholder term alpha"`. Tests and examples use Placeholder_Strings only.
- **Inner_Character**: A character of an English term that remains after white space is trimmed from both ends.
- **Word**: A maximal run of characters that contains no Unicode White_Space character.
- **Root_Verify**: The command `npm run verify` run at the repository root.

## Requirements

### Requirement 1: The defineTermPack contract

**User Story:** As a developer, I want a third extension contract in the core, so that I can add a term pack without changing the core.

#### Acceptance Criteria

1. THE Core SHALL export a function named `defineTermPack` from the package index, in the same way the Core exports `defineCalcPlugin` and `defineCodeTrail`.
2. WHEN `defineTermPack` receives a Term_Pack definition, THE Core SHALL return the same object reference, with no property added, removed, or changed.
3. THE Core SHALL export the types of a Term_Pack, a Term_Entry, and a Term_Status from the package index.
4. THE Term_Pack type SHALL have these fields: the language, with the single allowed value `"es"`; the source book title, as text; the source edition, with the single allowed value 2023; and a list of Term_Entries.
5. THE Core SHALL hold no Term_Pack data, so that the data files live in the app folders only.
6. THE Core SHALL export no function that sets a Checked_Flag to true.
7. THE Core SHALL keep every reference to `fast-check` out of the main entry graph of its built output, as the existing boundary check requires.

### Requirement 2: The Term_Entry fields

**User Story:** As the founder, I want each entry to record its status, its wording, where the wording was read, and whether I checked it, so that I can audit every Spanish word before it is used.

#### Acceptance Criteria

1. THE Term_Entry type SHALL have these fields: the English_Term as text; a Term_Status; the Spanish_Wording as text; the Read_At as text; the Checked_Flag as a boolean; and a short English note as text.
2. THE Term_Entry type SHALL mark the Spanish_Wording, the Read_At, and the note as optional fields, and SHALL mark the English_Term, the Term_Status, and the Checked_Flag as required fields.
3. WHERE a Term_Entry has the Term_Status `"found"`, THE Term_Entry SHALL hold a Spanish_Wording and a Read_At.
4. WHERE a Term_Entry has the Term_Status `"not_in_book"` or `"hold"`, THE Term_Entry SHALL hold no Spanish_Wording and no Read_At.
5. THE Spanish_Wording of a Term_Entry SHALL be stored exactly as printed in the 2023 Spanish edition, with no change to letters, accents, case, or punctuation.
6. THE note of a Term_Entry SHALL be English text of 15 Words or fewer.
7. THE Core SHALL accept a Term_Entry only as data supplied by the founder, and no Core file, Checked_Facts_Server file, test file, or spec document SHALL hold any Spanish_Wording written by anyone else.

### Requirement 3: The lookup function

**User Story:** As an app developer, I want one function that turns an English term into checked Spanish wording with its edition label, so that a screen can never show unchecked wording.

#### Acceptance Criteria

1. THE Core SHALL export the Lookup_Function from the package index. It SHALL take a Term_Pack and an English term and SHALL return a Learner_Result.
2. WHEN the supplied English term, after white space is trimmed from both ends, is equal character for character to the English_Term of exactly one Checked_Entry, THE Lookup_Function SHALL return a Wording_Result.
3. THE Wording_Result SHALL hold the English_Term as stored, the Spanish_Wording exactly as stored, and the Edition_Label, and SHALL hold no other field.
4. WHEN the supplied English term matches no Checked_Entry, THE Lookup_Function SHALL return the No_Wording_Result.
5. WHEN a Term_Entry has a Term_Status other than `"found"`, THE Lookup_Function SHALL return the No_Wording_Result for that entry, whatever its Checked_Flag.
6. WHEN a Term_Entry has a Checked_Flag that is not true, THE Lookup_Function SHALL return the No_Wording_Result for that entry, whatever its Term_Status.
7. WHEN more than one Checked_Entry has an English_Term equal to the trimmed supplied term, THE Lookup_Function SHALL return the No_Wording_Result.
8. THE Lookup_Function SHALL trim only Unicode White_Space at both ends of the supplied term, in the same way as `check_name`, and SHALL apply no case folding, no accent folding, no partial match, no nearest match, and no default.
9. THE Lookup_Function SHALL leave white space inside the supplied term unchanged before it compares.
10. IF the supplied English term is not text, THEN THE Lookup_Function SHALL return the No_Wording_Result and SHALL NOT throw.
11. THE Lookup_Function SHALL return no Read_At in any Learner_Result.
12. WHEN the Lookup_Function is called repeatedly with the same Term_Pack and the same term, THE Lookup_Function SHALL return equal results every time, with no dependence on time, random values, or call count.
13. THE Lookup_Function SHALL leave the supplied Term_Pack unchanged.

### Requirement 4: The edition label and the read-at boundary

**User Story:** As the founder, I want every result that holds Spanish wording to name its edition, and I want the read-at location kept away from learners, so that a learner is never sent to the wrong place in a changed code book.

#### Acceptance Criteria

1. THE Edition_Label SHALL be the text `"2023 Spanish edition"`, so that a screen can always display it.
2. EVERY result that holds Spanish_Wording, whether a Wording_Result or an Audit_Result, SHALL also hold the Edition_Label.
3. THE Wording_Result SHALL contain no field whose name is Read_At and no value equal to the Read_At of the matched Term_Entry.
4. THE Core SHALL export no function and no type, other than the Term_Entry type itself, that returns or exposes a Read_At.
5. THE Checked_Facts_Server SHALL be the only code that returns a Read_At, and SHALL return it only in an Audit_Result.
6. THE Edition_Label SHALL state that the wording is from the 2023 Spanish edition and SHALL NOT state or imply that the wording is from the 2026 edition.

### Requirement 5: The validator

**User Story:** As the founder, I want a validator that reports every problem in a term pack and fixes none, so that I can see all faults at once and stay in control of the data.

#### Acceptance Criteria

1. THE Core SHALL export the Term_Pack_Validator named `validateTermPack` from the package index.
2. THE Term_Pack_Validator SHALL accept a value of any type and SHALL return either `{ ok: true }` or `{ ok: false, failures }`, where each failure holds a `field` path and a `message`, in the same shape as the existing `validateCodeTrail` result.
3. THE Term_Pack_Validator SHALL report every problem it finds in one call and SHALL NOT stop at the first problem.
4. THE Term_Pack_Validator SHALL leave its input unchanged and SHALL NOT repair, trim, default, or drop any value.
5. THE Term_Pack_Validator SHALL NOT throw for any input.
6. IF a Spanish_Wording has more than 15 Words, THEN THE Term_Pack_Validator SHALL report a failure for that entry.
7. IF a Term_Entry has the Term_Status `"found"` and holds no Read_At, or a Read_At that is blank, THEN THE Term_Pack_Validator SHALL report a failure for that entry.
8. IF a Term_Entry has the Term_Status `"found"` and holds no Spanish_Wording, or a Spanish_Wording that is blank, THEN THE Term_Pack_Validator SHALL report a failure for that entry.
9. IF a Term_Entry has the Term_Status `"not_in_book"` or `"hold"` and holds a Spanish_Wording, THEN THE Term_Pack_Validator SHALL report a failure for that entry, including when the Spanish_Wording is an empty string.
10. IF a Term_Entry has the Term_Status `"not_in_book"` or `"hold"` and holds a Read_At, THEN THE Term_Pack_Validator SHALL report a failure for that entry.
11. IF a Term_Entry has a Term_Status that is not one of the three allowed values, THEN THE Term_Pack_Validator SHALL report a failure for that entry.
12. IF a Term_Entry has an English_Term that is not text, is empty, is blank, or has white space at either end, THEN THE Term_Pack_Validator SHALL report a failure for that entry.
13. IF two Term_Entries have equal English_Terms, THEN THE Term_Pack_Validator SHALL report a failure for each of the two entries.
14. IF a Term_Entry has a Checked_Flag that is not a boolean, THEN THE Term_Pack_Validator SHALL report a failure for that entry.
15. IF a Term_Entry has a note that is not text or has more than 15 Words, THEN THE Term_Pack_Validator SHALL report a failure for that entry.
16. IF a Read_At has more than 15 Words, THEN THE Term_Pack_Validator SHALL report a failure for that entry.
17. IF a Spanish_Wording has white space at either end, THEN THE Term_Pack_Validator SHALL report a failure for that entry, because the wording must be stored exactly as printed.
18. IF the Term_Pack language is not `"es"`, the source edition is not 2023, the source book title is not text or is blank, or the entries are not a list, THEN THE Term_Pack_Validator SHALL report a failure for that field.
19. THE Term_Pack_Validator SHALL count Words by splitting on Unicode White_Space and SHALL NOT use an ASCII-only word pattern.
20. THE Term_Pack_Validator SHALL write every failure message from a fixed template that names the field path and the rule, and SHALL NOT copy any Spanish_Wording, Read_At, or English_Term into a message.
21. WHEN the Term_Pack_Validator is called repeatedly with the same input, THE Term_Pack_Validator SHALL return equal results every time.

### Requirement 6: The two data files

**User Story:** As the founder, I want one empty term pack in each app folder, so that I can add the wording I had read from the book in a later step.

#### Acceptance Criteria

1. THE repository SHALL hold the Term_Pack_Data_Files at `midnight-code-hunt/src/data/termPack.es2023.ts` and `dead-circuit-check/src/data/termPack.es2023.ts`.
2. EACH Term_Pack_Data_File SHALL export one Term_Pack created through `defineTermPack`, with the language `"es"`, the source edition 2023, the source book title exactly as the founder supplies it in writing, and an empty list of entries.
3. EACH Term_Pack_Data_File SHALL ship with an empty list of entries in this spec, and the founder SHALL supply the entries in a later step.
4. EACH Term_Pack_Data_File SHALL start with a comment that states the founder adds the entries, that every entry stays unchecked until the founder checks it, and that no wording is invented in the file.
5. THE two Term_Pack_Data_Files SHALL live inside their app folders, and THE Core SHALL hold no copy of either file.
6. THE Term_Pack_Data_Files SHALL pass the Term_Pack_Validator.
7. WHILE this spec is the latest, THE source code of `midnight-code-hunt` and `dead-circuit-check`, other than test files, SHALL NOT import either Term_Pack_Data_File, so that the Read_At fields cannot reach an app bundle.
8. THE Term_Pack_Data_Files SHALL import only from the Core package index.

### Requirement 7: The check_term tool

**User Story:** As the founder, I want one server tool that checks an English term against the term packs and returns the audit record, so that I can confirm what the apps may show before any screen uses it.

#### Acceptance Criteria

1. THE Checked_Facts_Server SHALL register a tool named `check_term`, in addition to its seven existing tools.
2. THE `check_term` tool SHALL take one input field named `term`, a string of at most 200 Unicode code points that is not blank, under the same input checks as the `name` field of `check_name`.
3. WHEN the supplied term, after Unicode White_Space is trimmed from both ends, equals the English_Term of exactly one Checked_Entry across the two Term_Pack_Data_Files, THE `check_term` tool SHALL return an Audit_Result with `status` equal to `"found"`.
4. THE Audit_Result SHALL hold the English_Term, the Spanish_Wording, the Edition_Label, the source book title, the Read_At, and the repository path of the Term_Pack_Data_File the entry came from, and SHALL hold no other field.
5. IF the trimmed term matches no Checked_Entry, THEN THE `check_term` tool SHALL return the Not_In_Checked_Data_Result with the input echoed back as the supplied `term`, and SHALL return no stored field.
6. IF the term exists only in a Term_Entry whose Term_Status is `"not_in_book"` or `"hold"`, or whose Checked_Flag is not true, THEN THE `check_term` tool SHALL return the same Not_In_Checked_Data_Result as for an absent term, identical in every field except fields that echo the supplied term.
7. IF the trimmed term equals the English_Term of Checked_Entries in more than one place, whether in one Term_Pack_Data_File or across both, THEN THE `check_term` tool SHALL return the existing `ambiguous match` error result and SHALL return no Spanish_Wording and no Read_At.
8. IF the `term` is missing, is not a string, is longer than 200 Unicode code points, or is blank after trimming, THEN THE `check_term` tool SHALL return the existing input-error result that names the `term` field with the existing fixed reason, and SHALL NOT perform a lookup.
9. IF a Term_Pack in a Source_Data_File fails the Term_Pack_Validator, THEN THE `check_term` tool SHALL return the Not_In_Checked_Data_Result for every term of that Term_Pack and SHALL keep serving the other Term_Pack.
10. THE `check_term` tool SHALL return its result as one compact JSON text item, encoded and checked against its output schema by the same encoder as the existing tools, with the key order of the payload preserved.
11. IF the `check_term` handler throws any other error, THEN THE `check_term` tool SHALL return the existing fixed-template `tool failed` error result and SHALL NOT include any data value in that result.
12. WHEN the `check_term` tool is called repeatedly with the same input and unchanged Term_Pack_Data_Files, THE `check_term` tool SHALL return byte-identical output on every call.
13. THE `check_term` tool SHALL give a description of one to three sentences that states what the tool returns and that a missing term returns the Not_In_Checked_Data_Result, with no NEC article, section, or table number, no code-book heading, and no Index word in its name, description, or input schema.
14. THE `check_term` tool SHALL load the Term_Pack_Data_Files by import and SHALL hold no copy of any term, Spanish_Wording, or Read_At in any file under `packages/checked-facts-mcp/`, other than Placeholder_Strings in test files.
15. THE `check_term` tool SHALL write nothing to standard output other than protocol messages, and SHALL write any failure cause to standard error.
16. THE `check_term` tool SHALL leave every Term_Pack_Data_File unchanged.

### Requirement 8: Source scan, bundle check, and the existing server rules

**User Story:** As a maintainer, I want the server's checks to cover the new data files the same way they cover the existing ones, so that the new data cannot leak into a package file or an app bundle.

#### Acceptance Criteria

1. THE Checked_Facts_Server SHALL list both Term_Pack_Data_Files, with their export names, in the same table as the six existing Source_Data_Files, so that the table holds eight files.
2. WHEN the Checked_Facts_Server starts, THE Checked_Facts_Server SHALL load both Term_Pack_Data_Files by import, relative to its own location, and SHALL NOT copy any of their content.
3. IF the Checked_Facts_Server cannot load a Term_Pack_Data_File at startup, THEN THE Checked_Facts_Server SHALL write a reason that names the failing file to standard error and exit with a non-zero code before it writes any byte to standard output.
4. THE Source_Scan SHALL read both Term_Pack_Data_Files at run time and SHALL include their strings, citation-shaped tokens, and decimal value numbers in its list of values, in the same way as for the existing Source_Data_Files.
5. IF the Source_Scan cannot read or parse a Term_Pack_Data_File, THEN THE Source_Scan SHALL report a failure that names the file and SHALL NOT report a pass.
6. THE Source_Scan SHALL keep every existing rule at its existing strength, including the banned-word list, the pronoun check, the number-before-step-word rule, the 12-character string floor, and the Rules_File exemption, and this spec SHALL add no exemption for Spanish wording.
7. THE App_Bundle_Check SHALL keep its existing Marker_Strings and its existing behavior, and SHALL report no finding for either app while both apps still hold no import of a Term_Pack_Data_File.
8. THE Term_Pack_Data_Files and every Core file added by this spec SHALL contain no import from `packages/checked-facts-mcp` and no reference to `@modelcontextprotocol/sdk`.
9. THE `check_term` tool, its tests, and its README entry SHALL pass the Source_Scan, including the banned-word, pronoun, and number-before-step-word rules.
10. THE Checked_Facts_Server README SHALL list `check_term` by its exact registered name together with the seven existing tools, and SHALL show the eight tool names.

### Requirement 9: Limits and protection of existing behavior

**User Story:** As the founder, I want this spec to leave the existing drills, calculators, data, and checks as they are, so that the repository stays correct.

#### Acceptance Criteria

1. THE repository SHALL gain no fourth workspace package and no new app folder from this spec.
2. THE changes of this spec SHALL leave every existing drill, calculator, data set, and test result unchanged.
3. WHEN Root_Verify runs after the changes of this spec, THE repository SHALL pass it.
4. THE `check_name` tool SHALL keep its existing behavior, and SHALL search only the three Name_Source groups it searches before this spec.
5. WHERE an existing test asserts that the server registers exactly seven tools, that its README lists seven tools, or that the Source_Data_Files number six, THE change set of this spec SHALL update that assertion to the new count of eight tools or eight files, and SHALL change no other assertion.
6. THE change set of this spec SHALL make no edit to `.kiro/steering/structure.md` and none to `.kiro/steering/product.md` until the founder gives written approval, as the gated tasks at the end of this document state.
7. THE Term_Pack_Data_Files, the Core additions, and the `check_term` tool SHALL contain no NEC quotation, no phrase `exact page`, no banned name, no gendered pronoun, no number placed before the word for a step in any method name or copy, and no promise of an exam outcome, as `.kiro/steering/nec-rules.md` requires.
8. THE Core additions and the `check_term` tool SHALL use no runtime AI and no backend, and SHALL be pure and deterministic.

### Requirement 10: Tests

**User Story:** As a maintainer, I want tests, including property-based tests, that prove no unchecked or invented Spanish wording can come out, so that the hard rules stay enforced as the data grows.

#### Acceptance Criteria

1. THE test suites SHALL build every test Term_Pack from Placeholder_Strings and SHALL hold no Spanish_Wording and no example of Spanish wording in any test, fixture, or arbitrary.
2. THE Core test suite SHALL include a fast-check property that, FOR ALL generated Term_Packs and terms, an entry whose Checked_Flag is not true never yields a Wording_Result.
3. THE Core test suite SHALL include a fast-check property that, FOR ALL generated Term_Packs and terms, an entry whose Term_Status is `"hold"` or `"not_in_book"` never yields a Wording_Result, including when the entry is given a Spanish_Wording and a true Checked_Flag.
4. THE Core test suite SHALL include a fast-check property that, FOR ALL generated Checked_Entries and every term made by inserting, deleting, or substituting one Inner_Character of the English_Term, the Lookup_Function returns the No_Wording_Result.
5. THE Core test suite SHALL include a fast-check property that, FOR ALL generated Checked_Entries and every term made by adding white space at either end of the English_Term, the Lookup_Function returns the Wording_Result for that entry.
6. THE Core test suite SHALL include a fast-check property that, FOR ALL generated Term_Packs and terms, the serialized Learner_Result contains neither the field name of the Read_At nor the Read_At value, where the generated Read_At differs from every other stored value.
7. THE Core test suite SHALL include a fast-check property that, FOR ALL generated Checked_Entries, the Wording_Result holds the Edition_Label.
8. THE Core test suite SHALL include a fast-check property that, FOR ALL generated Term_Packs, the Term_Pack_Validator leaves its input deep-equal to a copy made before the call.
9. THE Core test suite SHALL include tests that the Term_Pack_Validator rejects a Spanish_Wording of 16 Words, accepts a Spanish_Wording of 15 Words, rejects a `"found"` entry with no Read_At, and rejects a Spanish_Wording on a `"not_in_book"` entry and on a `"hold"` entry, and SHALL include a fast-check property for each of these rejections.
10. THE Core test suite SHALL include a test that `defineTermPack` returns the same object reference it receives.
11. THE Core test suite SHALL include a test that a Spanish_Wording with accented letters, written as a Placeholder_String built from non-ASCII placeholder letters, is counted as the same Words as the same text with ASCII letters.
12. THE Checked_Facts_Server test suite SHALL include a fast-check property that, FOR ALL generated terms that are not in the Term_Pack_Data_Files or in a test fixture Term_Pack, `check_term` returns the Not_In_Checked_Data_Result with the supplied term echoed back.
13. THE Checked_Facts_Server test suite SHALL include tests, run through a real MCP client against fixture Term_Packs built from Placeholder_Strings, that `check_term` returns the Audit_Result for a Checked_Entry, returns the Not_In_Checked_Data_Result for an unchecked entry, for a `"hold"` entry, and for a `"not_in_book"` entry, and returns the ambiguous-match error for a term held by two Checked_Entries.
14. THE Checked_Facts_Server test suite SHALL include a test that the Audit_Result holds the Edition_Label and the Read_At, and that no other tool result holds a Read_At.
15. THE Checked_Facts_Server test suite SHALL include a fast-check property that `check_term` returns an input error that names the `term` field for every missing, non-string, over-long, or blank `term`.
16. THE Checked_Facts_Server test suite SHALL include a test that the shipped, empty Term_Pack_Data_Files make `check_term` return the Not_In_Checked_Data_Result for a Placeholder_String term.
17. THE Checked_Facts_Server test suite SHALL include a test that the Source_Scan and the App_Bundle_Check each pass with the two Term_Pack_Data_Files in place, and a test that the Source_Scan reports a package file that holds a string from a fixture Term_Pack_Data_File.
18. THE Checked_Facts_Server test suite SHALL include a test that the tool-listing request returns exactly the eight registered tool names.
19. EACH property-based test of this spec SHALL run at least 100 generated cases.

## Judgment Calls

These choices fill gaps in the settled decisions. Each takes the stricter, simpler option. The founder can reverse any of them.

1. **Lookup function name.** The description gives no name for the lookup function. The requirements call it the Lookup_Function and leave the exported name to the design. No Learner_Result field names are fixed here beyond what Requirement 3 states.
2. **Duplicate checked terms return no wording.** WHEN two Checked_Entries share one English_Term, the Lookup_Function returns the No_Wording_Result and `check_term` returns the existing ambiguous-match error. This matches the "no guess" rule and the existing `check_name` ambiguity rule.
3. **Overlap between the two app files fails closed.** A term with a Checked_Entry in both Term_Pack_Data_Files is ambiguous for `check_term`, even when the wording is equal, because the Audit_Result names only one data file. See Open Question 3.
4. **Read_At is forbidden on non-"found" entries.** The description makes it required for `"found"` and is silent otherwise. The validator rejects it elsewhere, so that no location is stored without wording.
5. **Fifteen-word limit also applies to the Read_At and the note.** This keeps a sentence from entering the repository through a side field. The description names the limit for Spanish wording only.
6. **Spanish wording with white space at either end is a validator failure.** "Exactly as printed" is read strictly, and the validator fixes nothing.
7. **A checked `"hold"` or `"not_in_book"` entry is allowed by the validator.** The founder may mark that a check was done. Such an entry still never yields wording.
8. **Word counting uses Unicode White_Space, not the existing `splitWords` helper.** The existing helper matches ASCII letters only and would split accented text into the wrong number of Words.
9. **A Term_Pack that fails the validator is treated as absent by `check_term`.** This works like the existing production gate for calculator data. It is the stricter choice.
10. **Field names.** The Checked_Flag is named `checked`, as in the existing names files, and not `nfpa_checked`, because the source is the 2023 Spanish edition and not the 2026 source named in nec-rules rule 2. The Read_At field is named `readAt` in code and `Read_At` in this document.
11. **The tool echoes the supplied `term` untrimmed in the not-in-data result.** This matches how `check_name` echoes `name`.
12. **Tests use injected fixture packs.** The shipped files are empty, so server tests supply fixture Term_Packs made of Placeholder_Strings. The existing rule that tests read expected values from the data at run time cannot apply to an empty data set.
13. **The edition label is built in the Core, not typed in each app.** One constant keeps the label identical in the Core result and the server result.
14. **No change to `validate_data_set`.** The new validator is a Core function and is not exposed through an existing tool. The description asks for one new tool only.
15. **The source book title is founder-supplied text, and this document does not write it.** The title is Spanish wording, so the requirements hold no copy of it. The design and tasks must take the title from the founder's written text. See Open Question 5.

## Conflicts Found

These conflicts exist between the settled rules and the existing specs or steering. None is resolved silently. Each lists what this spec does for now.

1. **Exactly seven tools.** The `checked-facts-mcp` spec, Requirement 5 criterion 1, says the server registers exactly seven tools and no others. `packages/checked-facts-mcp/test/protocol.test.ts` asserts a count of 7, and `packages/checked-facts-mcp/test/packageReadmeApps.test.ts` asserts that the README lists seven. A new tool breaks all three. Requirement 9 criterion 5 updates the two tests. The wording in the old spec needs the founder's approval to change (see Gated Tasks).
2. **Six Source_Data_Files.** The `checked-facts-mcp` spec glossary defines Source_Data_Files as exactly six files, and `packages/checked-facts-mcp/test/edgeCases.test.ts` asserts `SOURCE_FILES.length` equals 6. Requirement 8 makes the count eight and Requirement 9 criterion 5 updates the test.
3. **Name_Source search is closed.** The `checked-facts-mcp` spec, Requirement 10 criterion 4, says `check_name` searches only drills, calculator data sets, and names files. This spec leaves `check_name` unchanged and puts term packs in a separate tool, so there is no conflict in behavior. The English terms in a pack do not appear in `check_name` results.
4. **Contracts named in steering and in the core spec.** `.kiro/steering/structure.md` says the core holds the `defineCalcPlugin` and `defineCodeTrail` contracts only. `.kiro/steering/product.md` lists two contracts under Shared Core, item 3. The `skeleton-core` spec says the core exports three things. A third contract contradicts all three. Steering edits are gated.
5. **Server-written text is limited to the Fixed_Vocabulary.** The `checked-facts-mcp` spec, Requirement 13 criterion 2, allows only Fixed_Vocabulary as server-written text. The Edition_Label and the data-file path are server-produced strings. This spec treats both as new Fixed_Vocabulary. The old spec's list needs the same founder approval.
6. **Read_At inside an app folder.** The description puts the Read_At in a data file in each app folder, and says nothing meant for a learner may carry it. Vite bundles any imported module whole, and tree shaking does not remove fields of an object. A later screen that imports a Term_Pack_Data_File would put every Read_At into the app bundle. The App_Bundle_Check searches only the two marker strings, and the `checked-facts-mcp` spec, Requirement 17 criterion 9, says it searches only the Marker_Strings. Requirement 6 criterion 7 blocks the import for this spec only. See Open Question 2.
7. **nec-rules rule 2 and the verification source.** Rule 2 says each citation and table value is unverified until the founder confirms it against the NFPA 2026 source, and it asks for a `nfpa_checked` flag. Term pack entries are confirmed against the 2023 Spanish edition, and use a `checked` flag. See Judgment Call 10.
8. **Page language.** Both app specs set the page language to English and render one level-one heading per screen. A later screen that shows Spanish wording will need language marking on that text. This is outside this spec and is listed here so the later spec picks it up.
9. **Reading-level rule is English-only.** The syllable counter in `readingLevel.ts` keeps ASCII letters only. See Open Question 1.

## Open Questions

1. **Word scan and reading-level check on Spanish wording.** The Source_Scan reads banned words, pronouns, and the number-before-step-word rule from the package files under `packages/checked-facts-mcp/` only, and does not read the Term_Pack_Data_Files as text, so the scan does not flag the two data files today. Three effects still need the founder's decision, and this spec weakens neither check:
   a. The scan treats every string of 12 or more characters in a Source_Data_File as a value to find in package files. The founder's Spanish wording and Read_At text will enter that list. Any package file, including a test file or the README, that holds the same text will fail the scan.
   b. The pronoun and banned-word patterns match short whole words and letter runs without regard to language. If the scan or a later spec is ever run over the data files, Spanish wording could produce hits that do not mean what the rule intends.
   c. The reading-level measure (`check_reading_level` and the app content tests) counts only ASCII letters in syllables and is built for English. It would give a wrong grade for Spanish text. No current check feeds it the data files, but a later screen spec may.
   Question: if a later change makes any of these checks flag the founder's Spanish wording, does the founder want an exemption, and by what mechanism? This spec adds none.
2. **Read_At in the app bundle.** Should the Read_At live in a separate audit-only data file, outside any module an app imports, so that a later screen can import the wording without the location? The description fixes one file per app, so this spec keeps one file, and blocks app imports in Requirement 6 criterion 7. Until the founder answers, the later screen spec must either not import the file or add a bundle check for Read_At values.
3. **Same term in both app files.** Does the founder expect the same English term to appear in both Term_Pack_Data_Files? Under Judgment Call 3 such a term returns the ambiguous-match error from `check_term` even when both entries hold equal wording. The alternative is to return the Audit_Result when the wording is equal and name both files.
4. **Checked "not_in_book" in one file against checked "found" in the other.** Should `check_term` treat that contradiction as ambiguous? This spec ignores `"not_in_book"` and `"hold"` entries during matching and does not detect the contradiction.
5. **Source book title.** The book title is Spanish wording, and this document does not repeat it. Requirement 6 criterion 2 says each data file stores the title exactly as the founder supplies it in writing, with the edition stored separately. Before the data files are created, the founder must confirm the exact title text as printed on the book, so that no one retypes it from memory.

## Gated Tasks

The following tasks need the founder's written approval before anyone does them. This spec makes no such edit on its own.

1. **GATED: edit `.kiro/steering/structure.md`.** Name the `defineTermPack` contract beside `defineCalcPlugin` and `defineCodeTrail` in the Rules section, and state that term pack data files live in the app folders.
2. **GATED: edit `.kiro/steering/product.md`.** Name the third contract under Shared Core, item 3 ("Exported extension contracts"), and state that the term pack shows Spanish wording from the 2023 Spanish edition beside the English term.
3. **GATED: amend the existing specs that conflict.** Update the wording of the `checked-facts-mcp` spec (the seven-tool list, the six-file definition, and the Fixed_Vocabulary) and the `skeleton-core` spec (the list of exported contracts) to match this spec.
