# sentinel-skeleton Power

A Kiro Power for developers who build a lookup pack for another book (safety
rules, a plumbing code, an HVAC manual) on the Sentinel Skeleton kit. It gives
that work the guard rails the two apps were built with: no guessed number, no
book text, plain words.

The Power carries no data of its own. It starts the kit's checked-facts MCP
server from a clone of this repository, and adds three skills.

## What it needs

- A clone of this repository with `npm ci` run in it.
- Node 20.6 or higher.

## The three skills

- `build-domain-pack`: guides a new pack for another book, with no change to the shared packages.
- `add-checked-drill`: adds one drill to an existing library, using only checked facts.
- `audit-pack`: a read-only audit before a pack ships, ending in PASS or FAIL.

## How the launcher finds the clone

The launcher is `bin/start-checked-facts.mjs`. A folder is the clone when it
holds `packages/checked-facts-mcp/bin/start.mjs`. The launcher takes the first
rule that finds the clone:

1. The variable SENTINEL_SKELETON_ROOT, when it is set and not empty. If it is
   set and that folder is not the clone, the launcher fails and tries no other rule.
2. The launcher's own real place on disk, then each folder above it.
3. The folder the process started in, then each folder above it.
4. The path in the file `.config/sentinel-skeleton/repo-root` under the home folder.

If no rule finds the clone, the launcher exits with code 1 and prints one line
that names both fixes.

## The log line

On every start, including a failed start, the launcher writes this line to
stderr:

    sentinel-skeleton power: rule=RULE root=ROOT cwd=CWD launcher=DIR plugin_root=PR

It also adds the line, with the date and time before it, to the file
`sentinel-skeleton-power.log` in the temporary folder of the machine. RULE is
env, launcher, cwd, pointer or none. ROOT is the clone, or none. PR is the value
of PLUGIN_ROOT, or unset. Nothing is written to stdout, which belongs to the MCP
protocol.

## Install

From the clone:

    kiro-cli powers install ./powers/sentinel-skeleton

Kiro may keep a copy of the folder instead of loading it in place. If the
launcher then cannot find the clone, record the clone once:

    node powers/sentinel-skeleton/bin/link-repo.mjs

That writes the path to the file of rule 4. Setting SENTINEL_SKELETON_ROOT works
as well.

## Remove

    kiro-cli powers uninstall sentinel-skeleton

The pointer file, if you made one, stays under the home folder. Delete
`.config/sentinel-skeleton/repo-root` by hand if you want it gone.

## Rules the skills point to

The content and data rules live in `.kiro/steering/nec-rules.md` and
`.kiro/steering/drill-data.md`. They are not repeated here.
