# sentinel-skeleton

Sentinel Learning Inc. built this repository as its Skeleton Crew entry for Kiroween 2026. It holds one shared core and two apps that use it.

## What Sentinel Learning teaches

Sentinel teaches electricians to find answers in their own code book. It teaches two ways to do this:

1. **Index Keyword Lookup.** This is the main method. Start from a keyword, find it in the Index, then go to the section it points to.
2. **Table of Contents Lookup.** This is the second method. Start from a keyword, then go by Chapter and Article to the section.

Each answer is shown as a code-path trail. The trail shows only the stops the reader actually took. The target users are Texas journeyman exam candidates and working electricians. The edition is the 2026 NEC.

## Why it matters

- About 72,700 openings for electricians are projected each year, on average, from 2025 to 2035, and employment is projected to grow 9 percent. Source: [U.S. Bureau of Labor Statistics, Occupational Outlook Handbook, Electricians](https://www.bls.gov/ooh/construction-and-extraction/electricians.htm)
- In 2025, 1,063,000 people were employed as electricians. 18.0 percent were age 55 or older, 36.8 percent were age 45 or older, and the median age was 39.6. Source: [BLS Current Population Survey, Table 11b, 2025](https://www.bls.gov/cps/cpsaat11b.htm)
- In 2025, 25.0 percent of employed electricians were Hispanic or Latino. Source: [BLS Current Population Survey, Table 11, 2025](https://www.bls.gov/cps/cpsaat11.htm)
- In Texas in fiscal year 2025, 23.50 percent of electrician license exams were passed across all license types (6,181 of 26,303). On the journeyman exams: Journeyman Calculations 20.56 percent (1,301 of 6,328), Journeyman NEC 24.46 percent (1,402 of 5,731), Journeyman 27.52 percent (1,390 of 5,050). Source: [Texas Department of Licensing and Regulation, Electrician Exam Statistics FY 2025](https://www.tdlr.texas.gov/electricians/elecExamStats2025.htm)

## The shared core: packages/skeleton-core

This is a Skeleton Crew entry: one lean shared core, two separate application folders built on it.

The package is `@sentinel/skeleton-core`. It exports:

- `defineCalcPlugin`: the contract for a calculator.
- `defineCodeTrail`: the contract for a drill.
- `gradeTrail`: grades a user's picks against a trail.
- `validateCodeTrail` and `extractFirstNumber`: check a trail and read its first number.
- `makeTableValue`: wraps a table value with its source.
- `createRegistry`: builds a registry of calculator plug-ins.
- Types and constants for trails and plug-ins, such as `CodeTrail`, `TrailLevel`, `CalcInput`, `CalcOutput`, `TableValue`, `ALLOWED_LEVELS` and `NO_PARTS`.

A separate test-utils entry point holds `runInvariants`. It is not in the main exports.

The core leaves everything else to the apps. Calculators, drill packs, code-book data, screens and styling all live in the app folders. The core holds no app data.

## App 1: midnight-code-hunt

Live: https://midnight-code-hunt.vercel.app

Timed and guided drills for finding answers in the code book. Each drill can be run with Index Keyword Lookup or Table of Contents Lookup. The app grades each pick and shows the code-path trail.

It imports these from `@sentinel/skeleton-core`:

- Values: `defineCodeTrail`, `gradeTrail`, `validateCodeTrail`, `extractFirstNumber`, `makeTableValue`.
- Types: `CodeTrail`, `CodeTrailDef`, `DrillDef`, `GradeResult`, `TrailLevel`, `TrailStep`, `UserPick`.

## App 2: dead-circuit-check

Live: https://dead-circuit-check.vercel.app

Field calculators for box fill, conduit fill and motor branch circuits. It has a live diagram and two modes: Live calculator and Work it step by step.

It imports these from `@sentinel/skeleton-core`:

- Values: `defineCalcPlugin`, `createRegistry`, `gradeTrail`, `validateCodeTrail`, `makeTableValue`.
- Types: `CalcInput`, `CalcOutput`, `CalcPlugin`, `CalcPluginDef`, `CodeTrail`, `DrillDef`, `Invariant`, `PluginRegistry`, `TableValue`, `TrailLevel`, `UserPick`.

## The checked-facts server: packages/checked-facts-mcp

This is a local, offline developer tool. It is not an app and it is not part of the deploys.

It exists so that Kiro answers only from checked data in this repository. When a request is about something that is not in that data, the server says so. It returns the status `not_in_checked_data` and echoes the request. It never guesses and never offers a nearest match.

Its registered tools are:

- `list_calculators`
- `get_checked_value`
- `run_calculator`
- `check_name`
- `validate_code_trail`
- `validate_data_set`
- `check_reading_level`

## Install and run the checks

```
npm install
npm run verify
```

`npm run verify` runs the `verify` script of every workspace package.

## How Kiro was used

### Specs

Each folder in `.kiro/specs`:

- `skeleton-core`: built.
- `midnight-code-hunt`: built.
- `dead-circuit-check`: built.
- `checked-facts-mcp`: built.
- `term-pack`: planned, not built. It has a requirements document only.

### Steering

Files in `.kiro/steering`:

- `nec-rules.md`
- `product.md`
- `structure.md`
- `tech.md`

### Hooks

File in `.kiro/hooks`:

- `skeleton-core-tests-on-save.json`: runs the skeleton-core tests when a TypeScript file in that package is saved.

### MCP

The checked-facts server above is registered in `.kiro/settings/mcp.json`. It was built through the `checked-facts-mcp` Kiro spec.

### Property-based testing

105 test files use fast-check. They were written through Kiro CLI spec sessions.

Sentinel Learning is an independent study aid, not affiliated with the NFPA or any licensing board. NEC® is a registered trademark of the NFPA.
