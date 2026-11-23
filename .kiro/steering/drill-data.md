---
inclusion: fileMatch
fileMatchPattern: "**/src/data/**"
---

# Drill and table data (loads when a data file is in context)

- Never type an NEC number, Index entry, heading, or table value from memory. Ask the checked-facts MCP server (get_checked_value, check_name, validate_code_trail, validate_data_set, check_term). If it answers not_in_checked_data, stop and report. Do not guess.
- Every table value carries a source field naming the table and an nfpa_checked flag (rule 2 in .kiro/steering/nec-rules.md). Never hardcode a table value inside calculator logic.
- No NEC text in any data file: headings, Index words, and numbers only.
- The data contract every App 2 data file follows:

#[[file:dead-circuit-check/src/data/types.ts]]

- Spanish wording comes only from the founder's checked list, copied character for character.
- After editing a data file, run that app's data tests: "npx vitest --run test/data" in midnight-code-hunt, or "npx vitest --run src/data" in dead-circuit-check.
