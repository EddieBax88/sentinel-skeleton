# Design Document

## Overview

`checked-facts-mcp` is a local stdio MCP server in a new workspace package, `packages/checked-facts-mcp/`. It answers questions from the repository's own checked data and from nothing else. It imports the six Source_Data_Files, the three App_Calculators, `isDraft`, and the three Existing_Validators. It holds no NEC content. A request for a value or name that is absent, or that the checked data refuses, returns one fixed result, the Not_In_Checked_Data_Result.

The design makes eleven decisions that the requirements leave open. Each is justified in the section named in brackets. Every smaller choice is listed under Judgment calls for the build readout.

1. The server starts from a plain Node launcher, `bin/start.mjs`. The launcher registers `tsx` and a one-line import alias for `@sentinel/skeleton-core`, both located from the launcher's own file location, then imports the TypeScript server. [Start path]
2. The reading-level helper is imported from `dead-circuit-check/test/support/readingLevel.ts`. The two limits move next to that helper as an exported `READING_LIMITS` constant, and the content tests import it. The edit is approved and limited to four files (founder decision C1; gated task 1.1). [Reading-level reuse]
3. Tool results are compact JSON text, built in fixed key order, with fixed `status` values. [Tools]
4. Value lookups call `isDraft`. `check_name` never calls it and reads per-source flags. [Gate logic]
5. The name index is built once at startup from the imported data. [Name index]
6. Source_Scan reads the data by import and scans every Package_File (every text file that belongs to the package, defined in Source_Scan, not an exclusion list). Its writing-rule checks are rules 2, 3, and 4 of Requirement 18 only. The pronoun and step-word word lists sit in one Rules_File, the only file exempt from the step-count rule and the pronoun check. The numeric rule matches decimal-point numbers in sourced `value` fields only. [Source_Scan]
7. The App_Bundle check builds an app when its `dist/` is absent. Its Marker_Strings are the package name and the SDK name, read from `package.json` at run time. [Bundle check]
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
| `.kiro/settings/mcp.json` does not exist and no `.kiro/settings/` folder exists. | Founder statement, after the first design pass could not read it | Task 5.2 creates the file with the one entry. It still never overwrites the file if one appears before the task runs. |
| Kiro documentation does not say which folder a local server starts in, and documents `${VAR}` substitution only for approved environment variables, with no workspace-folder variable. | Founder statement of the Kiro documentation | `mcp.json` keeps the repository-root-relative path. Every path inside the package resolves from the file's own location (Requirement 2.4). The founder checks the start folder once with `/mcp` after the build. |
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

**The `mcp.json` file.** `.kiro/settings/mcp.json` does not exist, and neither does the `.kiro/settings/` folder. Task 5.2 creates both with the one entry below when the file is absent. If the file exists when that task runs, the task adds only the Checked_Facts_Server entry and keeps every other server and setting unchanged. The entry's shape:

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

The entry holds no absolute path, user name, secret, or `autoApprove` entry (Requirement 2.7), so Kiro asks before each call. The key `checked-facts` is exported from `src/contracts/names.ts` as `MCP_ENTRY_KEY`, and the test reads the entry by that key.

**Failure modes and how each is detected.**

| # | Failure mode | Effect | Detection |
|---|---|---|---|
| F1 | Kiro starts the server with a working folder other than the repository root | The relative `args` path does not resolve, so Node exits with a module-not-found message on stderr. The server itself is unaffected once found. | T-cwd (Requirement 14.4) starts `bin/start.mjs` by absolute path from the repository root, a subfolder, and a folder outside the repository, and compares the initialize results. Whether Kiro uses the root is an assumption. The founder checks the start folder once with `/mcp` after the build (decision recorded below). The README documents the symptom. |
| F2 | `mcp.json` relative path resolution differs by Kiro version | Same symptom as F1 | T-mcpjson (Requirement 14.6) launches the exact declared command, arguments, and environment from the repository root. |
| F3 | `tsx` missing, for example `npm install` not run | `import("tsx/esm/api")` throws `ERR_MODULE_NOT_FOUND` | `bootstrap.mjs` catches it, writes "run npm install at the repository root" to stderr, and exits 1 before touching stdout. T-startfail removes `tsx` from a mirror fixture and asserts exit code, stderr text, and empty stdout. |
| F4 | A dependency module or data file writes to stdout at import | A non-protocol line corrupts the stream | The stdout guard. T-stdout-import uses a mirror fixture whose data file calls `console.log` at import, and asserts that every stdout line parses as JSON-RPC. Direct writes to file descriptor 1 (`fs.writeSync(1, …)`) cannot be intercepted. The line-parse assertion catches them. |
| F5 | `packages/skeleton-core/dist/` absent | Only matters if something resolves the package through its `exports`. The alias bypasses it. | T-nodist runs the server in a mirror fixture that has no `dist/` anywhere, which is the fresh-clone state. The mirror builder never copies `dist/`. |
| F6 | Node older than 20.6 | `node:module` `register` is missing | `package.json` declares `engines.node >=20.6`. `bootstrap.mjs` checks `process.versions.node` and writes a clear stderr message. Detected by a unit test of the version check function. |
| F7 | A new import side effect in an app file (for example a read of `import.meta.env`) | A throw at import, or stdout noise | Startup fails loudly with the failing file named (Requirement 2.5). Every real-client test starts the real server, so the suite fails. |
| F8 | Windows path separators | Out of scope (Requirement 2.9). | Paths still use `fileURLToPath`, `pathToFileURL`, and `path.join`, and `mcp.json` uses forward slashes. No Windows run is made or claimed. |
| F9 | `node` not on the PATH of the Kiro process (for example a GUI launch without the shell PATH) | Kiro cannot spawn the command | Not detectable in tests. README troubleshooting names it. |
| F10 | `npm install --omit=dev` | `tsx`, `zod`, and the SDK must still be present | They are `dependencies`, not `devDependencies`. T-pkg asserts that placement. |
| F11 | The alias hook is registered before `tsx` | `tsx` could see the bare specifier first | Registration order is fixed in `bootstrap.mjs` and covered by T-alias, which imports a skeleton-core symbol through the hook. |
| F12 | Data module graph imports a package that is only an app dev dependency | Import fails in the server | Detected at startup (F7). Today the imported files use only `@sentinel/skeleton-core` and relative paths. |

Startup time is bounded by `tsx` transforming roughly the data, model, calculator, validator, and skeleton-core source files. The 2000 ms figure of Requirement 1.3 is a soft target. The test suite measures the initialize time and prints it (see Testing Strategy, Initialize timing), and fails only at 10 seconds. The measured time goes into the build readout.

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
│   │   ├── packageFiles.ts  # the Package_File definition (text, not node_modules, not ignored, not binary)
│   │   ├── tokens.ts        # data token extraction
│   │   ├── rulesFile.ts     # the Rules_File: PRONOUN_WORDS and STEP_PHRASE_SAMPLES, plain contiguous literals
│   │   ├── contentRules.ts  # rules 2, 3, and 4 of Requirement 18, builds its patterns from the lists in rulesFile.ts
│   │   ├── banned.ts        # reads the steering file at run time
│   │   └── cli.ts
│   └── bundle/
│       ├── checkBundles.ts  # checkBundles(options): Finding[]
│       └── cli.ts
└── test/
    ├── support/
    │   ├── mcpClient.ts     # spawn, connect, stdout capture, timeout, cleanup, initialize timing line
    │   ├── mirror.ts        # temporary source-tree copy with one flag changed
    │   ├── oracle.ts        # independent name and value oracles from imported data
    │   ├── arbitraries.ts   # fast-check generators built from the data at run time
    │   └── settings.ts      # numRuns and the seed-reporting runner
    └── *.test.ts            # see Testing Strategy
```

`packages/skeleton-core/` is not edited. Outside this package, the only edits are the four reading-level files (task 1.1), the `mcp.json` file (task 5.2), the two steering files and the dead-circuit-check spec item (tasks 12.1 and 12.2). The root `package.json` is not edited.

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

`fileParallelism` is `false`, so test files run one at a time, whatever `maxWorkers` says. The reason is a measurement on the founder's Chromebook on Nov 24, 2026. With files in parallel, server starts in two test files missed the 10 second start limit (Requirements 1.3, 2.3, 14.8, 14.10), although a start alone, or 8 at once, answered in under 2.4 seconds. With one file at a time, all 244 tests passed. The 10 second limit is a requirement and stays as it is.

### Source loading (`sources.ts`)

`sources.ts` holds a table of six entries. Each entry has a path (a `URL` built from `paths.ts`), an export name, and for calculator entries the existing builder (`buildBoxFill`, `buildConduitFill`, `buildMotor`). It imports each file with a dynamic `import()` inside its own `try`/`catch`, so a failure names the file: `checked-facts-mcp: cannot load <path>: <cause>`, then exit 1 (Requirement 2.5). Each entry's `registryKey` is its export name (a code identifier such as the data object's variable name), not a data value. It is used only for the placeholder entry of Requirement 7.8. A guard test asserts that no `registryKey` equals any data string, because the Source_Scan would flag it.

Requirement 2.5 exits at startup on any data load or import failure. Requirement 6.10 (limited by decision C9 to gate errors after startup) applies only to an error raised while evaluating the gate for one data set. The design evaluates each gate once, inside a `try`/`catch`, after all six files have loaded. A throw there is not a load failure. It records an `error` state for that data set, and the server keeps serving the others. The same narrowing applies to Requirements 7.8 and 10.18: they cover errors raised after startup, and a file that fails to load at startup exits under Requirement 2.5. These paths are defensive and are tested with injected faults in a fixture copy.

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
- `check_name` never imports `gate.ts`. The Production_Gate governs value lookups only (decision C-gate, Glossary). A test (T-no-gate) asserts that `nameIndex.ts` does not import it.

Gates are computed once at startup and stored. The data is static, so this equals computing per call. This is the reading of Requirement 6.10 used here (see Judgment calls).

### Dotted-key resolution (`lookup.ts`)

The key is split on every `.`. Each segment is resolved with `Object.hasOwn(node, segment)` on a plain object or array index, with no trimming, case folding, or pattern matching. Using `hasOwn` blocks `__proto__`, `constructor`, and `toString`. An empty key, an empty segment, a missing segment, or a node that is not in `checkedItems(dataSet)` returns "absent". The segment rule matches the existing key convention, where keys use lowercase letters, digits, and hyphens and never contain a dot (`KEY_PATTERN` in `validateDataSet.ts`).

### Tools

All seven tools are registered from one table in `tools/index.ts` with `server.registerTool(name, { description, inputSchema }, handler)`. The SDK in the 1.x line takes a zod raw shape for `inputSchema` and validates arguments before the handler runs. The exact behaviour on a validation failure (a thrown protocol error or a result with `isError: true`) differs between 1.x releases, so the tests accept either form as "an error result" and assert that the message names the field. This must be confirmed against the pinned version when the package is built.

**Result encoding.** Each result is one `content` item `{ type: "text", text }`, where `text` is `JSON.stringify(payload)`. There is no `structuredContent` and no `outputSchema`, because a top-level union is not expressible as the object shape the SDK accepts. Output zod schemas still exist in `contracts/outputs.ts`. The server parses its own payload with them before returning (a drift guard that turns a shape error into a tool failure), and the tests use the same schemas to parse responses.

**Error encoding.** An error result is `{ isError: true, content: [{ type: "text", text }] }`, where `text` is built from fixed templates: `input error: field <name>: <reason>` with `<reason>` drawn from a fixed set (`missing`, `wrong type`, `empty`, `blank`, `too long`, `not a supported value`, `not a code trail or drill definition`, `use exactly one of calcId or target`), `ambiguous match`, or `tool failed` (details on stderr only). WHEN two fields are invalid, the text names both (Requirement 10.14). Error texts hold no data value. Field names are code identifiers.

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
  key: z.string().max(200),            // empty allowed: Requirement 8.3 returns the not-in-checked-data result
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

The value type of `fields` matches the app's `Fields` type (`string | number`). The handler finds the registry entry whose data set has this `calcId`, checks the gate, builds the plugin once at startup with the existing builder, and calls `plugin.calculate(fields)`. The result field is the app result with no change. An invalid result keeps its `kind: "invalid"`, `message`, and `field`. The bounds (50 fields, 64 and 200 characters) come from Requirements 5.9 and 9.7. After the gate passes, the handler also checks that every sourced item in the data set (`checkedItems`) has `nfpa_checked` equal to the boolean true. If any does not, the whole call returns the Not_In_Checked_Data_Result, no calculation runs, and no partial result is returned (Requirement 9.8). The design checks every item, not only those the calculation reads, because the stricter check is simpler and cannot miss a needed one. Because `isDraft` already requires every item to be true, a one-flag fixture is refused at the gate, and this second check is a defensive layer that no client test can reach without a mock. It is therefore not tested separately, and the one-flag fixtures of Property 2 show the observable behavior. Both calls with a missing, wrong-typed, or oversized argument are input errors, not Not_In_Checked_Data_Results. A `calcId` that is an empty string is an input error (decision C6, Requirement 6.9).

#### Tool 4: `check_name`

Description: "Checks a name against the founder-checked trail names and names files and returns every place it is used, grouped by trail level. A name that is absent or excluded returns the not-in-checked-data result."

```ts
const checkNameInput = {
  name: z.string().refine((s) => [...s].length <= 200, "too long")        // 200 code points as supplied (Requirement 10.14)
         .refine((s) => s.trim().length > 0, "blank"),
  edition: z.union(EDITION_VALUES.map((e) => z.literal(e))).optional(),   // values read from the two names files at startup
};
type NameHit = {
  sourceKind: SourceKind;
  id: string;                     // drill id, calcId, or entry key
  lookupMethod: LookupMethod;
  edition: EditionMarker;         // "not recorded" for every drill and calculator hit
  printed?: string;               // only on names_file hits whose entry stores it
};
type CheckNameOutput =
  | { status: "found"; name: string; matches: Array<{ level: TrailLevelLabel; sources: NameHit[] }> }
  | NotInCheckedData<{ name: string; edition?: number }>;
```

`EDITION_VALUES` is read from the `edition` field of the two names files at startup, so no edition number appears in any package file. The `edition` argument is optional, and the server never assumes one (Requirement 10.9, 10.10). The `edition` argument must be the number 2023 or the number 2026 when present. A string such as `"2023"`, or `null`, is an input error that names `edition`, because the zod literal union rejects it and no coercion is applied. An omitted `edition` is absent and is not an error (Requirement 10.13). The echoed `name` in the Not_In_Checked_Data_Result is the supplied string as received. The `name` in a found result is the stored string. The Zod `max` check counts UTF-16 units, so the 200 limit on `name` uses the code-point refinement shown (Requirement 10.14). Every other limit (Requirement 5.9) counts UTF-16 units, as Zod `max` does.

Three rules from the founder decisions fix how a hit is labeled:

- A name equal to the `keyword` of any trail has level `"keyword"`. It is a fixed label, so the keyword level is never read from a data field.
- A names-file hit has level `"not recorded"` and lookup method `"not applicable"`. The server reads neither from the entry's `key`, and the hit's `name` is the entry's `shortDescription`.
- A name that appears at several levels returns one `matches` element per level and no error.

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

The schema checks only that the input has the shape of a trail or a drill definition. It does not check levels or leg contents, because judging those is the validator's job (Requirement 11.1 needs the validator's own failures, and a strict schema would turn them into input errors). The input is capped at 20000 characters of its serialized form (`JSON.stringify(trail).length`, checked by a `refine` that runs before the validator; a value that cannot be serialized is also an input error). An input over the cap is an input error that names `trail` with the reason `too long`, and `validateCodeTrail` is not called (Requirement 11.2). The handler casts the parsed object to the validator's parameter type and calls `validateCodeTrail`. If the validator throws, the handler returns a tool failure.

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

With a `calcId` the handler calls `validateDataSet(dataSet, allDataSets)`, with the three imported data sets as the second argument, which is how the app's own shipped-data test calls it. With `target` `"drills"` it calls `validateDrillData(DRILL_LIBRARY, { y2023, y2026 })` with the two imported names files. Neither argument, or a non-string `calcId`, is an input error. Both together is an input error with reason `use exactly one of calcId or target` (Requirement 11.10, founder decision). The gate is not applied (Requirement 11.8). The 64-character `calcId` bound of the schema applies here too. A `target` other than `"drills"` is rejected by the schema and is an input error that names `target`, with no validator called (Requirement 11.10). A `calcId` together with any `target` is an input error too.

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
2. The two limits become an exported `READING_LIMITS` constant next to the helper, with the fields `maxAverageSentenceLength` and `maxGrade`. The constant goes into both identical copies, so the copies remain byte-identical.
3. The existing content tests (`dead-circuit-check/test/content/readingLevel.test.ts` and `midnight-code-hunt/test/content/readingLevel.test.ts`) import the constant in place of their literals.
4. The server imports `READING_LIMITS` from the same file.
5. A test in the new package asserts that the two helper copies are byte-identical, so drift between them is detected. This test reads the files and never edits them.

**Approved scope (founder decision C1).** Gated task 1.1 may edit only these four files: the two `readingLevel.ts` helpers (`dead-circuit-check/test/support/` and `midnight-code-hunt/test/support/`) and the two `readingLevel.test.ts` content tests. Requirement 1.9 is reworded to match. The edit adds and imports `READING_LIMITS` with unchanged limit values and changes no app behavior and no test outcome. Rejected alternatives:

| Alternative | Cost |
|---|---|
| Put the limits in the new package | A second copy of the limits, which Requirement 12.3 forbids. |
| Parse the limits out of the content test text | Fragile, and a test file becomes data for a server. |
| Edit only the helper and leave the content tests with literals | The literals remain a second copy of the limits. |

Review checks the edit scope with `git diff` (task 1.1 touches no fifth file).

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

**Ambiguity.** While building group 3, the builder records any `shortDescription` that two `checked` entries in one file share with different `key` values, together with that file's edition. A query for that name raises `AmbiguousMatchError` and returns no Name_Hit from any source, including drills and calculators (Requirement 10.15), but only when the `edition` argument is omitted or equals that file's edition. When the supplied edition differs, the error does not apply and the query proceeds as normal. The error is raised before any hit is returned.

**Faults.** Each record is processed in its own `try`/`catch`. A failure writes the cause to stderr and skips that record (Requirement 10.18).

**Query.** `check_name(name, edition?)` trims the supplied name, looks it up with exact string equality (a `Map` lookup, so no case folding or partial match), filters hits by edition when supplied (dropping every hit whose marker is `not recorded`), groups hits by level, orders levels by `LEVEL_ORDER`, and orders hits by `KIND_ORDER`, then `id` in code-unit order, then lookup method (Index first). An empty result returns the Not_In_Checked_Data_Result.

### Source_Scan

`scanPackage(options)` takes the package root, the data modules, the steering file path, and the path of the Rules_File. It returns a list of violations. The CLI wraps it, prints one stderr line per violation (`<path>:<line>: <rule>: <token>`, Requirements 4.15 and 18.8), and exits 1 when the list is non-empty or any input could not be read. Because the function takes its roots as parameters, tests run it on temporary copies.

**Inputs read at run time.**

- The six data files, by import through the same loader as the server. The scan walks the exported objects and collects strings, citation-shaped tokens, and decimal numbers. No value is typed in the scan.
- The banned-word list, from `.kiro/steering/nec-rules.md`, resolved relative to the scan's own location.
- The file list, defined next.

**Package_File (the scan's coverage).** A Package_File is every text file that belongs to the package. `packageFiles.ts` implements the glossary definition and nothing more:

- a file under `packages/checked-facts-mcp/` at any depth, so it includes the scan's own source files (Requirement 4.8), `bin/`, `README.md`, `package.json`, the configuration files, the Rules_File, and every test file;
- not a file under a folder named `node_modules`;
- not a file that version control ignores (such as build output). The module asks `git check-ignore` about the candidate paths, with the package root as the working folder. When the folder is not inside a git work tree (a temporary copy in a test), nothing is ignored. This errs toward scanning more, which is the stricter reading;
- not a binary file. A file is binary when its first 8000 bytes contain a NUL byte. Every other file is read as UTF-8 text.

This is a definition of the set of scanned files. It is not an allow-list, an exclusion list, or an ignore file that the scan reads to suppress a match (Requirement 4.14), and the module reads no list of its own.

**Data tokens and match rules** (Requirement 4.5 and criteria 11, 12, 16, 17).

| Class | Collected from data | Matched in package files |
|---|---|---|
| Plain strings | Every string leaf of 12 or more characters (UTF-16 length). A shorter string is never collected. The floor applies to this class only. | A case-sensitive substring of a Package_File that equals or contains a collected string |
| Citation_Shaped_Token | Every whole token in the data that has one of the two shapes below. No length floor. | The same two shapes, kept only when the whole token is in the data. A token is matched whole, so a token that is a substring of a longer token of the same kind is not a match. |
| Decimal_Value_Number | Numbers that have a decimal point and sit in a sourced `value` field (found with `checkedItems`). `ranges` are not read. Whole numbers are never collected. | Whole numeric tokens only. A lookaround rule excludes a token with a digit, or a dot followed by a digit, or a letter, next to it, so a number inside a longer token is not a match. |

The two Citation_Shaped_Token shapes are defined in words. No NEC value appears in this design or in the code.

1. *Section-number shape:* two or more groups of digits joined by dots, optionally followed by one or more parenthesized groups, each holding a letter or digits.
2. *Table-reference shape:* the word for a table, a space, and a section-number shape.

A shape match counts only when the entire token also appears in the Source_Data_Files. The shapes are patterns for finding tokens, not data, so the package holds no citation.

**Numeric rule.** Whole numbers are ignored in every file, so test settings such as the case count, the time limit, and the character caps need no workaround. The Build_Task and the scan build no number or token at run time (for example by joining fragments) to avoid a match (Requirement 4.17). A decimal number in package text that matches a sourced `value` is a collision. It is fixed by renaming or by importing the value, and an unavoidable collision is reported in the Build_Readout and is not worked around.

**No suppression.** The scan reads no allow-list, exclusion list, ignore file, or inline exemption marker (Requirement 4.14), and it builds no computed exclusion set (level names, method labels, data keys). A collision is fixed by renaming the package text (Requirement 4.13), usually by importing the label from the app instead of typing it. The Build_Readout lists every collision that was renamed and every one that could not be.

**The Rules_File.** `src/scan/rulesFile.ts` is the one Rules_File. It holds two plain literal lists, each entry one contiguous literal and never assembled from fragments:

- `PRONOUN_WORDS`: the eight pronouns of Requirement 18.4.
- `STEP_PHRASE_SAMPLES`: sample phrases that pair a number with the step word, in several separators and letter cases, used by tests to build violating text at run time.

Both lists are approved. `contentRules.ts` builds its patterns from them and from number-word alternations that never sit next to the step word, so `contentRules.ts` is not itself a match and is not exempt. The scan takes the exempt path from its options and compares it with each scanned file by exact resolved path, never by file name. The exemption has two parts, each naming only that path: the step-count rule (Requirement 18.2) and the pronoun check (Requirement 18.4). Everything else still applies to the Rules_File: the string, citation, and number matches (Requirement 4) and the banned-word rule (18.3). Test files are never exempt. A test confirms that the Rules_File passes the scan.

**Scan-checked content rules (Requirement 18).** Only rules 2, 3, and 4 are checked. Rule 1 (quoted NEC text, 18.1) is a writing rule that the Build_Task follows. The scan has no nine-word overlap test and no blockquote test. A data string copied into a package file is already caught by the string match of Requirement 4.

- *Rule 2, number before step.* A numeral from 1 to 20 or a number word from "one" to "twenty", then a space or hyphen, then the word for a step or steps, in any letter case. Applied to every Package_File except the Rules_File.
- *Rule 3, banned words.* Entries extracted from the steering file, matched case-insensitively, in every Package_File including the Rules_File.
- *Rule 4, pronouns.* The eight words of `PRONOUN_WORDS`, matched as whole words (bounded by non-letter characters or by the start or end of a line) in any letter case. Applied to every Package_File except the Rules_File, with one report per occurrence. Official credential names are exempt. The scan checks no testimonial word and no other gendered term. Those are writing rules (Requirement 18.9).

**Reading the banned-word list.** `banned.ts` reads the steering file and extracts entries from the numbered rules whose bold heading begins with "Never say", "Never use the word", "Never use the names", or "Never promise": quoted phrases, and names listed after "the word" or "the names" split on " or ". For the exam-promise rule, the scan matches only entries it extracts as quoted text from the file. It applies no promise pattern of its own. The wording of a promise is a writing rule that the Build_Task follows (Requirement 18.3). The step-count rule is covered by Rule 2, not by an extracted entry. The scan has no fixed entry list and no fixed count, and the steering file today names no fixed number of entries. The extractor is tied to the file's current wording, so it fails loudly. If the file is unreadable, or the extractor finds no entries, the scan reports "banned-word list is unavailable", still runs the checks of rules 2 and 4 and its string, citation, and number checks, and exits 1 (Requirement 18.7). On any violation of rule 2, 3, or 4 with the list read, the scan prints each extracted entry (Requirement 18.8).

A test cannot hold a banned word as a literal (Requirement 18.6). The test of the extractor therefore asserts three things: it returns at least one entry, every returned entry appears in the steering file text read at run time, and it returns at least as many entries as an independent count of the matching heading lines.

### App_Bundle check

`checkBundles(options)` takes the repository root and the two app folder names, and returns findings. The CLI exits 1 on any finding.

For each app:

1. If `<app>/dist/` is absent, run the app's `build` script: `process.execPath` with `process.env.npm_execpath` and the arguments `run build`, with the app folder as the working folder. When `npm_execpath` is not set, fall back to `npm` (with a shell on Windows). A failed build reports "build failed" with the app name (Requirement 17.5). The check never builds when `dist/` is present, as the requirement says.
2. Read every file under `dist/` as bytes. Zero files reports "no files found to scan" with the app name (17.6).
3. For each file and each marker, test `buffer.includes(marker)`. A hit writes one stderr line with app name, file path, and marker (17.3).

**Markers are the Marker_Strings of the glossary, read at run time, not typed:**

- this package's `name` from its `package.json` (`@sentinel/checked-facts-mcp`);
- the SDK name, taken from the key in this package's `dependencies` that begins with `@modelcontextprotocol/`.

`zod` is not a Marker_String (Requirement 17.9), so a future app use of `zod` cannot fail the check. `tsx`, the folder name on its own, the seven tool names, and the scope segment are not searched, because Requirement 17.9 limits the search to the Marker_Strings. A bundle that held only one of those would pass.

If a `dist/` folder exists but is stale, the check scans what is there. A stale `dist/` can only hide a marker that a newer build would add. The apps' own `verify` scripts rebuild later in the same root run.

### Root verify integration

- The root `package.json` is not edited. `workspaces` contains `packages/*`, so the new package is included. The root script string stays exactly `npm run verify --workspaces --if-present`, which the apps' root-verify tests assert.
- The order npm runs the workspaces in is not guaranteed by anything I could read. The glob would place `checked-facts-mcp` before `skeleton-core` alphabetically, then the two apps, but `npm query` printed a different order. The design is correct in any order, because the package's own `verify` builds an app when its `dist/` is absent (Requirement 16.4). That makes a first run slower, because each app is built twice (once by the bundle check, once by its own `verify`).
- The root `verify` script is left alone (decision C12). The deploys build only the two apps and never run this server, and no CI exists (Requirement 16.8).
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

Prework showed that the pure logic (gate, lookup, name index, calculator pass-through, validators, reading level, the scan, and the bundle check) varies meaningfully with input and suits property tests. The startup path, the `mcp.json` entry, tool metadata, and the root verify behavior are fixed facts and use example tests. After reflection, criteria that restated another property were merged: the three "absent" criteria, the three "invalid input" criteria, and the several determinism criteria each became one property. Property 2 covers `get_checked_value` and `run_calculator` only, as Requirement 15.8 now reads (decision C7). Requirement 11.8 says `validate_data_set` still validates a gate-failing set, and Property 11 follows it. Property 15 covers the lookup, name, and list tools, as Requirement 15.3 now reads (decision C8).

Oracles in these properties come from importing the real data in the test process (through the Vitest alias), written independently of the server's index and handlers.

### Property 1: Absent subjects return the fixed result

*For any* calculator id, key, or name that is absent from the Source_Data_Files (for `check_name`, absent from every Name_Source), `get_checked_value`, `run_calculator`, `check_name`, and `validate_data_set` each return the Not_In_Checked_Data_Result, equal to the result `notInData(input)` builds for that input, with no other value, label, `source`, suggestion, or nearest match. This holds for near-miss inputs made by changing case, truncating, padding, or editing one character of a stored name.

**Validates: Requirements 6.4, 6.6, 8.3, 9.4, 10.11, 11.6, 13.5, 15.1**

### Property 2: Refused value lookups equal absent ones

*For any* generated input, and for any Calculator_Data_Set that fails the Production_Gate in a fixture built from the real data with exactly one flag changed (a governing flag set to false, a string, a number, `null`, or removed, or one `nfpa_checked` flag changed the same ways), `get_checked_value` and `run_calculator` return the same Not_In_Checked_Data_Result that they return for an unknown calculator id with the same input shape, including for keys that name values whose own `nfpa_checked` is true. A refused `run_calculator` call returns no partial result.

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

*For any* name that appears in any Name_Source, the result of `check_name` is `found`, its `name` equals the stored name character for character, and its hits are exactly the set of hits that an independent run-time scan of the Source_Data_Files produces for that name, with no extra and no missing hit. The oracle walks `DRILL_LIBRARY`, the calculator data sets, and both names files with brute force (no precomputed index) and applies the three source rules and their flags. A name that appears only in a wrong option, moved option, `movedFrom` trail, `tableValues` entry, answer, or citation returns the Not_In_Checked_Data_Result. A `printed` value appears on a hit exactly when the stored entry has it, unchanged. A names-file hit always has level `"not recorded"` and method `"not applicable"`, and its name is the entry's `shortDescription`, never its `key`. A name equal to a trail's `keyword` appears at level `"keyword"`. The drill Index_Trail is the trail whose first step has level `"index"`, and the calculator Index_Trail is `trails.index`.

**Validates: Requirements 10.1, 10.3, 10.4, 10.6, 10.7, 10.16, 10.17, 10.20, 10.21, 15.10**

### Property 7: `check_name` results are ordered and deduplicated

*For any* name that is found, the `matches` list has one element per distinct level, ordered by the fixed level sequence, and each `sources` list is ordered by source kind, then identifier in code-unit order, then lookup method with Index Keyword Lookup first, and contains no two hits with the same kind, identifier, lookup method, and edition. A name found at two or more levels returns a `found` result with one element for each level and no error. A name that is both the `keyword` of a trail and a step value on that same trail returns two hits for that trail, one in the `keyword` element and one in the element of the step's level.

**Validates: Requirements 10.2, 10.3, 10.6, 10.7**

### Property 8: Name matching is exact after trimming

*For any* stored name, adding leading or trailing whitespace returns a result equal to the result for the stored name. *For any* stored name, changing letter case, or adding or removing whitespace inside the name, returns the Not_In_Checked_Data_Result unless the changed string is itself a stored name.

**Validates: Requirements 10.5**

### Property 9: The edition argument filters and never assumes

*For any* name and any supported edition, every hit returned with that edition argument has that edition as its marker, and none has the marker `not recorded`. The hits returned with no edition argument, minus those marked `not recorded`, equal the union of the hits returned for each supported edition. Every drill hit and calculator hit carries `not recorded`, so it appears only when the edition argument is omitted. The server never assumes an edition.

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

*For any* arguments that violate a tool's input schema (a missing field, a wrong type, a blank, empty, or over-long string, a field object over the declared bounds, an `edition` that is a string or `null` or any number other than a supported edition, a `key` that is missing or not a string, a trail that is not an object or whose serialized form is over 20000 characters, an empty or whitespace-only text, a `target` other than `"drills"`, a missing `calcId` with no `"drills"` target, both `calcId` and `target`), the call returns an error result whose text names the offending field (both fields when two are invalid), holds no data value, and returns no result value, and the next valid call returns the same result as before the invalid call. An omitted `edition` is not a violation, and an empty `key` is not a violation: it returns the Not_In_Checked_Data_Result.

**Validates: Requirements 5.6, 5.9, 6.9, 8.3, 8.4, 9.6, 9.7, 10.13, 10.14, 11.2, 11.7, 11.10, 12.5**

### Property 14: Results are deterministic

*For any* tool and any input, calling it twice on the same server with unchanged data returns byte-identical text, and a fresh server process returns the same bytes as the first.

**Validates: Requirements 7.2, 8.5, 10.19, 12.6, 13.6**

### Property 15: Results hold only repository content

*For any* call to `get_checked_value`, `check_name`, or `list_calculators` (valid, invalid, or absent), every value, label, heading, Index word, number, and `source` string in the result is in the union of: the strings and numbers of the Source_Data_Files, the Fixed_Vocabulary, and the echoed input. The Fixed_Vocabulary is the `status` values, the field names, `"passes"`, `"does not pass"`, `"keyword"`, `"not recorded"`, `"not applicable"`, and the two Lookup_Method labels. The test reads the two Lookup_Method labels from the apps' own `METHOD_LABELS` and reads the other members from `contracts`, so no label is typed in a test or in the package. Each returned `source` equals the `source` of its entry in the data. *For any* call to any of the seven tools, every content item is of type text. Computed calculator numbers and validator messages are outside the data check, because Properties 5 and 11 cover them against the direct app calls.

**Validates: Requirements 13.1, 13.2, 13.3, 15.3**

### Property 16: Standard output carries only protocol messages

*For any* sequence of calls (valid, invalid, absent, and ambiguous), every non-empty line the child process wrote to stdout parses as a JSON-RPC 2.0 message, and the first line is the initialize response.

**Validates: Requirements 1.5, 3.1, 3.6, 14.5**

### Property 17: Source_Scan reports every planted violation

*For any* file content into which a token is inserted, at any line, in any Package_File other than the Rules_File, the scan on a temporary copy of the package reports that file, that line, the rule, and the token, prints one stderr line per match, and exits non-zero. The planted tokens are: a plain data string of 12 or more characters; a Citation_Shaped_Token that is in the data, whole, of any length; a decimal number from a sourced `value` field, as a whole token; a numeral or number word paired with a step word in any case and separator; an entry extracted from the steering file; and one of the eight pronouns, as a whole word in any letter case. The test builds every planted token at run time from the imported data, the steering file, or the lists exported by the Rules_File. No test file holds a planted token as a literal. *For any* package copy with no planted token, the scan reports no violation. The scan does not report, for any input: a plain data string of 11 characters or fewer, a whole number, a number from `ranges`, a decimal number that is a substring of a longer numeric token, a citation-shaped token that is not in the data, a pronoun that is part of a longer word, or a long run of words that merely resembles data wording. A planted banned entry is reported in the Rules_File too. The scan includes its own source file and every test file in the scanned set, and it scans a text file at any depth, skips `node_modules`, skips a binary file, and in a copy inside a git work tree skips a file that version control ignores. Removing a data file or the steering file from the roots makes the scan fail naming that file, while its other checks still run.

**Validates: Requirements 4.4, 4.5, 4.6, 4.7, 4.8, 4.10, 4.11, 4.12, 4.14, 4.15, 4.16, 4.17, 18.2, 18.3, 18.4, 18.6, 18.7, 18.8**

### Property 18: Bundle check reports every planted marker

*For any* generated `dist/` folder of an app that contains a Marker_String (the package name or the SDK name) at any position in any file, the bundle check reports the app, the file, and the marker and fails. *For any* such folder with no marker and at least one file, including a folder whose files mention `zod`, it reports no finding. *For any* empty `dist/`, it fails with the "no files found" reason.

**Validates: Requirements 17.1, 17.2, 17.3, 17.6, 17.9**

### Property 19: The scan exemption covers exactly the Rules_File

*For any* pattern the Rules_File exempts (a step-word phrase or a pronoun, built at run time from the lists the Rules_File exports), the scan reports no step-count or pronoun violation when that text is in the Rules_File path, and reports it, with file and line, when the same text is in any other file, including a test file, a file with the same name in another folder, a copy of the Rules_File content under another name, and a file inside the package at any depth. The set of exempt paths that the scan reports it used has exactly one member, the Rules_File. The Rules_File is still reported for a planted data string, a planted citation-shaped token, a planted decimal number, and a planted banned entry.

**Validates: Requirements 18.2, 18.4, 18.5, 18.6**

## Error Handling

| Situation | Behavior | Requirements |
|---|---|---|
| A data file fails to import at startup | stderr: `checked-facts-mcp: cannot load <path>: <cause>`. Exit 1. Nothing on stdout. | 1.7, 2.5 |
| `tsx` or another dependency missing, or Node too old | stderr message with the cause. Exit 1. Nothing on stdout. | 2.6 |
| Gate evaluation throws for one data set (after all files load) | Log to stderr. Treat the data set as refused. The other data sets keep working. A file that fails to load is not this case. It exits under Requirement 2.5. | 6.10 |
| A Name_Source record cannot be read or its flag cannot be evaluated | Log to stderr, skip the record, continue. | 10.18 |
| Argument does not match the input schema | Error result naming the field and a fixed reason. No data returned. Data unchanged. | 5.6, 6.9, 8.4, 9.6, 10.13, 10.14, 11.2, 11.7, 12.5 |
| The subject of a lookup is absent or refused | The Not_In_Checked_Data_Result, never an error. | 6.4, 6.5 |
| Ambiguous stored name in a names file (edition omitted or equal to that file's edition) | Error result `ambiguous match`, no hits from any source. | 10.15 |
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

**Violating text in tests (Requirement 18.6).** No test file holds a banned word, pronoun, or step phrase as a literal, and test files are scanned. A test that needs such text reads it at run time: pronouns and step phrases from the lists the Rules_File exports, banned entries from the steering file through the extractor, and data strings from the imported data. It writes the text into a temporary folder and scans that folder. Where a test must name a rule, it uses the rule's identifier, not its wording.

**Initialize timing (Requirements 1.3, 2.3, 14.10).** `mcpClient.ts` measures the time from spawn to the initialize response with `process.hrtime.bigint()`. It prints one line to the test output, `initialize time: <n> ms (soft target 2000 ms)`, adds the word `exceeded` when the time is over 2000 ms, and fails the test only at 10 seconds or more. The time is not written to a file, because a report file would need a `.gitignore` edit outside this package's folder, and it would sit inside the Source_Scan's file set. The build readout copies the printed line from a run on the founder's machine.

**Fixtures with one flag changed (no test-only hook).** `mirror.ts` builds a temporary folder, `os.tmpdir()/checked-facts-<random>/`, that holds:

- a copy of `packages/checked-facts-mcp/{bin,src,package.json}`;
- a copy of `packages/skeleton-core/{src,package.json}`;
- a copy of each app's `src/` and `test/support/readingLevel.ts` and `package.json`, excluding `*.test.*`, `node_modules`, and `dist`;
- a `node_modules` symlink to the repository's `node_modules`, and one to the package's own `node_modules` when that folder exists.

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
| T-meta | Names at most 64 characters; descriptions of one to three sentences; lookup tools state the not-in-checked-data behavior; every tool has an input schema; no step-count phrase (the pattern comes from `contentRules.ts`, built from the Rules_File lists); no data string in names, descriptions, or schemas | 5.2 to 5.5, 5.7, 5.8 |
| T-cwd | Initialize from the repository root, a subfolder, and a temporary folder gives the same name and protocol version | 2.4, 14.4 |
| T-mcpjson | Reads the entry by `MCP_ENTRY_KEY`, checks it has no absolute path, user name, home reference, secret, or `autoApprove`, launches exactly its command, arguments, and environment from the repository root, and initializes. A missing entry fails with a message naming it and launches nothing. A command that cannot launch fails naming the command. | 2.1, 2.2, 2.3, 2.7, 14.6, 14.7 |
| T-startfail | Fixtures for each of the six data files, `tsx`, and a Node-version failure: exit non-zero, named cause on stderr, zero bytes on stdout | 1.7, 2.5, 2.6 |
| T-stdout-import, T-async-throw | Import-time `console.log` and an async exception leave stdout clean | 3.3, 3.4 |
| T-alias | Alias target equals both apps' `paths` target; a skeleton-core symbol imports through the hook | start path F11 |
| T-nodist | Server starts in a fixture with no `dist/` anywhere | F5 |
| T-pkg | Package name unique in the workspace list; SDK declared only here; `tsx`, `zod`, SDK in `dependencies`; `verify` script order and counts; `engines` | 1.1, 1.4, 16.1, 16.3, F10 |
| T-no-gate | `nameIndex.ts` does not import `gate.ts` or `isDraft` | 6.11 |
| T-apps | App `package.json` files list no dependency on this package or the SDK; app source import specifiers (extracted with a regular expression like the apps' own `check-static`) never resolve to this package or the SDK | 17.7, 17.8 |
| T-readcopy | The two `readingLevel.ts` copies are byte-identical; both content tests import `READING_LIMITS` | 1.9, 12.3 |
| T-rootverify | A temporary workspace with the root script string: a failing package makes the exit code non-zero and the next package still runs | 16.6, 16.7 |
| T-bundle-build | A temporary app with a fake build script and no `dist/` gets built before the scan; a failing build reports "build failed" | 17.4, 17.5 |
| T-readme | README lists the seven names from the registry, the single-run test command, each check command, the mcp.json entry and start command, and the not-in-checked-data statement | 19.1 to 19.3 |
| T-scan-real | The real package passes the scan. The scan's own source, the Rules_File, and every test file are in its scanned set. The Rules_File passes it | 4.1, 4.8, 4.9, 15.5, 18.5, 19.4, 19.5 |
| T-extract | The banned-word extractor returns at least one entry, every entry appears in the steering file text read at run time, and the count is at least an independent count of the matching heading lines. No entry is typed in the test. | 18.3, 18.6 |
| T-ambig | A fixture with two `checked` entries sharing a name and different keys in one names file: the call with edition omitted, and with that file's edition, returns the ambiguity error and no hit from any source. A call with the other edition does not. Two entries with the same name and the same key give one hit. | 10.15, 10.16 |
| T-timing | The initialize time is printed with the soft target, and the test fails only at 10 seconds | 1.3, 14.10 |
| T-gated-edit | Review step, not a test: `git diff` shows task 1.1 touched only the four named files | 1.9 |
| Unit | Empty registry returns an empty list; a throwing accessor yields the placeholder entry; the index builder skips a throwing record and logs; deep-frozen data survives every handler | 7.7, 7.8, 10.18, 11.9 |

**What the tests cannot show.** The tests cannot show that Kiro starts the server from the repository root, or that the `.kiro/settings/mcp.json` relative path resolves inside Kiro. The founder checks that once with `/mcp` after the build. The tests also cannot run the fresh-clone root `verify` inside the suite without recursion. No CI exists. The fresh-clone checks of Requirements 2.3, 16.2, and 16.4 are a manual run by the founder (clone, `npm install`, `npm run verify`). Windows is out of scope and not tested. Requirement 1.8 (skeleton-core unchanged) and the edit scope of Requirement 1.9 are checked in review with `git diff`.

## RESOLVED DECISIONS

The founder settled these. They replace the earlier conflict list and the earlier assumptions. Requirement numbers refer to the updated requirements document. Tasks are cited by the numbers the founder gave. `tasks.md` was not edited or re-checked by this patch.

| # | Decision | Where it lands in this design |
|---|---|---|
| C-gate | The Production_Gate is scoped to value lookups. `check_name` reads per-source flags only. | Gate logic, Name index, T-no-gate |
| C1 | Gated task 1.1 may edit only four files: the two `readingLevel.ts` helpers (`dead-circuit-check/test/support` and `midnight-code-hunt/test/support`) and the two `readingLevel.test.ts` content tests. Requirement 1.9 is reworded. | Reading-level reuse, Package layout, T-readcopy, T-gated-edit |
| C2 | Task 12.2 amends dead-circuit-check spec item C7 to name `packages/checked-facts-mcp` as a deliberate exception, and changes no other item. | Package layout (edit scope) |
| C3, C4 | Task 12.1 adds the package to `structure.md` and `tech.md`. The `structure.md` entry must state at once that the repository is still one shared core, two separate apps in two separate folders (`midnight-code-hunt` and `dead-circuit-check`), and one local developer tool that is not an app. | Package layout (edit scope) |
| C5 | Task 12.1 also adds the line that the server is a local, offline developer tool and not part of the deploys. | Package layout (edit scope), Root verify integration |
| C6 | Requirement 6.9 is narrowed to `calcId` and `name`. An empty key returns the Not_In_Checked_Data_Result. | `get_checked_value` and `run_calculator` schemas, Property 13 |
| C7 | `validate_data_set` is dropped from Requirement 15.8. | Property 2, Property 11 |
| C8 | Requirement 15.3 is narrowed to the lookup, name, and list tools. | Property 15 |
| C9 | Requirement 6.10 is limited to gate errors after startup. Load failures exit under Requirement 2.5. | Source loading, Gate logic, Error handling |
| C10 | The word lists are written plainly, as contiguous literals, in one Rules_File inside the package: `PRONOUN_WORDS` and `STEP_PHRASE_SAMPLES` (approved). Only that file is exempt from the step-count rule (18.2) and the pronoun check (18.4). A test shows the exemption covers exactly that file. Test files stay in the scan. A test that needs violating text reads it at run time from the Rules_File or the steering file and writes it to a temporary folder. No test file holds a banned word, pronoun, or step phrase as a literal. | Source_Scan, Testing Strategy, Properties 17 and 19 |
| C11 | Numeric rule: only sourced `value` fields, decimal-point numbers only, every whole number ignored, no ranges. 12-character floor for plain strings only. Citation_Shaped_Tokens have no floor and match whole, only when in the data. Rename on collision, no allow-list, no run-time number building. The Build_Readout lists every collision. | Source_Scan |
| C12 | The root `verify` script is left alone. | Root verify integration |
| C13 | The 2000 ms figure is soft. The test records and prints the measured initialize time and fails at 10 seconds. The build readout reports the measured time. | Initialize timing, T-timing |
| R10.15 | A duplicate-name fault in one names file suppresses every hit for that name. It applies only when that file is in scope (edition omitted or equal to the file's edition). | Name index (Ambiguity), T-ambig |

Earlier answers, recorded so they are not asked again:

- The `edition` argument is optional. Drill and calculator hits carry `"not recorded"`. The server never assumes an edition.
- The keyword level is the fixed label `"keyword"`. `movedFrom` is excluded. The drill Index_Trail is the trail whose first step has level `"index"`, and the calculator Index_Trail is `trails.index`.
- A names-file entry's name is its `shortDescription`. Its hits have level `"not recorded"` and method `"not applicable"`, and no level is read from the key. One `matches` element per level, with no error for a multi-level name.
- Kiro documents no start folder for a local server and no workspace-folder variable. The relative path stays in `mcp.json`, and every path inside the package resolves from its file's own location. The founder checks the start folder once with `/mcp` after the build.
- `.kiro/settings/mcp.json` and its folder do not exist. Task 5.2 creates the file with the one entry and never overwrites it if it appears.
- The steering file names four banned entries and there is no fifth. The scan reads entries at run time and assumes no count.
- The scan checks the eight pronouns only, not testimonial words. Requirement 18.1 (quoted text) and 18.9 are writing rules that the scan does not check.
- `validate_data_set` with both `calcId` and `target`, or with a `target` other than `"drills"`, is an input error.
- Input bounds are accepted: a `name` of at most 200 characters, 50 field keys, key names of at most 64 characters, string values of at most 200 characters.
- The SDK stays on `@modelcontextprotocol/sdk` 1.x. `engines.node` is `>=20.6`. No CI. The deploys build the two apps only and never run this server.
- `mcp.json` has no `autoApprove`. Windows is not required.
- `zod` is not a bundle marker.

## Judgment calls for the build readout

The specification is settled. These are the small choices the design made where the requirements were silent. Each took the stricter, simpler option. The Build_Readout is the Build_Task's final message, not a file, and it lists these, every renamed collision, every collision that could not be avoided, and the measured initialize time.

1. **Fixed vocabulary.** The Fixed_Vocabulary is permitted in tool results (Requirements 13.2, 15.3). The two Lookup_Method labels are imported from the apps' `METHOD_LABELS` and never typed. The other members live in `contracts`. Property 15 uses this set.
2. **Citation_Shaped_Token shapes.** They are described in words (dotted digit groups with optional parenthesized groups, and the table word plus that shape) and implemented as patterns that hold no NEC value. A token counts only when it is whole and also in the data.
3. **Package_File.** A text file under the package that is not under `node_modules`, not ignored by version control, and not binary. Binary means a NUL byte in the first 8000 bytes. Ignore status comes from `git check-ignore`. Outside a git work tree nothing is ignored, which scans more files.
4. **Rules_File lists.** `PRONOUN_WORDS` and `STEP_PHRASE_SAMPLES` only. The scan patterns live in `contentRules.ts` and are built from `PRONOUN_WORDS` and from number-word alternations that never sit next to the step word, so `contentRules.ts` is not exempt.
5. **Exam-promise wording and quoted NEC text.** Writing rules only. The scan has no promise pattern, no nine-word overlap, and no blockquote rule.
6. **Numeric collisions.** Test numbers such as case counts and time limits are whole numbers and are ignored, so no workaround exists. A decimal number that collides is renamed or reported, and never built at run time.
7. **`run_calculator` second check.** After the gate, every sourced item in the data set must have `nfpa_checked` true, or the whole call returns the Not_In_Checked_Data_Result. It checks every item, not only the ones the calculation reads. It is defensive and has no separate test, because `isDraft` refuses first.
8. **Post-startup error paths.** The gate error (6.10), the placeholder entry (7.8), and the skipped name record (10.18) are defensive and are tested with injected faults in fixture copies only where a fault can be injected without a mock.
9. **Serialized size.** The `validate_code_trail` cap of 20000 characters counts `JSON.stringify(trail).length` in UTF-16 units. A value that cannot be serialized is an input error.
10. **Character counts.** UTF-16 units for the bounds of Requirement 5.9. Code points for the `check_name` `name` (Requirement 10.14).
11. **`edition` type.** Only the numbers 2023 and 2026 are accepted, and the supported values are read from the names files at startup. No coercion is applied.
12. **Bundle markers.** The package name and the SDK name only, read from `package.json` at run time. `zod` is not a marker.
13. **`mcp.json`.** Created when absent. When present, only the `checked-facts` entry is added or replaced and everything else is kept. The launch test runs from the repository root.
14. **Collisions with the Rules_File lists.** An unavoidable collision is reported in the Build_Readout. No computed exclusion set exists.
15. **Task numbers.** Tasks 1.1, 5.2, 12.1, and 12.2 are cited by the founder's numbers. `tasks.md` was not read in this patch and may need its own patch.
