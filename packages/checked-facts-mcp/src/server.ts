import type { Writable } from "node:stream";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { buildGateMap } from "./gate";
import { buildNameIndex } from "./nameIndex";
import { loadSources } from "./sources";
import { buildTermIndex } from "./termIndex";
import { registerTools } from "./tools/index";

const SERVER_NAME = "checked-facts";
const SERVER_VERSION = "0.1.0";

/**
 * Load sources, build the gate map and name index, register tools, then connect.
 * Nothing is written to stdout before the initialize response.
 */
export async function main(protocolOut: Writable): Promise<void> {
  const sources = await loadSources();
  const gates = buildGateMap(sources.calculators.map((c) => c.dataSet));
  const nameIndex = buildNameIndex(sources);

  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION });
  const termIndex = buildTermIndex(sources.termPacks);
  registerTools(server, { sources, gates, nameIndex, termIndex });

  await server.connect(new StdioServerTransport(process.stdin, protocolOut));
}
