# Creaky Ladder Check

An example pack built on the Sentinel Skeleton kit. It is not one of the two apps of the entry.

## Book and topic

The book is the OSHA construction rules, 29 CFR Part 1926. The topic is Ladders. The pack has four drills. Each one asks a question, and the person finds the rule by walking a trail from the index to a paragraph.

## Run and test

- Run: `npm run dev --workspace creaky-ladder-check`
- Test: `npm run verify --workspace creaky-ladder-check`

## Sources

- Index words (page 701 of the file): https://www.govinfo.gov/content/pkg/CFR-2011-title29-vol8/pdf/CFR-2011-title29-vol8-part1926-appA.pdf
- Rule text: https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.1053
- Edition check: https://www.govinfo.gov/content/pkg/CFR-2025-title29-vol8/pdf/CFR-2025-title29-vol8-sec1926-1053.pdf

## Notes

- The index words come from the July 1, 2011 edition. Later editions print no subject index for Part 1926.
- All four `owner_checked` flags are true. The pack owner read each rule at the source on Nov 26, 2026. A new drill starts false until its owner does the same.
- The pack has the index method only. The fixed trail levels do not fit a table-of-contents path for this book.
- The server tools other than `validate_code_trail` and `check_reading_level` do not see this pack, because its data is not listed in the server's source file.
- The pack holds one image file, its icon, and makes no network call. It saves one thing on the device, the theme.
