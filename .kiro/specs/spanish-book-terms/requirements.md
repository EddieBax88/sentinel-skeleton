# Requirements Document

## Introduction

Spanish Book Terms is a display-only feature of App 1, Midnight Code Hunt (`midnight-code-hunt/`). When a learner turns it on, each code term shown in English also shows the checked wording from NFPA's 2023 Spanish edition beside it, together with that pack's edition label. It adds no term data and no translation. It uses what the term-pack spec already built: the pack in `midnight-code-hunt/src/data/termPack.es2023.ts` and `lookupTerm` from `@sentinel/skeleton-core`.

Texas offers the journeyman exam in Spanish while testing to the 2026 edition, and NFPA's newest Spanish edition is 2023, so candidates study across two languages. This feature is a bridge. It must never show a Spanish word that did not come from the checked pack.

Today every entry of the shipped pack has `checked` set to false, so the shipped app shows no Spanish today. The founder will set `checked` to true on shipped entries in a separate change, and the app then shows the checked wording with no change to this feature. Every requirement below holds in every state of the shipped pack: with no entry checked, with some entries checked, and with all entries checked. Tests reach controlled checked states with fixture packs, and read the shipped pack at run time to learn what it holds.

This document contains no wording in a language other than English. Every example string in the tests this spec describes is a Placeholder_String.

This spec does not touch `packages/skeleton-core`, `packages/checked-facts-mcp`, `dead-circuit-check`, any data file, or any drill file. It adds no package and no dependency. App 2 does not get this feature.

## Glossary

- **Midnight_Code_Hunt**: App 1, the static app in `midnight-code-hunt/`.
- **Core**: The `@sentinel/skeleton-core` package. This spec changes nothing in it.
- **Spanish_Book_Terms**: The feature this spec describes. Its on-screen name is the Feature_Label.
- **Feature_Label**: The fixed text `Spanish Book Terms`. It is the only name of the feature on screen.
- **Feature_On**: The state where the learner has turned Spanish_Book_Terms on. **Feature_Off** is the other state. Feature_Off is the default.
- **Feature_Control**: The one on/off control on the Drill_Picker (Requirement 2).
- **Feature_Indicator**: The read-only element that shows the Feature_Label on the drill screens, the Result_Screen, and the Guided_End_Screen while Feature_On (Requirement 3).
- **Drill_Picker, Drill_Screen, Guided_Screen, Result_Screen, Guided_End_Screen, Shell, Option, Why_Sentence, Best_Times_Store**: As defined in the `midnight-code-hunt` spec. "The drill screens" means the Drill_Screen and the Guided_Screen.
- **Term_Pack**: The object exported from `midnight-code-hunt/src/data/termPack.es2023.ts`. It is the only pack App 1 may import.
- **Shipped_Pack**: The Term_Pack exactly as it is in the repository, whatever entries are checked. Every entry of it is unchecked today.
- **Fixture_Pack**: A Term_Pack-shaped value built by a test from Placeholder_Strings. Tests reach the checked state with Fixture_Packs only.
- **Lookup_Function**: `lookupTerm` from the Core.
- **Wording_Result**: A result of the Lookup_Function that holds the English term, the Pack_Wording, and the Edition_Label. **No_Wording_Result** is its other result.
- **Pack_Wording**: The Spanish wording held in a Wording_Result.
- **Edition_Label**: The `editionLabel` text of the Term_Pack that produced a Wording_Result, read at run time.
- **Language_Tag**: The `language` text of the Term_Pack, read at run time.
- **Displayed_English_Text**: The exact English text that the app shows for one Option label or one trail step, as the app already builds it today (including any number, letter, or short description that the printed-name rule of the `midnight-code-hunt` spec adds), before this feature changes anything.
- **Wording_Element**: The element that holds Pack_Wording. **Label_Element**: The element that holds the Edition_Label.
- **Choice_Storage**: The browser storage that App 1 already uses for best times, reached through the same access and the same fallback as the Best_Times_Store.
- **Saved_Choice**: The stored value that records whether Feature_On or Feature_Off.
- **Placeholder_String**: A made-up string that is clearly not a code term in any language, for example `placeholder term alpha`.
- **Audit_File**: Any file whose name matches `termPack.*.audit.ts`.
- **Root_Verify**: The command `npm run verify` at the repository root.

## Requirements

### Requirement 1: Scope, Data Source, and Import Boundary

**User Story:** As the founder, I want Spanish to reach the screen only from checked pack wording through one function, so that no Spanish word can appear that I did not have checked.

#### Acceptance Criteria

1. THE Spanish_Book_Terms feature SHALL live in `midnight-code-hunt/` only, and THE change set of this spec SHALL change no file in `packages/skeleton-core`, `packages/checked-facts-mcp`, or `dead-circuit-check`, no data file, and no drill file, and SHALL add no package and no dependency.
2. THE only Term_Pack that any Midnight_Code_Hunt file may import SHALL be `midnight-code-hunt/src/data/termPack.es2023.ts`.
3. NO file in the repository outside `packages/checked-facts-mcp/` SHALL import an Audit_File, and the existing Audit_Import_Test and the existing app bundle check SHALL stay unchanged.
4. THE only value that SHALL put Spanish on any screen is the Pack_Wording of a Wording_Result returned by the Lookup_Function, and a Wording_Result exists only for an entry whose status is `"found"` and whose `checked` flag is true.
5. NO non-test Midnight_Code_Hunt file SHALL read the entries, any `wording` field, the `sourceTitle` field, or any read-at value of the Term_Pack or of an Audit_File. The only field of the Term_Pack that a non-test file may read is the Language_Tag (`language`). A non-test file may also pass the Term_Pack object, unread, to the Lookup_Function.
6. THE Spanish_Book_Terms feature SHALL contain no Spanish word and no accented letter of its own in any source file, test file, copy file, comment, or document, and tests SHALL build every Fixture_Pack from Placeholder_Strings.
7. THE change set of this spec SHALL never set `checked` to true on any entry of the Shipped_Pack. The founder checks entries in a separate change.

### Requirement 2: Control and Saved Choice

**User Story:** As a learner, I want one switch on the drill picker that turns the feature on and remembers my choice, so that I set it once.

#### Acceptance Criteria

1. THE Drill_Picker SHALL show exactly one Feature_Control, labeled with the Feature_Label, and THE Drill_Screen, the Guided_Screen, the Result_Screen, and the Guided_End_Screen SHALL show no Feature_Control.
2. THE Feature_Control SHALL be a native checkbox input (role `checkbox` or `switch`), SHALL NOT be a `button`, and SHALL sit outside the drill list, so that the Feature_Control and its three prose lines add no element with the role `button`, `list`, `listitem`, or `heading` to the Drill_Picker.
3. THE Feature_Control SHALL be Feature_Off on first visit.
4. WHEN the learner activates the Feature_Control, THE Midnight_Code_Hunt SHALL switch between Feature_On and Feature_Off, and SHALL write the Saved_Choice to the Choice_Storage.
5. THE Midnight_Code_Hunt SHALL read the Saved_Choice from the Choice_Storage once, when the app starts, and SHALL write the Saved_Choice only in response to the learner's activation of the Feature_Control, never at start, never on a screen change, and never from a screen other than the Drill_Picker.
6. THE Saved_Choice SHALL use its own storage key, distinct from every Best_Times_Store key, and its writes and reads SHALL NOT change any best time.
7. WHEN the Saved_Choice is Feature_On and the page is reloaded, THE Drill_Picker SHALL show the Feature_Control as on, and every screen SHALL apply Requirements 3 to 8.
8. IF the Saved_Choice is missing, or holds a value that is not one of the two values the app itself writes, THEN THE Midnight_Code_Hunt SHALL treat the feature as Feature_Off, SHALL throw nothing, and SHALL render the same as for a missing value.
9. IF the Choice_Storage is unavailable, or throws on read or write, THEN THE Midnight_Code_Hunt SHALL keep the choice in memory for the current visit, SHALL treat a failed read as Feature_Off, SHALL throw nothing to the caller, and SHALL leave the Feature_Control working.
10. WHERE the Choice_Storage fails, THE Midnight_Code_Hunt SHALL show no message about it and SHALL NOT change what the existing storage note shows for best times.
11. THE screens SHALL read the current choice from in-memory state, and SHALL NOT read or write the Choice_Storage while a drill screen, the Result_Screen, or the Guided_End_Screen is shown.

### Requirement 3: Read-Only Indicator

**User Story:** As a learner, I want a plain reminder on each drill screen that the feature is on, so that I know why Spanish appears.

#### Acceptance Criteria

1. WHILE Feature_On, THE Drill_Screen, the Guided_Screen, the Result_Screen, and the Guided_End_Screen SHALL each show exactly one Feature_Indicator.
2. THE text content of the Feature_Indicator SHALL equal the Feature_Label exactly and SHALL hold no other word, number, or symbol.
3. THE Feature_Indicator SHALL be read-only: it SHALL NOT be a button, link, checkbox, or other control, SHALL NOT be focusable, and SHALL NOT be a heading.
4. THE Feature_Indicator SHALL be shown whenever Feature_On, whether or not any term on that screen has checked wording.
5. WHILE Feature_Off, THE Drill_Screen, the Guided_Screen, the Result_Screen, and the Guided_End_Screen SHALL contain no Feature_Indicator, no Feature_Label, and no other text or element about the feature.
6. THE Drill_Picker SHALL show no Feature_Indicator.

### Requirement 4: Where Wording Applies

**User Story:** As a learner, I want the Spanish beside every English code term I work with, so that I can match the two editions as I study.

#### Acceptance Criteria

1. WHILE Feature_On, THE Midnight_Code_Hunt SHALL look up the Displayed_English_Text of every Option label shown on the Drill_Screen and the Guided_Screen, in Guided and in Timed, using the Lookup_Function and the Term_Pack.
2. WHILE Feature_On, THE Midnight_Code_Hunt SHALL look up the Displayed_English_Text of every trail step shown on the Drill_Screen, the Guided_Screen, the Result_Screen, and the Guided_End_Screen, using the Lookup_Function and the Term_Pack. A trail step is a pick shown in a path, in a result row, or on a rung Contact, including the Keyword row and each Index click.
3. WHEN the Lookup_Function returns a Wording_Result for a Displayed_English_Text, THE Midnight_Code_Hunt SHALL show the Pack_Wording and the Edition_Label beside that text, as Requirement 5 states, in every place from criteria 1 and 2 where that text appears.
4. THE Midnight_Code_Hunt SHALL pass to the Lookup_Function the Displayed_English_Text as one whole string, and SHALL NOT split it, strip a number or letter from it, change its case, search for a term inside it, or try a second string when the first returns a No_Wording_Result.
5. THE Midnight_Code_Hunt SHALL call the Lookup_Function for no text other than those of criteria 1 and 2. No step heading, button, control, instruction, message, Method name, Mode name, verdict label, status indicator, drill question, answer, citation, hint, fork sentence, Why_Sentence, table walk, footer, or link text SHALL be looked up.
6. THE Midnight_Code_Hunt SHALL show the Pack_Wording once for each place the English text appears, and SHALL NOT merge, hide, or reuse a place.

### Requirement 5: How Wording Is Shown

**User Story:** As a learner, I want the Spanish to be clearly the second line of information, with its edition named, so that I never mistake it for the 2026 wording.

#### Acceptance Criteria

1. THE Midnight_Code_Hunt SHALL render the English text unchanged, with the same characters, and the Wording_Element SHALL follow the English text in reading order.
2. THE Wording_Element SHALL be clearly secondary: it SHALL use an existing muted theme token and SHALL use a font size no larger than the English text, and it SHALL sit on its own line directly under the English text. THE Label_Element SHALL be a pill on its own line directly under the Wording_Element, SHALL hold the full Edition_Label, and SHALL NOT wrap.
3. THE Label_Element SHALL follow the Wording_Element in reading order and SHALL hold exactly the Edition_Label from the same Wording_Result.
4. THE Midnight_Code_Hunt SHALL put the Language_Tag, read from the Term_Pack at run time, in the `lang` attribute of the Wording_Element only, and SHALL NOT set a `lang` attribute on the English text, the Label_Element, any other element, or the page.
5. THE page language attribute SHALL stay `en` on every screen, in both Feature_On and Feature_Off.
6. THE Midnight_Code_Hunt SHALL NOT type the Language_Tag, the Edition_Label, or any Pack_Wording into any component, logic file, or copy file. Each SHALL come from the Term_Pack or the Wording_Result at run time.
7. THE Midnight_Code_Hunt SHALL show wording only together with its Edition_Label, and SHALL NOT show an Edition_Label without a Wording_Element.
8. THE Midnight_Code_Hunt SHALL NOT show the Term_Pack `sourceTitle`, any read-at location, or any other field of the Term_Pack or Wording_Result besides the Pack_Wording and the Edition_Label.
9. WHERE the Wording_Element sits inside a button or a link, THE accessible name of that control SHALL still contain its complete visible text in the same order, as Requirement 14 criterion 9 of the `midnight-code-hunt` spec requires.
10. THE Pack_Wording SHALL wrap inside its container. THE Label_Element SHALL NOT wrap. Every screen SHALL still render without horizontal scrolling from 320 to 1920 CSS pixels and keep every tappable control at least 44 by 44 CSS pixels.
11. THE Midnight_Code_Hunt SHALL render Pack_Wording as plain text.
12. THE live-region announcements (timer, result, and Guided verdict) SHALL hold the same text with Feature_On and Feature_Off, and SHALL never hold Pack_Wording or the Edition_Label.

### Requirement 6: Founder-Approved Copy

**User Story:** As the founder, I want the control and its explanation to use my exact words, so that no copy is invented.

#### Acceptance Criteria

1. THE file `midnight-code-hunt/src/copy/strings.ts` SHALL hold the Feature_Label exactly as `Spanish Book Terms`, in the `FIXED` group, and the control and the Feature_Indicator SHALL both take their text from that one value.
2. THE file `midnight-code-hunt/src/copy/strings.ts` SHALL hold these three lines, word for word, each as its own entry in the `PROSE` group:
   - Show the Spanish wording from the code book beside each English term.
   - The Spanish comes from the 2023 Spanish edition. NFPA has no Spanish 2026 edition yet.
   - Only code terms have Spanish. Buttons and instructions stay in English.
3. THE Drill_Picker SHALL show the three lines, in that order, beside the Feature_Control, each as its own paragraph.
4. THE Midnight_Code_Hunt SHALL add no other copy for this feature: no on label, no off label, no hint, no empty-state message, no error message, and no placeholder.
5. THE three lines SHALL pass the existing reading-level tests, and those tests SHALL run unchanged on the `PROSE` group, which now includes the three lines.
6. THE reading-level tests SHALL never run on Pack_Wording or on the Edition_Label.
7. THE three lines MAY name the edition in words. This does not break Requirement 5 criterion 6, which governs wording and labels shown beside terms.

### Requirement 7: Terms With No Checked Wording

**User Story:** As a learner, I want a term with no checked Spanish to look the same as it does today, so that nothing is invented to fill the gap.

#### Acceptance Criteria

1. WHEN Feature_On and a Displayed_English_Text is missing from the Term_Pack, THE Midnight_Code_Hunt SHALL show the English text alone.
2. WHEN Feature_On and the matching entry is unchecked, or has the status `"hold"` or `"not_in_book"`, THE Midnight_Code_Hunt SHALL show the English text alone.
3. WHERE the English text is shown alone, THE Midnight_Code_Hunt SHALL render no placeholder, no empty element, no empty label, no dash, and no "not available" message for the missing wording, and the DOM for that text SHALL equal the DOM it has with Feature_Off, except for the screen's single Feature_Indicator.
4. WITH Feature_On and the Shipped_Pack as it is in the repository, whatever entries are checked: (a) for every Displayed_English_Text for which the Lookup_Function returns a Wording_Result from the Shipped_Pack, every screen from Requirement 4 SHALL render the exact Pack_Wording, the run-time Edition_Label, and the run-time Language_Tag as the `lang` attribute of the Wording_Element, and SHALL render them for no other displayed text; (b) for a Displayed_English_Text whose Shipped_Pack entry is unchecked, has the status `"hold"` or `"not_in_book"`, or is missing, every screen SHALL render the English text alone, with no wording, no Edition_Label, no placeholder, and no error, warning, or empty-state message; (c) WHILE no entry of the Shipped_Pack is checked, no Pack_Wording, no Edition_Label, no placeholder, and no error, warning, or empty-state message SHALL render anywhere. The Feature_Control and the Feature_Indicator SHALL work as Requirements 2 and 3 state in every case.
5. WHEN the Lookup_Function returns a No_Wording_Result, THE Midnight_Code_Hunt SHALL treat it exactly as in criteria 1 to 3 and SHALL NOT retry, repair, or guess.

### Requirement 8: Matching

**User Story:** As the founder, I want matching to be exact, so that a wrong Spanish line can never sit beside a similar English term.

#### Acceptance Criteria

1. THE Midnight_Code_Hunt SHALL match terms through the Lookup_Function only, and SHALL add no matching, normalizing, or fallback logic of its own.
2. THE Midnight_Code_Hunt SHALL follow the Lookup_Function contract in `packages/skeleton-core`: exact match, no match that ignores capitals, no partial match, no search inside a longer sentence, and no nearest match.
3. WHEN a Displayed_English_Text differs from an entry's English term by one inserted, deleted, or changed inner character, THE Midnight_Code_Hunt SHALL show no wording for it.
4. WHEN a Displayed_English_Text differs from an entry's English term only in capital letters, THE Midnight_Code_Hunt SHALL show no wording for it.
5. WHEN a Displayed_English_Text is a longer string that contains an entry's English term, or is a part of it, THE Midnight_Code_Hunt SHALL show no wording for it.
6. WHEN the Lookup_Function throws, THE Midnight_Code_Hunt SHALL show the English text alone and SHALL not crash. (The contract says it never throws; this criterion is a guard.)

### Requirement 9: English Everywhere Else, and Off Means Unchanged

**User Story:** As a learner, I want the app to look and behave exactly as before unless I turn the feature on, so that a switch I did not use changes nothing.

#### Acceptance Criteria

1. THE buttons, controls, instructions, headings, status indicators, and messages of every screen SHALL stay in English, in Feature_On and in Feature_Off.
2. WHILE Feature_Off, EVERY screen SHALL render exactly as it does before this spec, apart from the Feature_Control and its three prose lines on the Drill_Picker.
3. THE three prose lines and the Feature_Control SHALL be the only change that this spec makes to the Drill_Picker, and SHALL show in both Feature_On and Feature_Off, so that a learner can read the note before turning the feature on.
4. WHILE Feature_Off, THE Midnight_Code_Hunt SHALL NOT call the Lookup_Function and SHALL render no Wording_Element, no Label_Element, and no Feature_Indicator.

### Requirement 10: Display Only

**User Story:** As a learner, I want the feature to change what I read and nothing about how I am graded, so that my results stay trustworthy.

#### Acceptance Criteria

1. THE choice between Feature_On and Feature_Off SHALL NOT change the order of the Options at any step.
2. THE choice SHALL NOT change grading, any per-step verdict, the Overall_Result, or the `gradeTrail` input or output.
3. THE choice SHALL NOT change the countdown, the elapsed time, the expiry behavior, or any saved best time, and SHALL NOT change which drills appear.
4. THE choice SHALL NOT change any Option value, any accepted pick, any value passed to the Core, or any value written to the Best_Times_Store.
5. THE Midnight_Code_Hunt SHALL NOT use Pack_Wording or the Edition_Label as an Option value, a pick, a key, or a grading input.

### Requirement 11: Accessibility

**User Story:** As a keyboard or screen reader user, I want the control and the Spanish wording to work for me, so that the feature is usable by everyone.

#### Acceptance Criteria

1. THE Feature_Control SHALL have the accessible name `Spanish Book Terms` and SHALL expose its on or off state to assistive technology.
2. THE Feature_Control SHALL be reachable with Tab and Shift+Tab, SHALL be operable with the Space key (and the Enter key where the control type allows it), and SHALL keep a tab order that matches reading order on the Drill_Picker.
3. WHILE the Feature_Control has keyboard focus, THE Midnight_Code_Hunt SHALL show a focus indicator that meets the existing focus rule (at least 3:1 contrast and at least 2 CSS pixels thick).
4. THE Feature_Control SHALL be at least 44 by 44 CSS pixels with at least 8 CSS pixels of spacing from neighboring controls.
5. THE Wording_Element, the Label_Element, and the Feature_Indicator SHALL use only theme tokens that the existing contrast tests cover, and the existing contrast tests SHALL keep passing unchanged.
6. THE Wording_Element SHALL carry the Language_Tag in its `lang` attribute (Requirement 5 criterion 4), so that a screen reader reads the Pack_Wording in the right language.
7. EACH screen SHALL still render exactly one level-one heading.

### Requirement 12: Content Rules

**User Story:** As the founder, I want the steering content rules to hold for this feature, so that it stays honest and safe to publish.

#### Acceptance Criteria

1. EVERY rule of `.kiro/steering/nec-rules.md` SHALL apply to all text, copy, documents, and comments that this spec adds: no NEC quotation, no phrase `exact page`, no banned name, no promise of an exam outcome, no gendered language, no invented testimonial, and no step count in a method name or copy.
2. THE existing content scan and the existing banned-term tests SHALL run on the new copy and pass unchanged.
3. THE Midnight_Code_Hunt SHALL add nothing to Pack_Wording: no prefix, no suffix, no translation, and no sentence of its own.
4. THE Midnight_Code_Hunt SHALL NOT state or imply that the Spanish wording matches the 2026 edition, and SHALL NOT state that it replaces the learner's own code book.

### Requirement 13: Bundle and Boundary Checks

**User Story:** As a maintainer, I want the new import to pass the existing checks without any workaround, so that the boundaries stay real.

#### Acceptance Criteria

1. ONCE Midnight_Code_Hunt imports the Term_Pack, THE built bundle SHALL hold the wording of every entry, checked or not. THE rule that protects learners is that unchecked wording is never rendered (Requirements 1, 4, 7).
2. THE change set SHALL add no exemption, no skip, and no allow-list entry to the app bundle check, the static check, the content scan, the Audit_Import_Test, or the reading-level boundary test.
3. THE existing app bundle check (`midnight-code-hunt/scripts/check-bundle.mjs`) and the existing server bundle check SHALL pass on the built bundle with the import in place. IF either fails because of the import, THEN the failure SHALL be listed under Conflicts in this document and SHALL NOT be worked around.
4. NO file that imports the English reading-level measure (`readingLevel` or `checkReadingLevel`) SHALL also import the Term_Pack, so that the existing reading-level boundary test keeps passing.
5. THE existing static check SHALL pass: no network call, no deep Core import, and no test or fixture import from a non-test file.

### Requirement 14: Limits and Protection of Existing Behavior

**User Story:** As the founder, I want the feature to leave everything else as it is, so that the repository stays correct.

#### Acceptance Criteria

1. THE existing tests and Root_Verify SHALL keep passing.
2. THE change set SHALL change no existing test assertion. WHERE an existing test cannot pass without a change, THE case SHALL be listed under Conflicts and SHALL NOT be decided by the build.
3. THE change set SHALL change no file in `.kiro/specs/midnight-code-hunt` and no file in `.kiro/steering`, because each edit there needs the founder's written approval (see Gated Edits).
4. THE Midnight_Code_Hunt SHALL stay a static app with no server code, no backend call, and no runtime AI call.
5. THE Midnight_Code_Hunt SHALL keep the Guided mode rule that Guided starts no timer and saves no best time.

### Requirement 15: Tests

**User Story:** As a maintainer, I want tests, including property-based tests, that prove no unchecked wording can reach a screen, so that the hard rules stay enforced as the founder checks entries.

#### Acceptance Criteria

1. EACH test of this feature SHALL build its Fixture_Packs from Placeholder_Strings, and SHALL reach a controlled checked state with Fixture_Packs. A test MAY read the Shipped_Pack at run time but NO test SHALL change it or set `checked` to true on it.
2. EACH fast-check property test of this feature SHALL run at least 100 generated cases.
3. THE tests SHALL include an Off test: for every screen (Drill_Picker, Drill_Screen in Timed, Guided_Screen, Result_Screen, Guided_End_Screen), the rendered output with Feature_Off equals the output from before this spec, apart from the Feature_Control and its three prose lines on the Drill_Picker, with a Fixture_Pack that holds checked entries.
4. THE tests SHALL include a Shipped-state test that holds in every state of the Shipped_Pack. WITH Feature_On and the Shipped_Pack as it is in the repository, the exact Pack_Wording, the run-time Edition_Label, and the run-time Language_Tag as the `lang` attribute SHALL render for every Displayed_English_Text for which the Lookup_Function returns a Wording_Result from the Shipped_Pack, and for no other displayed text. For a Displayed_English_Text whose entry is unchecked, has the status `"hold"` or `"not_in_book"`, or is missing, the English SHALL render alone, with no wording, no Edition_Label, no placeholder, and no error, warning, or empty-state message. WHILE no entry of the Shipped_Pack is checked, no Pack_Wording, no Edition_Label, no placeholder, and no error, warning, or empty-state message SHALL render anywhere. THE test SHALL read the Shipped_Pack at run time to learn the expected entries, wording, Edition_Label, and Language_Tag, and SHALL hold no wording as a literal, no accented character, and no count of checked entries as a literal.
5. THE tests SHALL include a fast-check property that, FOR ALL generated Fixture_Packs and terms, an entry that is unchecked, or has the status `"hold"` or `"not_in_book"`, renders no wording, including a `"hold"` or `"not_in_book"` entry that is given wording and `checked` true.
6. THE tests SHALL include a checked-fixture test: a checked `"found"` entry renders its exact Pack_Wording, the Edition_Label of the Fixture_Pack, and the Language_Tag of the Fixture_Pack as the `lang` attribute of the Wording_Element, on a matching Option label and a matching trail step, in Guided and in Timed, on the drill screens, the Result_Screen, and the Guided_End_Screen.
7. THE tests SHALL include a fast-check property that, FOR ALL generated Fixture_Packs with generated Language_Tags and Edition_Labels, the rendered `lang` attribute and the rendered label equal the values of the pack under test, so that a value typed into a component fails the test.
8. THE tests SHALL include a test that reads the Language_Tag and the Edition_Label of the Shipped_Pack at run time and asserts that no non-test file under `midnight-code-hunt/src`, other than the three founder prose lines in `src/copy/strings.ts` and the data files, holds either as a literal.
9. THE tests SHALL include a fast-check property for exact matching: FOR ALL generated checked entries and every term made by inserting, deleting, or changing one inner character, or by changing only capitals, or by embedding the term in a longer string, no wording renders.
10. THE tests SHALL include a fast-check property for display only: FOR ALL generated drills and picks, the Option order, every verdict, the Overall_Result, the elapsed times, the saved best times, and the list of drills are identical with Feature_On and Feature_Off.
11. THE tests SHALL include Saved_Choice tests: the choice survives a reload, and the feature is Feature_Off when the Choice_Storage is unavailable, when it throws, when the value is missing, and when the value is not valid (a fast-check property over arbitrary stored strings), and in each case nothing throws and the Feature_Control still works.
12. THE tests SHALL include a test that the app writes the Saved_Choice only when the learner activates the Feature_Control, and never at start or on a screen change, using a counting storage.
13. THE tests SHALL include accessibility tests: the accessible name, the exposed on or off state, keyboard use with Tab and Space, the visible focus indicator, the page language staying `en` in both states, one level-one heading per screen, and the Feature_Indicator text equal to the Feature_Label with no other words.
14. THE tests SHALL include copy tests: the Feature_Label and the three lines are exact; the three lines pass the existing reading-level tests; the reading-level tests run on no Pack_Wording.
15. THE tests SHALL include a test that no non-test Midnight_Code_Hunt file imports an Audit_File and that the only Term_Pack file imported by a non-test file is `termPack.es2023.ts`. WHERE a test imports the Term_Pack, THAT test file SHALL NOT import the reading-level measure.
16. THE tests SHALL include a test that, while Feature_On, the only text a screen gains compared to Feature_Off is the Feature_Indicator, Pack_Wording, and Edition_Labels from Wording_Results, and that no other text, element, or attribute is added.
17. THE new test files SHALL live in the test-only folders and next to the files they test, as the existing tests do, and the fixtures SHALL live in the test-only `midnight-code-hunt/test/fixtures` folder, which no production file imports.

## Gated Edits

These edits needed the founder's written approval. Both are now approved (see below). This spec does not make them.

1. **GATED: amend `.kiro/specs/midnight-code-hunt/requirements.md`** (and its design and tasks, if the founder wants them to match). The amendments needed are listed in Conflicts items 2 to 5. Needs the founder's written approval.
2. **GATED: edit `.kiro/steering/product.md`** to describe Spanish Book Terms under App 1. Needs the founder's written approval.
3. **GATED: edit `midnight-code-hunt/src/ui/accessibility.test.tsx`.** In the test "opens a drill, picks options, and checks using Enter and Space only (Req 14.1)", add exactly one Tab step before the two existing ones, so the four Tab presses land on the Sound switch, then the checkbox, then the first drill's Guided button, then the first drill's Timed button. Change no assertion and nothing else in that file.
4. **GATED: edit `.kiro/specs/midnight-code-hunt/requirements.md`.** Add the one sentence "One more edit is allowed: the single Tab step that Gated Edit 3 of the spanish-book-terms spec adds to the picker keyboard test in src/ui/accessibility.test.tsx, which changes no assertion." to Requirement 22 criterion 11. Change nothing else in that file.

**Founder approval.** The founder approved Gated Edits 1 and 2 in writing on November 18, 2026, strictly as scoped: the amendments to `.kiro/specs/midnight-code-hunt` that Conflicts items 2, 3, and 5 need, and the edit to `.kiro/steering/product.md` that describes Spanish Book Terms under App 1. Neither edit is made in this spec. Each is a task for the build and changes only what it names.

**Founder approval of Gated Edit 3.** The founder approved Gated Edit 3 in writing on November 18, 2026, strictly as scoped. It is a separate build task. This spec does not make it.

**Founder approval of Gated Edit 4.** The founder approved Gated Edit 4 in writing on November 19, 2026, strictly as scoped.

## Judgment Calls

Each takes the stricter, simpler option. **Founder status: all thirteen Judgment Calls are accepted by the founder as written, or as updated for the Shipped_Pack change in Judgment Call 3.**

1. **The three prose lines show whenever the control shows.** The brief says the lines show "with the control on" and also names them as the only change while the feature is off. Reading both together, the lines sit beside the control in both states, so a learner reads the edition note before turning the feature on (Requirement 9 criterion 3).
2. **The control is a checkbox or switch, not a button.** Existing picker tests count `button` elements (for example four buttons for two drills, and zero for no drills) and `listitem` elements. A native checkbox keeps those counts true without any edit to an existing test.
3. **The indicator shows whenever the feature is on,** even when the Shipped_Pack gives nothing to show, because the brief says it shows while the feature is on. This means that while no shipped entry is checked, a learner sees the indicator and no Spanish. The brief requires no message for this case, so none is added.
4. **Only the whole displayed string is looked up.** Labels such as a number with a short description will rarely equal a pack term, so they show English alone. This is the exact-match rule applied strictly. The app strips nothing and tries nothing else.
5. **The Language_Tag comes from the `language` field of the Term_Pack, and the Edition_Label comes from the Wording_Result.** The Lookup_Function returns the label but not the tag. Reading `language` is the only direct read of the pack that Requirement 1 criterion 5 allows.
6. **The Saved_Choice is read once at start and written only on activation.** Screens use in-memory state. This keeps Guided and the end screen free of storage access, which the `midnight-code-hunt` spec requires for them.
7. **A failed Choice_Storage never reaches the best-times note.** The feature's storage is separate, falls back to memory, and shows no message, so the existing note and every Feature_Off screen stay unchanged.
8. **The literal check for the tag and the label skips the three founder prose lines and the data files.** The second founder line names the edition in words, and the brief allows that. The check covers every other non-test source file.
9. **Wording shows at every place its English text shows,** with its own label each time. Repetition is simpler and never hides a label from its wording.
10. **"Clearly secondary" means:** after the English in reading order, an existing muted token, and no larger font size. The look is left to the design.
11. **Test files that import the Term_Pack stay apart from the reading-level support file.** The term-pack boundary test fails any file that imports both.
12. **The three prose lines pass the reading-level limits by my estimate.** I replicated the formula of `test/support/readingLevel.ts` by hand: the whole `PROSE` group would average about 7.1 words per sentence (limit 15) at about grade 1.9 (limit 7.0). I did not run the real test (no dependencies are installed in this session). The build must run it.
13. **Live regions stay English and unchanged.** The brief keeps messages in English, and a live region that read Spanish would need language marking the brief does not specify.

## Conflicts

Nothing below is resolved silently. Each item says what this spec does and records the founder's status.

1. **`lookupTerm` trims outer white space; the brief says exact match.** `packages/skeleton-core/src/termPack/lookupTerm.ts` removes Unicode white space at both ends of the term before comparing, then compares with strict equality. So a displayed text with leading or trailing white space matches. The brief's list (no case folding, no partial match, no search inside a sentence, no nearest match) does not mention trimming, and inner characters and capitals are matched exactly. This spec follows the function as written and does not change `packages/skeleton-core`. Displayed texts in the app are not built with outer white space today, so the effect is nil in practice. Requirement 8 and the tests do not test outer white space. **Founder status: accepted by the founder as written.**
2. **Timed behavior is frozen by the `midnight-code-hunt` spec.** Requirement 18 criterion 5 says the only code the Timed path may gain is the picker entry and an optional starting Method, and Requirement 22 criterion 11 says existing Timed tests keep their assertions. This feature adds display code to the Timed Drill_Screen and Result_Screen. With Feature_Off, Timed output does not change. The spec text needs an amendment, which is a Gated Edit. **Founder status: resolved by Gated Edit 1, approved November 18, 2026. The amendment is a task for the build.**
3. **Drill_Picker copy rule.** Requirement 5 criterion 6 of the `midnight-code-hunt` spec says the picker shows one line of copy about the drills. This feature adds a control and three lines to the picker. Needs the same amendment. **Founder status: resolved by Gated Edit 1, approved November 18, 2026. The amendment is a task for the build.**
4. **Guided and storage.** Requirement 19 criterion 11 and Requirement 21 criterion 8 say Guided and its end screen write nothing to `localStorage` and read no best time. This spec keeps that true: only the Drill_Picker control writes, and screens read in-memory state (Requirement 2 criteria 5 and 11). The app-level test of Requirement 22 criterion 6 counts storage writes through picker, Guided, end screen, and Timed. It passes unchanged only if no one activates the control in that journey. Noted for the founder because the control sits on the screen that journey starts from. **Founder status: accepted by the founder as written.**
5. **Result and end screens show more than the old spec lists.** Requirements 11 (Result_Screen rows) and 21 (Guided_End_Screen rows) list what each row holds. With Feature_On, a row may also hold Pack_Wording and an Edition_Label, and each screen holds the Feature_Indicator. This is part of the same amendment as item 2. **Founder status: resolved by Gated Edit 1, approved November 18, 2026. The amendment is a task for the build.**
6. **Term-pack spec: no app import.** Requirement 6 criterion 10 of the term-pack spec says that spec's change set adds no import of a Term_Pack_Data_File into an app source file other than a test file, and its introduction says a later spec may import a term pack into an app. This spec is that later spec for App 1 only. No amendment is needed. Listed so the reader sees the link. **Founder status: accepted by the founder as written.**
7. **Bundle scan: no conflict found, one latent risk.** I read `packages/checked-facts-mcp/src/bundle/checkBundles.ts`. It searches every `dist` file for the two marker strings and for every read-at value of the Audit_Files. It does not search for term wording or the source title, so the wording of every entry (and the pack's `sourceTitle`) will sit in the App 1 bundle with no check against it. I compared all 53 read-at values of the shipped audit file (shortest is 22 characters, all start with the same source prefix) against the text of the Term_Pack and `strings.ts` and found no match, so the import should not trip the check today. I did not build the app or run the check, because no dependencies are installed in this session. The risk: the check compares raw bytes, so a future read-at value that equals any text in the bundle would fail it. Per the brief, no workaround is added. The build must run the checks and report any failure here. **Founder status: accepted by the founder as written.**
8. **`nec-rules.md` rule 1 and printed Spanish wording.** Rule 1 says never quote NEC text. The Pack_Wording is printed wording from the 2023 Spanish edition, limited by the term-pack spec to a term, a heading, or a number of 15 words or fewer, never a sentence. The existing checked printed names of the `midnight-code-hunt` spec already show printed headings word for word on the same terms. This spec follows that precedent and adds no sentence. The founder should confirm that precedent covers the Spanish edition. **Founder status: settled by the founder on November 17, 2026. The Spanish wording comes straight out of NFPA's 2023 Spanish edition, with no translator. The project rule limits it to terms, headings, and numbers, never a sentence, and the term-pack validator's 15-word limit enforces that.**
9. **Existing picker and accessibility tests count elements.** `src/ui/DrillPicker.test.tsx` counts `button` and `listitem` elements, and `src/ui/accessibility.test.tsx` expects one `list` on the picker. The control and its lines must add none of these (Requirement 2 criterion 2). If a test still fails for another reason, it is a conflict for the founder to decide. **Founder status: accepted by the founder as written.**
10. **The picker keyboard test and a control above the list.** The test "opens a drill, picks options, and checks using Enter and Space only (Req 14.1)" in `midnight-code-hunt/src/ui/accessibility.test.tsx` presses Tab twice and then Enter. With the control above the drill list, the first Tab lands on the checkbox, so the test cannot pass (Requirement 14 criterion 2). **Founder status: decided by the founder on November 18, 2026. The control sits above the list. See Gated Edit 3.**
11. **Requirement 22 criterion 11 and the Tab step.** Requirement 22 criterion 11 of the `midnight-code-hunt` spec allows edits to existing tests only for the picker queries, and Gated Edit 3 adds one Tab step to an existing test. **Founder status: decided by the founder on November 19, 2026. The criterion is amended to allow that one step. See Gated Edit 4.**
