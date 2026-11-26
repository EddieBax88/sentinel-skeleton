---
name: audit-pack
description: Use before a pack ships, for a read-only audit of its data sets, drill library and gate checks that ends in one PASS or FAIL verdict.
---

# Audit a pack

This audit only reads. It edits no file and marks nothing checked. A flag that
is false stays false, and only the founder changes one.

## Record the starting state

Run `git status --porcelain --untracked-files=all` and keep the output. Run it
again at the end. Report any difference.

## Data checks

1. Call `list_calculators`. Record each calcId, its founder-checked flag and its
   gate result.
2. Call `validate_data_set` once for each calcId.
3. Call `validate_data_set` with the target "drills" for the drill library.

The server reads its data once, when it starts. If a data file changed after the
server started, restart the server before these calls. Otherwise they describe
the old data.

These checks cover only the data the server loads. The list of files is in
`packages/checked-facts-mcp/src/sources.ts`. A pack whose data is not listed
there is not seen, so a clean result says nothing about it. Say this in the
report, and name any pack data that was left out.

## Gate checks

Run the checks of the commit gate. They are listed in
`.kiro/scripts/commit-gate.mjs`. The simplest way is to run the script as the
hook does:

`echo '{"tool_input":{"command":"git commit"}}' | node .kiro/scripts/commit-gate.mjs`

It prints one line that says how many checks passed, or the first failing check.

## Full verify

Run `npm run verify` at the repository root. It runs the verify script of every
workspace. The build in it writes to build folders only. The final status
comparison shows whether that is true here.

## Report

Give each result as the tool or command printed it. Do not shorten or reword.

End with one verdict:

- PASS only when every item above is clean: every data check, the gate, the full
  verify, and no difference in git status.
- FAIL otherwise, followed by the list of items that were not clean.
