---
name: build-domain-pack
description: Use when a developer wants to build a lookup pack for another book (safety rules, a plumbing code, an HVAC manual) on the Sentinel Skeleton kit without changing the shared packages.
---

# Build a domain pack

A domain pack teaches a reader to find answers in a book of their own. The kit
supplies the trail engine, the rung view, the Book Map view and the checked-facts
server. The pack supplies the data and the app around it.

## Read the contract first

Open `references/pack-contract.md` before any other work. It lists the trail
levels, the limits, what the validator rejects, what the two shared views take
from the host, and the boundary rules of the shared packages. Everything below
assumes you have read it.

## Where the pack lives

- Put the pack in an app folder of its own at the repository root. It is a
  standalone Vite and React workspace package, built the way the two existing
  apps are.
- List that folder in the `workspaces` of the root `package.json`, next to the two
  apps.
- Never put pack code, pack data or term data in a shared package. The shared
  packages are `packages/skeleton-core`, `packages/trail-rung` and
  `packages/book-map`. The rule is in `.kiro/steering/structure.md`.
- Change no file in those three shared packages. If the pack seems to need one,
  stop and report what it needs and why.

## Do this first: fit the book to the trail levels

Before writing any data, list the parts of the book: its top division, its
next division, any subdivision, its tables, its notes, its appendices, its
index. Match each to a level in the fixed list in
`packages/skeleton-core/src/trail/types.ts`, and check the order rules in
`packages/skeleton-core/src/trail/validate.ts`.

If the book does not fit, stop. Report which part has no level, or which order
the validator would reject. Adding a level or changing the order rules is a
change to the core. It is not part of this skill.

## The fact rule

- Every number, heading and index word comes from a source the pack owner has
  checked. Never take one from memory, and never from a model's guess.
- Store each one in a data file with its source and a checked flag. The flag
  starts false. Only the pack owner turns it to true.
- Copy no sentence of the book. Store headings, index words and numbers only, and
  paraphrase everything else.
- Keep table values in data files. Logic never holds a table value.
- The kit's own content rules are in `.kiro/steering/nec-rules.md` and
  `.kiro/steering/drill-data.md`. They name the electrical code, so read them as
  the model for the same discipline in the new book. Do not copy them into a
  second version here.

## Which server tools help

The `checked-facts` server comes with this power.

Tools that work on any pack, because they judge what you hand them:

- `validate_code_trail` checks a trail or a drill definition against the core
  rules.
- `check_reading_level` checks text the learner will read.

Tools that do not see a new pack yet:

- `check_name`, `check_term`, `get_checked_value`, `run_calculator`,
  `list_calculators` and `validate_data_set` read only the data files listed in
  `packages/checked-facts-mcp/src/sources.ts`. A pack's data is invisible to them
  until it is listed there. Listing it changes the server package, which is a
  separate piece of work that this skill does not do.
- The server reads its data once, when it starts. After any data file changes, a
  running server still answers from the old data. Restart it before you trust
  an answer.

## Checks to run at the end

1. The data tests and content tests of the new pack, once they exist.
2. `npm run verify` inside the new app folder, then `npm run verify` at the
   repository root. The root command runs the verify script of every workspace,
   so the shared packages prove they are unchanged.
3. `git status` shows no changed file in the three shared packages.
4. The commit gate in `.kiro/scripts/commit-gate.mjs` runs five checks before each
   commit and push. They cover the two existing apps and the server's source
   check. They do not cover the new pack, so the new pack needs its own tests.
5. Run the audit-pack skill for a read-only report.

Report each result as the command printed it.
