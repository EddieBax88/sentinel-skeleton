---
name: add-checked-drill
description: Use when adding one drill to an existing drill library, so every number, heading and trail comes from checked data and every flag starts false.
---

# Add one checked drill

This skill adds one drill to a drill library that already exists, for example
`midnight-code-hunt/src/data/drillLibrary.ts`. The record shape is in
`midnight-code-hunt/src/model/types.ts`.

## The rules

The rules are in `.kiro/steering/nec-rules.md` and `.kiro/steering/drill-data.md`.
Read both before you write. This file does not repeat them, so they cannot drift.

## Never type a fact from memory

A number, a heading, an Index entry or a table value is never typed from memory.
Ask the server instead:

- `get_checked_value` for a table value.
- `check_name` for a heading name.
- `check_term` for a code term.

If the server answers not_in_checked_data, stop and report. Give no nearest
match and no guess. The founder adds the missing fact to the checked data first.

## Build the drill

- Write the question, the answer and the hint in your own words. Copy no sentence
  of the code book. Give the citation as an article, section or table name.
- Write the trails from checked values only.
- Run `validate_code_trail` on every trail, including any earlier-edition trail,
  and on the whole drill definition. Fix what it reports.
- Run `check_reading_level` on every sentence the learner reads: the question, the
  answer, the hint, each reason, each fork sentence.
- Use plain ASCII. The one exception is wording the founder supplies, copied
  character for character.
- Start with every checked flag false: `founder_checked`, `index_checked` and
  `wrongOptionsReviewed`. Only the founder changes one. Never set one yourself.
- A reason for a pick is founder content. Leave it out unless the founder wrote it.

## Check the whole library

After the drill is saved, call `validate_data_set` with the target "drills".

The server reads its data once, when it starts. A server that was already
running still holds the old library, so it does not see the new drill. Restart
the server first. Until then, a pass from `validate_data_set` says nothing about
the new drill. `validate_code_trail` and `check_reading_level` are not affected,
because they judge the text you hand them.

## Run the tests

From `midnight-code-hunt`:

- `npx vitest --run test/data` for the data tests.
- `npx vitest --run test/content` for the content tests.

The commit gate in `.kiro/scripts/commit-gate.mjs` runs these two and three more
before each commit and push. Do not work around it.

## Report

List what you added, each tool answer as the tool printed it, and each test
result. Say that every flag of the new drill is false and waits for the founder.
