# Requirements Document

## Introduction

Midnight Code Hunt is App 1 of sentinel-skeleton, the Kiroween 2026 Skeleton Crew entry by Sentinel Learning Inc. It is a static React + Vite + Tailwind app in `midnight-code-hunt/` that trains electricians to find answers fast in their own 2026 NEC code book. The audience is exam takers who already know electrical terms. Every drill can be run in two modes, listed in this order: **Guided** and **Timed**. Timed is the original drill: the app gives no beginner hand-holding while the user works, and the user works against a 2-minute countdown. After the answer is checked, the Result_Screen shows the right pick at the first wrong step. Guided has no countdown and saves no best time: after each pick the app says at once whether the pick is correct, shows the founder's one-sentence reason for a correct pick when the founder wrote one, and opens the next step. Guided still teaches no electrical terms. The reason for offering both: new learners do better working guided steps first, and experienced learners do better without the guidance. The user picks a drill and a mode, reads one exam-style question, and works the steps of one of two public methods:

- **Index Keyword Lookup** (the main method, always listed first and selected by default): pick the keyword (the Index heading word alone), pick the Index entry path and the number it gives, then walk the headings down, including lettered and numbered subdivisions, to the item that holds the answer.
- **Table of Contents Lookup** (the second method): pick the keyword, then the Chapter, the Article, the Part (only when the Article has Parts), and the Section. For a Chapter 9 table the steps are Keyword, Chapter, Table, and Row.

Each answer is shown as a code-path trail, and only the steps the user actually took are shown. No method name and no copy in the app carries a step count. The two methods work the same way in both modes.

**Mode scope.** Requirements 5 to 17 describe Timed mode unless a criterion names Guided. Requirements 18 to 22 describe the mode choice and Guided mode. Where a Guided criterion differs from an earlier criterion, the Guided criterion applies to Guided only, and the section "Guided mode: conflicts with earlier requirements" near the end of this document lists each case. Timed behavior does not change.

The app is built on `@sentinel/skeleton-core` and does not change it. Grading uses `gradeTrail`; drill structure is checked with `validateCodeTrail`; each drill wraps a `CodeTrailDef` built with `defineCodeTrail`. All app-specific types and data live in `midnight-code-hunt/`.

The Core's index leg was relaxed separately in the skeleton-core spec; this spec makes no Core changes.

The founder supplies every question, answer, trail, hint, and Index entry. Kiro may draft only the wrong options, and those stay marked for founder review. This document contains no real drill content and no verified NEC citations. Every NEC article, section, or table number that appears below is an illustrative example only and is unverified until the founder confirms it against the founder's NFPA 2026 source.

The grading semantics below come from the built core (`packages/skeleton-core/src/trail/grade.ts`, `validate.ts`, `types.ts`, `drill/types.ts`). The founder decisions that shaped this document are listed under "Founder decisions recorded" at the end. Every decision is resolved, including how the keyword is graded when a drill has several valid trails, and no question is open.

## Glossary

- **Midnight_Code_Hunt**: App 1, the static app in `midnight-code-hunt/`.
- **Core**: The `@sentinel/skeleton-core` package (`packages/skeleton-core`). This spec makes no change to it.
- **Drill_Record**: The app-level type in `midnight-code-hunt/` that wraps a Core `CodeTrailDef` and adds the app fields listed in Requirement 2. (Named Drill_Record to avoid confusion with the Core `DrillDef` type, which is the input type of `gradeTrail`.)
- **Drill_Library**: The data file in `midnight-code-hunt/` that exports every Drill_Record.
- **Grading_Input**: A Core `DrillDef` value (`trails` plus optional `movedFrom`) that Midnight_Code_Hunt builds from a Drill_Record for one Method and passes to `gradeTrail`.
- **Index_Keyword_Lookup**: The main method. Steps: Keyword (the Index heading word alone), Index (one labeled step with two clicks: the entry path, then the number it gives), then Section (walk the headings down). Lettered and numbered subdivisions are further Section steps.
- **Table_of_Contents_Lookup**: The second method. Steps for an Article with Parts: Keyword, Chapter, Article, Part, Section. Steps for an Article with no Parts: Keyword, Chapter, Article, Section. Steps for a Chapter 9 table: Keyword, Chapter, Table, Row. Lettered and numbered subdivisions are further Section steps.
- **Method**: Either Index_Keyword_Lookup or Table_of_Contents_Lookup.
- **Method_Selector**: The control that lets the user choose a Method for a drill.
- **Drill_Picker**: The screen that lists available drills.
- **Drill_Screen**: The Timed-mode screen that shows one question, the countdown, and the active Method's steps.
- **Mode**: How a drill is run. Either Guided or Timed. A Mode is not a Method, and no copy uses a Mode name as a Method name.
- **Guided**: The mode with no countdown and no saved best time, where each pick gets an immediate verdict. Listed first.
- **Timed**: The mode that is the drill exactly as it worked before Guided existed (Requirements 5 to 17). Listed second.
- **Guided_Screen**: The Guided-mode screen that shows one question, the Method_Selector, and the Guided step flow.
- **Guided_Verdict**: The immediate result of one pick in Guided: "correct" or "incorrect".
- **Why_Sentence**: An optional field (`why`) on an Option holding one plain sentence that says why that pick is right at that step of a trail. It is founder content. It is shown only in Guided: after the correct pick that accepted it, and again on that step's row of the Guided_End_Screen.
- **Guided_End_Screen**: The screen Guided ends on. It shows the full path with each step's Why_Sentence, the answer, the citation, the hint, the Sentinel link, and a button to run the same drill Timed.
- **Timer**: The countdown on the Drill_Screen. Its limit is `TIME_LIMIT_SECONDS`, defined as 120.
- **Step_Flow**: The ordered sequence of choices a Method presents on the Drill_Screen. Its length varies with the options the user picks. Each step takes one click, except the Index step of Index_Keyword_Lookup, which is one labeled step holding two clicks.
- **Option**: One choice the user can click at a step. It has a graded `value` (compared after trimming and lowercasing), a display text, a number-or-letter designator, an optional checked-names key, and, when the path continues, a next level in the drill data. An Article Option also carries a has-Parts marker.
- **Option_Tree**: The Option data of one Method for one drill. Each Option that has a next level points to the Options of that next level, so the data forms a tree (design hint).
- **Keyword_Pick**: The user's pick at the Keyword step. The app, not `gradeTrail`, grades it.
- **Overall_Result**: The outcome shown to the user. It is correct only when the Keyword_Pick is correct AND `gradeTrail` returns `matched` true for the Grading_Input defined in Requirement 10 criterion 2.
- **Wrong_Option**: An Option that is not the graded value of any valid trail at that step. Wrong options are the only drill content Kiro may draft.
- **Result_Screen**: The screen shown after the user checks an answer or the Timer reaches zero.
- **Chapter_Fork_Sentence**: An optional field (`chapterForkSentence`) on a Drill_Record holding one plain sentence that says why this Chapter.
- **Article_Fork_Sentence**: An optional field (`articleForkSentence`) on a Drill_Record holding one plain sentence that says why this Article, by title.
- **Table_Walk**: An optional field on a Drill_Record that holds a column, a row, and a value from a table. It is shown on the Result_Screen and is never a graded pick.
- **founder_checked**: A boolean on every Drill_Record. It starts `false`. It means the founder confirmed the drill content.
- **index_checked**: A boolean on a Drill_Record. It means the founder confirmed the bold heading and entry words in a printed Index for the Index route. It starts `false`.
- **Checked_Names_File**: A data file in `midnight-code-hunt/` that holds the Checked_Name_Entry values for one edition. There is exactly one per edition (2023 and 2026), shared by all drills.
- **Checked_Name_Entry**: A record in a Checked_Names_File with a key, a Short_Description, an optional printed wording, and a checked flag.
- **Short_Description**: A plain lowercase description of an item, shown with its number or letter when no checked printed name is available (for example "article 590, temporary power").
- **Draft_Badge**: A visible "Draft" label shown on a drill whose `founder_checked` is not `true`, in development and test builds only.
- **Best_Times_Store**: The module that reads and writes best times in browser `localStorage`.
- **Switcher_Link**: The link from Midnight_Code_Hunt to App 2 (Dead Circuit Check).
- **Footer_Disclaimer**: The Sentinel footer text given word for word in `product.md` and Requirement 15.
- **Sentinel_Dark_Theme**: Background `#050607`, primary `oklch(0.83 0.185 88)`.
- **Production_Build**: A build made with the Vite production mode.
- **Content_Scan_Test**: An automated test that scans UI copy, drill data, and docs in `midnight-code-hunt/` for banned words and phrases.

---

## Requirements

### Requirement 1: Workspace Setup and Build-on-Core Boundary

**User Story:** As a developer, I want Midnight_Code_Hunt to be its own workspace package that depends on Core without changing it, so that both apps share one engine and Core stays free of app code.

#### Acceptance Criteria

1. THE Midnight_Code_Hunt package SHALL live in the `midnight-code-hunt/` folder at the repository root as a standalone Vite + React + Tailwind + TypeScript workspace package with the name `midnight-code-hunt`.
2. THE repository root `package.json` SHALL list `midnight-code-hunt` in its `workspaces` array alongside `packages/*`.
3. THE Midnight_Code_Hunt `package.json` SHALL declare `@sentinel/skeleton-core` as a dependency, SHALL declare `vitest` and `fast-check` in `devDependencies` only, and SHALL NOT list `vitest` or `fast-check` in `dependencies`.
4. THE Midnight_Code_Hunt package SHALL provide `dev`, `build`, `test`, and `verify` scripts, where the `test` script runs once and exits without watch mode.
5. WHEN the root `npm run verify` command runs, THE root `verify` script SHALL invoke the Midnight_Code_Hunt `verify` script and SHALL exit with a non-zero status if the Midnight_Code_Hunt `verify` script exits with a non-zero status.
6. THE Midnight_Code_Hunt source SHALL import Core only through the public `@sentinel/skeleton-core` entry point, with zero imports that use a deep path into `packages/skeleton-core/`.
7. THE work for this spec SHALL make zero changes to any file under `packages/skeleton-core/`.
8. THE Midnight_Code_Hunt package SHALL hold all drill data, both Checked_Names_Files, and any table-sourced values, and SHALL add zero table data files or table values to Core.
9. WHEN `build` completes, THE Midnight_Code_Hunt production bundle SHALL contain zero imports or references to `fast-check`.
10. WHEN `build` completes, THE Midnight_Code_Hunt output SHALL consist of static files only, with no server code, no backend call, and no runtime AI call.
11. IF a static check finds `fetch`, `XMLHttpRequest`, `WebSocket`, or `sendBeacon` in any file under the `midnight-code-hunt/src` folder, THEN THE `verify` script SHALL exit with a non-zero status and SHALL print the path of each offending file.
12. IF the `build`, `test`, or static check step fails, THEN THE Midnight_Code_Hunt `verify` script SHALL exit with a non-zero status and SHALL NOT report success.

---

### Requirement 2: Drill Data Model and Data File

**User Story:** As the founder, I want each drill stored as one typed record in one data file, so that I can review and confirm every question, answer, trail, and flag in one place.

#### Acceptance Criteria

1. THE Drill_Library SHALL export a readonly array of Drill_Record values from a single data file in `midnight-code-hunt/`.
2. THE Drill_Record type SHALL wrap a Core `CodeTrailDef` (built with `defineCodeTrail`) so that `id`, `label`, `trails`, `hint`, optional `movedFrom`, and optional `editionNote` keep the Core meaning and limits.
3. THE Drill_Record type SHALL require these app fields: `question` (string of 1 to 500 characters after trimming), `answer` (plain paraphrase of 1 to 500 characters after trimming), `citation` (string of 1 to 200 characters after trimming that names an article, section, or table), `founder_checked` (boolean), and `index_checked` (boolean).
4. THE Drill_Record type SHALL include an optional `chapterForkSentence` field and an optional `articleForkSentence` field, each holding exactly one plain sentence of 1 to 300 characters, and SHALL include no other fork field. The Why_Sentence of Requirement 20 is not a fork field and does not change this criterion.
5. THE Drill_Record type SHALL include, for each Method and each step of that Method's Option_Tree (the Keyword step included), the correct Option plus a list of 0 to 6 Wrong_Options, so that the Step_Flow can show the correct value together with the wrong ones, except that the Chapter step of Table_of_Contents_Lookup is exempt from the 0 to 6 cap and always shows the nine fixed founder-supplied Chapter Options of Requirement 9 criterion 8 (the correct Chapter plus eight others).
6. THE Drill_Record type SHALL include a `wrongOptionsReviewed` boolean, and every Drill_Record whose Wrong_Options were drafted by Kiro SHALL have `wrongOptionsReviewed` set to `false` until the founder sets it to `true`.
7. THE Drill_Record type SHALL reference Checked_Name_Entry values by key from its Options, as defined in Requirement 3, and SHALL hold no checked-name marker inside the Drill_Record.
8. THE Midnight_Code_Hunt SHALL assign each valid trail to a Method by the level of its first step: a first step of level `"index"` belongs to Index_Keyword_Lookup, and a first step of level `"chapter"`, `"annex"`, or `"article"` belongs to Table_of_Contents_Lookup, so that the Drill_Record holds no separate field that lists trails per Method.
9. THE Drill_Library SHALL set `founder_checked` and `index_checked` to `false` on every Drill_Record that the founder has not confirmed.
10. THE Drill_Library SHALL contain no question, answer, trail, hint, Index entry, or NEC citation that the founder did not supply, and SHALL contain no NEC text quotations.
11. IF the Drill_Library contains a Drill_Record with `founder_checked` set to `true` and `wrongOptionsReviewed` set to `false`, THEN THE data test SHALL fail and name the drill `id`.
12. IF a Wrong_Option has the same value (after trimming and lowercasing) as the graded value of any valid trail or of `movedFrom` at the same step, THEN THE data test SHALL fail and name the drill `id` and step.
13. IF two Drill_Records share the same `id`, THEN THE data test SHALL fail and name the repeated `id`.
14. IF a Drill_Record has an empty or whitespace-only `question`, `answer`, or `citation`, or a value that exceeds the length limit in criterion 3, THEN THE data test SHALL fail and name the drill `id` and the offending field.
15. THE Drill_Record type SHALL include an optional Table_Walk holding a column, a row, and a value, each a string of 1 to 100 characters after trimming, and THE Midnight_Code_Hunt SHALL NOT treat any part of the Table_Walk as a graded pick.
16. THE Drill_Record type SHALL carry a has-Parts boolean marker on every Article Option in an Option_Tree, including each decoy Article Option.
17. THE Drill_Record type SHALL support trails that start with a step of level `"annex"` and Article 90 trails that start with a step of level `"article"`, and THE Midnight_Code_Hunt SHALL build no special screen for them until a drill needs one.

---

### Requirement 3: Printed-Name Display Rule and Fallback

**User Story:** As the founder, I want printed headings, Part names, and table titles shown word for word only when I have checked them for that edition, so that learners are never shown a printed name I have not confirmed.

#### Acceptance Criteria

1. THE Midnight_Code_Hunt SHALL store Checked_Name_Entry values in exactly one Checked_Names_File for edition 2023 and exactly one Checked_Names_File for edition 2026, each entry holding a key (1 to 80 characters, unique within its file), a Short_Description (1 to 80 characters), an optional printed wording (1 to 200 characters), and a checked flag (boolean).
2. WHEN the app displays a heading, Part, or table title for an edition, and the Checked_Name_Entry for that edition exists, its checked flag is `true`, and a printed wording is present, THE Midnight_Code_Hunt SHALL show the printed wording word for word, with no change to its characters, spacing, or capitalization.
3. WHEN the app displays a heading, Part, or table title for an edition, and the Checked_Name_Entry for that edition exists and its checked flag is `false`, THE Midnight_Code_Hunt SHALL show the Option's number or letter, a single space, and the Short_Description.
4. WHEN the app displays a heading, Part, or table title for an edition, and the Checked_Name_Entry has its checked flag `true` but holds no printed wording, THE Midnight_Code_Hunt SHALL show the number or letter, a single space, and the Short_Description, and the data test SHALL report the entry as inconsistent.
5. THE Midnight_Code_Hunt SHALL use the 2026 Checked_Names_File for every step of a valid trail and the 2023 Checked_Names_File for every step of `movedFrom`.
6. THE Short_Description SHALL contain only lowercase letters, digits, spaces, hyphens, and commas, SHALL contain no NEC text quotation, and SHALL be a plain trade-language label of 80 characters or fewer.
7. FOR ALL Checked_Name_Entry values and editions, THE Midnight_Code_Hunt SHALL display text equal to the printed wording only when the entry exists, its checked flag is `true`, and a printed wording is present, and SHALL display text equal to the number or letter, a single space, and the Short_Description in every other case of an existing entry (an entry whose checked flag is `false`, or whose checked flag is `true` with no printed wording); WHEN the entry does not exist, criterion 8 applies instead (verified with fast-check, minimum 100 generated cases).
8. IF a drill references a checked-names key that has no entry in the Checked_Names_File of the right edition, THEN THE Midnight_Code_Hunt SHALL show the raw step value from the trail unchanged and continue the drill without interruption, and THE data test SHALL fail and report the drill `id`, the trail step, and the unresolved key.
9. THE Midnight_Code_Hunt SHALL show the nine Chapter Options of Table_of_Contents_Lookup with the founder-supplied labels given in Requirement 9 criterion 8, and SHALL NOT subject those labels to this printed-name rule, because they are founder labels and not printed names; the Chapter step always shows all nine of them, which is the exception to the Wrong_Option cap in Requirement 2 criterion 5.

---

### Requirement 4: Founder-Checked Filter

**User Story:** As the founder, I want only drills I have confirmed to reach the public site, and drafts to be clearly marked in my own builds, so that no unverified content is published.

#### Acceptance Criteria

1. THE Midnight_Code_Hunt SHALL provide a pure, deterministic function that takes a list of Drill_Record values (0 to 1,000 items) and a build mode (one of production, development, or test) and returns a new list of entries, each holding one Drill_Record and a `draft` boolean, without modifying the input list or any Drill_Record in it.
2. WHILE the build mode is production, THE function SHALL return only entries for Drill_Records whose `founder_checked` is exactly `true`, in the same relative order as the input list, each with `draft` set to `false`.
3. WHILE the build mode is development or test, THE function SHALL return one entry for every Drill_Record in the input list, in the input order, with `draft` set to `true` when `founder_checked` is not exactly `true` and `false` otherwise.
4. IF a Drill_Record has a `founder_checked` value that is missing or is not exactly `true`, THEN THE function SHALL treat that Drill_Record as unchecked, SHALL exclude it from the production result, and SHALL set `draft` to `true` for it in the development and test results.
5. FOR ALL lists of Drill_Records, the production result SHALL be a subset of the input list, SHALL keep the input order, and SHALL contain no Drill_Record whose `founder_checked` is not exactly `true` (verified with fast-check).
6. FOR ALL lists of Drill_Records, applying the production filter to the Drill_Records of a production result SHALL return the same result (idempotence, verified with fast-check).
7. WHILE the build mode is production and the function returns an empty list, THE Drill_Picker SHALL show a message stating that new drills are coming, with a maximum length of 120 characters, and SHALL show zero drills.
8. THE data test SHALL run `validateCodeTrail` and the `gradeTrail` checks of Requirement 17 on every Drill_Record in the Drill_Library, whatever the value of `founder_checked`, and SHALL fail with an error that names the `id` of each Drill_Record that does not pass.
9. FOR ALL lists of Drill_Records, the development and test result SHALL have the same length and order as the input list, and each entry's `draft` value SHALL be `true` if and only if the matching Drill_Record's `founder_checked` is not exactly `true` (verified with fast-check).

---

### Requirement 5: Drill Picker

**User Story:** As an electrician, I want to see the available drills and pick one, so that I can practice the kind of question I need.

#### Acceptance Criteria

1. WHEN the app loads, THE Drill_Picker SHALL list every drill returned by the founder-checked filter, each showing its `label`, in the order the filter returns them.
2. IF the founder-checked filter returns zero drills, THEN THE Drill_Picker SHALL show the message required by Requirement 4 criterion 7 (or a short "no drills available" message when the build mode is not production) and SHALL show no drill entries.
3. WHEN a drill has a saved best time for a Method, THE Drill_Picker SHALL show that best time, in minutes and seconds, next to the drill label and labeled with its Method name, for each Method that has a saved best time. Saved best times come from Timed only; Guided saves none (Requirement 19 criterion 11).
4. WHEN a drill has no saved best time for a Method, THE Drill_Picker SHALL show no best time for that Method on that drill.
5. WHEN the user activates the Timed button of a drill in the Drill_Picker (Requirement 18 criterion 1) by pointer click, touch tap, or the Enter or Space key while the button is focused, THE Midnight_Code_Hunt SHALL open the Drill_Screen for that drill. The Guided button is covered by Requirement 18 criterion 3.
6. THE Drill_Picker SHALL show one line of copy, no longer than 120 characters, stating that the drills help the user find answers in the user's own code book in less time. The picker may also show the Spanish Book Terms control and its three founder prose lines (spanish-book-terms spec), placed after the sentence of criterion 7 and the button of criterion 11 (or after the sentence alone when the button is not shown) and before the list of drills. Those lines are not counted against this criterion.
7. THE Drill_Picker SHALL show one string of two sentences, word for word: "Guided needs no book. Timed is practice with your own book."
8. WHERE a drill has `movedFrom`, THE Drill_Picker SHALL mark that drill with a visible label stating that the article moved between the 2023 and 2026 editions, and SHALL show no such label on drills without `movedFrom`.
9. WHILE the build mode is development or test and a returned entry has `draft` set to `true`, THE Drill_Picker SHALL show the Draft_Badge with the visible text "Draft" on that drill, and the badge SHALL be readable as text and not as color alone.
10. WHILE the build mode is production, THE Drill_Picker SHALL show zero Draft_Badge elements.
11. WHEN the build's drill list holds the drill with id "box-fill-4-square", THE Drill_Picker SHALL show, after the sentence of criterion 7 and before the Spanish Book Terms control, one primary button with the visible text "Try a Guided drill". WHEN the user activates it, THE Midnight_Code_Hunt SHALL open the Guided_Screen for that drill with Index Keyword Lookup selected, exactly as the Guided button on that drill's card does. WHEN that drill is not in the list, THE button SHALL NOT be shown.

---

### Requirement 6: Method Selector

**User Story:** As an electrician, I want to choose between Index Keyword Lookup and Table of Contents Lookup, so that I can use the main way first and the second way when I want it.

#### Acceptance Criteria

1. THE Method_Selector SHALL list Index_Keyword_Lookup in the first position and Table_of_Contents_Lookup in the second position, using the exact labels "Index Keyword Lookup" and "Table of Contents Lookup".
2. WHEN a drill with `index_checked` set to `true` is loaded, THE Method_Selector SHALL offer both Methods and SHALL select Index_Keyword_Lookup by default.
3. WHEN a drill with `index_checked` set to `false` is loaded, THE Method_Selector SHALL offer only Table_of_Contents_Lookup, SHALL select Table_of_Contents_Lookup, and SHALL NOT render Index_Keyword_Lookup as a choice.
4. WHILE a drill has `index_checked` set to `false`, THE Midnight_Code_Hunt SHALL display zero Index entries, zero Index heading words, and zero Index route steps for that drill.
5. THE Method_Selector SHALL describe Index_Keyword_Lookup as the main method and Table_of_Contents_Lookup as the second method, using exactly one plain sentence of at most 20 words for each Method.
6. WHEN the user chooses a Method that differs from the selected Method while the Timer is running, THE Midnight_Code_Hunt SHALL clear all picks made so far (the Keyword_Pick included), display the first step of the chosen Method, and continue the Timer without resetting or pausing it. (Timed mode. Guided mode has no Timer; Requirement 19 criterion 10 applies there.)
7. WHEN the user chooses the Method that is already selected, THE Midnight_Code_Hunt SHALL keep all picks made so far and leave the Timer unchanged.
8. THE Method_Selector SHALL expose each offered Method as a radio-style choice, exactly one of which is selected at any time, with a selected state that is distinguishable from the unselected state by a non-color indicator (such as a check mark or filled marker) in addition to any color change.
9. WHEN the user operates the Method_Selector with the keyboard, THE Method_Selector SHALL allow the arrow keys to move the selection between offered Methods and SHALL show a visible focus indicator on the focused choice.

---

### Requirement 7: Two-Minute Countdown

**User Story:** As an electrician, I want a visible 2-minute clock, so that I practice finding answers at exam and job-site speed.

#### Acceptance Criteria

1. WHEN the Drill_Screen opens, THE Timer SHALL start counting down from `TIME_LIMIT_SECONDS` (120 seconds) at the same moment the question is first displayed, and THE Timer SHALL display 2:00 at that moment.
2. WHILE the Timer is running, THE Timer SHALL update its display once per second in the form `m:ss`, showing whole seconds rounded up from the remaining time, from 2:00 down to 0:00.
3. WHILE the Timer is running, THE Timer SHALL compute remaining time from a monotonic clock reading taken at start, so that a browser tab that was hidden or throttled shows a remaining time within 1 second of the true value when the tab is visible again.
4. WHEN the user checks an answer before the remaining time reaches zero, THE Timer SHALL stop and THE Result_Screen SHALL show the elapsed time, defined as `TIME_LIMIT_SECONDS` minus the remaining whole seconds at the moment of the check, as a value from 0:00 through 2:00.
5. WHEN the remaining time reaches zero, THE Timer SHALL stop, THE Drill_Screen SHALL disable all step choices while keeping the picks already made unchanged, THE Midnight_Code_Hunt SHALL grade the picks made so far (every step with no pick, the Keyword step included, is shown as "Open — fault" for the first step that is not correct and "No power" after it, and the Overall_Result is correct only if the Keyword_Pick is correct and `gradeTrail` returned `matched` true), and THE Result_Screen SHALL show a message indicating that time ran out. A complete correct path that was not checked before expiry still grades as correct but saves no best time (criterion 7 and Requirement 12 criterion 5).
6. WHEN the remaining time reaches zero, THE Result_Screen SHALL show the elapsed time as 2:00.
7. IF the remaining time reaches zero, THEN THE Midnight_Code_Hunt SHALL save no best time for that attempt.
8. WHEN the user leaves the Drill_Screen before checking an answer, THE Timer SHALL stop and THE Midnight_Code_Hunt SHALL save no best time.
9. WHEN the user starts the same drill again, THE Timer SHALL begin again at 120 seconds, display 2:00, and show all picks cleared.
10. FOR ALL elapsed whole-second values from 0 through 120, the function that formats time SHALL return a string in the form `m:ss` (seconds always two digits, minutes one digit) that parses back to the same value (round trip, verified with fast-check).
11. THE Midnight_Code_Hunt SHALL accept the time source as an injected dependency, so that component tests can advance time by a chosen number of milliseconds without waiting in real time.

---

### Requirement 8: Index Keyword Lookup Step Flow

**User Story:** As an electrician, I want to practice the Index route from the keyword to the Index entry to the answer, so that I learn to go the way I do in the real book.

#### Acceptance Criteria

1. WHEN Index_Keyword_Lookup is the selected Method, THE Step_Flow SHALL present these steps in this order: Keyword (pick the Index heading word alone), Index (pick the entry path and the number it gives), then Section (walk the headings down to the item that holds the answer), where the Section step repeats once for each further subdivision the Option_Tree holds. The Index step is one step with one label in the interface and holds two clicks in order: first the Index entry path, then the number the Index gives.
2. WHEN a drill starts with Index_Keyword_Lookup selected, THE Step_Flow SHALL show only the Options for the Keyword step and SHALL hide the Options for every later step.
3. WHEN the user picks an Option at a step (or at the first click of the Index step) and that Option has a next level in the drill data, THE Step_Flow SHALL show the Options for the next click within 300 milliseconds (the number the Index gives, under the same Index label, after the Index entry path) and SHALL keep the Options of earlier clicks visible with the user's pick marked.
4. THE Step_Flow SHALL show each Option as a button whose graded value is the Core trail step value and whose display text follows Requirement 3.
5. THE Midnight_Code_Hunt SHALL map the steps onto Core trail levels and picks as follows: the Keyword step is the trail `keyword`, is graded by the app (Requirement 10 criterion 11), and is not passed to `gradeTrail`; the Index step holds two clicks and produces two core picks, the first click (the Index entry path) a pick of level `"index"` and the second click (the number the Index gives) the next pick, of level `"section"` or `"table"`; each lettered or numbered subdivision produces a further pick of level `"section"`.
6. THE Midnight_Code_Hunt SHALL build the picks passed to a Core `gradeTrail` call in the order the user chose them, with no reordering, no omitted picks, and no added picks.
7. THE Midnight_Code_Hunt SHALL hold each Index trail as a single leg (the `"index"` pick from the first click of the Index step, then the number the Index gives from its second click, then the subdivisions as further `"section"` steps), with the number the Index gives appearing exactly once in the trail, so that the trail passes `validateCodeTrail` with the Core as it is today.
8. WHEN the latest pick (the latest click, for the Index step) ends its path, meaning the picked Option has no next level in the drill data, THE Drill_Screen SHALL enable a "Check my answer" button.
9. WHILE no pick has been made, or the latest pick is an Option that has a next level in the drill data, THE Drill_Screen SHALL keep the "Check my answer" button disabled.
10. WHEN the user activates a click already answered (the first or second click of the Index step included), THE Step_Flow SHALL let the user change that pick, SHALL clear every later pick (changing the first click of the Index step clears the second click and every later pick), SHALL hide the Options of every click after the changed click until the user picks again, SHALL disable the "Check my answer" button, and SHALL keep the Timer running without resetting its elapsed value. (Timed mode. In Guided mode an accepted pick is final; Requirement 19 criterion 8 applies there.)
11. THE Midnight_Code_Hunt SHALL show Index entry words only from Option data on a Drill_Record whose `index_checked` is `true`.
12. THE Midnight_Code_Hunt SHALL present each lettered or numbered subdivision as its own Section step in both Methods (illustrative only and unverified: 210.52, then (C), then (1)).
13. THE Midnight_Code_Hunt SHALL NOT present a Row step, or any table walk inside a section, as a graded pick in either Method.
14. WHEN the word in the question is not the Code's word, THE Step_Flow SHALL list the trail keyword among the Keyword Options and SHALL show no text that explains the switch. (Timed mode. In Guided mode the app still generates no such text, but it shows the founder's Why_Sentence for the Keyword step when one exists; Requirement 19 criterion 17.)

---

### Requirement 9: Table of Contents Lookup Step Flow

**User Story:** As an electrician, I want the Table of Contents route Keyword, Chapter, Article, Part (when the Article has Parts), and Section, so that I can find an answer when I do not start from the Index.

#### Acceptance Criteria

1. WHEN Table_of_Contents_Lookup is the selected Method, THE Step_Flow SHALL present only the steps the user takes, in this order: for an Article with Parts, Keyword, Chapter, Article, Part, Section; for an Article with no Parts, Keyword, Chapter, Article, Section; for a Chapter 9 table, Keyword, Chapter, Table, Row.
2. THE Step_Flow SHALL choose among the branches in criterion 1 by the has-Parts marker of the Article Option the user picked (decoy Article Options included), and SHALL treat a Chapter 9 table as the branch that follows a Chapter Option whose next level is Table.
3. THE Midnight_Code_Hunt SHALL treat Keyword as the trail `keyword` (not a `gradeTrail` pick) and SHALL treat Chapter, Article, Part, and Section as `gradeTrail` picks of levels `"chapter"`, `"article"`, `"part"`, and `"section"` respectively, except that the Section step SHALL record a pick of level `"table"` where the valid trail ends at a table, and each lettered or numbered subdivision SHALL record a further pick of level `"section"`.
4. THE Step_Flow SHALL accept exactly one click per step, choosing from the Options shown at that step. (Only the Index step of Index_Keyword_Lookup holds two clicks.)
5. WHEN the user picks an Option at a step and that Option has a next level in the drill data, THE Step_Flow SHALL show the next step, and THE Step_Flow SHALL show no later step before that pick is made.
6. THE Step_Flow SHALL use the same Option layout, change rule, "Check my answer" rule, and keyword rule as Requirement 8 criteria 2, 3, 8, 9, 10, 12, 13, and 14.
7. THE Midnight_Code_Hunt SHALL NOT offer a `NO_PARTS` pick, SHALL NOT show a "None in <article>" tag, SHALL NOT show a "No Parts in this article" button, and SHALL NOT create a pick whose value is `NO_PARTS`.
8. THE Step_Flow SHALL label the nine Chapter Options exactly "Ch 1 General", "Ch 2 Plan: circuits, protection, grounding", "Ch 3 Build: wiring methods, raceways, cables, boxes", "Ch 4 Use: equipment", "Ch 5 Special occupancies", "Ch 6 Special equipment", "Ch 7 Special conditions", "Ch 8 Communications", and "Ch 9 Tables", and SHALL show them in that order.
9. WHEN the user picks a Part Option on a trail whose valid Article has no Part step, THE Midnight_Code_Hunt SHALL pass that pick to `gradeTrail` unchanged and SHALL grade the Part pick as incorrect as the Core does.
10. WHEN the Row step is reached on a Chapter 9 table, THE Step_Flow SHALL offer no Row pick, and THE Result_Screen SHALL show the Table_Walk when the Drill_Record has one.

---

### Requirement 10: Grading and Per-Step Feedback

**User Story:** As an electrician, I want each step marked right or wrong when I check my answer, so that I can see exactly where I went off the path.

#### Acceptance Criteria

1. THE Midnight_Code_Hunt SHALL grade every step after the Keyword step with the Core `gradeTrail` function and SHALL add no grading rules of its own for those steps.
2. WHEN the user checks an answer, THE Midnight_Code_Hunt SHALL build a Grading_Input from the Drill_Record and SHALL call `gradeTrail` exactly once with the user's picks (the Keyword_Pick excluded) in the order the user made them, where the `trails` of the Grading_Input are chosen as follows: (a) WHEN the Keyword_Pick matches (trimmed, case-insensitive) the keyword of at least one valid trail of the selected Method (assigned by first-step level as in Requirement 2 criterion 8), the `trails` are only the valid trails of the selected Method whose keyword equals the Keyword_Pick; (b) IF the Keyword_Pick matches the keyword of no valid trail of the selected Method, or there is no Keyword_Pick, THEN the `trails` are all valid trails of the selected Method, the call serves only to produce per-step feedback, and the Overall_Result is incorrect whatever `gradeTrail` returns.
3. WHEN Table_of_Contents_Lookup is the selected Method and the Drill_Record has `movedFrom` (one Table_of_Contents_Lookup trail for the 2023 location), THE Midnight_Code_Hunt SHALL include `movedFrom` in the Grading_Input only when the keyword of `movedFrom` equals (trimmed, case-insensitive) the Keyword_Pick and case (a) of criterion 2 applies. IF the Keyword_Pick equals the keyword of `movedFrom` but matches the keyword of no valid trail of the selected Method, THEN THE Midnight_Code_Hunt SHALL omit `movedFrom` from the Grading_Input, SHALL show the Keyword row as incorrect, and SHALL show no moved-article message.
4. WHILE Index_Keyword_Lookup is the selected Method, THE Midnight_Code_Hunt SHALL omit `movedFrom` from the Grading_Input, so that an Index_Keyword_Lookup user never receives the moved-article message.
5. IF grading runs with zero picks made (possible only when the Timer reaches zero, because the "Check my answer" button stays disabled until the latest pick ends its path), THEN THE Midnight_Code_Hunt SHALL call `gradeTrail` exactly once, SHALL show the Keyword row as "Open — fault" for the first step that is not correct and "No power" after it, SHALL show every step row as "Open — fault" for the first step that is not correct and "No power" after it (at expiry every step with no pick is shown as "Open — fault" for the first step that is not correct and "No power" after it, never as "incorrect"), SHALL show the incorrect state, SHALL keep the app running without raising an error, and SHALL keep the Drill_Record and the Method unchanged.
6. THE Midnight_Code_Hunt SHALL NOT rely on `stepResults.length` being equal to the number of trail steps, because for a trail with no `"part"` step the Core MAY add exactly one synthetic `{ level: "part", verdict: "incorrect" }` entry (placed after the first `"article"` step; if none, before the first `"section"` or `"table"` step; if none, at the end).
7. WHEN `stepResults` holds a synthetic `"part"` entry, THE Result_Screen SHALL show it as a Part row marked "incorrect", and SHALL show every other row with the verdict the Core returned for it, in the order the Core returned them.
8. THE Midnight_Code_Hunt SHALL show each Contact of the Result_Screen as exactly one of "Closed", "Open — fault", or "No power", in words and with a shape of its own in addition to color, and SHALL show a step with no pick as "Open — fault" when it is the first step that is not correct and as "No power" when it follows the fault, while the Overall_Result still follows criterion 11. The Guided_Screen keeps the verdict words "correct" and "incorrect" of Requirement 19 criterion 4.
9. WHEN the Overall_Result is correct (criterion 11), THE Result_Screen SHALL show the correct-answer state and SHALL NOT show the incorrect state.
10. WHEN `gradeTrail` returns `matched` false and `matchedMovedFrom` true, THE Result_Screen SHALL NOT show the correct-answer state, SHALL show the movedFrom message of Requirement 11 criterion 7, SHALL keep the Light unlit, and SHALL mark the fault at the first step where the picked route leaves the 2026 route (trail-rung Requirement 1 criterion 9). WHEN `gradeTrail` returns `matched` false and `matchedMovedFrom` false, THE Result_Screen SHALL show the incorrect state with the per-step verdicts from the best-matching valid trail as returned by the Core, and SHALL NOT show the movedFrom message.
11. THE Midnight_Code_Hunt SHALL treat the Keyword_Pick as correct when it matches (trimmed, case-insensitive) the keyword of at least one valid trail of the selected Method, SHALL show the result as the Keyword row, and SHALL define the Overall_Result as correct only when the Keyword_Pick is correct AND `gradeTrail` returned `matched` true when called with a Grading_Input whose `trails` are only the valid trails of the selected Method whose keyword equals the Keyword_Pick (so that the keyword and the remaining picks belong to the same trail, because `gradeTrail` does not report which trail matched).
12. FOR ALL Drill_Records and picks, calling the Midnight_Code_Hunt grading function twice with the same arguments SHALL return equal results (determinism, verified with a fast-check property test run for at least 100 generated cases).
13. FOR ALL drills with two valid trails of the same Method that have different keywords, picks built from the remaining steps of trail A with the keyword of trail B (and the reverse) SHALL give an Overall_Result that is not correct, picks built entirely from one trail (keyword and remaining steps) SHALL give an Overall_Result that is correct, and a Keyword_Pick that matches the keyword of either trail SHALL make the Keyword row correct (verified with a fast-check property test run for at least 100 generated cases).

---

### Requirement 11: Result Screen

**User Story:** As an electrician, I want a clear result with my time, the right path, and where to learn more, so that I know what to do better next time.

#### Acceptance Criteria

1. WHEN an answer is checked or the Timer expires, THE Result_Screen SHALL show the elapsed time in `m:ss` format, with minutes as one or more digits, seconds as exactly two digits from 00 to 59, and a value no greater than the Timer's configured limit.
2. WHEN the Result_Screen is shown, THE Result_Screen SHALL show the rung of the trail-rung spec: one Contact for the Keyword and one Contact for each step in the order the Core returned them, each holding its Position, the step's level, the pick the user made (or an indication that no pick was made), and its state as defined in Requirement 10. WHILE Spanish Book Terms is on, a row's pick text may be followed by the term pack's wording and edition label for that exact text, and the screen shows one read-only indicator with the fixed label (spanish-book-terms spec). With the feature off, a row shows none of this.
3. WHEN the Result_Screen is shown, THE Result_Screen SHALL show the drill `answer` and its full `citation`.
4. WHEN the Result_Screen is shown, THE Result_Screen SHALL show the drill `hint`.
5. WHEN the Result_Screen is shown, THE Result_Screen SHALL show a link to `https://sentinellearning.com` that is visible without scrolling past the action buttons defined in criterion 11.
6. WHERE the Drill_Record has a `chapterForkSentence`, THE Result_Screen SHALL show it with the Chapter Contact, and WHERE the Drill_Record has an `articleForkSentence`, THE Result_Screen SHALL show it with the Article Contact; the app SHALL show each sentence only when present and SHALL NOT generate either one.
7. WHEN `gradeTrail` returns `matchedMovedFrom` true, THE Result_Screen SHALL show a message stating that the picks match where the answer was located in the 2023 NEC.
8. WHERE the Drill_Record has an `editionNote` and `gradeTrail` returns `matchedMovedFrom` true, THE Result_Screen SHALL show the `editionNote` together with the message in criterion 7.
9. WHEN the Timer reached zero, THE Result_Screen SHALL show a message stating that time ran out, and SHALL show every step with no pick as "Open — fault" for the first step that is not correct and "No power" after it; a complete correct path not checked before expiry shows the correct-answer state per Requirement 7 criterion 5 and shows no new-best message.
10. WHEN the Overall_Result is correct, THE Result_Screen SHALL show the saved best time for the drill and Method in `m:ss` format, and IF the elapsed time is less than the previously saved best time or no best time was previously saved, THEN THE Result_Screen SHALL show a message stating that the elapsed time is a new best.
11. THE Result_Screen SHALL offer a "Try again" action that restarts the same drill with the same Method and a reset Timer, and a "Back to drills" action that returns to the drill list.
12. THE Result_Screen SHALL NOT state or imply that the user will pass any exam or achieve any score or outcome.
13. WHERE the Drill_Record has a Table_Walk, THE Result_Screen SHALL show its column, row, and value on the Row line of the path, and SHALL show no Table_Walk when the Drill_Record has none.
14. IF the Overall_Result is not correct, THEN THE Result_Screen SHALL NOT show a new-best message and SHALL NOT overwrite the saved best time for the drill and Method.

---

### Requirement 12: Best Times in localStorage

**User Story:** As an electrician, I want my best times saved on my own device, so that I can beat them next time without making an account.

#### Acceptance Criteria

1. THE Best_Times_Store SHALL save best times only in browser `localStorage`, keyed by the combination of drill `id` and Method (Index Keyword Lookup or Table of Contents Lookup), so that each drill and Method pair has its own independent best time.
2. THE Best_Times_Store SHALL send zero best-time data over the network to any server.
3. WHEN an answer is checked with the Overall_Result correct before the Timer expires, THE Best_Times_Store SHALL save the elapsed time, in seconds, for that drill and Method if no best time is saved for that pair or if the elapsed time is strictly lower than the saved best time.
4. WHEN an answer is checked with the Overall_Result correct before the Timer expires and the elapsed time is equal to or greater than the saved best time, THE Best_Times_Store SHALL leave the saved best time for that drill and Method unchanged.
5. IF the Overall_Result is not correct (including a correct path with a wrong Keyword_Pick), or IF the Timer expired before the answer was checked, THEN THE Best_Times_Store SHALL leave all saved best times unchanged.
6. FOR ALL saved best times (or none) and all non-negative elapsed times, the update function SHALL return the minimum of the two (or the elapsed time when none is saved), SHALL never return a value greater than the saved time, and SHALL be idempotent when applied twice with the same elapsed time (verified with fast-check).
7. FOR ALL valid best-time maps, writing the map to storage and reading it back SHALL return a map equal to the original (round trip, verified with fast-check).
8. IF `localStorage` is unavailable or throws on read or write, THEN THE Best_Times_Store SHALL keep best times in memory for the current visit, SHALL not throw an error to the caller, and THE Midnight_Code_Hunt SHALL display a note of no more than 100 characters stating that best times will not be saved after the visit.
9. IF a stored value is missing, is not valid JSON, or is not a finite number of seconds greater than or equal to 0, THEN THE Best_Times_Store SHALL ignore that value, treat that drill and Method pair as having no best time, and leave the other valid stored pairs unaffected.

---

### Requirement 13: Phone-First Layout and Theme

**User Story:** As an electrician on a phone at a job site, I want a screen that works one-handed and looks like Sentinel at night, so that I can drill in spare minutes.

#### Acceptance Criteria

1. THE Midnight_Code_Hunt SHALL render every screen without horizontal scrolling at every viewport width from 320 CSS pixels to 1920 CSS pixels, and SHALL reflow its layout to use the additional width at viewports wider than 320 CSS pixels.
2. THE Midnight_Code_Hunt SHALL size every tappable control to at least 44 by 44 CSS pixels and SHALL keep at least 8 CSS pixels of spacing between adjacent tappable controls.
3. THE Midnight_Code_Hunt SHALL include a viewport meta tag that sets the layout width to the device width and an initial scale of 1, and SHALL NOT disable user zoom.
4. THE Midnight_Code_Hunt SHALL use the Sentinel_Dark_Theme page background `#050607` and the State_Color_Tokens of the trail-rung spec (live, fault, dead metal, dead text, panel, plate, hairline, ink, muted), and SHALL keep primary `oklch(0.83 0.185 88)` for the focus ring, links, and the one primary action button of a screen, each defined in exactly one place as a Tailwind theme token and referenced by token name everywhere else.
5. THE Midnight_Code_Hunt SHALL draw no moon, bat, or cobweb art on any screen. The app name and the midnight-themed wording SHALL stay.
6. THE Midnight_Code_Hunt SHALL make zero external image requests and zero external font requests at runtime.
7. WHERE the user's system setting asks for reduced motion, THE Midnight_Code_Hunt SHALL stop all decorative animation within 100 milliseconds of page load, and SHALL continue to show the Timer display and the verdict text.
8. THE Midnight_Code_Hunt SHALL keep a contrast ratio of at least 4.5:1 for body text and at least 3:1 for large text (18 pt or 14 pt bold and larger) and for interface boundaries, measured against the Sentinel_Dark_Theme background and surfaces.
9. THE Midnight_Code_Hunt SHALL draw no decorative art behind or over text or a tappable control.

---

### Requirement 14: Keyboard Accessibility

**User Story:** As an electrician who uses a keyboard or a screen reader, I want every drill action to work without a pointer and to be announced, so that the app is usable for everyone.

#### Acceptance Criteria

1. THE Midnight_Code_Hunt SHALL make every control (drill buttons, Method choices, Options, "Check my answer", "Try again", "Back to drills", and links) reachable with the Tab key and Shift+Tab key, and operable with the Enter key or the Space key as applicable to the control type, with no pointer input.
2. THE Midnight_Code_Hunt SHALL keep the tab order identical to the visual left-to-right, top-to-bottom reading order on every screen.
3. WHILE a control has keyboard focus, THE Midnight_Code_Hunt SHALL display a focus indicator on that control with a contrast ratio of at least 3:1 against the adjacent background and a thickness of at least 2 CSS pixels.
4. WHEN the Left Arrow, Up Arrow, Right Arrow, or Down Arrow key is pressed while a Method choice has focus, THE Method_Selector SHALL move focus to and select the adjacent Method, wrapping from the last Method to the first and from the first to the last, as radio choices do.
5. WHEN the next step appears, THE Midnight_Code_Hunt SHALL move keyboard focus to the heading of that step within 100 milliseconds.
6. WHEN the Result_Screen opens, THE Midnight_Code_Hunt SHALL move keyboard focus to the Result_Screen heading within 100 milliseconds.
7. THE Timer SHALL expose its remaining time to assistive technology through a polite live region that announces only when the remaining time reaches 60 seconds, 30 seconds, 10 seconds, and zero, and SHALL NOT announce at any other second.
8. WHEN the Result_Screen opens, THE Midnight_Code_Hunt SHALL announce the Overall_Result (correct or incorrect, and the time remaining or time-expired status) through a polite live region within 1 second.
9. THE Midnight_Code_Hunt SHALL give each button and link an accessible name that contains its complete visible text, in the same order.
10. THE Midnight_Code_Hunt SHALL set the page language attribute to English ("en") and SHALL render exactly one level-one heading on each screen.
11. IF a control is disabled or a step is not yet available, THEN THE Midnight_Code_Hunt SHALL leave that control out of the tab order and SHALL expose its disabled state to assistive technology.

---

### Requirement 15: Switcher Link, Sentinel Link, and Footer

**User Story:** As a visitor, I want to move to the other Sentinel app and see who made this app and what it is not, so that I understand the context.

#### Acceptance Criteria

1. THE Midnight_Code_Hunt SHALL read the App 2 address from the Vite build-time environment variable `VITE_DEAD_CIRCUIT_CHECK_URL`.
2. WHERE `VITE_DEAD_CIRCUIT_CHECK_URL` is set to a value of 1 to 2048 characters that starts with `https://`, `http://`, or `/`, THE Midnight_Code_Hunt SHALL show a Switcher_Link with the visible text "Dead Circuit Check" and an href equal to that value on every screen (Drill selection, active Drill, and Result_Screen).
3. IF `VITE_DEAD_CIRCUIT_CHECK_URL` is unset, is an empty string, contains only whitespace, is longer than 2048 characters, or does not start with `https://`, `http://`, or `/`, THEN THE Midnight_Code_Hunt SHALL render no Switcher_Link element, SHALL render no link with an empty or invalid href, SHALL throw no runtime error, and SHALL render all other content of the screen unchanged.
4. WHEN a drill ends and the Result_Screen is displayed, THE Midnight_Code_Hunt SHALL show a visible link with an href of `https://sentinellearning.com` on the Result_Screen.
5. THE Midnight_Code_Hunt SHALL show the Footer_Disclaimer on every screen (Drill selection, active Drill, and Result_Screen), word for word: "Sentinel Learning is an independent study aid, not affiliated with the NFPA or any licensing board. NEC® is a registered trademark of the NFPA."
6. THE Midnight_Code_Hunt SHALL render the Footer_Disclaimer with no character added, removed, substituted, or reordered, including the ® symbol (U+00AE), so that its text content is identical to the string in criterion 5.
7. WHILE a drill timer is running, THE Midnight_Code_Hunt SHALL keep the Footer_Disclaimer visible and unchanged.

---

### Requirement 16: Content Rules

**User Story:** As the founder, I want all copy to follow the Sentinel content rules, so that the app is honest, plain, and safe to publish.

#### Acceptance Criteria

1. THE Midnight_Code_Hunt SHALL paraphrase every NEC rule and cite the article, section, or table, and SHALL contain no verbatim NEC text in UI copy, drill data, code comments, or docs.
2. THE Midnight_Code_Hunt SHALL store each value taken from an NEC table in a data file using the Core `TableValue` shape, with a `source` field naming the table and `nfpa_checked` set to `false`, and SHALL NOT hardcode table values in calculator or drill logic.
3. WHEN the founder confirms a citation or table value against the founder's NFPA 2026 source, THE Midnight_Code_Hunt SHALL treat it as verified only if its `nfpa_checked` flag is changed to `true` in the data file. Until then, every NEC citation and table-sourced value SHALL be treated as unverified.
4. THE Midnight_Code_Hunt SHALL NOT contain, in any UI copy, drill data, code comment, or doc, in any letter case, any term banned by rules 3, 4, 8, and 9 of the nec-rules steering file, or the retired method name.
5. THE Midnight_Code_Hunt SHALL NOT name a tab, a tab color, or a tab maker anywhere in UI copy, drill data, or docs.
6. THE Midnight_Code_Hunt SHALL NOT state or imply that the user will pass an exam, reach a score, or get a guaranteed outcome.
7. THE Midnight_Code_Hunt SHALL use no gendered pronouns (he, him, his, she, her, hers) or gendered terms, except official credential names such as "Journeyman Electrician".
8. THE Midnight_Code_Hunt SHALL contain no invented testimonials, quotes, reviews, endorsements, or user counts.
9. THE Midnight_Code_Hunt SHALL write UI copy in plain trade language with an average sentence length of 15 words or fewer, at a reading level of grade 5 to grade 7 as measured by the Flesch-Kincaid grade formula.
10. THE Midnight_Code_Hunt SHALL describe the benefit of the drills as finding answers in the user's own code book in less time, and SHALL NOT state any numeric time-savings figure (for example, a percentage or a number of minutes saved).
11. THE Midnight_Code_Hunt SHALL name the two methods "Index Keyword Lookup" (the main method, always listed first) and "Table of Contents Lookup" (the second method) in every place either method is named, and SHALL use no other name for either method. "Guided" and "Timed" are mode names, not method names (Requirement 18 criterion 7).
12. THE Midnight_Code_Hunt SHALL put no step count in a method name or in any UI copy, drill data, or doc. The words "at step {n}" and "Fix step {n}" on the Timed Result_Screen name one place on the rung and state no count.
13. IF UI source, drill data, or docs in `midnight-code-hunt/` contain a term from criterion 4 or 5 (matched on whole words, case-insensitive, so that "table" is not read as "tab"), a gendered pronoun from criterion 7, a pass-guarantee phrase from criterion 6, or a `fetch`-style network call, THEN THE Content_Scan_Test SHALL fail and report the file path and the matched phrase for each match. THE Content_Scan_Test SHALL keep its banned-term list, which also covers the retired method name and the step-count phrases barred by rule 9, in one test-only file that the scan itself excludes.

---

### Requirement 17: Testing

**User Story:** As a maintainer, I want automated tests that prove the drill data and the step flows work, so that bad data or a broken flow is caught before publishing.

#### Acceptance Criteria

1. THE Midnight_Code_Hunt SHALL include a data test that runs `validateCodeTrail` on every Drill_Record in the Drill_Library.
2. IF `validateCodeTrail` returns a result that is not ok for any Drill_Record, THEN THE data test SHALL fail and SHALL report the drill `id` and the Core failure `field` for each failing Drill_Record.
3. THE data test SHALL call `gradeTrail` with the picks built from every declared valid trail of every Drill_Record, using a Grading_Input that holds the trails of the Method that the trail's first step selects.
4. IF any `gradeTrail` result for a declared valid trail does not have `matched` true, THEN THE data test SHALL fail and SHALL report the drill `id` and the index of the failing trail.
5. WHERE a Drill_Record has `movedFrom`, THE data test SHALL check that `movedFrom` is a Table_of_Contents_Lookup trail and SHALL call `gradeTrail` with the picks built from `movedFrom`.
6. IF the `gradeTrail` result for `movedFrom` does not have `matched` false and `matchedMovedFrom` true, THEN THE data test SHALL fail and SHALL report the drill `id`.
7. THE data test SHALL check the rules of Requirement 2 criteria 11 to 13 and of Requirement 3 criterion 8 for every Drill_Record, and SHALL fail with the drill `id` and the rule number for each violation.
8. THE data test SHALL check that every checked-names key referenced by a drill resolves to an entry in the Checked_Names_File of the right edition (2026 for valid trails, 2023 for `movedFrom`), and SHALL fail with the drill `id` and the unresolved key for each reference that does not resolve.
9. THE data test SHALL check that every Option path in each Option_Tree ends at an Option with no next level, that every Article Option has a has-Parts marker (failing with the drill `id` and the offending Option, with no runtime default for a missing marker), that every Keyword step has at least one Option, that no Option other than the last Option of a path has an empty next level, and that every valid trail is reachable through the Option_Tree of its Method.
10. THE Midnight_Code_Hunt SHALL include component tests for Index_Keyword_Lookup that cover the Keyword, Index, and Section steps, the order of steps, the Index step as one labeled step with two clicks (the Index entry path, then the number the Index gives) and two core picks, a repeated Section step for a subdivision, changing an earlier pick (changing the first Index click clears the second click and every later pick), and the "Check my answer" button being disabled before the latest pick ends its path and enabled after.
11. THE Midnight_Code_Hunt SHALL include component tests for Table_of_Contents_Lookup that cover the branch for an Article with Parts, the branch for an Article with no Parts, the Chapter 9 table branch, the nine Chapter labels word for word, and an assertion that the app never offers a `NO_PARTS` pick.
12. THE Midnight_Code_Hunt SHALL include component tests for the Method_Selector that cover two cases: WHEN `index_checked` is true, Index_Keyword_Lookup is listed first and selected by default; WHEN `index_checked` is false, only Table_of_Contents_Lookup is offered and it is selected.
13. THE Midnight_Code_Hunt SHALL include component tests for the Timer, using a fake time source, that cover the start at 120 seconds, the display change after each 1-second advance, the Timer stopping when the user checks an answer, the expiry behavior defined in Requirement 7, and the `m:ss` display at 120, 61, 60, 9, and 0 seconds.
14. THE Midnight_Code_Hunt SHALL include component tests for the grading flow that cover a correct Keyword_Pick with a wrong path, a wrong Keyword_Pick with a matching path (Overall_Result incorrect and no best time saved), `movedFrom` passed only under Table_of_Contents_Lookup, and a synthetic Part row shown as incorrect.
15. THE Midnight_Code_Hunt SHALL include component tests for the Result_Screen that cover the elapsed time, the Keyword row, per-step verdicts, the answer with citation, the hint, the sentinellearning.com link, the Chapter_Fork_Sentence and Article_Fork_Sentence on their rows (shown only when present), the Table_Walk, and, for a Drill_Record with `movedFrom`, the movedFrom message with the `editionNote`.
16. THE Midnight_Code_Hunt SHALL include tests for the founder-checked filter and the Drill_Picker that cover the Draft_Badge in development and test builds and its absence in the production build.
17. THE Midnight_Code_Hunt SHALL include tests for the Switcher_Link that cover the set, unset, and invalid values of its configuration, and a test that asserts the Footer_Disclaimer text matches the required wording character for character.
18. THE Midnight_Code_Hunt SHALL include fast-check property tests, each run with at least 100 iterations, for the pure logic in Requirements 3, 4, 7, 10, and 12, including the two-keyword property of Requirement 10 criterion 13.
19. THE Midnight_Code_Hunt tests SHALL use fixture drills that are marked as fictional in their content and are not real NEC content, and SHALL keep them in a test-only folder that no production source file imports.
20. WHILE the Drill_Library is empty, THE data test SHALL pass with zero failures and SHALL still run criteria 1 to 9 against the fixture drills.
21. THE Midnight_Code_Hunt SHALL include a component or unit test with a fixture drill that has two valid trails of the same Method and different keywords, covering: a Keyword_Pick matching either trail's keyword shows a correct Keyword row; the keyword of trail A with the remaining picks of trail B shows an incorrect Overall_Result and saves no best time; the keyword and remaining picks of one trail show a correct Overall_Result; and a Keyword_Pick equal to the `movedFrom` keyword only shows an incorrect Keyword row and no moved-article message.

---

### Requirement 18: Modes and the Picker Entry

**User Story:** As an electrician, I want to run any drill Guided or Timed, so that I can learn a route with help first and then drill it without help.

#### Acceptance Criteria

1. THE Drill_Picker SHALL offer, for every listed drill, two buttons in this order: a button with the visible text "Guided" first, and a button with the visible text "Timed" second. Both are native `<button>` elements.
2. THE accessible name of each mode button SHALL contain its complete visible text and SHALL name the drill, so that two drills in the list never give two buttons with the same accessible name.
3. WHEN the user activates the Guided button of a drill by pointer click, touch tap, or the Enter or Space key while it is focused, THE Midnight_Code_Hunt SHALL open the Guided_Screen for that drill with the Method selected by Requirement 6 criteria 2 and 3.
4. THE Timed button SHALL open the Drill_Screen exactly as Requirement 5 criterion 5 describes, and every criterion of Requirements 7 to 12 that applies to the Drill_Screen and the Result_Screen SHALL hold unchanged for it.
5. THE Midnight_Code_Hunt SHALL change no Timed behavior: the Timer, the step flow, the change rule, the "Check my answer" rule, grading, the Result_Screen, and best times SHALL behave exactly as Requirements 7 to 12 describe. The only code the Timed path may gain is the picker entry (criterion 1), an optional starting Method passed to the Drill_Screen (Requirement 21 criterion 6), the Spanish Book Terms display path (spanish-book-terms spec), and the display path of the trail-rung spec (the rung, the banner, the Meter, the Fix_Line, the Sound_Switch, and the look). Those display paths change no Timer, grading, change rule, "Check my answer" rule, or best time.
6. THE Draft_Badge, the moved-between-editions label, and the per-Method best times of Requirement 5 SHALL show once per drill, not once per mode button.
7. "Guided" and "Timed" are Mode names. THE Midnight_Code_Hunt SHALL NOT use either word as the name of a Method, SHALL NOT rename a Method, and SHALL keep the two Method labels of Requirement 16 criterion 11 unchanged.
8. THE Midnight_Code_Hunt SHALL offer no way to switch Mode in the middle of a drill. The only Mode change is the "Run this drill Timed" button of Requirement 21.

---

### Requirement 19: Guided Mode

**User Story:** As a new learner, I want each pick marked right or wrong at once, with the reason when I get it right, so that I learn the route by working it.

#### Acceptance Criteria

1. THE Guided_Screen SHALL show the drill `question`, the Method_Selector, the Guided step flow, the rung of the trail-rung spec, and the Book Map of the book-map spec. It SHALL show no Timer, no countdown, no elapsed time, no timer announcement, and no "Check my answer" button.
2. THE Guided_Screen SHALL use the same Method_Selector as the Drill_Screen, so Requirement 6 criteria 1, 2, 3, 5, 8, and 9 and Requirement 14 criterion 4 hold for it unchanged.
3. THE Guided step flow SHALL present the same steps, in the same order, with the same labels and the same Options as Requirement 8 criteria 1 to 5 and 11 to 13 (Index Keyword Lookup) and Requirement 9 criteria 1 to 3, 7, 8, and 10 (Table of Contents Lookup). In particular: the Keyword step comes first; the Index step is one labeled step with two clicks; the Chapter step always shows the nine fixed Chapter Options; the Row line is plain text and never an Option; and the app never offers a `NO_PARTS` pick.
4. WHEN the user makes a pick, THE Guided_Screen SHALL show the Guided_Verdict for that pick within 300 milliseconds, as visible text ("correct" or "incorrect") with a non-color marker in addition to any color, and SHALL announce it through the polite live region. Only the newest pick has a Guided_Verdict line on screen. Every accepted pick also shows its Contact as "Closed" on the rung.
5. THE Midnight_Code_Hunt SHALL grade Guided picks without any grading rule of its own: (a) the Keyword pick is correct when it matches (trimmed, case-insensitive) the keyword of at least one valid trail of the selected Method, as Requirement 10 criterion 11 says; (b) any later pick is graded by one `gradeTrail` call whose picks are the accepted picks plus the new pick (the Keyword pick excluded, in click order) and whose Grading_Input holds only the valid trails of the selected Method whose keyword equals the accepted Keyword pick, with `movedFrom` omitted; the pick is correct when every one of the first N verdicts the Core returns is "correct", where N is the number of picks passed. A correct pick is therefore one that continues a valid trail of the selected Method.
6. WHEN a pick is correct, THE Guided_Screen SHALL accept it and keep it visible with a check mark; SHALL show its Why_Sentence directly after the Guided_Verdict when the Option has one, and only the Guided_Verdict when it has none; and SHALL open the next click within 300 milliseconds (the number the Index gives, under the same Index label, after the Index entry path; otherwise the next step). Focus SHALL move as Requirement 14 criterion 5 says.
7. WHEN a pick is incorrect, THE Guided_Screen SHALL NOT accept it, SHALL show the Guided_Verdict "incorrect" with one plain sentence telling the user to pick again, SHALL keep the same step open with every Option enabled, and SHALL keep keyboard focus on the Option that was activated. The app SHALL NOT show a Why_Sentence for an incorrect pick, SHALL NOT state which Option is correct, and SHALL NOT count, limit, or time wrong picks. One short playful line from the founder's fixed list MAY show under that plain sentence, in a smaller size, inside the same status element. The app keeps only its place in that list: it SHALL NOT show a number for it, SHALL NOT store it, and SHALL NOT limit any pick because of it.
8. WHILE a pick is accepted, THE Guided_Screen SHALL treat it as final: the change rule of Requirement 8 criterion 10 and Requirement 9 criterion 6 does not apply. An answered step shows only its accepted pick, its Guided_Verdict, and its Why_Sentence when present, and it offers no Option to change the pick.
9. WHEN an accepted pick has no next level (the path ends), THE Guided_Screen SHALL show that pick's Guided_Verdict and Why_Sentence, SHALL show no further step, and SHALL show an enabled button with the visible text "Show the full path". Focus SHALL move to that button. WHEN the user activates it, THE Midnight_Code_Hunt SHALL open the Guided_End_Screen. The app SHALL NOT open the Guided_End_Screen by itself, so the last Why_Sentence stays readable.
10. WHEN the user chooses a Method that differs from the selected Method, THE Guided_Screen SHALL clear all accepted picks and the newest Guided_Verdict and show the first step of the chosen Method. WHEN the user chooses the Method that is already selected, THE Guided_Screen SHALL keep everything unchanged. A Method that is not offered SHALL be ignored.
11. THE Guided mode SHALL save no best time, SHALL read and write no Best_Times_Store value, SHALL write no other `localStorage` item, and SHALL start no timer or interval, except the Sweep_Driver of the trail-rung spec on the Guided_End_Screen.
12. WHEN the user activates "Back to drills" on the Guided_Screen, THE Midnight_Code_Hunt SHALL return to the Drill_Picker and SHALL save nothing.
13. WHILE the selected Method is Table of Contents Lookup and the drill has `movedFrom`, THE Guided mode SHALL still omit `movedFrom` from every Grading_Input (criterion 5). A pick that matches only the 2023 route SHALL be shown as incorrect, with no moved-article message.
14. THE Guided_Screen SHALL show the Draft_Badge under the same rule as the Drill_Screen, and SHALL be wrapped by the same Shell: one `<h1>`, the Switcher_Link rule of Requirement 15, and the Footer_Disclaimer word for word.
15. Every control on the Guided_Screen SHALL meet Requirements 13 and 14: reachable by Tab and Shift+Tab, operable by Enter or Space, 44 by 44 CSS pixels with 8 CSS pixels between neighbors, a visible focus indicator, disabled controls natively `disabled`, and no horizontal scroll from 320 to 1920 CSS pixels.
16. THE Guided copy SHALL follow Requirement 16: plain trade language, no step count and no progress counter of any kind (for example "2 of 5"), no pass or score promise, no gendered terms, and no numeric time-savings figure. Guided prose SHALL meet the reading-level limit of Requirement 16 criterion 9. A Position number on a rung Contact, shown with no total, is not a progress counter.
17. THE Guided mode SHALL show the Why_Sentence for the Keyword step like any other step. THE app SHALL generate no text that explains why the question's word differs from the Code's word (Requirement 8 criterion 14 still bars that); only the founder's Why_Sentence may say so.

---

### Requirement 20: Why Sentences (Founder Content)

**User Story:** As the founder, I want to write one optional reason for each step of a trail, so that Guided can show why a pick is right in my words.

#### Acceptance Criteria

1. THE Option type SHALL include an optional `why` field in both the Table of Contents Option_Tree and the Index Option_Tree, on every level including the Keyword level.
2. WHERE `why` is present, THE `why` value SHALL be exactly one plain sentence of 1 to 300 characters after trimming, held to the same one-sentence rule as the fork sentences of Requirement 2 criterion 4.
3. EACH step of a valid trail corresponds to one Option on the route of that trail, so each step has at most one Why_Sentence: the Keyword, the Chapter, the Article, the Part, each Section, and the Table. The two clicks of the Index step are two steps, the Index entry path and the number the Index gives, and each has its own optional Why_Sentence. The Row line is not a step and has none.
4. `why` SHALL appear only on an Option whose role is `correct`. A `wrong` Option and a `moved` Option SHALL carry none, and the Chapter Options the app generates SHALL carry none.
5. THE Why_Sentence is founder content. THE Drill_Library SHALL contain no Why_Sentence that the founder did not supply, Kiro SHALL write none, and THE app SHALL generate none. Fictional fixtures MAY hold made-up Why_Sentences marked as fictional.
6. A missing `why` is valid. A drill with no Why_Sentence, with some, or with one on every Option SHALL pass the data test, and Guided SHALL show only the Guided_Verdict for each step that has none.
7. WHEN two trails of one Method share an Option (the same value at the same position under the same parents), they share that Option's Why_Sentence.
8. THE `why` field and the `chapterForkSentence` and `articleForkSentence` fields of Requirement 2 criterion 4 SHALL stay separate fields. THE Why_Sentence SHALL NOT be used as a fork sentence, a fork sentence SHALL NOT be used as a Why_Sentence, and Guided SHALL NOT show a fork sentence. The Result_Screen keeps showing fork sentences exactly as Requirement 11 criterion 6 says and SHALL show a Why_Sentence only in the Fix_Line of the trail-rung spec.
9. A Why_Sentence SHALL paraphrase and cite, never quote NEC text (Requirement 16 criterion 1); every NEC citation inside it is unverified until the founder confirms it. A Why_Sentence belongs to its drill, so the founder-checked filter of Requirement 4 already keeps the Why_Sentences of an unchecked drill out of a production build.
10. THE app SHALL render a Why_Sentence as plain text.
11. THE Guided mode SHALL show a Why_Sentence in two places and nowhere else: directly after the Guided_Verdict of the correct pick that accepted it (Requirement 19 criterion 6), and on that step's row of the Guided_End_Screen (Requirement 21 criterion 3). The Timed Result_Screen shows a Why_Sentence only in its Fix_Line (trail-rung spec, Requirement 3). The Drill_Picker and every other Timed screen show none.

---

### Requirement 21: Guided End Screen

**User Story:** As a learner, I want a clear end to a Guided run, with the whole path, the answer, and a way to try the same drill against the clock, so that I can move from help to practice.

#### Acceptance Criteria

1. WHEN the user activates "Show the full path" (Requirement 19 criterion 9), THE Midnight_Code_Hunt SHALL show the Guided_End_Screen for that drill and Method.
2. WHEN the Guided_End_Screen opens, THE Midnight_Code_Hunt SHALL move keyboard focus to the screen's `<h1>` within 100 milliseconds and SHALL announce through the polite live region, within 1 second, that the path is complete. The screen SHALL render exactly one `<h1>`.
3. THE Guided_End_Screen SHALL show the full path: a Keyword row first, then one row per accepted pick in click order (the two clicks of the Index step are two rows, as on the Result_Screen), each row holding the step label, the pick text from the printed-name rule of Requirement 3, and, WHERE the Option the pick resolves to has a Why_Sentence, that Why_Sentence as plain text directly under the pick (a row whose Option has none shows nothing extra: no placeholder and no empty space for it); and, WHERE the Drill_Record has a Table_Walk, the Row line with its column, row, and value as in Requirement 11 criterion 13. The Row line has no Why_Sentence. The finished path with its Why_Sentences is the worked example the user studies. WHILE Spanish Book Terms is on, a row's pick text may be followed by the term pack's wording and edition label for that exact text, and the screen shows one read-only indicator with the fixed label (spanish-book-terms spec). With the feature off, a row shows none of this.
4. THE Guided_End_Screen SHALL show the drill `answer` and its full `citation` (Requirement 11 criterion 3) and the drill `hint` (Requirement 11 criterion 4).
5. THE Guided_End_Screen SHALL show a link with an href of `https://sentinellearning.com`, visible without scrolling past the action buttons (Requirement 11 criterion 5 and Requirement 15 criterion 4).
6. THE Guided_End_Screen SHALL offer a button with the visible text "Run this drill Timed", listed before a "Back to drills" button. WHEN the user activates "Run this drill Timed", THE Midnight_Code_Hunt SHALL open the Drill_Screen for the same drill with the same Method selected, the Timer at 2:00, and all picks cleared, exactly as Requirement 7 criterion 1 describes. WHEN the user activates "Back to drills", THE Midnight_Code_Hunt SHALL return to the Drill_Picker.
7. THE Guided_End_Screen SHALL show no elapsed time, no overall "Correct" or "Incorrect" result, no banner, no score, no new-best message, no fork sentence, and no moved-article message (the only reasons shown are the Why_Sentences of criterion 3), and SHALL NOT state or imply that the user will pass any exam or reach any outcome. The rung shows the finished path as Closed with the Light lit and the Meter reading "120 V" with "Energized".
8. THE Guided_End_Screen SHALL save no best time and SHALL write nothing to `localStorage`.
9. THE Guided_End_Screen SHALL show the Footer_Disclaimer word for word and the Switcher_Link under the rule of Requirement 15, and SHALL meet Requirements 13 and 14.

---

### Requirement 22: Guided Testing

**User Story:** As a maintainer, I want Guided covered by the same kinds of tests as the other screens, so that a change cannot quietly break it or Timed.

#### Acceptance Criteria

1. THE data test SHALL check Requirement 20 criteria 2 and 4 for every Drill_Record, SHALL fail with the drill `id` and the offending Option for each violation, and SHALL still pass a drill that has no `why` field anywhere (Requirement 20 criterion 6). WHILE the Drill_Library is empty the data test SHALL pass and SHALL still run these checks against the fixture drills.
2. THE tests SHALL include fictional fixture drills, marked as fictional, covering: a drill with a Why_Sentence on every correct Option; a drill with Why_Sentences on only some Options (the Keyword Option included in one case and left out in another); a drill with none; an Index drill with a Why_Sentence on each of the two Index clicks; and a Chapter 9 table drill with a Table_Walk. Fixtures live in the test-only folder of Requirement 17 criterion 19.
3. THE tests SHALL include deliberately broken fixtures, one per Why_Sentence rule: an empty or whitespace-only `why`, a `why` over 300 characters, a `why` holding two sentences, a `why` on a `wrong` Option, and a `why` on a `moved` Option. Each must produce its expected rule code and drill `id`.
4. THE Midnight_Code_Hunt SHALL include component tests for the Guided_Screen, using fixtures, that cover for both Methods: the first step is the Keyword step; a correct pick shows its Guided_Verdict, shows its Why_Sentence when present, shows only the verdict when absent, and opens the next step; a wrong pick shows "incorrect", shows no Why_Sentence, states no correct answer, keeps the same step open, and allows a second pick; a Keyword Why_Sentence shows; the Index step as one labeled step with two clicks and a Why_Sentence on each; Table of Contents Lookup with Parts, without Parts, and the Chapter 9 table with its non-interactive Row line; accepted picks cannot be changed; the Method choice clears picks and keeps working, and the arrow keys wrap; the last correct pick shows its verdict and Why_Sentence together with "Show the full path"; and the screen shows no Timer and no "Check my answer" button.
5. THE Midnight_Code_Hunt SHALL include component tests for the Guided_End_Screen that cover: the Keyword row and one row per accepted pick in order; each row's Why_Sentence shown under its pick when the Option has one (the Keyword row and both Index rows included) and nothing extra when it has none; no Why_Sentence on the Row line; the Table_Walk Row line only when present; the answer, citation, and hint; the sentinellearning.com link above the action buttons; "Run this drill Timed" opening the Drill_Screen for the same drill and Method at 2:00; "Back to drills"; and the absence of elapsed time, overall result, fork sentences, and moved-article message, even for a drill whose `chapterForkSentence` and `articleForkSentence` are set.
6. THE Midnight_Code_Hunt SHALL include an app-level test that runs picker to Guided to end screen to Timed, with a counting `localStorage`, and asserts that Guided and its end screen write no best time and no other item, and that Timed after it still saves a best time only for a correct, checked attempt.
7. THE Midnight_Code_Hunt SHALL include picker tests covering the two buttons per drill in the order Guided then Timed, their accessible names, and a single Draft_Badge and best-time list per drill.
8. THE Midnight_Code_Hunt SHALL include accessibility tests for the Guided_Screen and Guided_End_Screen: Tab order, Enter and Space operation, focus moving to the next step heading and to the "Show the full path" button, focus staying on the Option after an incorrect pick, one `<h1>` per screen, the verdict posted to the live region, and the footer and Switcher_Link rules.
9. THE Midnight_Code_Hunt SHALL include fast-check property tests, each run with at least 100 iterations, for the Guided pure logic: the Guided_Verdict equals prefix membership in a declared valid trail of the selected Method (checked against an independent oracle); a wrong pick never changes the accepted picks; a correct pick appends exactly one pick; walking every declared trail through the Guided reducer ends the path with `matched` true from the Core; accepted picks are final; the Method choice rule; the Guided_End_Screen rows equal the accepted path, each carrying the Why_Sentence of its Option when it has one; and adding or removing `why` fields never changes any Timed grading or step-flow output.
10. THE copy tests SHALL cover the Guided strings: the labels "Guided" and "Timed" are exact and are never used as a Method name; no Guided string holds a step count or a progress counter; the reading-level and content-scan tests include the Guided strings. The position words of the trail-rung spec are not Guided strings and appear only on the Timed Result_Screen.
11. THE existing Timed tests SHALL pass without any change to what they assert about Timed grading, the Timer, the change rule, the "Check my answer" rule, and best times. The only edits allowed to existing tests are the queries that open a drill from the picker, the single Tab step that Gated Edit 3 of the spanish-book-terms spec adds to the picker keyboard test in src/ui/accessibility.test.tsx, and the edits listed in Gated Edits 2, 6, 9, 11, 12, 13, 14, 16, and 17 of the trail-rung spec and in Gated Edits 1, 2, 5, 6, and 9 of the book-map spec.

---

### Requirement 23: First Screen, Ghost Voltage, Voice, Replay, and Lights On

**User Story:** As a learner who opens the app for the first time, I want a first screen that plays a finished path, a guide who talks, a way to hear the app read aloud, and a page that lights up when I find the answer, so that I see at once what the app does and enjoy using it.

#### Acceptance Criteria

1. THE first screen (the Drill_Picker) SHALL show, in this order: the hero (a block that holds the benefit line, the note, and, WHEN the Try_Drill is listed, the "Try a Guided drill" button, beside Ghost Voltage and its speech bubble holding `PROSE.heroBubble`); WHEN the Try_Drill is listed and the drill library gives a right path for it, the demo rung; the number line (`PROSE.heroStat` followed by `FIXED.heroStatSource`); the Spanish Book Terms control with its three lines; and, WHEN drills are listed, a list heading holding `FIXED.pickerHeading` above the list. WHEN no drill is listed, the status message of Requirement 5 SHALL take the place of the heading and the list. The page `<h1>` on the picker SHALL hold `FIXED.heroHeading`, and the picker section SHALL keep the accessible name `FIXED.pickerHeading`.
2. THE demo rung SHALL be built from the Try_Drill's own data in the drill library: the app SHALL find a right path by running the Guided reducer, taking at each click the first option the reducer accepts, and SHALL hold no drill text of its own. THE demo SHALL play once when the screen opens: the contacts SHALL close one at a time, one each 750 milliseconds counted by the injected clock, and then the shared rung sweep SHALL light the answer. WHEN the user activates "Replay demo", THE demo SHALL start over. WHILE the demo plays, Ghost Voltage SHALL look idle, and once the answer is lit it SHALL look proud. THE first screen SHALL NOT turn the page's lights on.
3. WHEN the user asks for reduced motion, THE demo SHALL rest lit at once, SHALL start no interval, and SHALL show no "Replay demo" button.
4. Ghost Voltage SHALL be a small drawing with four moods: idle, happy, sass, and proud. THE drawing SHALL be hidden from assistive technology, SHALL NOT take focus, and SHALL NOT carry words of its own; its name `FIXED.ghostName` SHALL be shown beside it and hidden from assistive technology, because the words in the bubble say everything. THE guide SHALL be called "it" or by its name in every line. WHEN Ghost Voltage says something new, it SHALL bob once, and nothing about it SHALL loop. In Guided, THE guide SHALL look sassy after a wrong pick and happy after a right pick, and its bubble SHALL hold the verdict line of Requirement 19. THE app SHALL draw no moon, bat, cobweb, or pumpkin art.
5. THE header SHALL hold, in this order: the app name, the `<h1>`, the Switcher_Link, the Sound switch, and the Voice switch. THE Voice switch SHALL be a native checkbox with the role switch, named `FIXED.voiceLabel`, with a 44 pixel target, and SHALL show the value word of the Sound switch beside it. WHEN the browser cannot speak, THE Voice switch SHALL NOT be drawn, and every Voice call SHALL do nothing.
6. THE Voice state SHALL be Off on every load, SHALL be kept in memory only, and SHALL be written nowhere. THE app SHALL speak only through the browser's own `speechSynthesis`, with no key, no network call from the app, and no new dependency. WHEN the browser lists voices, THE app SHALL use the first English voice that lives on the device, else the first English voice, else no voice with the language en-US. THE app SHALL call `speechSynthesis.cancel()` before it speaks each new line, and SHALL stay quiet when a speech call fails. WHEN the user switches Voice On, THE app SHALL speak `FIXED.voiceReady` at once. WHEN the user switches Voice Off, or the provider goes away, THE app SHALL cancel what is being spoken.
7. WHILE Voice is On, THE app SHALL speak, and WHILE Voice is Off it SHALL speak nothing except the "Listen to full path" button of criterion 9: in Guided, the question and the label of the open group when the screen opens; after a right pick, the verdict line (with the founder's reason when there is one) and then the label of the next open group, or `PROSE.guidedPathComplete` when the path has ended; after a wrong pick, the plain verdict and Ghost Voltage's line; in Timed, the question and the label of the open group when the screen opens, and then the label of the open group each time it changes while the attempt runs; on the Result_Screen, the result announcement; on the Guided_End_Screen, `PROSE.endBubble`. Section numbers SHALL be read the trade's way: "314.16" is read "three fourteen point sixteen", and a mixed number such as "2-1/8" is read "2 and 1/8".
8. THE Guided_End_Screen SHALL show Ghost Voltage's bubble holding `PROSE.endBubble` and then `PROSE.guidedEndIntro`, and then the rung, which SHALL rest lit and SHALL carry a "Replay full path" button (`FIXED.replayPathButton`) WHEN motion is not reduced. WHEN the user activates it, THE contacts SHALL open, THE page's lights SHALL go out, and THE path SHALL be read aloud WHEN Voice is On; the contacts SHALL then close one at a time and the sweep SHALL light the answer again. THE Tab order of the screen SHALL be the Sound switch, "Replay full path", the Sentinel link, "Run this drill Timed", and "Back to drills".
9. WHEN the browser can speak, THE Guided_End_Screen SHALL show a "Listen to full path" button (`FIXED.listenPathButton`) after the Replay button. WHEN the user activates it, THE app SHALL read the path, one line for each contact, then the Answer line, then the Citation line, whether Voice is On or Off. WHEN the browser cannot speak, THE button SHALL NOT be drawn.
10. THE page SHALL have lights that start off. WHEN the rung on a correct Result_Screen or on the Guided_End_Screen lights the answer, THE page's lights SHALL come on, shown as a glow that fades in once. THE lights SHALL go out WHEN either screen goes away or a replay starts. A broken result SHALL NOT turn the lights on.
11. THE shared trail rung SHALL carry a static glow written only with its own `--rung-*` tokens, with no new token and no motion. THE only two motions the app adds SHALL be Ghost Voltage's single bob and the fade of the page's lights; both SHALL be switched off by the reduced-motion rule.
12. THE copy SHALL hold the founder's lines by their keys, word for word: `PROSE.heroBubble`, `PROSE.endBubble`, `PROSE.heroStat`, `FIXED.heroHeading`, `FIXED.heroStatSource`, `FIXED.ghostName`, `FIXED.replayDemoButton`, `FIXED.replayPathButton`, `FIXED.listenPathButton`, `FIXED.voiceLabel`, and `FIXED.voiceReady`. THE lines SHALL follow Requirement 16. The display font SHALL be Big Shoulders Stencil Display, pinned to an exact version, with its license text in `THIRD_PARTY_LICENSES`.

---

### Requirement 24: Path End, Index Captions, and Short Spoken Lines

**User Story:** As a learner who finds the answer in a Guided drill, I want the rung to light the moment the path is complete, the Index groups to say what they hold, the guide to speak short lines a little faster, and Timed to tell me when no pick is left, so that I always know where I stand without a screen opening by itself.

#### Acceptance Criteria

1. WHEN a right pick closes the path in a Guided run, THE rung on the Guided screen SHALL light in place as a still picture: the Light SHALL be lit, the Meter SHALL show `FIXED.meterLitReading` with `FIXED.overallCorrect`, and no contact SHALL be open. THE still picture SHALL play no sweep, SHALL start no timer, and SHALL start no interval. THE app SHALL NOT open the Guided_End_Screen by itself (Requirement 19 criterion 9 holds).
2. WHEN that right pick closes the path, THE page's lights SHALL come on, and THE app SHALL play one tone after the relay click of that pick. THE tone SHALL be played by the Guided screen and not by the rung, so it never sounds before the relay click.
3. WHILE a Guided path is open, including after a Method change that reopens it, THE page's lights SHALL be off. WHEN the user activates "Show the full path", THE page SHALL stay lit into the Guided_End_Screen. WHEN the user leaves with "Back to drills", THE lights SHALL go out.
4. WHEN a right pick closes the path, THE bubble, THE polite live region, and THE verdict line SHALL hold `PROSE.guidedPathComplete`, followed by the reason of that pick when the founder wrote one, and SHALL NOT hold `PROSE.guidedCorrectLine`. Ghost Voltage SHALL look proud. For every other right pick the line and the mood SHALL be as before: `PROSE.guidedCorrectLine` and happy. A wrong pick SHALL still look sassy.
5. WHEN the user asks for reduced motion, THE still lit rung SHALL light the Light and the page once, with no sweep. THE rung SHALL raise its energize cue once for each lit path, and THE result screen under reduced motion SHALL light the page once and not twice.
6. FOR the Index step, in Guided and in Timed, THE app SHALL show a visible caption directly above each of the two option groups: `FIXED.indexEntryGroup` above the first and `FIXED.indexNumberGroup` above the second. THE caption SHALL be hidden from assistive technology, because the name of its group already says the same words, and each group SHALL keep its `aria-label`. THE captions SHALL add no heading and no click: choosing the Index entry and then the number the Index gives SHALL still be one click each.
7. WHILE Voice is On, THE app SHALL speak, after a right pick in Guided, `PROSE.spokenRight`, then the reason when there is one, then `PROSE.guidedPathComplete` or the label of the next open group; AND after a wrong pick, `PROSE.spokenWrong` and Ghost Voltage's line. THE screen SHALL keep its full sentences. THE exported `VOICE_RATE` SHALL be at least 1.05 and at most 1.1, and every utterance SHALL use it, so section numbers stay clear.
8. WHEN, in Timed, the attempt can be checked and no group waits for a pick, whether the path is full or ends in a dead end, THE app SHALL show `PROSE.timedPathEnd` directly above the "Check my answer" button, and the button SHALL carry a still glow (the class `mch-check-ready`, a box shadow with no motion). THE line SHALL be the same for a right path and a dead end, so it gives nothing away. WHILE Voice is On, THE app SHALL speak the line once when the path ends. WHEN a pick opens a group again, THE line and the glow SHALL go away.
9. THE edition note `FIXED.movedLabel` on a drill card SHALL sit under the card's buttons, so the buttons of every card line up in every card width.
10. THE copy of this requirement SHALL hold its founder lines by their keys, word for word: `PROSE.timedPathEnd`, `PROSE.spokenRight`, and `PROSE.spokenWrong`. THE app SHALL add no keyframe, animation, or transition for it.

### Requirement 25: One Audio Switch and the Two-App Pill

**User Story:** As a learner, I want one Audio switch for every sound and one clear way to reach the other app, so that I can mute the app in one tap and the two apps feel like one product.

#### Acceptance Criteria

1. THE app SHALL take Ghost Voltage, its bubble row, the Audio state, the Audio switch, and the two-app pill from `@sentinel/ghost-voltage`, and SHALL hold no copy of them. THE app SHALL pass the guide's name `FIXED.ghostName` to every bubble row, and SHALL set the seven --ghost-* tokens in `src/styles/index.css`.
2. THE header SHALL hold, in this order: the app name, the `<h1>`, the Audio switch, and the pill. THE pill SHALL be the last item of the header.
3. THE Audio switch SHALL be the first item in the Tab order on every screen. IT SHALL be one native checkbox with the role switch, named `FIXED.audioLabel` ("Audio"), with the visible value word `FIXED.soundOn` or `FIXED.soundOff` hidden from assistive technology and a 44 pixel target. IT SHALL be drawn whether or not the browser can speak.
4. THE Audio state SHALL be On at every load, SHALL be kept in memory only across screens, and SHALL be written to no storage and no cookie.
5. WHILE Audio is On, THE cues and the spoken lines SHALL play as Requirements 23 and 24 of this file and Requirement 4 of the trail-rung spec say. WHILE Audio is Off, nothing SHALL play and nothing SHALL be spoken, except the line the user asks for with "Listen to full path".
6. WHEN the user turns Audio On, THE app SHALL speak `FIXED.voiceReady`.
7. BECAUSE browsers play sound only after a user gesture, THE first tap or key press SHALL unlock the cues, and no cue SHALL play at load or on a Timed pick.
8. THE pill SHALL show `FIXED.appTitle` as the current app (with aria-current, not a link) and `FIXED.switcherLinkText` as a link to `VITE_DEAD_CIRCUIT_CHECK_URL`. WHEN no valid address is set, THERE SHALL be no pill at all, and Requirement 15 criterion 3 holds.
9. THESE criteria SHALL be checked by `AudioSwitch.test.tsx` (T1), `AppSwitcher.test.tsx` (T2), `alias.ghost-voltage.smoke.test.ts` (T3), and the edited tests `ghostVoice.test.tsx`, `replay.test.tsx`, `accessibility.test.tsx`, `pathEnd.test.tsx`, `DrillScreen.rung.test.tsx`, `GuidedScreen.rung.test.tsx`, and `GuidedEndScreen.rung.test.tsx`.

### Requirement 26: Ghost Voltage's Run, the Tips, and the Drill Link

**User Story:** As a learner, I want to watch Ghost Voltage work a drill in the code book, get a tip for the group I am on, and open a drill from a link, so that I can see a worked example, then try it myself.

#### Acceptance Criteria

1. THE Guided_Screen SHALL show, right after the step flow and its bubble, one run button and one "Where do I look?" button (`FIXED.whereLookButton`), each with a 44 pixel target. THE run button SHALL be one element whose text changes: `FIXED.watchGhostButton` ("Watch Ghost run it") when the run is off, `FIXED.letMeTryButton` while it runs, and `FIXED.yourTurnButton` once the path is lit. WHEN the path has ended and the run is off, THERE SHALL be no run button.
2. WHEN the user presses "Watch Ghost run it", THE app SHALL speak `PROSE.ghostRunStart` and then the label of the open group, SHALL show `PROSE.ghostRunStart` in Ghost Voltage's bubble with the happy mood, SHALL post it to the live region, SHALL change the run button to "Let me try it", and SHALL hide "Where do I look?".
3. WHILE the run runs, THE app SHALL wait after each spoken line, 450 milliseconds for each word just said and at least 2,500 milliseconds while Audio is On and the browser can speak, and 1,500 milliseconds otherwise. THEN it SHALL mark the next right Option with a still ring for 900 milliseconds, then pick that Option. THE injected clock SHALL count every wait (`useClock()` and `clock.setInterval`).
4. EACH pick of the run SHALL be judged, shown, announced, voiced, and drawn exactly as the pick of a learner, with the same verdict line, relay click, and Light.
5. WHEN the last pick lights the path, THE run button SHALL become "Your turn". AFTER the last line is read, THE app SHALL show `PROSE.ghostRunEnd` with the proud mood, say it, and post it to the live region. THE app SHALL NOT open the Guided_End_Screen by itself (Requirement 19 criterion 9 holds).
6. THE run SHALL stop where it is WHEN the user presses "Let me try it", makes a pick, chooses another Method, or leaves with Back. WHEN it stops, THE ring and the run's line SHALL go, and no interval SHALL stay running.
7. WHEN the user presses "Your turn", THE app SHALL start the same drill over with the Method the run used, SHALL read the question and `FIXED.stepKeyword`, SHALL turn the page's lights off, SHALL show no closed contact, and SHALL move focus to the first step heading. WHEN it is pressed before the hand-back line, THE hand-back line SHALL NOT come.
8. BEFORE the first pick, THE bubble SHALL hold the tip for the open group. WHEN the user presses "Where do I look?", THE bubble SHALL show the tip for the open group with the idle mood, THE live region SHALL post it, and THE voice SHALL say it. THE tips are `PROSE.tipKeyword`, `PROSE.tipIndexEntry`, `PROSE.tipIndexNumber`, `PROSE.tipChapter`, `PROSE.tipArticle`, `PROSE.tipPart`, `PROSE.tipSection`, and `PROSE.tipTable`, for the groups Keyword, Index entry, Number the Index gives, Chapter, Article, Part, Section, and Table. AFTER each pick, THE bubble SHALL hold the verdict line again.
9. WHEN the Drill_Picker lists the Try_Drill, THE hero SHALL show a second button, `FIXED.watchGhostButton`, right after the "Try a Guided drill" button. IT SHALL NOT be primary, and the Try button SHALL stay the only primary button. WHEN the Try_Drill is not listed, THERE SHALL be no such button. WHEN the user presses it, THE app SHALL open the Try_Drill's Guided screen with Index Keyword Lookup and the run started: the start line, the question, and `FIXED.stepKeyword` are spoken in that order.
10. WHEN the address holds "?drill=<id>" and the id is exactly one the picker lists, THE app SHALL open that drill's Guided screen. FOR any other address, including an empty id, an id in other letters, an id with extra characters, and "?drills=<id>", THE app SHALL open the Drill_Picker, as before.
11. THE Guided_Screen SHALL start an interval only while the run runs. A Guided screen that has not run starts none.
12. THE copy SHALL be the founder's fourteen lines of Dec 1, 2026, word for word, kept in `PROSE` (the two run lines and the eight tips) and `FIXED` (the four button texts). THE ring SHALL be drawn by one rule in `src/styles/index.css` with a box-shadow, and SHALL use no keyframe, animation, or transition.
13. THESE criteria SHALL be checked by `ghostRun.property.test.ts` (GR-1 and GR-2), `ghostRun.test.tsx` (GR-3 to GR-9), `deepLink.test.ts` (DL-1), `App.deepLink.test.tsx` (DL-2), and the edited test `DrillPicker.try.test.tsx`.

### Requirement 27: Ghost Voltage's Presenter Run

**User Story:** As a learner, I want Ghost Voltage to say a short opening line, work the drill without reading out each pick, make one wrong pick on purpose, and close with one line, so that I can watch the whole path and hear only what matters.

#### Acceptance Criteria

1. WHEN the user presses "Watch Ghost run it", from the Guided screen's button or from the first screen's button, THE app SHALL say only `PROSE.ghostRunStart` (not the question and not the label of the open group), SHALL show it in Ghost Voltage's bubble with the happy mood, and SHALL post it to the live region.
2. WHILE the run runs, EACH pick SHALL be judged, announced, and drawn exactly as the pick of a learner, with the relay click, the drop cue, the Light, and the tone, and SHALL be silent: Ghost Voltage says only its three lines. THE bubble SHALL keep the line Ghost Voltage is saying, and no verdict line SHALL show.
3. WHILE the run runs, WITH Audio On or Off, EACH right pick SHALL come 1,500 milliseconds after the move before it, and the ring SHALL mark the Option for 900 milliseconds before the pick.
4. WHEN the next right pick is the one that ends the path, AND the start line is finished, THE app SHALL say `PROSE.ghostRunMid`, show it with the sass mood, and post it to the live region.
5. WHILE the middle line is said, THE run SHALL make one wrong pick on purpose: 600 milliseconds after the line begins, the ring SHALL mark the first Option the Guided judge calls incorrect for 900 milliseconds, and the run SHALL pick it. THE Option SHALL be marked incorrect, the drop cue SHALL play, and the live region SHALL post the verdict, as for a learner. WHEN the open click offers no wrong Option, THE run SHALL skip this pick. THEN THE run SHALL mark the right Option 1,500 milliseconds later, for 900 milliseconds, and pick it.
6. THE last right pick SHALL NOT come before the middle line is finished.
7. A line SHALL count as finished: WITHOUT speech, 1,500 milliseconds after it began; WITH speech, when `useAudio().busy()` is false, but not before 500 milliseconds and not before 150 milliseconds for each word; and always after twice the word wait of Requirement 26 criterion 3, so that a voice that never ends cannot stop the run. THE run SHALL check this every 100 milliseconds with the injected clock, and only while the run runs.
8. WHEN the last pick lights the path, THE app SHALL wait 600 milliseconds, then show `PROSE.ghostRunEnd` with the proud mood, say it, and post it to the live region. WHEN the user presses "Your turn" sooner, THE line SHALL NOT come.
9. WHEN the user presses "Let me try it", chooses another Method, or leaves with Back, THE line Ghost Voltage is saying SHALL stop. WHEN the user presses "Your turn" or makes a pick, THE run SHALL stop, and a pick of the learner SHALL be spoken as before.
10. WHILE the run runs, THE page SHALL follow it: the range from the last step heading to the lower edge of the Book Map SHALL be moved into the window with 16 CSS pixels of room. WHEN the range fits the window, THE page SHALL move just enough to show it. WHEN it does not fit, THE page SHALL place the heading 16 CSS pixels below the top of the window. THE move SHALL be smooth, and at once under reduced motion. WHILE the run is off, THE page SHALL NOT be moved.
11. THE copy SHALL be the three lines of the founder's call of Dec 1, 2026 (job W2), word for word, kept in `PROSE.ghostRunStart`, `PROSE.ghostRunMid`, and `PROSE.ghostRunEnd`.
12. THE ghost-voltage package SHALL offer `busy()` (criterion 10 of its Requirement 4, checked by GV-3), and nothing else in the packages SHALL change.
13. THESE criteria SHALL be checked by `presenterRun.test.tsx` (GR-10 to GR-12), `presenterRun.property.test.ts` (GR-13), the edited tests GR-4, GR-5, and GR-8 of `ghostRun.test.tsx`, and GV-3 of the ghost-voltage package.

---

## Guided mode: conflicts with earlier requirements

Each conflict is listed first, then the resolution used above.

| # | Earlier requirement | Conflict with Guided | Resolution |
|---|---|---|---|
| 1 | Introduction: "the app gives no beginner hand-holding" (also in `product.md`) | Guided is built to help new learners | The sentence now applies to Timed. Guided gives step feedback but teaches no electrical terms. `product.md` was updated to match: both modes for every drill, and the hand-holding and countdown wording kept for Timed. |
| 2 | Introduction and Glossary: the Drill_Screen "works against a 2-minute countdown" | Guided has no countdown | Drill_Screen is now the Timed screen. Guided has its own Guided_Screen (Requirement 19). |
| 3 | 5.1, 5.5: a drill is one button that opens the Drill_Screen | Each drill now needs a Guided and a Timed entry, Guided first | 5.5 is scoped to the Timed button. Requirement 18 adds the two buttons. Picker tests change only in how they find the Timed button. |
| 4 | 5.3, 12.1: best times per drill and Method | Guided saves no best time | Best times are Timed only. No Guided key exists in storage (19.11, 21.8). |
| 5 | 6.6, 6.7: Method switch "while the Timer is running" keeps the Timer | Guided has no Timer | Same clearing rule without a Timer (19.10). Selector unchanged (19.2). |
| 6 | 8.8, 8.9, 9.6: "Check my answer" ends the attempt | Guided checks each pick at once and has no Check button | Guided ends with "Show the full path" after the last correct pick (19.9). |
| 7 | 8.10, 9.6: the user can change any answered pick and later picks clear | Guided gives a verdict per pick; a correct pick is already known to be right | An accepted pick is final in Guided (19.8). A wrong pick is never accepted, so there is nothing to change. Timed keeps the change rule. |
| 8 | 8.14: the Step_Flow shows no text that explains a keyword switch | The Keyword step may now show the founder's Why_Sentence, which could explain a switch | 8.14 still bars app-generated text. Only a founder-written Why_Sentence may show it, and only in Guided (19.17). |
| 9 | 10.1: only the Core grades steps after the Keyword | Guided needs a verdict per pick | Guided grades each pick with one `gradeTrail` call and adds no rule of its own (19.5). |
| 10 | 10.3: `movedFrom` is included under Table of Contents Lookup when the keyword matches | A 2023-route pick in Guided would need its own message | Guided omits `movedFrom`, so such a pick is plain "incorrect" (19.13). Easy to extend later if the founder wants a message. |
| 11 | 2.4: "no other fork field" | A new per-step sentence field | `why` is not a fork field; 2.4 says so. The two fork fields and `why` stay separate (20.8). |
| 12 | 16.11, 16.12: method names; no step count in any copy | New mode names and new per-pick copy | Guided and Timed are Modes, never Method names (18.7). No progress counter (19.16). |
| 13 | 14.5, 14.6, 14.8: focus and announcements for the Drill_Screen and Result_Screen | New screens | Same rules, plus focus stays on the Option after an incorrect pick (19.7), and the verdict is announced (19.4, 22.8). |
| 14 | 11 (Result_Screen): elapsed time, overall result, per-step verdicts, Try again | The Guided_End_Screen has none of the timing or grading parts | The Guided_End_Screen is a separate screen (Requirement 21). The Result_Screen is unchanged. |

No earlier requirement is removed.

---

## Founder decisions recorded

- Modes (Guided): every drill runs Guided (listed first) or Timed. Guided has no countdown and saves no best time; each pick gets an immediate verdict; a correct pick shows the founder's why sentence when there is one and opens the next step; a wrong pick says so and lets the user pick again at that step. Timed is unchanged.
- Why sentences: one optional founder-written sentence per step of a trail, the Keyword step included. Kiro writes none. A step with none shows only the verdict.
- Guided end screen: it shows each step's why sentence on that step's row, so the finished path with its reasons is the worked example the user studies. Fork sentences and the moved-article message stay off it.
- Fork sentences: `chapterForkSentence` and `articleForkSentence` stay separate from `why`. They are per drill, shown only on the Timed Result_Screen, and Timed must not change.
- Names: the two methods are Index Keyword Lookup (listed first, main, selected by default) and Table of Contents Lookup (second); the retired method name is gone everywhere.
- Steps taken only: only the steps the user takes are shown; the app never offers `NO_PARTS`, and Row and table walks are not graded picks.
- Graded keyword: the app grades the keyword pick (trimmed, case-insensitive) in both Methods; the Overall_Result needs a correct keyword and a `gradeTrail` match.
- Single-leg Index trail: an Index trail is one leg (index, the number it gives once, then subdivisions as further section steps).
- Shared checked-names file per edition: one file for 2023 and one for 2026, referenced by drills, not markers inside each drill.
- Draft badge: a drill with `founder_checked` false shows a "Draft" badge in development and test builds; production hides it.
- movedFrom shape: `movedFrom` is one Table_of_Contents_Lookup trail for the 2023 location, passed to `gradeTrail` only under Table_of_Contents_Lookup.
- Keyword with several trails (resolved): keyword is correct if it matches any valid trail of the chosen method; the drill is fully matched only when the keyword and the remaining picks belong to the same trail.
- Annex and Article 90: the data model supports them; no special screens until a drill needs one.
- Wrong-option cap (resolved): the 0 to 6 cap applies to every step except the Chapter step of Table of Contents Lookup, which always shows the nine fixed founder-supplied Chapter options.
- Expiry grading (resolved): at expiry the picks made so far are graded, steps with no pick show "not answered", and the Overall_Result is correct only with a correct Keyword_Pick and `matched` true; an unchecked complete correct path grades correct but saves no best time.
- Index step (resolved): the Index step is one labeled step with two clicks (entry path, then the number it gives) and two core picks; the change rule and "Check my answer" rule apply per click.
- Missing checked-name entry (resolved): the number-plus-Short_Description fallback applies only to an existing entry with its checked flag false; a missing entry shows the raw step value and fails the data test.

## Open questions for the founder

None of the earlier decisions is open. The following Guided choices were made by Kiro to complete the spec. Each is a default the founder can reverse; none blocks the build.

1. Ending: Guided ends on a "Show the full path" button after the last correct pick, so the last Why_Sentence stays readable. The alternative is to open the end screen by itself.
2. Accepted picks are final in Guided. A wrong pick is never accepted, so there is nothing to undo.
3. "Run this drill Timed" keeps the Method the user was using in Guided.
4. Guided ignores `movedFrom`: a pick that matches only the 2023 route is plain "incorrect". A moved-article message in Guided can be added later.
5. Two valid trails that share an Option share its Why_Sentence (Requirement 20 criterion 7).

---

## Founder change of Nov 29, 2026: conflicts with earlier requirements

The founder's call of Nov 29, 2026 (first screen, Ghost Voltage, Voice, Replay, and lights on) overrides the guards below. Each conflict is listed first, then the resolution used above. The test file that holds each guard states the requirement it validates in its header comment.

| # | Earlier requirement | Conflict | Resolution |
|---|---|---|---|
| 1 | MU-D3 (`SoundSwitch.test.tsx`, Requirement 4 criteria 10 to 21 and Requirement 6 criteria 7 and 8 of the trail-rung spec): the Sound switch is the last item of the header | Voice is drawn after Sound, so Sound is no longer the last item when Voice is drawn | The founder's call of Nov 29, 2026. Voice is drawn only when the browser can speak, and jsdom cannot, so `SoundSwitch.test.tsx` is not edited. `ghostVoice.test.tsx` checks the new order. |
| 2 | MU-D4 (`GuidedEndScreen.rung.test.tsx`, Requirement 9 of the trail-rung spec): the rung sits right under the intro line | The intro line moves into Ghost Voltage's bubble, and the rung sits in the replay block | The founder's call of Nov 29, 2026. The test now checks the bubble, the replay block that follows it, and the rung as that block's first child. The rung still comes before the path list. |
| 3 | MU-D7 (`DrillPicker.try.test.tsx`, Requirements 3.12, 4.1 to 4.5, and 9.7 of the book-map spec): the order of the first screen and no svg on the picker | The hero, the demo rung, the number line, and the list heading change the order, and Ghost Voltage and the demo rung are svg | The founder's call of Nov 29, 2026. The order test and the svg test are rewritten for Requirement 23 criterion 1. |
| 4 | MU-D11 (`trailRung.look.test.ts`, Requirement 7 of the trail-rung spec): no svg in the Shell on the picker | Ghost Voltage and the demo rung are drawn on the picker | The founder's call of Nov 29, 2026. The test now allows only Ghost Voltage and svg inside the replay block, and none in the header. The moon, bat, and cobweb tests stay. |
| 5 | MU-D20 (`trailRung.sound.test.ts`, Requirement 4 criteria 5 and 15 of the trail-rung spec): the sweep is the only motion | Ghost Voltage's bob and the fade of the page's lights are motion | The founder's call of Nov 29, 2026. The test strips only those two motions from `index.css` and still bars every other keyframe, animation, and transition. A new test, "loops nothing", bars the word infinite in every sheet. |
| 6 | Spanish Book Terms D1 (`SpanishTerms.test.tsx`): with the feature off, the picker is what it was | The picker now starts with the hero and the number line and holds a list heading | The founder's call of Nov 29, 2026. The off-state test expects the new child tags and the benefit and the note inside the hero copy. |
| 7 | Spanish Book Terms D8 (`SpanishTerms.test.tsx`): the three lines sit at positions 2 to 4 of the picker's paragraphs | The number line is now the first paragraph | The founder's call of Nov 29, 2026. The test reads the three lines at positions 1 to 3. |
| 8 | Spanish Book Terms D11 (`SpanishTerms.test.tsx`): the control adds no heading, so the picker holds one heading | The list heading is a second heading | The founder's call of Nov 29, 2026. The test expects two headings, the page heading and the list heading, and the control adds none. |
| 9 | Spanish Book Terms D17 (`SpanishTerms.test.tsx`): the control follows the two existing lines and comes before the list | The hero copy, the number line, and the list heading change the neighbors of the control | The founder's call of Nov 29, 2026. The test expects the hero copy, the number line, the control and its three lines, the list heading, and the list. The checkbox stays the section's first focusable and the page's second Tab stop. |
| 10 | The font pin test (`scripts/check-fonts.test.ts`, Requirements 7.5 to 7.8 and 12.13 of the trail-rung spec): two font packages, and no other | Big Shoulders Stencil Display is a third font package | The founder's call of Nov 29, 2026. The test lists the third package, pins it to exactly 5.3.0, checks its license text in `THIRD_PARTY_LICENSES`, and allows it as the third font package. |
| 11 | Requirement 22 criterion 11 of this file: the only edits allowed to existing tests are the queries that open a drill, one Tab step, and the Gated Edits it names | The edits in rows 3 to 10 are not on that list, and the picker page heading and the Guided end screen Tab order also change | The founder's call of Nov 29, 2026. The heading checks in `App.guided.test.tsx` and `accessibility.test.tsx` expect `FIXED.heroHeading`, the Guided end screen Tab test expects five stops, and `contrast.test.ts` adds the two new background tokens. No assertion about Timed grading, the Timer, the change rule, the "Check my answer" rule, or best times changes. |

No earlier requirement is removed.

---

## Founder change of Nov 30, 2026: conflicts with earlier requirements

The founder's call of Nov 30, 2026 (the end of a Guided path, Index captions, short spoken lines, and the Timed path-end line) overrides the guards below. Each conflict is listed first, then the resolution used above.

| # | Earlier requirement | Conflict | Resolution |
|---|---|---|---|
| 1 | Requirement 10 criterion 9 of the trail-rung spec, with its Open Question 9 answer (a), and MU-D5b (`GuidedScreen.rung.test.tsx`): the rung on the Guided screen stays unlit until the end screen | The last right pick now lights the rung in place | The founder's call of Nov 30, 2026. The test "closes one contact for each accepted pick and keeps the rung dim until the end screen" is split in two: the rung stays dim while the path is open, and it is lit when the last pick closes the path. |
| 2 | Requirement 4 criterion 18 of the trail-rung spec: on the Guided screen only the relay click and the drop play (criterion 16 of the same requirement asks for one tone when the Light comes on) | The last right pick now plays one tone after its relay click | The founder's call of Nov 30, 2026. `pathEnd.test.tsx` checks that the cues end with relay and tone, with exactly one tone. |
| 3 | Requirement 23 criterion 4 of this file: Ghost Voltage looks happy after a right pick | Ghost Voltage looks proud once the path is complete | The founder's call of Nov 30, 2026. `pathEnd.test.tsx` checks happy after the first right pick and proud at the end. |
| 4 | Requirement 23 criterion 7 of this file: the spoken verdict is the verdict line, and Timed speaks only the question and the labels | The spoken verdicts are `PROSE.spokenRight` and `PROSE.spokenWrong`, and Timed now speaks `PROSE.timedPathEnd` | The founder's call of Nov 30, 2026. `ghostVoice.test.tsx` checks the short lines, the line at the end of the path, and the rate. |
| 5 | Requirement 23 criterion 10 of this file: the page's lights come on only from a correct result or the Guided_End_Screen | The page's lights come on from the Guided screen and stay on into the end screen | The founder's call of Nov 30, 2026. `replay.test.tsx` expects the page lit as soon as the end screen opens, and `pathEnd.test.tsx` checks the lights at the last pick, after a Method change, and after Back. |
| 6 | Requirement 22 criterion 11 of this file: only the edits it names are allowed to existing tests | The edits to `ghostVoice.test.tsx`, `replay.test.tsx`, and `GuidedScreen.rung.test.tsx` are not on that list | The founder's call of Nov 30, 2026. Each edit is named in rows 1, 3, 4, and 5. No assertion about Timed grading, the Timer, the change rule, the "Check my answer" rule, or best times changes. |

The Guided screen still starts no interval (MU-D14 and Requirement 10 criterion 11 of the trail-rung spec hold), and the app still never opens the Guided end screen by itself (Requirement 19 criterion 9 holds). No earlier requirement is removed.

---

## Founder change of Nov 30, 2026 (job A2a): conflicts with earlier requirements

The founder's call of Nov 30, 2026 (items 3 and 5: one Audio switch and the two-app pill) overrides the guards below. Each conflict is listed first, then the resolution used in Requirement 25.

| # | Earlier requirement | Conflict | Resolution |
|---|---|---|---|
| 1 | Requirement 4 criterion 10 of the trail-rung spec, MU-D3, and row 1 of the Nov 29 table: the Sound_Switch is the last item of the header | The Audio switch and the pill share the header, and the pill is the last item | The Audio switch comes right after the `<h1>`, and the pill is last. |
| 2 | Requirement 4 criterion 11 of the trail-rung spec: the label "Sound" | The one switch covers the cues and the voice | The label is "Audio" (`FIXED.audioLabel`). The key `soundLabel` stays, because a copy test pins it. |
| 3 | Requirement 4 criterion 12 of the trail-rung spec: Sound is Off on every fresh load | Audio starts On | Audio is On on every load. Criteria 13 and 18 of the same requirement still hold. |
| 4 | Requirement 23 criterion 5: the header order with the Switcher_Link, Sound and Voice, and the Voice switch named `FIXED.voiceLabel` | The Voice switch is gone and the pill replaces the link | The header holds the app name, the `<h1>`, Audio, then the pill. There is no Voice switch. |
| 5 | Requirement 23 criterion 6: Voice is Off on every load | Audio, and so the voice, starts On | Audio is On on every load, and the memory-only rule holds. |
| 6 | Requirement 23 criterion 7: WHILE Voice is On or Off | There is no separate Voice state | The one Audio state governs both the cues and the voice. |
| 7 | Requirement 15 criterion 2: a Switcher_Link with the visible text "Dead Circuit Check" | The link now sits in the pill beside this app's name | The pill holds this app's name and that same link. |
| 8 | Requirement 22 criterion 11: the edits allowed to existing tests | The edits below are not on that list | Each edit is named. `resultHarness.tsx` and `GuidedEndScreen.rung.test.tsx` use the package's provider and set Audio to the value the test asks for. `DrillScreen.rung.test.tsx`, `GuidedScreen.rung.test.tsx`, and `pathEnd.test.tsx` expect the Audio switch to be checked instead of clicking it. `accessibility.test.tsx` names the switch "Audio". `ghostVoice.test.tsx` and `replay.test.tsx` become Audio tests. `DrillPicker.try.test.tsx` and `trailRung.look.test.ts` use the class gv-ghost. `trailRung.gates.test.ts` lists `AudioSwitch.test.tsx`. `trailRung.sound.test.ts` also scans the package. No assertion about Timed grading, the Timer, the change rule, the "Check my answer" rule, or best times changes. |

The founder's call of Nov 30, 2026 (items 3 and 5, approved with "yes to all 18") removes no earlier requirement.

---

## Founder change of Dec 1, 2026 (job W1): conflicts with earlier requirements

The founder's call of Dec 1, 2026 (approved on all 14 lines of copy, with Ghost Voltage's run, a ring on the Option it is about to pick, a first-screen button, and the drill link) overrides the guards below. Each conflict is listed first, then the resolution used in Requirement 26.

| # | Earlier requirement | Conflict | Resolution |
|---|---|---|---|
| 1 | Requirement 19 criterion 11 and MU-D14 (`GuidedScreen.rung.test.tsx`): Guided starts no timer or interval | The run waits between its lines and its picks | The run's waits use the injected clock and run only while the run runs. A Guided run without it starts none, and MU-D14 holds unchanged. |
| 2 | Requirement 19 criterion 7: the app never states which Option is correct | The run marks and picks the right Option | Only the run, which the learner asks for, shows a right Option. After a wrong pick the app still names none. |
| 3 | Requirement 23 criterion 4: in Guided the bubble holds the verdict line | The bubble also holds tips and the run's lines | Before the first pick, after "Where do I look?", and at the start and end of the run it holds a tip or a run line, and after each pick the verdict line again. |
| 4 | Requirement 23 criterion 7: what Guided speaks | The tip and the two run lines are new spoken lines | They are spoken only while Audio is On. |
| 5 | Requirement 23 criterion 1 and Requirement 5 criterion 11: the hero holds the benefit line, the note, and the "Try a Guided drill" button | A second button joins the hero | The second button follows the Try button, and the Try button stays the only primary button. |
| 6 | Requirement 5 criterion 1: the app opens on the Drill_Picker | A link can open a Guided screen | Only an exact listed id in "?drill=" opens a Guided screen. Any other address opens the Drill_Picker. |
| 7 | Requirement 22 criterion 11: the edits allowed to existing tests | The hero order test lists a new button | `DrillPicker.try.test.tsx` lists the new button in the hero order, and no other assertion changes. |
| 8 | The content scan of `.tsx` files (`trailRung.sound.test.ts` and the job's rules): no animate-, duration-, or ease- class and no word for a transition in a `.tsx` file | `ghostRun.test.tsx` must check that the ring carries no such class | The test builds those words from pieces, so no `.tsx` file holds one whole. The ring itself uses no class for motion and no keyframe, animation, or transition. |

The founder's call removes no earlier requirement.

---

## Founder change of Dec 1, 2026 (job E1): the Method lines

The founder's call of Dec 1, 2026 gives the two Method lines word for word. The Index Keyword Lookup line, held by `PROSE.methodIndexDescription`, is "The main method. Start at the back with a keyword, even if you do not know the chapter." The Table of Contents Lookup line, held by `PROSE.methodTocDescription`, is "The second method. Start at the front by chapter when the Index does not list your word." The test ML-1 (`methodLines.test.ts`) pins both lines.

| # | Earlier requirement | Conflict | Resolution |
|---|---|---|---|
| 1 | Requirement 6 criterion 5 (describe Index_Keyword_Lookup as the main method and Table_of_Contents_Lookup as the second method, at most 20 words each) | No conflict: the new lines keep both phrases, and they have 18 and 17 words | Requirement 6 criterion 5 holds unchanged. ML-1 checks the 20-word limit. |
| 2 | Requirement 6 criterion 5 (exactly one plain sentence for each Method) | Each line is a short label sentence followed by one instruction sentence, as the earlier lines were | Requirement 6 criterion 5 holds unchanged, and the form of the lines is the same as before. |

The founder's call removes no earlier requirement.

---

## Founder change of Dec 1, 2026 (job W2): conflicts with earlier requirements

The founder's call of Dec 1, 2026 (the run stops speaking each pick, keeps the fast pace, and Ghost Voltage says three lines) overrides the guards below. Each conflict is listed first, then the resolution used in Requirement 27.

| # | Earlier requirement | Conflict | Resolution |
|---|---|---|---|
| 1 | Requirement 26 criterion 2 and criterion 9: the run's start speaks the start line and then the open group's label, and from the first screen the question too | Only the start line is said now | Only `PROSE.ghostRunStart` is said. GR-4 and GR-8 are edited. |
| 2 | Requirement 26 criterion 3: a wait of 450 milliseconds a word after each spoken line | The picks keep the fast pace now | The picks keep the 1,500 millisecond pace, and only the last pick waits for a line. The word wait stays as the longest a line may hold the run. |
| 3 | Requirement 26 criterion 4 and criterion 8: each pick of the run is voiced, and after each pick the bubble holds the verdict line again | The run's picks are silent, and the bubble keeps the run's line | Each pick is still judged, announced, and drawn as a learner's pick. |
| 4 | Requirement 23 criterion 7 and Requirement 24 criterion 7: what Guided speaks after a pick | The run's picks are not spoken | A learner's picks are spoken as before. |
| 5 | Requirement 23 criterion 4 and Requirement 24 criterion 4: the bubble holds the verdict line, and `PROSE.guidedPathComplete` when the path closes | While the run runs, the bubble holds the run's line | The live region still posts each verdict. |
| 6 | Requirement 26 criterion 5 and criterion 7: the hand-back line comes after the last line is read | The finish line comes 600 milliseconds after the path lights | "Your turn" pressed sooner still cancels it, and GR-6 holds unchanged. |
| 7 | Requirement 26 criterion 12: the founder's fourteen lines | The two run lines are replaced and a third is added by the founder's call of Dec 1, 2026 (job W2) | The other twelve hold. |
| 8 | Requirement 26 criterion 13 and Requirement 22 criterion 11: the tests and the edits allowed to them | GR-4, GR-5, and GR-8 pin what the run said and when it picked | Only those assertions change. |
| 9 | Requirement 19 criterion 7 and row 2 of the W1 table: a wrong pick shows the verdict line, and the run shows only a right Option | The run makes one wrong pick on purpose, and the bubble keeps the middle line | The Option is marked incorrect and the live region posts the verdict, as for a learner. Then the run, which the learner asked for, marks the right Option. |
| 10 | Requirement 23 criterion 11: the only two motions the app adds | The page moves smoothly to follow the run | A third motion, only while the run runs, and at once under reduced motion. |
| 11 | Requirement 19 criterion 11 and MU-D14: Guided starts no interval | The run checks every 100 milliseconds whether its line is finished | Only while the run runs, with the injected clock. MU-D14 holds unchanged. |
| 12 | Requirement 4 of the ghost-voltage spec, and the W1 job's rule that changed nothing in the packages | The package gains `busy()` | Criterion 10 of that requirement, checked by GV-3. Nothing else in the packages changes. |

The founder's call removes no earlier requirement.
