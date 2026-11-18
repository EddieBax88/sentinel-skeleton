# checked-facts-mcp

A local stdio MCP server that lets Kiro answer questions only from the checked data in this repository, so an agent never has to invent a code number.

The server is a local developer tool. No CI runs it, and the static deploys never build or run it.

## Tools

- `list_calculators`
- `get_checked_value`
- `run_calculator`
- `check_name`
- `validate_code_trail`
- `validate_data_set`
- `check_reading_level`
- `check_term`

## Not in the checked data

Any request whose subject is absent from the checked data returns the not-in-checked-data result. So does any request the checked data refuses. That result has `status` set to `not_in_checked_data` and echoes the request back. The server never guesses, never offers a nearest match, and never fills in a default.

## Setup

1. Run `npm install` at the repository root.
2. Check that `.kiro/settings/mcp.json` holds the `checked-facts` entry under `mcpServers`.
3. The entry runs this start command from the repository root:

   ```
   node packages/checked-facts-mcp/bin/start.mjs
   ```

4. Start Kiro CLI from the repository root. Then run `/mcp` to see that the server loaded.

## Commands

Run each command from the repository root.

| Purpose | Command |
| --- | --- |
| Tests, single run | `npm run test --workspace @sentinel/checked-facts-mcp` |
| Type check | `npm run typecheck --workspace @sentinel/checked-facts-mcp` |
| Source scan | `npm run check:source --workspace @sentinel/checked-facts-mcp` |
| App bundle check | `npm run check:bundle --workspace @sentinel/checked-facts-mcp` |
| All of the above | `npm run verify --workspace @sentinel/checked-facts-mcp` |

You can run the source scan directly with `node packages/checked-facts-mcp/bin/run-check.mjs scan`. For the bundle check, use `bundle` in place of `scan`.

The root `npm run verify` runs the `verify` script of every package, including this one.

There is no CI. You run the fresh-clone check by hand. Clone the repository and run `npm install`. Start Kiro CLI from the repository root. Then use `/mcp` to see that the server is listed.

## Troubleshooting

**The server does not start, or Kiro cannot find the entry file.** Kiro does not say which folder it starts a local server in. The entry in `mcp.json` uses a path from the repository root, so start Kiro CLI from the repository root. Paths inside the package resolve from each file's own place. The working folder only matters for finding `bin/start.mjs`.

**`node` is not found, or the server exits at once with a version message.** Kiro starts the server with the `node` command. So `node` must be on the path of the shell that started Kiro. The server needs a Node release at or above the `engines.node` value in `package.json`. Run `node --version` to check, and install a newer release if needed. The reason for a failed start goes to stderr.
