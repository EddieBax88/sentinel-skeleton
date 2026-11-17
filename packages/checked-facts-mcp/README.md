# checked-facts-mcp

A local stdio MCP server that lets Kiro answer questions only from the checked data already in this repository, so an agent never has to invent a code number.

The server is a local developer tool. No CI runs it, and the static deploys never build or run it.

## Tools

- `list_calculators`
- `get_checked_value`
- `run_calculator`
- `check_name`
- `validate_code_trail`
- `validate_data_set`
- `check_reading_level`

## Not in the checked data

Any request whose subject is absent from the checked data, and any request the checked data refuses, returns the not-in-checked-data result. That result has `status` set to `not_in_checked_data` and echoes the request back. The server never guesses, never offers a nearest match, and never supplies a default.

## Setup

1. Run `npm install` at the repository root.
2. Check that `.kiro/settings/mcp.json` holds the `checked-facts` entry under `mcpServers`.
3. The entry runs this start command from the repository root:

   ```
   node packages/checked-facts-mcp/bin/start.mjs
   ```

4. Start Kiro CLI from the repository root, then run `/mcp` to confirm the server loaded.

## Commands

Run each command from the repository root.

| Purpose | Command |
| --- | --- |
| Tests, single run | `npm run test --workspace @sentinel/checked-facts-mcp` |
| Type check | `npm run typecheck --workspace @sentinel/checked-facts-mcp` |
| Source scan | `npm run check:source --workspace @sentinel/checked-facts-mcp` |
| App bundle check | `npm run check:bundle --workspace @sentinel/checked-facts-mcp` |
| All of the above | `npm run verify --workspace @sentinel/checked-facts-mcp` |

The source scan can also be run directly with `node packages/checked-facts-mcp/bin/run-check.mjs scan`. The bundle check uses `bundle` in place of `scan`.

The root `npm run verify` runs the `verify` script of every package, including this one.

There is no CI. The fresh-clone check is run by hand: clone the repository, run `npm install`, start Kiro CLI from the repository root, and confirm with `/mcp` that the server is listed.

## Troubleshooting

**The server does not start, or the entry file is not found.** Kiro does not document which folder a local server starts in. The entry in `mcp.json` uses a path relative to the repository root, so start Kiro CLI from the repository root. Paths inside the package resolve from each file's own location, so the working folder matters only for finding `bin/start.mjs`.

**`node` is not found, or the server exits at once with a version message.** Kiro starts the server with the `node` command, so `node` must be on the path of the shell that launched Kiro. The server needs a Node release at or above the `engines.node` value in `package.json`. Check with `node --version`, and install a newer release if needed. The reason for any failed start is written to stderr.
