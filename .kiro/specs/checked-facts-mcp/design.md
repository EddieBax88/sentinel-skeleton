# Design Document

## Overview

`checked-facts-mcp` is a local stdio MCP server in a new workspace package, `packages/checked-facts-mcp/`. It answers questions from the repository's own checked data and from nothing else. It imports the six Source_Data_Files, the three App_Calculators, `isDraft`, and the three Existing_Validators. It holds no NEC content. A request for a value or name that is absent, or that the checked data refuses, returns one fixed result, the Not_In_Checked_Data_Result.

The design makes eleven decisions that the requirements leave open. Each is justified in the section named in brackets.

1. The server starts from a plain Node launcher, `bin/start.mjs`. The launcher registers `tsx` and a one-line import alias for `@sentinel/skeleton-core`, both located from the launcher's own file location, then imports the TypeScript server. [Start path]
2. The reading-level helper is imported from `dead-circuit-check/test/support/readingLevel.ts`. The two limits move next to that helper as exported constants, and the content tests import them. This edits existing test files and needs approval. [Reading-level reuse]
3. Tool results are compact JSON text, built in fixed key order, with fixed `status` values. [Tools]
4. Value lookups call `isDraft`. `check_name` never calls it and reads per-source flags. [Gate logic]
5. The name index is built once at startup from the imported data. [Name index]
6. Source_Scan reads the data by import, scans every file under the package including itself, and reads the banned-word list from the steering file at run time. The numeric-matching rule is an open decision with a proposal. [Source_Scan]
7. The App_Bundle check builds an app when its `dist/` is absent. Its markers are derived at run time. [Bundle check]
8. The root `verify` script is unchanged. The new package's own `verify` builds what it needs. [Root verify]
9. Tests use the SDK `Client` with `StdioClientTransport` against the real server. Fixtures with one changed flag are built as a copy of the needed source tree in a temporary folder, so no test-only hook exists in production code. [Testing Strategy]
10. All output is deterministic: no clock, no random value, sorted lists, code-unit string order. [Determinism]
11. Logs go to stderr only. A stdout guard installed before any import redirects stray writes. [Logging]

### Facts about the repository that drive the design

These were read from the repository while designing.

| Fact | Source | Consequence |
|---|---|---|
| Node on the development machine is 20.20.2, npm 11.17.0. No `engines`, `.nvmrc`, or `.node-version` exists. | `node -v`, root `package.json` | Node 20 cannot run `.ts` files. Type stripping arrived in later Node lines. A TypeScript runner is required. |
| The app data and logic files are TypeScript. They use extensionless relative imports and `.js` suffixes that point at `.ts` files. | `dead-circuit-check/src/data/*.ts`, `midnight-code-hunt/src/data/*.ts`, `packages/skeleton-core/src/**` | The runner must resolve extensionless paths and map `.js` to `.ts`. `tsx` does both. |
| Both apps and the vitest configs map `@sentinel/skeleton-core` to `../packages/skeleton-core/src/index.ts` (Vite alias, and `paths` in each `tsconfig.json`). | `*/vite.config.ts`, `*/tsconfig.json` | Source resolution is the repository's own convention. The server follows it. |
| `packages/skeleton-core/package.json` exports point at `./dist/index.js`. `dist` is gitignored (`.gitignore` line for `dist`). Core has a `build` script, but a fresh clone has no `dist/`. | `packages/skeleton-core/package.json`, `.gitignore` | Plain Node resolution of `@sentinel/skeleton-core` fails on a fresh clone. Core must not be edited (Requirement 1.8), so an alias is needed. |
| The six data files and the files they import read no `import.meta.env`, `window`, `document`, `localStorage`, or `console`. | grep over `src/data`, `src/model`, `src/logic/calc`, `displayName.ts`, `chapters.ts`, `filterCalculators.ts` | Importing them in Node is safe today. A future import side effect is a risk that a test must detect. |
| Root `verify` is `npm run verify --workspaces --if-present`. The workspaces are `packages/*`, `midnight-code-hunt`, `dead-circuit-check`. A test in each app asserts that exact string. | root `package.json`, `*/scripts/rootVerify.test.ts` | The root script cannot change. The new package is picked up by `packages/*` with no root edit. |
| A temporary-workspace experiment on npm 11.17.0 showed that when the first workspace `verify` fails, npm still runs the next workspace, names the failed workspace in its error block on stderr, and exits 1. | experiment in a temporary folder | Requirements 16.5 and 16.7 are met by the existing root script, with no new orchestration. |
| `dead-circuit-check/test/support/readingLevel.ts` and `midnight-code-hunt/test/support/readingLevel.ts` are byte-identical (`cmp`). The limits (15 words, grade 7.0) are literals inside the content tests of both apps. | `cmp`, `*/test/content/readingLevel.test.ts` | Limits have no shared definition today. See Reading-level reuse. |
| `npm view` in this environment reports `@modelcontextprotocol/sdk` latest 1.32.2 with peer dependency `zod ^3.25 \|\| ^4.0`, and `tsx` 4.x. A web search also reports a newer separate package, `@modelcontextprotocol/server` (v2). | `npm view`, web search | The package pins the v1 SDK named in the requirements, plus `zod` as its own dependency. Moving to v2 would rename the package and conflict with Requirements 1.4 and 17. |
| The apps' `check-static` and content scans walk only their own `src/` and `test/` folders. | `dead-circuit-check/scripts/check-static.mjs`, `*/test/support/files.ts` | The new package does not trip the app scans. |

## Architecture

### Process and module view

```mermaid
flowchart TD
    Kiro[Kiro CLI or test client] -- stdio JSON-RPC --> Start[bin/start.mjs]
    Start --> Boot[bin/bootstrap.mjs<br/>stdout guard, tsx, alias hook]
    Boot --> Server[src/server.ts main]
    Server --> Load[src/sources.ts<br/>import six data files]
    Load --> Idx[src/nameIndex.ts<br/>built once]
    Load --> Gate[src/gate.ts<br/>wraps isDraft]
    Server --> Tools[src/tools/*<br/>seven tool handlers]
    Tools --> Apps[App_Calculators, validators,<br/>analyzeText, isDraft<br/>imported, never copied]
    Tools --> Enc[src/io/encode.ts<br/>fixed key order JSON text]
    Server --> Log[stderr only]
```

### Startup order

```mermaid
sequenceDiagram
    participant K as Kiro
    participant S as start.mjs
    participant B as bootstrap.mjs
    participant M as server.ts
    K->>S: spawn node packages/checked-facts-mcp/bin/start.mjs
    S->>B: install stdout guard (keeps real stdout writer)
    B->>B: register tsx, then alias hook (URLs from import.meta.url)
    S->>M: dynamic import, call main(protocolOut)
    M->>M: import six data files one by one, name any failure
    M->>M: build gate map and name index
    M->>M: register seven tools
    M->>K: connect transport, wait for initialize
    K->>M: initialize
    M->>K: initialize response (first bytes on stdout)
```

No byte reaches stdout before the initialize response, because the transport writes only in reply to a request. Every failure before `connect` writes to stderr and exits non-zero (Requirements 2.5, 2.6, 3.6).

### Start path (the chosen mechanism)

Kiro documentation does not say which folder a local server process starts in. The design therefore separates two questions. The first is whether the server works from any working folder once its entry file is found. The second is whether Kiro can find the entry file.

**Chosen mechanism.** `.kiro/settings/mcp.json` runs `node` with one repository-root-relative argument, `packages/checked-facts-mcp/bin/start.mjs`. That file is plain JavaScript, so Node 20 runs it with no loader. It does the following, in this order:

1. `bootstrap.mjs` replaces `process.stdout.write` so that any stray write goes to stderr, and keeps the original writer for the protocol (see Logging).
2. It imports `register` from `tsx/esm/api`. Node resolves `tsx` by walking up from the launcher file, not from the working folder, so it finds the hoisted copy in the root `node_modules` or a package-local copy.
3. It registers a small resolve hook, `bin/alias-hooks.mjs`, with `node:module` `register`. The hook maps the bare specifier `@sentinel/skeleton-core` to the file URL `new URL("../../skeleton-core/src/index.ts", import.meta.url)`. The hook is registered after `tsx`, so it runs first and hands `tsx` an explicit `.ts` URL.
4. It dynamically imports `../src/server.ts` by file URL and calls `main`.

Every path is computed from `import.meta.url` and converted with `fileURLToPath` or `pathToFileURL`, so no step reads the working folder and no step concatenates a path with `/`.

**Why this works on a fresh clone.** After `npm install`, the root `node_modules` holds `tsx`, `zod`, and the SDK (all `dependencies` of the new package), and symlinks the workspace packages. Nothing needs `packages/skeleton-core/dist/`, because the alias sends skeleton-core imports to its `src/index.ts`, exactly as the apps do. Nothing needs a build.

**Alternatives rejected.**

| Alternative | Why rejected |
|---|---|
| `node` with a Node type-stripping flag | Node 20.20.2 has no such flag. Even on later Node lines, stripping does not map `.js` to `.ts`, does not resolve extensionless imports, and has no alias. |
| Build the server and skeleton-core to `dist/` | `dist` is gitignored, so a fresh clone has none. A `postinstall` build fails under `--ignore-scripts`, and a committed build is a second copy that can drift (Requirement 4). |
| `tsx` CLI with `--tsconfig` and `paths` | `--tsconfig` and `TSX_TSCONFIG_PATH` are resolved against the working folder, and `mcp.json` may not hold an absolute path (Requirement 2.2). I also could not confirm that `tsx` applies `paths` to files outside the tsconfig folder, because the documentation site was unreachable during design. The explicit hook does not depend on that. |
| `npm run start --workspace …` in `mcp.json` | `npm run` prints a banner line to stdout before the script runs, which corrupts the protocol unless `--silent` is passed. It also adds about a second of startup and still depends on the working folder to find the workspace root. |
| `vite-node` or running through `vitest` | Heavy startup, a dev-only dependency, and a second alias definition to keep in step. |
| `ts-node` in ESM mode | Known fragile with path aliases in native ESM. |
| Symlink or copy of skeleton-core `dist` into place | Edits or depends on build output that Requirement 1.8 forbids touching. |

**Alias drift guard.** The alias target is one line in `bin/alias-hooks.mjs`. A test (T-alias) parses both apps' `tsconfig.json` `paths` entry for `@sentinel/skeleton-core`, resolves it relative to each app folder, and asserts that it equals the launcher's target.

**What I could not read.** `.kiro/settings/mcp.json` is protected, and no `.kiro/settings/` folder appeared in the directory listing. The file may not exist. The implementation task must create it, or merge one `mcpServers` entry into it if it exists, without removing other entries. The entry's shape:

```json
{
  "mcpServers": {
    "checked-facts": {
      "command": "node",
      "args": ["packages/checked-facts-mcp/bin/start.mjs"],
      "env": {},
      "disabled": false
    }
  }
}
```

The entry holds no absolute path, user name, or secret. The key `checked-facts` is exported from `src/contracts/names.ts` as `MCP_ENTRY_KEY`, and the test reads the entry by that key.

**Failure modes and how each is detected.**

| # | Failure mode | Effect | Detection |
|---|---|---|---|
| F1 | Kiro starts the server with a working folder other than the repository root | The relative `args` path does not resolve, so Node exits with a module-not-found message on stderr. The server itself is unaffected once found. | T-cwd (Requirement 14.4) starts `bin/start.mjs` by absolute path from the repository root, a subfolder, and a folder outside the repository, and compares the initialize results. Whether Kiro uses the root is an assumption, listed in Open Questions. The README documents the symptom. |
| F2 | `mcp.json` relative path resolution differs by Kiro version | Same symptom as F1 | T-mcpjson (Requirement 14.6) launches the exact declared command, arguments, and environment from the repository root. |
| F3 | `tsx` missing, for example `npm install` not run | `import("tsx/esm/api")` throws `ERR_MODULE_NOT_FOUND` | `bootstrap.mjs` catches it, writes "run npm install at the repository root" to stderr, and exits 1 before touching stdout. T-startfail removes `tsx` from a mirror fixture and asserts exit code, stderr text, and empty stdout. |
| F4 | A dependency module or data file writes to stdout at import | A non-protocol line corrupts the stream | The stdout guard. T-stdout-import uses a mirror fixture whose data file calls `console.log` at import, and asserts that every stdout line parses as JSON-RPC. Direct writes to file descriptor 1 (`fs.writeSync(1, …)`) cannot be intercepted. The line-parse assertion catches them. |
| F5 | `packages/skeleton-core/dist/` absent | Only matters if something resolves the package through its `exports`. The alias bypasses it. | T-nodist runs the server in a mirror fixture that has no `dist/` anywhere, which is the fresh-clone state. The mirror builder never copies `dist/`. |
| F6 | Node older than 20.6 | `node:module` `register` is missing | `package.json` declares `engines.node >=20.6`. `bootstrap.mjs` checks `process.versions.node` and writes a clear stderr message. Detected by a unit test of the version check function. |
| F7 | A new import side effect in an app file (for example a read of `import.meta.env`) | A throw at import, or stdout noise | Startup fails loudly with the failing file named (Requirement 2.5). Every real-client test starts the real server, so the suite fails. |
| F8 | Windows path separators | A concatenated path breaks | All paths use `fileURLToPath` and `pathToFileURL` and `path.join`. `mcp.json` uses forward slashes, which Node accepts. The mirror builder uses `junction` symlinks. Detected on a Windows CI run, which is not available here. See Open Questions. |
| F9 | `node` not on the PATH of the Kiro process (for example a GUI launch without the shell PATH) | Kiro cannot spawn the command | Not detectable in tests. README troubleshooting names it. |
| F10 | `npm install --omit=dev` | `tsx`, `zod`, and the SDK must still be present | They are `dependencies`, not `devDependencies`. T-pkg asserts that placement. |
| F11 | The alias hook is registered before `tsx` | `tsx` could see the bare specifier first | Registration order is fixed in `bootstrap.mjs` and covered by T-alias, which imports a skeleton-core symbol through the hook. |
| F12 | Data module graph imports a package that is only an app dev dependency | Import fails in the server | Detected at startup (F7). Today the imported files use only `@sentinel/skeleton-core` and relative paths. |

Startup time is bounded by `tsx` transforming roughly the data, model, calculator, validator, and skeleton-core source files. This should fit the 2000 ms limit of Requirement 1.3 but has not been measured. See Open Questions.

### Logging and stdout discipline

`bootstrap.mjs` runs before any other import:

1. Capture `const protocolWrite = process.stdout.write.bind(process.stdout)`.
2. Replace `process.stdout.write` with a function that forwards its arguments to `process.stderr.write`. `console.log`, `console.info`, and `console.debug` write through `process.stdout`, so they are redirected too. They are also rebound to `console.error` as a second guard.
3. Return a `Writable` named `protocolOut` whose `write` calls `protocolWrite`.
4. `server.ts` constructs `new StdioServerTransport(process.stdin, protocolOut)`, so only the SDK writes protocol messages to the real stdout.
5. `process.on("uncaughtException")` and `process.on("unhandledRejection")` write the report to stderr, then close the transport, wait for the write queue to drain (with a one second cap), and exit with code 1. Each protocol message is written in one call, so messages already written stay whole (Requirement 3.4).

Log lines are plain text, one per line, prefixed with the package name, with no timestamp (the logs are not tool output, but a timestamp adds nothing).

### Determinism

- Lists are sorted with a code-unit comparator (`a < b ? -1 : a > b ? 1 : 0`), never `localeCompare`, which varies with the ICU build.
- Result objects are built with literal key order, and `JSON.stringify` is called without a replacer or spacing.
- No `Date`, `Math.random`, process id, counter, or session state enters any result.
- Calculator results pass through `JSON.stringify`. Numbers keep the digits the calculator produced. A field that is `undefined` is dropped, and `NaN` would become `null`. Property P5 compares against `JSON.parse(JSON.stringify(direct))` for this reason, and a unit test asserts that the shipped calculators return no `NaN` or infinite value.

## Components and Interfaces

### Package layout

```
packages/checked-facts-mcp/
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── README.md
├── bin/
│   ├── start.mjs            # server launcher (plain JavaScript)
│   ├── run-check.mjs        # launcher for `scan` and `bundle` checks
│   ├── bootstrap.mjs        # stdout guard, tsx registration, alias hook registration
│   └── alias-hooks.mjs      # resolve hook for @sentinel/skeleton-core
├── src/
│   ├── server.ts            # main(): load, build, register, connect
│   ├── paths.ts             # repo root and file URLs derived from import.meta.url
│   ├── sources.ts           # the six data files, their calculators, loaded one by one
│   ├── gate.ts              # wraps isDraft, per-calculator try/catch
│   ├── lookup.ts            # dotted-key resolution
│   ├── nameIndex.ts         # name index builder and query
│   ├── contracts/
│   │   ├── names.ts         # tool names, MCP_ENTRY_KEY, status constants
│   │   ├── inputs.ts        # zod input shapes
│   │   └── outputs.ts       # TypeScript output types and zod output schemas
│   ├── io/
│   │   ├── encode.ts        # fixed-order JSON text results
│   │   ├── errors.ts        # InputError, AmbiguousMatchError, toolErrorResult
│   │   └── log.ts           # stderr logger
│   ├── tools/
│   │   ├── index.ts         # registers the seven tools from one table
│   │   ├── listCalculators.ts
│   │   ├── getCheckedValue.ts
│   │   ├── runCalculator.ts
│   │   ├── checkName.ts
│   │   ├── validateCodeTrail.ts
│   │   ├── validateDataSet.ts
│   │   └── checkReadingLevel.ts
│   ├── scan/
│   │   ├── sourceScan.ts    # scanPackage(options): Violation[]
│   │   ├── tokens.ts        # data token extraction
│   │   ├── contentRules.ts  # rules 1 to 4 of Requirement 18
│   │   ├── banned.ts        # reads the steering file at run time
│   │   └── cli.ts
│   └── bundle/
│       ├── checkBundles.ts  # checkBundles(options): Finding[]
│       └── cli.ts
└── test/
    ├── support/
    │   ├── mcpClient.ts     # spawn, connect, stdout capture, timeout, cleanup
    │   ├── mirror.ts        # temporary source-tree copy with one flag changed
    │   ├── oracle.ts        # independent name and value oracles from imported data
    │   ├── arbitraries.ts   # fast-check generators built from the data at run time
    │   └── settings.ts      # numRuns and the seed-reporting runner
    └── *.test.ts            # see Testing Strategy
```

`packages/skeleton-core/` is not edited.

### package.json

```json
{
  "name": "@sentinel/checked-facts-mcp",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "engines": { "node": ">=20.6" },
  "scripts": {
    "start": "node bin/start.mjs",
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "test": "vitest --run",
    "check:source": "node bin/run-check.mjs scan",
    "check:bundle": "node bin/run-check.mjs bundle",
    "verify": "npm run typecheck && npm run test && npm run check:source && npm run check:bundle"
  },
  "dependencies": {
    "@modelcontextprotocol/sdk": "<exact 1.x version resolved at install>",
    "tsx": "<exact 4.x version resolved at install>",
    "zod": "<exact version resolved at install>"
  },
  "devDependencies": {
    "@types/node": "20.19.43",
    "fast-check": "4.10.2",
    "typescript": "5.9.3",
    "vitest": "3.2.7"
  }
}
```

Versions follow the repository convention of exact pins. The three runtime dependencies are `dependencies` so that an install without dev dependencies still starts the server. `@modelcontextprotocol/sdk` appears in no other `package.json` (Requirement 1.4). `zod` is the SDK's peer dependency and so is declared here too.

The `verify` order is type check, tests, Source_Scan, App_Bundle check, each once (Requirement 16.3). `&&` stops at the first failure, and npm's error block names the failing script on stderr. A test (T-pkg) parses the `verify` string and asserts the order and that each script name appears once.

### tsconfig.json

The compiler options copy the apps' options (`strict`, `module ESNext`, `moduleResolution Bundler`, `isolatedModules`, `noEmit`, `skipLibCheck`, `types: ["node"]`, and `lib` of ES2022 and DOM so that the imported app files compile as they do in the apps), plus `paths` for `@sentinel/skeleton-core` to `../skeleton-core/src/index.ts`. `include` lists `src`, `test`, and `vitest.config.ts`. `bin/*.mjs` is plain JavaScript and is outside the type check.

### vitest.config.ts

Environment `node`, an alias for `@sentinel/skeleton-core` built from `import.meta.url` as in the apps, `include` of `src/**/*.test.ts` and `test/**/*.test.ts`, and a 30 second `testTimeout` for tests that spawn the server. Tests never run in watch mode (`vitest --run`).

### Source loading (`sources.ts`)

`sources.ts` holds a table of six entries. Each entry has a path (a `URL` built from `paths.ts`), an export name, and for calculator entries the existing builder (`buildBoxFill`, `buildConduitFill`, `buildMotor`). It imports each file with a dynamic `import()` inside its own `try`/`catch`, so a failure names the file: `checked-facts-mcp: cannot load <path>: <cause>`, then exit 1 (Requirement 2.5). Each entry's `registryKey` is its export name (a code identifier such as the data object's variable name), not a data value. It is used only for the placeholder entry of Requirement 7.8. A guard test asserts that no `registryKey` equals any data string, because the Source_Scan would flag it.

Requirement 6.10 allows the server to keep serving after a data read failure. Requirement 2.5 exits at startup on any data load failure. The design applies 2.5 to load and import failures, and 6.10 only to errors raised while evaluating the gate for one data set after startup. This is flagged in Open Questions.

### Gate logic (`gate.ts`)

```ts
import { isDraft, checkedItems } from "<dead-circuit-check>/src/logic/filterCalculators";

type GateState = { readonly kind: "passes" } | { readonly kind: "refused" } | { readonly kind: "error" };

function gateOf(dataSet: AnyDataSet): GateState {
  try { return isDraft(dataSet) ? { kind: "refused" } : { kind: "passes" }; }
  catch (cause) { log(cause); return { kind: "error" }; }
}
```

- Value lookups (`get_checked_value`, `run_calculator`) call `gateOf`. Only `passes` proceeds. `refused` and `error` return the Not_In_Checked_Data_Result. There is no second implementation of the draft rule (Requirement 6.7).
- `list_calculators` maps `passes` to the label "passes" and `refused` and `error` to "does not pass".
- A resolved node counts as a Checked_Value only when `checkedItems(dataSet)` contains that exact object. This reuses the app's own definition of a sourced item and avoids a second shape test. Because the gate already requires every item's `nfpa_checked` to be exactly `true`, a node returned from a passing data set carries `nfpa_checked: true`.
- `check_name` never imports `gate.ts`. A test (T-no-gate) asserts that `nameIndex.ts` does not import it.

Gates are computed once at startup and stored. The data is static, so this equals computing per call.

### Dotted-key resolution (`lookup.ts`)

The key is split on every `.`. Each segment is resolved with `Object.hasOwn(node, segment)` on a plain object or array index, with no trimming, case folding, or pattern matching. Using `hasOwn` blocks `__proto__`, `constructor`, and `toString`. An empty key, an empty segment, a missing segment, or a node that is not in `checkedItems(dataSet)` returns "absent". The segment rule matches the existing key convention, where keys use lowercase letters, digits, and hyphens and never contain a dot (`KEY_PATTERN` in `validateDataSet.ts`).

### Tools

All seven tools are registered from one table in `tools/index.ts` with `server.registerTool(name, { description, inputSchema }, handler)`. The SDK in the 1.x line takes a zod raw shape for `inputSchema` and validates arguments before the handler runs. The exact behaviour on a validation failure (a thrown protocol error or a result with `isError: true`) differs between 1.x releases, so the tests accept either form as "an error result" and assert that the message names the field. This must be confirmed against the pinned version when the package is built.

**Result encoding.** Each result is one `content` item `{ type: "text", text }`, where `text` is `JSON.stringify(payload)`. There is no `structuredContent` and no `outputSchema`, because a top-level union is not expressible as the object shape the SDK accepts. Output zod schemas still exist in `contracts/outputs.ts`. The server parses its own payload with them before returning (a drift guard that turns a shape error into a tool failure), and the tests use the same schemas to parse responses.

**Error encoding.** An error result is `{ isError: true, content: [{ type: "text", text }] }`, where `text` is built from fixed templates: `input error: field <name>: <reason>` with `<reason>` drawn from a fixed set (`missing`, `wrong type`, `empty`, `blank`, `too long`, `not a supported value`, `not a code trail or drill definition`, `use exactly one of calcId or target`), `ambiguous match`, or `tool failed` (details on stderr only). Error texts hold no data value. Field names are code identifiers.

#### Shared types

```ts
// contracts/outputs.ts (types only shown)
export const STATUS = {
  notInData: "not_in_checked_data",
  found: "found",
  listed: "listed",
  calculated: "calculated",
  validated: "validated",
  measured: "measured",
} as const;

export type NotInCheckedData<I> = { status: "not_in_checked_data"; input: I };

export type TrailLevelLabel =
  | "keyword" | "chapter" | "article" | "part" | "section"
  | "table" | "notes" | "annex" | "index" | "not recorded";
export const LEVEL_ORDER: readonly TrailLevelLabel[] = [
  "keyword", "chapter", "article", "part", "section", "table", "notes", "annex", "index", "not recorded",
];

export type LookupMethod = "Index Keyword Lookup" | "Table of Contents Lookup" | "not applicable";
export type EditionMarker = number | "not recorded"; // the edition value is read from the names file
export type SourceKind = "drill" | "calculator" | "names_file";
export const KIND_ORDER: readonly SourceKind[] = ["drill", "calculator", "names_file"];
```

The two lookup-method labels come from `METHOD_LABELS` in `midnight-code-hunt/src/model/methods.ts` (imported, not typed again). The `LEVEL_ORDER` words are the trail-level vocabulary of skeleton-core (`ALLOWED_LEVELS`) plus the two fixed labels from Requirement 10.2, which are code labels and not NEC headings. The `index` and `keyword` entries are labels of trail positions, not Index words.

The Not_In_Checked_Data_Result is built by one function, `notInData(input)`, used by every tool. It is the only place the status value is written, so absent and refused cases cannot differ (Requirement 6.5).

#### Tool 1: `list_calculators`

Description: "Lists each calculator data set with its identifier, label, founder-checked flag, and whether it passes the production gate. Takes no input."

```ts
const listCalculatorsInput = {};                       // empty shape
type ListCalculatorsOutput = {
  status: "listed";
  calculators: Array<{
    calcId: string;
    label: string | null;                              // null only for the safe placeholder
    founder_checked: boolean;
    gate: "passes" | "does not pass";
  }>;
};
```

Entries come from the registry, are sorted by `calcId` in code-unit order, and hold exactly four fields. An entry whose data cannot be read or whose gate state is `error` becomes `{ calcId: registryKey, label: null, founder_checked: false, gate: "does not pass" }` with nothing copied from the data. An empty registry returns `calculators: []`.

#### Tool 2: `get_checked_value`

Description: "Returns one checked value, its source string, and its checked flag from a calculator data set, looked up by calculator id and dotted key. A missing, unchecked, or refused value returns the not-in-checked-data result."

```ts
const getCheckedValueInput = {
  calcId: z.string().min(1).max(64),
  key: z.string().max(200),            // empty allowed here, see Open Questions
};
type GetCheckedValueOutput =
  | { status: "found"; calcId: string; key: string; value: unknown; source: string; nfpa_checked: true }
  | NotInCheckedData<{ calcId: string; key: string }>;
```

The `value` is the stored value object property unchanged (type and digits preserved). `source` is the stored string.

#### Tool 3: `run_calculator`

Description: "Runs the app's calculator for one calculator data set with the given fields and returns the app's own result. An unknown or refused calculator returns the not-in-checked-data result."

```ts
const runCalculatorInput = {
  calcId: z.string().min(1).max(64),
  fields: z.record(z.string().min(1).max(64), z.union([z.string().max(200), z.number()]))
           .refine((r) => Object.keys(r).length <= 50, "too many fields"),
};
type RunCalculatorOutput =
  | { status: "calculated"; calcId: string; result: CalcResult }   // CalcResult from the app, ok or invalid
  | NotInCheckedData<{ calcId: string }>;
```

The value type of `fields` matches the app's `Fields` type (`string | number`). The handler finds the registry entry whose data set has this `calcId`, checks the gate, builds the plugin once at startup with the existing builder, and calls `plugin.calculate(fields)`. The result field is the app result with no change. An invalid result keeps its `kind: "invalid"`, `message`, and `field`. The bounds (50 fields, 64 and 200 characters) are not in the requirements. They are listed in Open Questions.

#### Tool 4: `check_name`

Description: "Checks a name against the founder-checked trail names and names files and returns every place it is used, grouped by trail level. A name that is absent or excluded returns the not-in-checked-data result."

```ts
const checkNameInput = {
  name: z.string().max(200).refine((s) => s.trim().length > 0, "blank"),
  edition: z.union(EDITION_VALUES.map((e) => z.literal(e))).optional(),   // values read from the two names files at startup
};
type NameHit = {
  sourceKind: SourceKind;
  id: string;                     // drill id, calcId, or entry key
  lookupMethod: LookupMethod;
  edition: EditionMarker;
  printed?: string;               // only on names_file hits whose entry stores it
};
type CheckNameOutput =
  | { status: "found"; name: string; matches: Array<{ level: TrailLevelLabel; sources: NameHit[] }> }
  | NotInCheckedData<{ name: string; edition?: number }>;
```

`EDITION_VALUES` is read from the `edition` field of the two names files at startup, so no edition number appears in any package file. The echoed `name` in the Not_In_Checked_Data_Result is the supplied string as received. The `name` in a found result is the stored string.

#### Tool 5: `validate_code_trail`

Description: "Runs the repository's trail validator on a code trail or drill definition and returns its failures in order. An empty failure list means the validator found no problem."

```ts
const trailLoose = z.object({
  keyword: z.string(),
  legs: z.array(z.array(z.object({ level: z.string(), value: z.string() }))),
}).passthrough();
const validateCodeTrailInput = {
  trail: z.union([
    trailLoose,
    z.object({ trails: z.array(trailLoose), movedFrom: trailLoose.optional(), editionNote: z.string().optional() }).passthrough(),
  ]),
};
type ValidateCodeTrailOutput = { status: "validated"; ok: boolean; failures: Array<{ field: string; message: string }> };
```

The schema checks only that the input has the shape of a trail or a drill definition. It does not check levels or leg contents, because judging those is the validator's job (Requirement 11.1 needs the validator's own failures, and a strict schema would turn them into input errors). The handler casts the parsed object to the validator's parameter type and calls `validateCodeTrail`. If the validator throws, the handler returns a tool failure.

#### Tool 6: `validate_data_set`

Description: "Runs the repository's data validator for one calculator data set, or for the drill library and both names files, and returns its issues in order. An unknown calculator id returns the not-in-checked-data result."

```ts
const validateDataSetInput = {
  calcId: z.string().min(1).max(64).optional(),
  target: z.literal("drills").optional(),
};
type ValidateDataSetOutput =
  | { status: "validated"; target: "calculator" | "drills"; issues: Array<Record<string, unknown>> }   // issue objects exactly as the validator returns them
  | NotInCheckedData<{ calcId: string }>;
```

With a `calcId` the handler calls `validateDataSet(dataSet, allDataSets)`, with the three imported data sets as the second argument, which is how the app's own shipped-data test calls it. With `target` `"drills"` it calls `validateDrillData(DRILL_LIBRARY, { y2023, y2026 })` with the two imported names files. Neither argument, or a non-string `calcId`, is an input error. Both together is an input error with reason `use exactly one of calcId or target`. The spec does not say what both together means, so this is in Open Questions. The gate is not applied (Requirement 11.8).

#### Tool 7: `check_reading_level`

Description: "Measures the reading level of a block of text with the repository's reading-level rule and returns the counts, the average sentence length, the grade, and a pass or fail verdict for each limit."

```ts
const checkReadingLevelInput = {
  text: z.string().max(20000).superRefine(/* distinct messages: empty, blank */),
};
type ReadingLevelOutput = {
  status: "measured";
  sentences: number; words: number; syllables: number;
  averageSentenceLength: { measured: number; limit: number; verdict: "pass" | "fail" };
  grade:                 { measured: number; limit: number; verdict: "pass" | "fail" };
};
```

An empty string, a whitespace-only string, a non-string, and an over-long string each produce a distinct `reason`, naming the field `text` (Requirement 12.5). Verdicts are `measured <= limit`. When `analyzeText` returns zeros for lack of a sentence or word, both verdicts are "pass".

### Reading-level reuse (one copy, no second copy of the limits)

**Facts.** `analyzeText` lives in `dead-circuit-check/test/support/readingLevel.ts`. It is pure (no imports, no DOM, no `vitest` import). An identical file sits in `midnight-code-hunt/test/support/`. The limits (15 words per sentence, grade 7.0) are literals in the content tests of both apps.

**Choice.**

1. The server imports `analyzeText` from the `dead-circuit-check` copy. The `midnight-code-hunt` copy stays as it is, because its own tests import it.
2. The two limits become exported constants next to the helper, named `READING_LIMITS` with the fields `maxAverageSentenceLength` and `maxGrade`. The constants go into both identical copies, so the copies remain byte-identical.
3. The existing content tests (`dead-circuit-check/test/content/readingLevel.test.ts` and `midnight-code-hunt/test/content/readingLevel.test.ts`) import the constants in place of their literals.
4. The server imports `READING_LIMITS` from the same file.
5. A test in the new package asserts that the two helper copies are byte-identical, so drift between them is detected. This test reads the files and never edits them.

**This is a conflict to approve.** Steps 2 and 3 edit four existing test files in the two apps. Requirement 1.9 says the existing source files and the existing test results stay unchanged. The edit changes no app behavior and no test outcome, but it does change files in the apps. Alternatives and their cost:

| Alternative | Cost |
|---|---|
| Put the limits in the new package | A second copy of the limits, which Requirement 12.3 forbids. |
| Parse the limits out of the content test text | Fragile, and a test file becomes data for a server. |
| Edit only the helper and leave the content tests with literals | The literals remain a second copy of the limits. |

The recommended choice is the edit above, limited to test files, with the founder's approval before implementation.

### Name index (`nameIndex.ts`)

Built once at startup from imported data. It reads no typed value. The index is a `Map<string, NameRecord[]>`, keyed by the stored name string. A `NameRecord` is `{ level: TrailLevelLabel; hit: NameHit }`.

**Source group 1, the drill library.** For each record in `DRILL_LIBRARY` where `founder_checked === true`:

- for each trail in `record.def.trails`, compute `method = methodOf(trail)` (imported from `midnight-code-hunt/src/model/methods.ts`, which tests whether the first step of the first leg has level `index`);
- skip the trail when `method` is the Index method and `record.index_checked !== true`;
- add `trail.keyword` at level `keyword`, and every step value in every leg at that step's `level`;
- the hit is `{ sourceKind: "drill", id: record.def.id, lookupMethod: METHOD_LABELS[method], edition: "not recorded" }`.

The option trees (`record.trees`), `movedFrom`, `tableValues`, `answer`, `citation`, `question`, and fork sentences are never read, which excludes wrong options, moved options, and the rest (Requirement 10.4).

**Source group 2, calculator trails.** For each calculator data set where `founder_checked === true`, add `trails.toc` as the Table of Contents trail and `trails.index` (when present) as the Index trail, with the same keyword and step rules. The hit is `{ sourceKind: "calculator", id: dataSet.calcId, lookupMethod, edition: "not recorded" }`. There is no `index_checked` flag on calculators, so `founder_checked` governs both trails (Requirement 6.3).

**Source group 3, names files.** For each of the two files, each entry where `checked === true` adds `entry.shortDescription` at level `not recorded`. The hit is `{ sourceKind: "names_file", id: entry.key, lookupMethod: "not applicable", edition: file.edition }`, with `printed` added only when the entry stores it.

**Flags.** Every governing flag is compared with `=== true`, so a string, a number, `null`, or a missing field excludes the source (Requirement 6.3). The check happens when the index is built.

**Deduplication.** A hit is keyed by `(name, level, sourceKind, id, lookupMethod, edition)`. A second insertion with the same key is dropped, which gives one hit for a name repeated on one trail (Requirement 10.7) and one hit for two identical names-file entries with the same key (Requirement 10.16).

**Ambiguity.** While building group 3, the builder records any `shortDescription` that two `checked` entries in one file share with different `key` values. A query for that name raises `AmbiguousMatchError` (Requirement 10.15). The requirement does not say whether the error also applies when the `edition` argument excludes that file. The design applies it only when the file is within the searched edition scope. See Open Questions.

**Faults.** Each record is processed in its own `try`/`catch`. A failure writes the cause to stderr and skips that record (Requirement 10.18).

**Query.** `check_name(name, edition?)` trims the supplied name, looks it up with exact string equality (a `Map` lookup, so no case folding or partial match), filters hits by edition when supplied (dropping every hit whose marker is `not recorded`), groups hits by level, orders levels by `LEVEL_ORDER`, and orders hits by `KIND_ORDER`, then `id` in code-unit order, then lookup method (Index first). An empty result returns the Not_In_Checked_Data_Result.

### Source_Scan

`scanPackage(options)` takes the package root, the data modules, and the steering file path, and returns a list of violations. The CLI wraps it, prints one stderr line per violation (`<path>:<line>: <rule>: <token>`), and exits 1 when the list is non-empty or any input could not be read. Because the function takes its roots as parameters, tests run it on temporary copies.

**Inputs read at run time.**

- The six data files, by import through the same loader as the server. The scan walks the exported objects and collects strings, numbers, and citation-shaped tokens. No value is typed in the scan.
- The banned-word list, from `.kiro/steering/nec-rules.md`, resolved relative to the scan's own location.
- The file list: every file under `packages/checked-facts-mcp/` except folders named `node_modules`. This includes the scan's own source files (Requirement 4.7), `bin/`, `README.md`, `package.json`, and tests.

**Data tokens and match rules.**

| Class | Collected from data | Matched in package files |
|---|---|---|
| Strings | Every string leaf except a computed exclusion set: the members of skeleton-core's `ALLOWED_LEVELS`, `METHOD_LABELS` values, and every object key seen in the data (they are structural words, such as level names, that the server must also emit) | A string literal, a JSON string value, or a Markdown inline-code span that is equal to a collected string |
| Prose strings | Collected strings of 12 or more characters | A case-sensitive substring in comments and Markdown prose |
| Citation-shaped tokens | Tokens found in the data by the same patterns (a dotted number, optionally followed by parenthesised letters or numbers, and the words for article, section, table, chapter, or annex followed by a number or letter) | The same patterns, kept only when the token is in the data set |
| Numbers | See the open decision below | See the open decision below |

The exclusion set is computed, not typed. A collision that remains after the exclusions (for example, a data string that equals an ordinary word the code needs) is resolved by renaming in the package. The scan has no allow-list and no inline exemption marker, because either would break the "zero copies" rule. The first real run will show whether any collision exists. The short-string rule is in Open Questions.

**Numeric-matching rule: open decision.** Requirement 4.4 says a "numeric table value" in a package file is a failure. Small whole numbers appear on both sides: a data value of a small whole number would collide with a timeout, a limit, or a port-free constant in the package, and the edition numbers appear as data values and would collide with any code that names an edition. Options:

| Option | Rule | Cost |
|---|---|---|
| A (proposed) | Collect numbers from `value` fields of sourced items (using `checkedItems`) and from `ranges`. Match whole numeric tokens in package files (a regex with lookarounds that exclude digits, dots, and letters next to the token, so dotted versions are not matched). Ignore any token that is a whole number with fewer than three digits. | Small whole numbers in the data are not protected by the scan. Review covers them. |
| B | Match every collected number. | Collisions with constants such as limits and timeouts. They would be fixed by writing the constant a different way, which games the scan. |
| C | Option B plus an inline exemption comment with a reason | A second mechanism that weakens "zero copies". |

Option A is proposed. The design avoids the most likely collision by reading the edition values from the names files at run time and by keeping them out of every package file, including this package's README and tests.

**Content rules (Requirement 18).**

- *Rule 1, quoted NEC text.* Whether a passage is "presented as NEC wording" cannot be known by a program. The operational rule proposed here: a violation is any run of nine consecutive words in a package file that also appears, after whitespace normalisation and case folding, in any string of the Source_Data_Files, and any Markdown blockquote line longer than eight words. This is in Open Questions.
- *Rule 2, number before step.* A regular expression for a numeral from 1 to 20 or a number word from "one" to "twenty", then a space or hyphen, then the word for a step or steps, case-insensitive. The expression is built from fragments (an array of character groups joined at run time), so that the scan's own source does not contain the phrases it forbids and the scan passes when it scans itself.
- *Rule 3, banned words.* Entries come from the steering file (below), matched case-insensitively.
- *Rule 4, gendered pronouns and testimonials.* The eight pronouns listed in Requirement 18.4, matched as whole words, case-insensitive, built from fragments for the same reason as Rule 2. Gendered terms beyond the pronouns have no defined list. The design checks the pronouns and the testimonial words "testimonial", "endorsement", and "review" used as nouns about a person's opinion. This is a heuristic, listed in Open Questions.

**Reading the banned-word list.** `banned.ts` reads the steering file and extracts entries from the numbered rules whose bold heading begins with "Never say", "Never use the word", or "Never use the names": quoted phrases, and names listed after "the word" or "the names" and split on " or ". The entries for the step-count rule and the exam-promise rule are covered by Rule 2 and by a promise-phrase pattern. The promise pattern pairs a guarantee or promise verb with pass or passing in one sentence, and is also built from fragments. The extractor is tied to the file's current wording, so it fails loudly: if the file is unreadable, or the extractor finds no entries, the scan reports "banned-word list is unavailable", still runs its other checks, and exits 1 (Requirement 18.7). A test asserts that the extractor finds at least the four entries that are named explicitly in that file. The requirement says there are five entries. I could identify only four explicitly named ones. See Open Questions.

The scan does not exempt any file from the banned-word, step-count, or pronoun rules. Tests that need violating text build it at run time from the extracted list, and write it into temporary folders.

### App_Bundle check

`checkBundles(options)` takes the repository root and the two app folder names, and returns findings. The CLI exits 1 on any finding.

For each app:

1. If `<app>/dist/` is absent, run the app's `build` script: `process.execPath` with `process.env.npm_execpath` and the arguments `run build`, with the app folder as the working folder. When `npm_execpath` is not set, fall back to `npm` (with a shell on Windows). A failed build reports "build failed" with the app name (Requirement 17.5). The check never builds when `dist/` is present, as the requirement says.
2. Read every file under `dist/` as bytes. Zero files reports "no files found to scan" with the app name (17.6).
3. For each file and each marker, test `buffer.includes(marker)`. A hit writes one stderr line with app name, file path, and marker (17.3).

**Markers are derived at run time**, not typed:

- this package's `name` and folder name, read from its `package.json` (`@sentinel/checked-facts-mcp` and `checked-facts-mcp`);
- every key in this package's `dependencies` (the SDK, `tsx`, `zod`);
- the seven tool names, imported from `contracts/names.ts` (which imports nothing from the SDK);
- the scope segment of the SDK package name (derived from its dependency key).

Using `zod` as a marker would give a false failure if an app ever adopts `zod` for its own use. The design accepts that risk and lists it in Open Questions.

If a `dist/` folder exists but is stale, the check scans what is there. A stale `dist/` can only hide a marker that a newer build would add. The apps' own `verify` scripts rebuild later in the same root run.

### Root verify integration

- The root `package.json` is not edited. `workspaces` contains `packages/*`, so the new package is included. The root script string stays exactly `npm run verify --workspaces --if-present`, which the apps' root-verify tests assert.
- The order npm runs the workspaces in is not guaranteed by anything I could read. The glob would place `checked-facts-mcp` before `skeleton-core` alphabetically, then the two apps, but `npm query` printed a different order. The design is correct in any order, because the package's own `verify` builds an app when its `dist/` is absent (Requirement 16.4). That makes a first run slower, because each app is built twice (once by the bundle check, once by its own `verify`).
- The experiment on npm 11.17.0 shows that a failing package does not stop the later ones, and that the exit code is 1. The behavior depends on the npm version. A test (T-rootverify), modelled on the existing `rootVerify.test.ts`, repeats the experiment in a temporary workspace with the root script string, so a future npm change would be caught.
- Root `verify` must keep exiting 0. The new package adds a long-running test suite (it spawns the server) and an app build, so the root run is slower. It adds no change to any other package's result.

## Data Models

The server has no persistent state. The in-memory models are:

```ts
type SourceTable = ReadonlyArray<{
  registryKey: string;                 // export identifier of the data object
  dataSet: AnyDataSet;                 // imported, never modified
  plugin: CalcPluginFor;               // built once with the existing builder
  gate: GateState;
}>;

type NameRecord = { level: TrailLevelLabel; hit: NameHit };
type NameIndex = {
  byName: ReadonlyMap<string, readonly NameRecord[]>;
  ambiguous: ReadonlyMap<number, ReadonlySet<string>>;   // edition -> ambiguous names
};

type Violation = { file: string; line: number; rule: string; token: string };
type BundleFinding = { app: string; file?: string; marker?: string; reason: "marker" | "build failed" | "no files found to scan" };
```

Imported data is treated as read-only. Handlers never assign into it. A test deep-freezes the imported data objects in a unit test and runs every handler to prove that no handler writes to them (Requirements 8.5, 11.9).

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Prework showed that the pure logic (gate, lookup, name index, calculator pass-through, validators, reading level, the scan, and the bundle check) varies meaningfully with input and suits property tests. The startup path, the `mcp.json` entry, tool metadata, and the root verify behavior are fixed facts and use example tests. After reflection, criteria that restated another property were merged: the three "absent" criteria, the three "invalid input" criteria, and the several determinism criteria each became one property. Property 2 covers validators only as far as the gate is concerned, because Requirement 15.8 lists `validate_data_set` among the tools that must refuse a gate-failing set, while Requirement 11.8 says the validator still runs. That conflict is flagged below, and Property 11 follows Requirement 11.8.

Oracles in these properties come from importing the real data in the test process (through the Vitest alias), written independently of the server's index and handlers.

### Property 1: Absent subjects return the fixed result

*For any* calculator id, key, or name that is absent from the Source_Data_Files (for `check_name`, absent from every Name_Source), `get_checked_value`, `run_calculator`, `check_name`, and `validate_data_set` each return the Not_In_Checked_Data_Result, equal to the result `notInData(input)` builds for that input, with no other value, label, `source`, suggestion, or nearest match. This holds for near-miss inputs made by changing case, truncating, padding, or editing one character of a stored name.

**Validates: Requirements 6.4, 6.6, 8.3, 9.4, 10.11, 11.6, 13.5, 15.1**

### Property 2: Refused value lookups equal absent ones

*For any* generated input, and for any Calculator_Data_Set that fails the Production_Gate in a fixture built from the real data with exactly one flag changed (a governing flag set to false, a string, a number, `null`, or removed, or one `nfpa_checked` flag changed the same ways), `get_checked_value` and `run_calculator` return the same Not_In_Checked_Data_Result that they return for an unknown calculator id with the same input shape, including for keys that name values whose own `nfpa_checked` is true.

**Validates: Requirements 6.1, 6.2, 6.5, 9.4, 15.8**

### Property 3: The gate matches `isDraft`

*For any* Calculator_Data_Set in the real data or in a one-flag-changed fixture, the `gate` field returned by `list_calculators` is "passes" exactly when `isDraft` of the imported data set is false. The entries are sorted by `calcId` in code-unit order, one entry per data set, with exactly the four fields, and a data set with `founder_checked` false or true but failing the gate is listed as "does not pass".

**Validates: Requirements 6.8, 7.1, 7.2, 7.4, 7.5, 7.6**

### Property 4: Checked values round-trip exactly

*For any* Checked_Value path enumerated at run time from a gate-passing data set (found with `checkedItems`), `get_checked_value` returns a result whose `value`, `source`, and `nfpa_checked` deep-equal the stored item, with the value's type and digits unchanged. *For any* variation of that path that is not equal to it (changed case, added padding, wildcard characters, an interior node path, an empty segment, or an inherited property name such as `constructor`), the result is the Not_In_Checked_Data_Result.

**Validates: Requirements 8.1, 8.2, 8.3, 13.4**

### Property 5: Calculator results equal the app's own

*For any* fields generated from the data set's own field ranges and choices (valid), and *for any* fields that are out of range, of the wrong type, or contain an unknown key (invalid), the `result` returned by `run_calculator` equals `JSON.parse(JSON.stringify(direct))`, where `direct` is the result of calling the matching App_Calculator on the imported data set with the same fields. This covers `kind`, `message`, `field`, every number's digits, and every other field.

**Validates: Requirements 4.2, 9.1, 9.2, 9.3, 9.5, 15.2**

### Property 6: `check_name` agrees with an independent scan

*For any* name that appears in any Name_Source, the result of `check_name` is `found`, its `name` equals the stored name character for character, and its hits are exactly the set of hits that an independent run-time scan of the Source_Data_Files produces for that name, with no extra and no missing hit. The oracle walks `DRILL_LIBRARY`, the calculator data sets, and both names files with brute force (no precomputed index) and applies the three source rules and their flags. A name that appears only in a wrong option, moved option, `movedFrom` trail, `tableValues` entry, answer, or citation returns the Not_In_Checked_Data_Result. A `printed` value appears on a hit exactly when the stored entry has it, unchanged.

**Validates: Requirements 10.1, 10.3, 10.4, 10.6, 10.7, 10.16, 10.17, 15.10**

### Property 7: `check_name` results are ordered and deduplicated

*For any* name that is found, the `matches` list has one element per distinct level, ordered by the fixed level sequence, and each `sources` list is ordered by source kind, then identifier in code-unit order, then lookup method with Index Keyword Lookup first, and contains no two hits with the same kind, identifier, lookup method, and edition.

**Validates: Requirements 10.2, 10.3, 10.6, 10.7**

### Property 8: Name matching is exact after trimming

*For any* stored name, adding leading or trailing whitespace returns a result equal to the result for the stored name. *For any* stored name, changing letter case, or adding or removing whitespace inside the name, returns the Not_In_Checked_Data_Result unless the changed string is itself a stored name.

**Validates: Requirements 10.5**

### Property 9: The edition argument filters and never assumes

*For any* name and any supported edition, every hit returned with that edition argument has that edition as its marker, and none has the marker `not recorded`. The hits returned with no edition argument, minus those marked `not recorded`, equal the union of the hits returned for each supported edition. Every drill hit and calculator hit carries `not recorded`.

**Validates: Requirements 10.8, 10.9, 10.10**

### Property 10: A failed governing flag removes exactly that source

*For any* Name_Source group and *for any* non-true replacement of its governing flag in a fixture built from the real data with exactly one flag changed (`founder_checked` on a drill or a calculator, `index_checked` on a drill Index trail, `checked` on a names-file entry), `check_name` returns no hit from that source for any name that the source held. A name held by no other source returns the Not_In_Checked_Data_Result, equal to the result for an absent name with the same input shape. A calculator with `founder_checked` true whose `nfpa_checked` flags are not all true still contributes its trail names.

**Validates: Requirements 6.3, 6.11, 10.12, 15.9**

### Property 11: Validator tools return the validators' own issues

*For any* calculator id in the real data or a one-flag-changed fixture (including one that fails the gate), `validate_data_set` returns the issues that `validateDataSet` returns for the imported data set, with the same content and order, and an explicit empty list when there are none. With target `"drills"`, it returns what `validateDrillData` returns for the imported library and names files. *For any* trail or drill definition (valid or invalid), `validate_code_trail` returns the failures that `validateCodeTrail` returns, in the same order.

**Validates: Requirements 4.3, 11.1, 11.3, 11.4, 11.5, 11.8**

### Property 12: Reading-level measures equal the shared rule

*For any* text of 1 to 20000 characters, `check_reading_level` returns the counts, average sentence length, and grade that `analyzeText` returns for that text, and each verdict is "pass" exactly when the measured value is at most the limit constant that the content tests import. For text with no sentence or no word, the averages are 0 and both verdicts are "pass".

**Validates: Requirements 12.1, 12.2, 12.3, 12.4**

### Property 13: Invalid input is rejected naming the field

*For any* arguments that violate a tool's input schema (a missing field, a wrong type, a blank or over-long string, an unsupported edition, a non-object trail, an empty or whitespace-only text, a missing `calcId` with no `"drills"` target), the call returns an error result whose text names the offending field, holds no data value, and returns no result value, and the next valid call returns the same result as before the invalid call.

**Validates: Requirements 5.6, 6.9, 8.4, 9.6, 10.13, 10.14, 11.2, 11.7, 12.5**

### Property 14: Results are deterministic

*For any* tool and any input, calling it twice on the same server with unchanged data returns byte-identical text, and a fresh server process returns the same bytes as the first.

**Validates: Requirements 7.2, 8.5, 10.19, 12.6, 13.6**

### Property 15: Results hold only repository content

*For any* tool call (valid, invalid, or absent), every content item is of type text, and every string value in the parsed result is in the union of: the strings of the Source_Data_Files (outside the structural exclusions), the fixed vocabulary of statuses and labels from `contracts`, the echoed input, and the strings of the matching direct app or validator output for the same input. Every returned `source` equals the `source` of its entry in the data. The strings in the first three groups cover lookup, name, and list tools. The fourth group covers computed calculator numbers and validator messages, which cannot appear in the data (flagged below).

**Validates: Requirements 13.1, 13.2, 13.3, 15.3**

### Property 16: Standard output carries only protocol messages

*For any* sequence of calls (valid, invalid, absent, and ambiguous), every non-empty line the child process wrote to stdout parses as a JSON-RPC 2.0 message, and the first line is the initialize response.

**Validates: Requirements 1.5, 3.1, 3.6, 14.5**

### Property 17: Source_Scan reports every planted violation

*For any* file content into which a token is inserted (a data string, a citation-shaped token, a numeric value allowed by the chosen numeric rule, a number paired with a step word in any case and separator, a banned word from the steering file, a gendered pronoun, a nine-word window from a data string) at any line, the scan on a temporary copy of the package reports that file, that line, the rule, and the token, prints one stderr line per match, and exits non-zero. *For any* package copy without planted tokens, the scan reports no violation. The scan includes its own source file in the scanned set. Removing a data file or the steering file from the roots makes the scan fail naming that file, while its other checks still run.

**Validates: Requirements 4.4, 4.6, 4.7, 4.10, 18.1, 18.2, 18.3, 18.4, 18.6, 18.7**

### Property 18: Bundle check reports every planted marker

*For any* generated `dist/` folder of an app that contains a marker string at any position in any file, the bundle check reports the app, the file, and the marker and fails. *For any* such folder with no marker and at least one file, it reports no finding. *For any* empty `dist/`, it fails with the "no files found" reason.

**Validates: Requirements 17.1, 17.2, 17.3, 17.6**

## Error Handling

| Situation | Behavior | Requirements |
|---|---|---|
| A data file fails to import at startup | stderr: `checked-facts-mcp: cannot load <path>: <cause>`. Exit 1. Nothing on stdout. | 1.7, 2.5 |
| `tsx` or another dependency missing, or Node too old | stderr message with the cause. Exit 1. Nothing on stdout. | 2.6 |
| Gate evaluation throws for one data set | Log to stderr. Treat the data set as refused. The other data sets keep working. | 6.10 |
| A Name_Source record cannot be read or its flag cannot be evaluated | Log to stderr, skip the record, continue. | 10.18 |
| Argument does not match the input schema | Error result naming the field and a fixed reason. No data returned. Data unchanged. | 5.6, 6.9, 8.4, 9.6, 10.13, 10.14, 11.2, 11.7, 12.5 |
| The subject of a lookup is absent or refused | The Not_In_Checked_Data_Result, never an error. | 6.4, 6.5 |
| Ambiguous stored name in a names file | Error result `ambiguous match`, no hits. | 10.15 |
| A handler throws | Error result `tool failed`. Details to stderr. The process keeps running. | 3.5 |
| Unhandled exception or rejection | stderr report, drain pending writes, exit 1. | 3.4 |
| A tool's own output fails its output schema | Treated as a handler failure (drift guard). | 13.2 |
| Validator or calculator throws on a hostile input | Caught by the handler wrapper and returned as `tool failed`. | 3.5 |
| Source_Scan cannot read a data file or the steering file | Report which input failed, run the remaining checks, exit 1. | 4.6, 18.7 |
| App build fails, or `dist/` has no files | Report the app and the reason, exit 1. | 17.5, 17.6 |

## Testing Strategy

**Library and runner.** Vitest 3.2.7 (`vitest --run`) and fast-check 4.10.2, matching the apps. Property-based testing is applicable because the gate, lookup, name index, calculator pass-through, validators, reading level, scan, and bundle check are pure or have clear input and output. The design does not implement property testing from scratch.

**Real client rule.** Every tool test spawns the real server with `StdioClientTransport` (command `process.execPath`, arguments the absolute path of `bin/start.mjs`) and talks to it with the SDK `Client`. `test/support/mcpClient.ts` provides one helper that:

- spawns the child, captures every stdout line and all stderr, and wraps the transport so the raw stdout bytes are available (Requirement 14.5);
- fails any call or initialize that gets no answer within 10 seconds, reports the exit code and captured stderr, and kills the child (14.8);
- closes the client and kills the child in `afterEach` and `afterAll`, passing or failing (14.9);
- normalises "error result" to cover both a thrown protocol error and `isError: true`.

Property tests share one connected client per file. Each case calls the tool through that client, never a function directly. Fixture tests start one server per fixture, then run all cases against it, so a property of 100 cases costs one process start.

**Property settings.** `test/support/settings.ts` exports `numRuns` (at least 100) and a runner that wraps `fc.assert` with `reporter`-style output of the seed and the shrunk counterexample on failure (Requirement 15.7). Each property test carries a tag comment in the form `Feature: checked-facts-mcp, Property <n>: <title>` and implements exactly one property. Generators are built from the data at run time (`arbitraries.ts`): calculator ids, key paths, field ranges and choices, stored names, and absent strings. No NEC value, heading, Index word, or number appears as a literal in any test file (Requirement 15.5).

**Fixtures with one flag changed (no test-only hook).** `mirror.ts` builds a temporary folder, `os.tmpdir()/checked-facts-<random>/`, that holds:

- a copy of `packages/checked-facts-mcp/{bin,src,package.json}`;
- a copy of `packages/skeleton-core/{src,package.json}`;
- a copy of each app's `src/` and `test/support/readingLevel.ts` and `package.json`, excluding `*.test.*`, `node_modules`, and `dist`;
- a `node_modules` symlink (a `junction` on Windows) to the repository's `node_modules`, and one to the package's own `node_modules` when that folder exists.

It then edits one data file in the copy. The edit finds the nth occurrence of a flag pattern by regular expression (for example, a `founder_checked` property followed by `true`) and replaces the value with a non-true replacement (`false`, a string, a number, `null`, or removal). It records which occurrence changed, and the oracle imports the edited copy to compute the expected result. The server in the copy is the real server code, and the copy has no `dist/` folder, which is the fresh-clone state.

Alternatives considered for fixtures:

| Option | Trade-off |
|---|---|
| Source-tree copy (chosen) | No hook in production code, and the real server code runs. Costs a file copy of a few megabytes and about a second per fixture. Needs symlink support. |
| An environment variable or argument that points the server at another data folder | Simple and fast, but it is a test-only hook in production code, and it lets any caller redirect the checked data. Rejected unless the copy proves too slow. |
| Mocking the data modules in the test process | Forbidden by Requirement 14.1 and 15.6. |

Because a copy works on the same machine as the real tree, it also runs the fault tests: a data file removed or made unparsable (Requirements 1.7, 2.5), a data file that logs at import (3.3), a handler that throws asynchronously (3.4), `tsx` removed (F3), and a duplicated names-file entry (10.15, 10.16).

**Example and edge tests.**

| Id | What it checks | Requirements |
|---|---|---|
| T-protocol | Tool list equals the seven names; initialize returns name, version, tools capability; first stdout line is the initialize response | 1.2, 1.3, 3.6, 5.1, 14.2 |
| T-tools | Every tool once with valid input (non-error) and once with invalid input (error) | 14.3 |
| T-meta | Names at most 64 characters; descriptions of one to three sentences; lookup tools state the not-in-checked-data behavior; every tool has an input schema; no step-count phrase; no data string in names, descriptions, or schemas | 5.2 to 5.5, 5.7, 5.8 |
| T-cwd | Initialize from the repository root, a subfolder, and a temporary folder gives the same name and protocol version | 2.4, 14.4 |
| T-mcpjson | Reads the entry by `MCP_ENTRY_KEY`, checks it has no absolute path, user name, home reference, or secret, launches exactly its command, arguments, and environment from the repository root, and initializes. A missing entry fails with a message naming it and launches nothing. A command that cannot launch fails naming the command. | 2.1, 2.2, 2.3, 14.6, 14.7 |
| T-startfail | Fixtures for each of the six data files, `tsx`, and a Node-version failure: exit non-zero, named cause on stderr, zero bytes on stdout | 1.7, 2.5, 2.6 |
| T-stdout-import, T-async-throw | Import-time `console.log` and an async exception leave stdout clean | 3.3, 3.4 |
| T-alias | Alias target equals both apps' `paths` target; a skeleton-core symbol imports through the hook | start path F11 |
| T-nodist | Server starts in a fixture with no `dist/` anywhere | F5 |
| T-pkg | Package name unique in the workspace list; SDK declared only here; `tsx`, `zod`, SDK in `dependencies`; `verify` script order and counts; `engines` | 1.1, 1.4, 16.1, 16.3, F10 |
| T-no-gate | `nameIndex.ts` does not import `gate.ts` or `isDraft` | 6.11 |
| T-apps | App `package.json` files list no dependency on this package or the SDK; app source import specifiers (extracted with a regular expression like the apps' own `check-static`) never resolve to this package or the SDK | 17.7, 17.8 |
| T-readcopy | The two `readingLevel.ts` copies are byte-identical; the content tests import `READING_LIMITS` | 12.3 |
| T-rootverify | A temporary workspace with the root script string: a failing package makes the exit code non-zero and the next package still runs | 16.6, 16.7 |
| T-bundle-build | A temporary app with a fake build script and no `dist/` gets built before the scan; a failing build reports "build failed" | 17.4, 17.5 |
| T-readme | README lists the seven names from the registry, the single-run test command, each check command, the mcp.json entry and start command, and the not-in-checked-data statement | 19.1 to 19.3 |
| T-scan-real | The real package passes the scan, and the scan source is in its own scanned set | 4.1, 4.7, 4.9, 15.5, 19.4, 19.5 |
| Unit | Empty registry returns an empty list; a throwing accessor yields the placeholder entry; the index builder skips a throwing record and logs; deep-frozen data survives every handler | 7.7, 7.8, 10.18, 11.9 |

**What the tests cannot show.** The tests cannot show that Kiro starts the server from the repository root, that the `.kiro/settings/mcp.json` relative path resolves inside Kiro, or that Windows works. The tests also cannot run the fresh-clone root `verify` inside the suite without recursion. A CI job that clones, installs, and runs `npm run verify` covers Requirements 2.3, 16.2, and 16.4 and is outside this package. Requirement 1.8 (skeleton-core unchanged) and the edit scope of Requirement 1.9 are checked in review with `git diff`.

## CONFLICTS

These are new conflicts found while designing. None is resolved silently. Each states the proposed fix and what I assumed in this design in the meantime.

| # | Conflict | Proposed fix | Assumed in this design |
|---|---|---|---|
| C1 | Reading-level reuse edits test files in both apps, but Requirement 1.9 says the apps' source files stay unchanged. | Approve a test-files-only edit: add `READING_LIMITS` to both identical helper copies and import it in the two content tests. Reword 1.9 to say "application source files and test results". | The edit is made once approved. Nothing is edited yet. |
| C2 | `dead-circuit-check` requirement C7 says "no cross-app import, no fourth workspace package". The new package imports both apps and is a fourth workspace package. | Amend C7 to scope it to the apps' own code, and record the new package as a deliberate exception. | The package lives in `packages/`, which is already in `workspaces`. |
| C3 | `structure.md` lists only `skeleton-core` under `packages/` and says `packages/skeleton-core` is the only content there. `tech.md` lists three workspace packages. | Add `packages/checked-facts-mcp/` to both steering files with one line on its purpose (a local developer tool, not a deployed app). | The steering files are not edited by this design. |
| C4 | `structure.md` says calculator plug-ins and drill packs live in app folders and shared code in the core. This package imports app code from outside both apps. | Same fix as C3, plus a line that the server imports app data and logic and holds none. | As C3. |
| C5 | `tech.md` says "No backend" and "No runtime AI". A local stdio server is a running process that an AI agent calls. | State in `tech.md` that the server is local, offline, serves repository data only, and is excluded from the static deploys. | The server opens no listener and makes no network request, and no app bundle contains it (Requirement 17). |
| C6 | Requirement 6.9 says an empty calculator, key, or name is an input error. Requirement 8.3 says an empty key returns the Not_In_Checked_Data_Result. | Change 6.9 to name only an empty `calcId` and an empty `name`, and keep 8.3 for the key. | `calcId` min length 1, `name` blank rejected, `key` empty allowed. |
| C7 | Requirement 15.8 says `validate_data_set` returns the Not_In_Checked_Data_Result for a gate-failing data set. Requirement 11.8 says it still validates that data set. | Remove `validate_data_set` from 15.8. | Requirement 11.8 wins. |
| C8 | Requirement 15.3 says every number and string in any result appears in the data. Calculator numbers and validator messages are computed, so they are not in the data. | Reword 15.3: values and strings from lookup, name, and list tools appear in the data. Computed calculator and validator output equals the direct app output (covered by 15.2 and 11). | Property 15 uses the wider oracle shown. |
| C9 | Requirement 2.5 exits at startup if any data file fails to load. Requirement 6.10 says the server keeps serving other calculators after a data read failure. | Limit 6.10 to errors in gate evaluation after startup. | 2.5 applies to load failures. 6.10 applies to later gate errors. |
| C10 | Requirement 18.4 forbids gendered pronouns in every package file, which includes the scan that must name them. Requirement 18.2 has the same issue with number words and step words. | Build those lists from fragments at run time (the design's choice), or exempt one rules file from rules 2 and 4 only. | Fragments, with no exemption. |
| C11 | Requirement 4.4 says a numeric table value in any package file fails. Small whole numbers and the edition numbers appear in both data and ordinary code. | Adopt numeric Option A (see Source_Scan) and state it in Requirement 4.4. | Option A is described but not decided. |
| C12 | Requirement 16.7 and 16.5 describe reporting each failing package. The root script string is fixed by the apps' tests. | Rely on npm's behavior (verified on npm 11.17.0) and keep the root script unchanged. | Root script unchanged. |
| C13 | Requirement 1.3 sets a 2000 ms initialize limit. A cold start that transforms TypeScript with `tsx` may not meet it on a slow or loaded machine. | Measure on the target machines. If needed, raise the limit to the 10 seconds of 2.3, or add a build step (which costs a fresh-clone build). | Test records the time and fails at 10 seconds. The 2000 ms assertion is soft until measured. |

## OPEN QUESTIONS

1. **Where does Kiro CLI start a workspace MCP server?** Documentation does not say. If it is not the repository root, the relative `args` path fails (F1). Can the founder confirm it with a one-time manual check, or is a `${workspaceFolder}`-style substitution available in `mcp.json`?
2. **Does `.kiro/settings/mcp.json` exist, and does it hold other servers?** I could not read it. The task must create or merge, never overwrite.
3. **Numeric-matching rule for Source_Scan.** Approve Option A (sourced values and ranges, whole tokens, ignore whole numbers under three digits), or choose B or C. See the Source_Scan section.
4. **Short strings and structural words.** The scan excludes strings that equal a skeleton-core level name, a method label, or a key seen in the data, and applies a 12-character floor to prose matching. Is that floor right? Is a rename-on-collision rule acceptable, with no allow-list?
5. **Banned-word list size.** Requirement 18.3 says "five" entries. I identified four named entries in the steering file (the exact-page phrase, the word that names a product, and two product names). What is the fifth? Is the step-count rule or the exam-promise rule the fifth?
6. **What counts as quoted NEC text (Requirement 18.1)?** The design proposes a nine-word overlap with a data string and a ban on long blockquotes. Is that acceptable?
7. **Gendered terms beyond pronouns, and testimonials.** There is no defined list. The design checks the eight pronouns and a short testimonial-word list. Should the founder supply more terms?
8. **`validate_data_set` with both `calcId` and `target`.** The design rejects it as an input error. Confirm.
9. **Ambiguous names and the edition argument.** Should the ambiguity error (10.15) apply when the edition argument excludes the file with the duplicate? The design applies it only when the file is in scope.
10. **Input bounds not in the requirements.** `name` at most 200 characters, `fields` at most 50 keys with keys at most 64 and string values at most 200 characters. Confirm or change.
11. **SDK line.** The requirements name `@modelcontextprotocol/sdk` (1.x). A separate v2 package exists. Stay on 1.x?
12. **Minimum Node version.** The design declares `>=20.6` (needed for `node:module` `register`). The founder's deploy and CI Node version should be checked.
13. **Auto-approval.** Should `mcp.json` list any tool in `autoApprove`? The design lists none, so Kiro asks before each call.
14. **Windows.** Is a Windows run required? The design uses portable paths but cannot test it here.
15. **Initialize timing.** Should the 2000 ms limit be a hard test assertion before it has been measured?
16. **`zod` as a bundle marker.** Accept that a future app use of `zod` would fail the bundle check, or leave `zod` out of the markers?
