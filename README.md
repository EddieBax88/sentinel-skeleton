# sentinel-skeleton

This is Sentinel Learning Inc.'s Kiroween 2026 Skeleton Crew entry. It is a shared learning skeleton for electricians, with two apps that teach how to find answers in a code book and work field calculations.

## Judge 60-Second Tour

These live links need no sign-in and no local setup.

1. https://midnight-code-hunt.vercel.app/ - Midnight Code Hunt opens on its first screen. Press "Watch Ghost run it" to open a drill, watch the correct trail with a wrong pick and recovery, and then take over.
2. https://midnight-code-hunt.vercel.app/?drill=box-fill-4-square - The same app with the box-fill drill opened directly.
3. https://dead-circuit-check.vercel.app/ - Dead Circuit Check opens in "Live calculator" mode.
4. https://dead-circuit-check.vercel.app/?mode=step - The same app opens in "Work it step by step" mode.
5. https://creaky-ladder-check.vercel.app/ - This bonus starter pack shows how to extend the skeleton. It is not one of the two apps.

## One skeleton, two apps

```mermaid
flowchart TD
subgraph SKEL["Shared skeleton"]
CORE["packages/skeleton-core contracts"]
RUNG["packages/trail-rung shared trail UI"]
MAP["packages/book-map lookup progress strip"]
GHOST["packages/ghost-voltage shared shell and presenter"]
end
MCH["midnight-code-hunt guided code book lookup"]
DCC["dead-circuit-check field calculators"]
CLC["creaky-ladder-check bonus starter pack"]
MCP["packages/checked-facts-mcp local developer server"]
SKEL --> MCH
SKEL --> DCC
SKEL --> CLC
MCH -.-> MCP
DCC -.-> MCP
```

A solid arrow means the folder is built on the shared packages. A dotted arrow means the checked-facts server reads that app's data; the server is a local developer tool and is not deployed.

| Folder | What it is | Shared packages |
| --- | --- | --- |
| `midnight-code-hunt` | Finds an answer in the code book by Index Keyword Lookup first and Table of Contents Lookup second. | `@sentinel/book-map`, `@sentinel/ghost-voltage`, `@sentinel/skeleton-core`, `@sentinel/trail-rung` |
| `dead-circuit-check` | Field calculators that work live or one stage at a time. | `@sentinel/book-map`, `@sentinel/ghost-voltage`, `@sentinel/skeleton-core`, `@sentinel/trail-rung` |
| `creaky-ladder-check` | Bonus starter pack on the same skeleton; its commits needed no changes under `packages/`. | `@sentinel/book-map`, `@sentinel/skeleton-core`, `@sentinel/trail-rung` |

The two apps share the Audio switch, app switcher, trail display, completion link, and legal footer. Dead Circuit Check imports the Book Map package but keeps the strip switched off.

### Add your own pack

Use `defineCodeTrail`, `defineCalcPlugin`, and `defineTermPack` from `packages/skeleton-core/src/index.ts` for checked trails, calculators, and book terms.
The Kiro Power at `powers/sentinel-skeleton` provides `build-domain-pack`, `add-checked-drill`, and `audit-pack` skills.
Those skills guide a new pack from checked source data through verification and a read-only release audit.

## Verified Kiro workflow

| Kiro feature | Where it lives | Proof you can open |
| --- | --- | --- |
| Kiro CLI | `docs/kiro/hooks-and-steering.md` and `docs/kiro/custom-agent.md` | Records a real blocked commit and a least-privilege custom-agent run. |
| Kiro Web | Git history | Kiro cloud sessions commit as `Kiro Agent`; FACTS counts 132 commits at the base commit. |
| Kiro Crew | Graveyard Shift: https://github.com/EddieBax88/graveyard-shift | Separate Kiro Crew app, v0.2.1, in its own repository. |
| Specs | `.kiro/specs` | 11 spec folders connect requirements, designs, and tasks to the work. |
| Steering | `.kiro/steering` | 8 steering files hold product, safety, structure, and release rules. |
| Hooks | `.kiro/hooks/commit-gate.json` | 6 hook files; the gate blocks a commit or push when a check fails, and `docs/kiro/hooks-and-steering.md` records a real block. |
| Custom agent | `.kiro/agents/checked-facts-reviewer.json` | `docs/kiro/qa-report.md` is the constrained review report it may write. |
| MCP | `packages/checked-facts-mcp` and `.kiro/settings/mcp.json` | 8 tools expose checked values, calculators, names, trails, data, reading level, and terms. |
| Property-based tests | Test files across the repository | 160 test files import fast-check. |
| Kiro Power | `powers/sentinel-skeleton` | Reusable guidance for building, adding to, and auditing a checked pack. |

The docs pages record the day each proof was written; the current counts above come from FACTS. Graveyard Shift runs each night round by fetching this repository's main branch, running `npm ci`, `npm run verify`, and the hook library tests, checking both live sites, scanning what they serve for banned words, and filing a PASS or FAIL report.

At commit `70e20ca` dated December 1, 2026, `npm run verify` exited 0.

| Workspace | Test files | Tests |
| --- | ---: | ---: |
| `packages/book-map` | 8 | 53 |
| `packages/checked-facts-mcp` | 50 | 244 |
| `packages/ghost-voltage` | 7 | 58 |
| `packages/skeleton-core` | 21 | 130 |
| `packages/trail-rung` | 7 | 53 |
| `midnight-code-hunt` | 128 | 1198 |
| `dead-circuit-check` | 183 | 1267 |
| `creaky-ladder-check` | 5 | 25 |
| Total | 409 | 3028 |

History at `70e20ca`: 235 commits; `Kiro Agent` 132, `Copilot` 53, and `Edward Baxter` 50.

The early commits under the author name `Copilot` are the founder's own: that was the git user.name set on the founder's Chromebook until November 23, 2026, and the email on those commits is the founder's.

## Pre-existing code disclosure

The [Kiroween 2026 rules](https://kiroween.devpost.com/rules), read by the founder on December 1, 2026, accept new projects built during the Submission Period from October 30, 2026 to December 4, 2026. Frameworks, libraries, and starter templates are allowed. Other pre-existing code or work must be disclosed.

The shared skeleton, apps, bonus starter pack, local developer server, tests, and Kiro workflow in this repository were built during that period. The first commit was `5bf85dd` on November 8, 2026.

No code and no files were copied from the Sentinel Learning platform at sentinellearning.com, which is a separate product, or from any codebase that existed before October 30, 2026.

What comes from Sentinel Learning Inc., outside this repository: the way of finding answers in a code book that the company teaches on its platform; the company's name, its link, its dark and safety-yellow look and its footer sentence; and the founder's trade experience.

Third-party work includes the npm packages listed in `package-lock.json`. Barlow Condensed, IBM Plex Mono, and Big Shoulders Stencil Display use the SIL Open Font License recorded in `THIRD_PARTY_LICENSES`. This repository's software uses the MIT License recorded in `LICENSE`.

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

## Run it yourself

```sh
npm ci
npm run verify
```

The root verify command runs every workspace verify script that is present. A workspace failure makes the root command fail while npm continues through the remaining workspaces.

Sentinel Learning is an independent study aid, not affiliated with the NFPA or any licensing board. NEC® is a registered trademark of the NFPA.
