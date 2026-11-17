// Feature: checked-facts-mcp, T-mcpjson
// Validates: Requirements 2.1, 2.2, 2.3, 2.7, 14.6, 14.7
import { existsSync, readFileSync } from "node:fs";
import { homedir, userInfo } from "node:os";
import { isAbsolute, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { MCP_ENTRY_KEY } from "../src/contracts/names";
import { HARD_LIMIT_MS, startServer, useSessionCleanup } from "./support/mcpClient";

useSessionCleanup({ eachTest: true });

const repoRoot = resolve(fileURLToPath(new URL("../../..", import.meta.url)));
const configPath = resolve(repoRoot, ".kiro", "settings", "mcp.json");

type Entry = { command?: unknown; args?: unknown; env?: unknown; [key: string]: unknown };
type Config = { mcpServers?: Record<string, Entry> };

/** Reads the entry by key. Fails naming the entry when it is missing, before anything launches. */
function readEntry(config: Config): Entry {
  const entry = config.mcpServers?.[MCP_ENTRY_KEY];
  if (entry === undefined) {
    throw new Error(`mcp.json has no server entry named "${MCP_ENTRY_KEY}"`);
  }
  return entry;
}

/** The exact launch parameters the entry declares. */
function launchSpec(entry: Entry): { command: string; args: string[]; env: Record<string, string> } {
  if (typeof entry.command !== "string" || entry.command === "") throw new Error("the entry has no command");
  const args = Array.isArray(entry.args) ? (entry.args as unknown[]).map(String) : [];
  const env = (entry.env ?? {}) as Record<string, string>;
  return { command: entry.command, args, env };
}

const config = JSON.parse(readFileSync(configPath, "utf8")) as Config;

describe("T-mcpjson: the declared entry", () => {
  it("has exactly one server entry, found by key", () => {
    expect(Object.keys(config.mcpServers ?? {})).toEqual([MCP_ENTRY_KEY]);
  });

  it("holds no absolute path, user name, home reference, secret, or auto-approve list", () => {
    const entry = readEntry(config);
    const text = JSON.stringify(entry);
    const { args } = launchSpec(entry);

    for (const arg of args) {
      expect(isAbsolute(arg)).toBe(false);
      expect(arg).not.toMatch(/^[A-Za-z]:[\\/]/);
      expect(arg.split(/[\\/]/)).not.toContain("..");
      expect(existsSync(resolve(repoRoot, arg))).toBe(true);
    }
    expect(text).not.toContain(homedir());
    expect(text).not.toMatch(/~|\$HOME|%USERPROFILE%|\/home\/|\/Users\//);
    const user = userInfo().username;
    if (user.length >= 3) expect(text).not.toContain(user);
    expect(text).not.toMatch(/token|secret|password|passwd|api[_-]?key|credential/i);
    expect(Object.keys(entry)).not.toContain("autoApprove");
    expect(text).not.toContain("autoApprove");
  });

  it("launches exactly as declared, from the repository root, and completes initialize", async () => {
    const spec = launchSpec(readEntry(config));
    const session = await startServer({ command: spec.command, args: spec.args, env: spec.env, cwd: repoRoot });
    session.assertStdoutIsProtocol();
    const result = session.initializeResult as { serverInfo?: { name?: unknown } };
    expect(result.serverInfo?.name).toBe(MCP_ENTRY_KEY);
    expect(session.initializeMs).toBeLessThan(HARD_LIMIT_MS);
  }, 20_000);
});

describe("T-mcpjson: failure reports", () => {
  it("names the missing entry and launches nothing", () => {
    const other: Config = { mcpServers: { unrelated: { command: "node", args: ["x"] } } };
    expect(() => readEntry(other)).toThrow(MCP_ENTRY_KEY);
    expect(() => readEntry({})).toThrow(MCP_ENTRY_KEY);
  });

  it("names a command that cannot launch", async () => {
    const missing = "checked-facts-no-such-command";
    await expect(startServer({ command: missing, args: [], cwd: repoRoot, reportTiming: false })).rejects.toThrow(missing);
  }, 20_000);
});
