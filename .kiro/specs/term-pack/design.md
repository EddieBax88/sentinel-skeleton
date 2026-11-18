# Design Document

## Overview

The term-pack feature adds a third extension contract, `defineTermPack`, to `packages/skeleton-core`. A term pack maps an English code term to wording read by the founder from a published edition of the code book, in the pack's own language. The contract carries a Language_Tag, a source book title, a Source_Edition year, and an Edition_Label. It is not tied to one language or one edition.

The feature has four parts:

1. **Core contract and logic** in `packages/skeleton-core/src/termPack/`: the types, `defineTermPack`, the Lookup_Function `lookupTerm`, and two validators, `validateTermPack` and `validateTermPackAudit`. All are pure and deterministic.
2. **Four data files**, one term pack and one audit-only file in each app folder. They ship empty. They are created only after the founder supplies the exact source book title in writing (Gated Task 4).
3. **One new server tool**, `check_term`, in `packages/checked-facts-mcp`. It is the only code that returns a Read_At.
4. **Boundary tests**: the Audit_Import_Test, the reading-level boundary test, and the updated count assertions.

No screen, voice feature, or language marking is in scope. No app source file imports a term pack in this spec.

### Design decisions

| Decision | Rationale |
|---|---|
| Read_At lives in a separate audit file, never in the pack | A learner-facing result cannot carry a read-at location, because the pack that apps may import has no such field. |
| Lookup returns a closed three-key object or a fixed no-wording result | There is no partial, nearest, or default result, so unchecked wording cannot leak. |
| Validators report and fix nothing | The founder stays in control of the data, as with `validateCodeTrail`. |
| Word counting splits on Unicode White_Space | The existing `splitWords` helper matches ASCII letters only and would miscount accented text. |
| Edition label is held in each pack, never in code | A result always names the edition of the pack it came from. |
| `check_term` treats a pair that is not a Usable_Pack as absent | Same idea as the production gate for calculators. A `"found"` entry without a Read_At never produces a result. |
| Fixture packs are injected into the tool for tests | The shipped files are empty, so tests build Pack_Pairs from Placeholder_Strings. |

### Research summary

No outside research was needed. The design follows patterns already in the repository: `defineCodeTrail` (typed identity function), `validateCodeTrail` (the `{ ok, failures }` result with `field` and `message`), `check_name` (trim Unicode White_Space at both ends, echo the untrimmed input in the not-in-data result), the `SOURCE_FILES` table in `packages/checked-facts-mcp/src/sources.ts`, and the tool table in `src/tools/index.ts`.

## Architecture

```mermaid
flowchart LR
  subgraph Core[packages/skeleton-core]
    T[termPack/types.ts]
    D[defineTermPack]
    L[lookupTerm]
    V1[validateTermPack]
    V2[validateTermPackAudit]
  end
  subgraph Apps[app folders]
    P1[midnight-code-hunt termPack.es2023.ts]
    A1[midnight-code-hunt termPack.es2023.audit.ts]
    P2[dead-circuit-check termPack.es2023.ts]
    A2[dead-circuit-check termPack.es2023.audit.ts]
  end
  subgraph Server[packages/checked-facts-mcp]
    S[sources.ts, ten files]
    C[check_term]
    SS[Source_Scan]
    BC[App_Bundle_Check]
    AI[Audit_Import_Test]
  end
  P1 --> D
  P2 --> D
  P1 -. types only .-> T
  A1 -. types only .-> T
  S --> P1 & A1 & P2 & A2
  S --> C
  C --> V1 & V2
  SS --> S
  BC --> A1 & A2
  AI -. reads text of .-> Apps
  AI -. reads text of .-> Core
```

Import direction rules:

- Core imports nothing from apps or the server and holds no pack or audit data.
- A Term_Pack_Data_File imports only from the Core package index. An Audit_Data_File imports only types from the Core package index.
- Only the server imports an audit file. No file outside `packages/checked-facts-mcp/` may import one, and the Audit_Import_Test enforces this for every later spec.
- Core and the four data files never import `@modelcontextprotocol/sdk` or anything from the server package.

### Data flow for `check_term`

```mermaid
sequenceDiagram
  participant Client
  participant Tool as check_term
  participant Idx as TermIndex
  Client->>Tool: term
  Tool->>Tool: validate input, trim ends
  Tool->>Idx: gather checked entries for trimmed term
  Idx-->>Tool: matches from Usable_Packs only
  alt none or only unchecked or only negative
    Tool-->>Client: not_in_checked_data, term echoed
  else conflict
    Tool-->>Client: ambiguous match error, no wording
  else agreement
    Tool-->>Client: found, wording, label, sources
  end
```

## Components and Interfaces

### Core: `packages/skeleton-core/src/termPack/`

Files: `types.ts`, `defineTermPack.ts`, `lookupTerm.ts`, `validateTermPack.ts`, `validateTermPackAudit.ts`, `words.ts` (internal, not exported), each with a sibling test file. The index gains one block. `ValidationFailure` and `ValidationResult` are reused from `trail/validate.ts`.

```ts
export type TermStatus = "found" | "not_in_book" | "hold";

export type TermEntry = {
  readonly english: string;      // English_Term
  readonly status: TermStatus;
  readonly wording?: string;     // Pack_Wording, stored exactly as printed
  readonly checked: boolean;     // Checked_Flag, set only by the founder
  readonly note?: string;        // English, 15 Words or fewer
};

export type TermPack = {
  readonly language: string;       // Language_Tag
  readonly sourceTitle: string;    // source book title, founder-supplied
  readonly sourceEdition: number;  // whole-number year
  readonly editionLabel: string;   // Edition_Label
  readonly entries: readonly TermEntry[];
};

export type AuditRecord = { readonly english: string; readonly readAt: string };

export type WordingResult = {
  readonly english: string;
  readonly wording: string;
  readonly editionLabel: string;
};
export type NoWordingResult = { readonly found: false };
export type LearnerResult = WordingResult | NoWordingResult;
```

The `WordingResult` has no `found` key, so it has exactly three keys. `NoWordingResult` is a single frozen constant, so equal calls return equal results. Callers tell the two apart with `"wording" in result`. The exported names of the lookup and the audit file shape are design choices (Judgment Calls 1 and 15).

```ts
export function defineTermPack(def: TermPack): TermPack;               // returns def
export function lookupTerm(pack: TermPack, term: unknown): LearnerResult;
export function validateTermPack(input: unknown): ValidationResult;
export function validateTermPackAudit(pack: unknown, records: unknown): ValidationResult;
```

**`defineTermPack`** is `return def`, the same shape as `defineCodeTrail`.

**`lookupTerm`**:

1. Wrap the body in a guard so that it never throws. Any unexpected condition returns the No_Wording_Result. This covers a malformed pack, which only arises when a caller skips the validator.
2. If `term` is not a string, return the No_Wording_Result.
3. Trim Unicode White_Space at both ends only, with the same pattern as `check_name`.
4. Walk `pack.entries` and collect entries whose `english` equals the trimmed term by `===`, whose `status` is `"found"`, whose `checked` is `true`, and whose `wording` is a string.
5. If exactly one entry was collected, return `{ english, wording, editionLabel: pack.editionLabel }` with values copied from that entry and the pack. Otherwise return the No_Wording_Result.

There is no case folding, accent folding, partial match, or default. The function does not mutate the pack, takes no audit input, and reads no clock or random source.

**`validateTermPack`** runs every rule and collects failures in a fixed order: top-level fields first, then entries by index. It uses an own-property read helper and wraps its body so it never throws. Failure messages come from a fixed table keyed by rule, for example `"<field path>: wording must have 15 Words or fewer"`. The `field` path is built only from fixed names and numeric indexes (`entries[3].wording`). Input values are never copied into a message. A top-level or entry field name that is not allowed is reported by the path of its container (`entries[3]`), not by the unknown name.

Rule coverage maps to Requirement 5:

| Field path | Rules |
|---|---|
| `language` | text, not empty, not blank, no white space at either end |
| `sourceTitle` | text, not blank |
| `sourceEdition` | whole number from 1000 to 9999 |
| `editionLabel` | text, not blank, no white space at either end, 6 Words or fewer, contains the digits of `sourceEdition` as a digit run with no digit on either side |
| `entries` | is a list |
| `entries[i].english` | text, not empty, not blank, no white space at either end, not equal to another entry's term (both entries fail) |
| `entries[i].status` | one of three values |
| `entries[i].wording` | `found`: present, not blank, 15 Words or fewer, no white space at either end. Other statuses: absent, and an empty string counts as present |
| `entries[i].checked` | boolean |
| `entries[i].note` | when present, text of 15 Words or fewer |
| `entries[i]`, `(root)` | no field outside the closed sets, so a `readAt` field fails |

The digit-run rule uses a regex built from the year digits with lookarounds: `(?<![0-9])<digits>(?![0-9])`. The year is a validated integer when this runs, and the check is skipped when the year itself failed.

**`validateTermPackAudit(pack, records)`** accepts any type for both arguments. It reports a failure for `pack.entries` or `records` that is not a list and does not throw. For each record it checks the shape (object, only `english` and `readAt`, `english` is text). It builds a map from `english` to the list of records and from `english` to the entry status. Then:

- every `"found"` entry, checked or not, needs exactly one record. Zero records fails the entry. More than one fails each of those records.
- a record for a `"found"` entry needs a `readAt` that is text, not blank, with 15 Words or fewer.
- a record whose `english` matches no entry fails. A record whose entry is not `"found"` fails.

Messages are fixed templates with paths only.

**`words.ts`** exports `countWords(s)`, which splits on `/\p{White_Space}+/u` after dropping empty pieces, and `hasEdgeWhiteSpace(s)`. Both validators and the lookup trim share it. It is internal and not exported from the index.

### Core index additions

```ts
export type { TermStatus, TermEntry, TermPack, AuditRecord, WordingResult, NoWordingResult, LearnerResult } from "./termPack/types.js";
export { defineTermPack } from "./termPack/defineTermPack.js";
export { lookupTerm } from "./termPack/lookupTerm.js";
export { validateTermPack } from "./termPack/validateTermPack.js";
export { validateTermPackAudit } from "./termPack/validateTermPackAudit.js";
```

No test helpers or `fast-check` are imported by these files, so the existing boundary check on the main entry graph holds. No Core export sets `checked` to true. The only Core types that mention `readAt` are `AuditRecord` and the audit validator.

### Data files (GATED, Gated Task 4)

Created only after the founder supplies the exact title in writing. Until then no file holds a title and this design does not hold one.

`<app>/src/data/termPack.es2023.ts`:

```ts
// Founder adds the entries. Every entry stays unchecked until the founder checks it.
// No wording is invented in this file.
import { defineTermPack } from "@sentinel/skeleton-core";

export const termPackEs2023 = defineTermPack({
  language: "es",
  sourceTitle: /* exact title, founder-supplied in writing */,
  sourceEdition: 2023,
  editionLabel: "2023 Spanish edition",
  entries: [],
});
```

`<app>/src/data/termPack.es2023.audit.ts`:

```ts
// Audit-only file. The founder adds the records. No app file imports this file.
import type { AuditRecord } from "@sentinel/skeleton-core";

export const termPackEs2023Audit: readonly AuditRecord[] = [];
```

The export names are `termPackEs2023` and `termPackEs2023Audit` in both apps. The title placeholder in the first file is filled by the founder's text at creation and is not shown here. The two language and label strings above are the only non-English-adjacent literals and are the founder-approved values `"es"` and `"2023 Spanish edition"`, which are English text.

### Server: `packages/checked-facts-mcp`

**`src/sources.ts`.** Add four `FileEntry` constants and extend `SOURCE_FILES` to ten. `LoadedSources` gains `termPacks: readonly PackPair[]`, where `PackPair = { packPath, auditPath, pack, audit }` and the paths are repository-relative strings used as the source path. Each file is loaded through the existing `loadExport` helper, so a load failure writes a reason naming the file to standard error and exits 1 before any stdout byte. The pairs are sorted by `packPath` in code point order.

**`src/termIndex.ts`** (new). `buildTermIndex(pairs)` runs `validateTermPack` and `validateTermPackAudit` on each pair and keeps only Usable_Packs. It returns `query(trimmedTerm)`, which gathers, across kept packs, every entry whose `english` equals the term and whose `checked` is true. Each gathered item records its status, wording, editionLabel, language, packPath, sourceTitle, and the Read_At from the matching audit record (found entries only). The index is built once at startup. Tests build an index from fixture pairs with the same function, so the tool code is the same in tests.

**`src/tools/checkTerm.ts`** (new).

1. Parse input with a zod schema for `term` built from the same helper as `check_name`'s `name` field, so the 200 code point limit, blank check, and fixed reason are shared. A bad input throws the existing `InputError` naming `term`, and no lookup runs.
2. Trim Unicode White_Space at both ends.
3. Query the index.
4. Decide:
   - no checked match of any status: return `notInData({ term: supplied })`.
   - gathered items are all `"found"` and all agree on `wording`, `editionLabel`, and `language`: return `{ status: "found", english, wording, editionLabel, sources }`.
   - gathered items mix `"found"` with `"not_in_book"` or `"hold"`, or the `"found"` items disagree on wording, label, or language: throw the existing `AmbiguousMatchError`.
   - gathered items are all negative: return `notInData({ term: supplied })`, the same result as an absent term.
5. `sources` has one `{ path, title, readAt }` per matching found entry, ordered by `path` in ascending code point order.

Unchecked entries never enter the index query, so they cannot change a found result or an ambiguous result, and this holds regardless of any other ambiguity for the term.

**`src/contracts/`**. `names.ts` gains `TOOL_NAMES.checkTerm = "check_term"`. `inputs.ts` gains `checkTermInput`. `outputs.ts` gains `checkTerm` as a union of the Audit_Result schema and the not-in-data schema, built with the existing `notInData` helper. The Audit_Result schema is a strict object with keys in this order: `status`, `english`, `wording`, `editionLabel`, `sources`. `encodeChecked` validates against it and preserves key order.

**`src/tools/index.ts`.** One new entry in the table, so the server registers eight tools, with the description: "Returns the stored wording, edition label, and read-at sources for an exact English term from the checked term packs. Returns the not-in-checked-data result when the term is not found." This has two sentences and holds no NEC number, code-book heading, or Index word. The `ToolContext` gains the term index.

**Source_Scan (`src/scan/`).** The scan already derives its value list from `SOURCE_FILES`. Extending the table to ten files adds the four new files through the existing path. The scan fails with a message naming the file if one cannot be read or parsed, and passes nothing in that case. Every existing rule stays as it is, and no exemption is added.

**App_Bundle_Check (`src/bundle/checkBundles.ts`).** Add a finding kind `"read-at value"`. At run time it imports each Audit_Data_File, collects the `readAt` strings, and reports a finding that names the app and the `dist/` file for any file containing one. An empty audit list produces no finding. A read or parse failure produces a failure naming the file, never a pass. Marker strings and existing behavior are unchanged.

**Audit_Import_Test (`test/auditImport.test.ts`, new).** The detection logic is a pure function `findAuditImports(files)` in `test/support/auditImports.ts`, so it can be tested with fixtures.

- Audit files are found from the `SOURCE_FILES` table and from a recursive walk matching `termPack.*.audit.ts`, skipping `node_modules`, `dist`, and `.git`.
- Every other file outside `packages/checked-facts-mcp/` and not an audit file is scanned as text. The matcher looks for static `import`/`export ... from`, dynamic `import(...)`, and `require(...)` whose specifier's final path segment, with any extension, names an audit file. Relative paths and aliases are both caught because only the final segment is compared.
- No skip, no expiry, no condition tied to this spec.
- A negative case writes a fixture app file importing a fixture audit file into a temporary folder and asserts the logic reports it.
- The Core check is a special case of the same scan, since Core is outside the server package.

The test only reads text files and imports no app or Core code, which keeps it consistent with the steering rule on the server's role.

**Reading-level boundary test (`test/readingLevelBoundary.test.ts`, new).** Walks package and app files, finds files that import the Reading_Level_Measure (`readingLevel` or the `check_reading_level` tool module), and fails if any also imports a Term_Pack_Data_File or an Audit_Data_File. The measure gets no exemption.

**Updated assertions.** Existing tests change only in their counts: `protocol.test.ts` (7 to 8 tools), `packageReadmeApps.test.ts` (seven to eight tool names), and `edgeCases.test.ts` (`SOURCE_FILES.length` 6 to 10). `packages/checked-facts-mcp/README.md` lists `check_term` with the other seven names. No other assertion changes.

### Gated edits (Gated Tasks 1 to 3)

Made only as tasks in this spec's task list, at build time, and only as listed: `.kiro/steering/structure.md`, `.kiro/steering/product.md`, and the `checked-facts-mcp` and `skeleton-core` spec amendments, including item 4 (Requirement 17, criterion 9 of the `checked-facts-mcp` spec).

## Data Models

### Term_Pack

| Field | Type | Constraint |
|---|---|---|
| `language` | string | not blank, no edge white space |
| `sourceTitle` | string | not blank, founder-supplied |
| `sourceEdition` | number | integer, 1000 to 9999 |
| `editionLabel` | string | not blank, no edge white space, 6 Words or fewer, contains the year digits as a digit run |
| `entries` | TermEntry[] | list |

Only these five fields are allowed.

### Term_Entry

| Field | Type | Constraint |
|---|---|---|
| `english` | string | not blank, no edge white space, unique in the pack |
| `status` | `"found" \| "not_in_book" \| "hold"` | |
| `wording` | string, optional | required for `found`, absent for the others, no edge white space, 15 Words or fewer |
| `checked` | boolean | starts false |
| `note` | string, optional | 15 Words or fewer |

Only these five fields are allowed. A `readAt` field is rejected.

### Audit_Record

| Field | Type | Constraint |
|---|---|---|
| `english` | string | matches exactly one `found` entry |
| `readAt` | string | not blank, 15 Words or fewer |

### Result shapes

- Wording_Result: `{ english, wording, editionLabel }`.
- No_Wording_Result: `{ found: false }`.
- `check_term` Audit_Result: `{ status: "found", english, wording, editionLabel, sources: [{ path, title, readAt }] }`.
- `check_term` not-in-data: the existing `{ status: "not_in_checked_data", input: { term } }`.
- `check_term` errors: the existing input-error, ambiguous-match, and `tool failed` results.

### Usable_Pack

A Pack_Pair is a Usable_Pack when `validateTermPack(pack).ok` and `validateTermPackAudit(pack, audit).ok` are both true.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Reflection on merged criteria

The prework marks many criteria as properties. These were merged where one implies another:

- 3.1, 3.2, 3.3, 3.11, 4.2, 4.3, and 10.6 and 10.7 all describe the shape and content of a Wording_Result. They become Property 2.
- 3.5, 3.6, 3.7 and 10.2 and 10.3 all say a non-qualifying entry never yields wording. They become Property 3.
- 3.12 and 3.13 (deterministic, pack unchanged) are merged with 3.10 and 3.14 (non-text, never throws) into Property 6.
- 5.2 to 5.5, 5.22, 5.23 are shared by every validator input. They become Property 7 and 10.8 is folded into it.
- 7.7, 7.8, 7.11 each describe not-in-data or ignoring unchecked entries. 7.7 and 7.8 merge into Property 15. 7.11 stays separate as Property 17 because it is a metamorphic property.
- 7.4 to 7.6, 7.9, 7.10 all follow from one agreement rule and merge into Property 14.
- Examples (file paths, counts, README text, bundle and scan wiring) are not properties and go to unit tests.

### Property 1: defineTermPack is the identity

*For any* term pack definition, `defineTermPack` returns the same object reference it received, and no property of the object is added, removed, or changed.

**Validates: Requirements 1.2**

### Property 2: A found, checked, unique entry yields exactly its stored wording and its pack's label

*For any* term pack (with any Language_Tag, Source_Edition, and Edition_Label) and any term that, after trimming, equals the English_Term of exactly one entry that has status `"found"` and `checked` true, `lookupTerm` returns an object with exactly the keys `english`, `wording`, and `editionLabel`, whose values are the stored English_Term, the stored Pack_Wording unchanged, and the pack's Edition_Label. No key holds a Read_At.

**Validates: Requirements 2.6, 3.1, 3.2, 3.3, 3.11, 4.2, 4.3**

### Property 3: Non-qualifying entries never yield wording

*For any* term pack and any term, if every entry with that English_Term has `checked` not true, or has status `"hold"` or `"not_in_book"` (including when it holds a Pack_Wording and a true Checked_Flag), or the term is held by more than one checked `"found"` entry, `lookupTerm` returns the No_Wording_Result, which has none of the keys `english`, `wording`, or `editionLabel`.

**Validates: Requirements 3.4, 3.5, 3.6, 3.7**

### Property 4: Inner changes to the term never match

*For any* checked `"found"` entry and any term made by inserting, deleting, or substituting one Inner_Character of its English_Term (so that the result differs from every English_Term in the pack), `lookupTerm` returns the No_Wording_Result.

**Validates: Requirements 3.4, 3.8, 3.9**

### Property 5: White space at the ends of the term is ignored

*For any* checked, unique `"found"` entry and any string of Unicode White_Space added at either or both ends of its English_Term, `lookupTerm` returns the same Wording_Result as for the English_Term itself.

**Validates: Requirements 3.8**

### Property 6: lookupTerm is total, pure, and non-mutating

*For any* term pack and any value passed as the term (text or not), `lookupTerm` does not throw, returns a result deep-equal to the result of a second call with the same arguments, and leaves the pack deep-equal to a copy made before the call. *For any* non-text term, the result is the No_Wording_Result.

**Validates: Requirements 3.10, 3.12, 3.13, 3.14**

### Property 7: Both validators are total, pure, non-mutating, and use fixed messages

*For any* input value (including values that are not objects) and any pair of arguments for `validateTermPackAudit`, each validator does not throw, returns `{ ok: true }` or `{ ok: false, failures }` with each failure holding a `field` and a `message`, leaves its inputs deep-equal to copies made before the call, returns an equal result on a second call, and returns a message that contains no string taken from the input (no wording, English_Term, Language_Tag, Edition_Label, Read_At, or field name).

**Validates: Requirements 5.2, 5.3, 5.4, 5.5, 5.22, 5.23, 10.8, 11.2, 11.3, 11.15, 11.16**

### Property 8: A valid pack is accepted and an invalid one reports every fault

*For any* term pack generated to satisfy every rule of Requirement 5, `validateTermPack` returns `{ ok: true }`. *For any* valid pack with k independent faults injected at different paths, the failures cover all k paths.

**Validates: Requirements 5.1, 5.3**

### Property 9: Wording and entry rules

*For any* valid pack and any single change below, `validateTermPack` reports a failure for that entry, and the matching unchanged pack passes:

- a Pack_Wording of 16 Words (a Pack_Wording of 15 Words passes),
- a `"found"` entry with no Pack_Wording or a blank one,
- a `"not_in_book"` or `"hold"` entry given a Pack_Wording, including an empty string,
- a status outside the three values,
- an English_Term that is not text, empty, blank, or has white space at either end,
- two entries with equal English_Terms (both entries fail),
- a Checked_Flag that is not a boolean,
- a note that is not text or has more than 15 Words,
- a Pack_Wording with white space at either end,
- an extra field on an entry, including a field named for a Read_At.

**Validates: Requirements 2.4, 2.5, 2.7, 5.6, 5.7, 5.8, 5.9, 5.10, 5.11, 5.12, 5.13, 5.14, 5.15**

### Property 10: Pack-level rules

*For any* valid pack and any single change below, `validateTermPack` reports a failure for the named field, and the unchanged pack passes:

- a Language_Tag that is not text, empty, blank, or has white space at either end,
- a Source_Edition that is not a whole number from 1000 to 9999,
- an Edition_Label that is not text, blank, has white space at either end, or has 7 Words (6 Words that contain the year passes),
- an Edition_Label without the Source_Edition year, or with the year digits inside a longer run of digits,
- a source book title that is not text or blank, entries that are not a list, or an extra top-level field.

**Validates: Requirements 4.6, 5.16, 5.17, 5.18, 5.19, 5.20**

### Property 11: Audit validator rules

*For any* valid pack and any audit list that matches it, `validateTermPackAudit` returns `{ ok: true }`. *For any* single change below, it reports a failure for the named record or entry:

- a `"found"` entry (checked or not) with no record,
- a `"found"` entry with more than one record (each record fails),
- a record whose `readAt` is not text, empty, blank, or has more than 15 Words,
- a record whose English_Term matches no entry, or matches an entry that is not `"found"`,
- a record that is not an object or has a field other than `english` and `readAt`,
- a record list or an entries list that is not a list.

**Validates: Requirements 11.5, 11.6, 11.7, 11.8, 11.9, 11.10, 11.11, 11.12, 11.13**

### Property 12: Word counts do not depend on letter script

*For any* sequence of words built from ASCII letters, replacing letters with non-ASCII placeholder letters leaves the count used by both validators unchanged, and any Unicode White_Space character separates words.

**Validates: Requirements 5.21, 11.14**

### Property 13: check_term rejects bad input before any lookup

*For any* `term` that is missing, not a string, longer than 200 Unicode code points, or blank after trimming, `check_term` returns the existing input-error result that names the `term` field with the existing fixed reason.

**Validates: Requirements 7.2, 7.12**

### Property 14: check_term follows the multi-pack agreement rule

*For any* pair of fixture Pack_Pairs and any term, `check_term` returns an Audit_Result exactly when at least one Usable_Pack has a checked `"found"` entry for the trimmed term, no Usable_Pack has a checked negative entry for it, and all those entries agree on Pack_Wording, Edition_Label, and Language_Tag. The Audit_Result has exactly the keys `status`, `english`, `wording`, `editionLabel`, `sources`, and its sources are one per matching entry in ascending code point order of path, each with exactly `path`, `title`, and `readAt`. In every other case where a checked entry matches, the result is the ambiguous-match error and holds no Pack_Wording and no Read_At. Pairs that are not Usable_Packs behave as absent.

**Validates: Requirements 7.3, 7.4, 7.5, 7.6, 7.9, 7.10, 4.5**

### Property 15: Absent, unchecked, and negative-only terms give the same not-in-data result

*For any* term that is in no Usable_Pack, or only in entries whose Checked_Flag is not true, or only in checked negative entries, `check_term` returns the not-in-checked-data result with the supplied (untrimmed) term echoed back and no stored field, and the result differs from the absent-term result only in the echoed term.

**Validates: Requirements 7.7, 7.8**

### Property 16: check_term is deterministic

*For any* valid `term` and unchanged data, two calls return byte-identical output.

**Validates: Requirements 7.15**

### Property 17: Unchecked entries never change the result

*For any* fixture Pack_Pairs and term, adding, removing, or changing any entry with a Checked_Flag that is not true (and its audit record) leaves the `check_term` result unchanged, including when the term is also in a conflicting pair of checked entries.

**Validates: Requirements 7.11**

### Property 18: Audit import detection

*For any* generated source text that imports, re-exports, dynamically imports, or requires a module whose final path segment names an audit file (by relative path, alias, or bare specifier, with or without an extension), the Audit_Import_Test logic reports it. *For any* source text with no such specifier, it reports nothing.

**Validates: Requirements 12.2, 12.3**

## Error Handling

| Situation | Behavior |
|---|---|
| `lookupTerm` receives a non-text term or a malformed pack | Returns the No_Wording_Result. Never throws. |
| A validator receives any value | Returns the result object. Never throws and never repairs. |
| `check_term` input is missing, not a string, over 200 code points, or blank | Existing input-error result naming `term`. No lookup runs. |
| A term has conflicting checked entries | Existing `ambiguous match` error with no wording and no Read_At. |
| A term is absent, unchecked only, or negative only | Existing not-in-checked-data result with the supplied term echoed. |
| A Pack_Pair fails a validator | The pair is treated as absent. The failure is written to standard error, not returned. |
| A data file cannot be loaded at startup | Reason naming the file on standard error, exit 1, no byte on standard output. |
| The `check_term` handler throws any other error | Existing fixed-template `tool failed` result with no data value. Cause goes to standard error. |
| Source_Scan or App_Bundle_Check cannot read or parse a new data file | Reports a failure naming the file. Never reports a pass. |

Standard output carries only protocol messages. The tool writes nothing to disk.

## Testing Strategy

Property-based testing applies: the Core functions and the tool's decision logic are pure, with large input spaces. It does not apply to file layout, the README, tool counts, comments in data files, steering edits, or the bundle and scan wiring. Those use example-based tests.

**Library and settings.** `fast-check` with Vitest, as the tech rule requires. Each property is one test with at least 100 runs, tagged with a comment in this form: `Feature: term-pack, Property N: <title>`. No property-based machinery is written from scratch.

**Test data.** Every pack, record, term, language tag, year, and label in a test is built from Placeholder_Strings, for example `"placeholder term alpha"`. Arbitraries generate words from an alphabet of placeholder letters, including non-ASCII placeholder letters for Property 12. No real wording and no non-English example appears in any test, fixture, arbitrary, or document.

**Core tests** (`packages/skeleton-core/src/termPack/*.test.ts`):

- Properties 1 to 12.
- Examples: `defineTermPack` is exported from the index and the other four functions and the types are too; the Core exports no function that sets `checked`; the Core has no import of an audit file; no Core file added by this spec holds the shipped Language_Tag, Source_Edition, or Edition_Label as a literal (read at run time from the shipped data files, so this test is conditional on those files existing and is part of the gated task); the fast-check boundary check on the main entry graph still passes.
- Edge cases handled by generators: empty entries, empty strings, surrogate pairs, mixed white space characters, very long strings.

**Server tests** (`packages/checked-facts-mcp/test/`):

- Properties 13 to 17, run through a real MCP client (`test/support/mcpClient.ts`) against injected fixture Pack_Pairs built from Placeholder_Strings. Property 14 uses an oracle written independently of the tool code, in `test/support/oracle.ts`.
- Example tests through the client: found, unchecked, `"hold"`, `"not_in_book"`, and two-entry-conflict cases; identical wording, label, and language across two packs gives both sources in path order; one-character wording difference, different label, different language, and found-against-negative each give the ambiguous-match error; a Pack_Pair that is not a Usable_Pack is ignored while the other serves; the Audit_Result holds the Edition_Label and Read_At and no other tool result holds a Read_At.
- Shipped-data tests: with the shipped empty files, a Placeholder_String term returns not-in-data; each shipped Pack_Pair is a Usable_Pack.
- Wiring tests: the tool list has exactly eight names; `SOURCE_FILES` holds ten files; the README shows the eight names; Source_Scan and App_Bundle_Check pass with the four files in place; Source_Scan reports a package file holding a string from a fixture term pack and from a fixture audit file; App_Bundle_Check reports a `dist/` fixture file holding a fixture Read_At and reports nothing for an empty audit list.
- Property 18 and the Audit_Import_Test, including its negative fixture case, and the reading-level boundary test.
- `check_term` description, schema, and name contain no NEC number, code-book heading, or Index word; the tool writes only protocol messages to standard output.

**Existing tests.** Only the three count assertions change (7 to 8 tools in `protocol.test.ts`, seven to eight names in `packageReadmeApps.test.ts`, 6 to 10 files in `edgeCases.test.ts`). Root_Verify must pass at the end.

**Ordering.** Everything except the four data files and the tests that read them can be built before the founder supplies the title. Tests that read the shipped data files are part of the gated task. Gated Tasks 1 to 3 are separate tasks that touch only the files named in the requirements.

**Content rules.** All copy, comments, and docs paraphrase and cite, quote no NEC text, use no banned names or phrases, use no gendered pronouns, name no method by a count, and promise no exam outcome.
