// Feature: checked-facts-mcp, T-cwd
// Validates: Requirements 2.4, 14.4
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { MCP_ENTRY_KEY } from "../src/contracts/names";
import { startServer, useSessionCleanup } from "./support/mcpClient";

useSessionCleanup({ eachTest: true });

const repoRoot = resolve(fileURLToPath(new URL("../../..", import.meta.url)));
const packageFolder = resolve(repoRoot, "packages", "checked-facts-mcp");
const outsideFolder = mkdtempSync(join(tmpdir(), "checked-facts-cwd-"));

afterAll(() => {
  rmSync(outsideFolder, { recursive: true, force: true });
});

type Report = { name: unknown; version: unknown; protocolVersion: unknown; tools: boolean };

async function initializeFrom(cwd: string): Promise<Report> {
  const session = await startServer({ cwd });
  try {
    session.assertStdoutIsProtocol();
    const result = session.initializeResult as {
      protocolVersion?: unknown;
      serverInfo?: { name?: unknown; version?: unknown };
      capabilities?: { tools?: unknown };
    };
    return {
      name: result.serverInfo?.name,
      version: result.serverInfo?.version,
      protocolVersion: result.protocolVersion,
      tools: result.capabilities?.tools !== undefined,
    };
  } finally {
    await session.close();
  }
}

describe("T-cwd: the initialize exchange does not depend on the working folder", () => {
  it("gives the same server name and protocol version from the repository root, a subfolder, and an outside folder", async () => {
    const fromRoot = await initializeFrom(repoRoot);
    const fromSubfolder = await initializeFrom(packageFolder);
    const fromOutside = await initializeFrom(outsideFolder);

    expect(fromRoot.name).toBe(MCP_ENTRY_KEY);
    expect(typeof fromRoot.protocolVersion).toBe("string");
    expect(fromRoot.tools).toBe(true);
    expect(fromSubfolder).toEqual(fromRoot);
    expect(fromOutside).toEqual(fromRoot);
  }, 40_000);

  it("answers a tool call from an outside folder", async () => {
    const session = await startServer({ cwd: outsideFolder });
    const tools = await session.listTools();
    expect(tools.length).toBeGreaterThan(0);
    const outcome = await session.callTool("list_calculators");
    expect(outcome.isError).toBe(false);
  });
});
