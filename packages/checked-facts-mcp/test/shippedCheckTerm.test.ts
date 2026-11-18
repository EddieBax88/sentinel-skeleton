// Feature: term-pack, task 12.4 test b: check_term against the shipped data
// **Validates: Requirements 10.21**
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TOOL_NAMES } from "../src/contracts/names";
import { startServer, useSessionCleanup, type ServerSession } from "./support/mcpClient";

useSessionCleanup();

let session: ServerSession;

beforeAll(async () => {
  // The real launcher loads the shipped data files.
  session = await startServer({ reportTiming: false });
}, 120_000);

afterAll(async () => {
  await session?.close();
});

describe("check_term against the shipped data", () => {
  it("returns the not-in-data result for a Placeholder_String term", async () => {
    const term = "placeholder term alpha";
    const outcome = await session.callTool(TOOL_NAMES.checkTerm, { term });
    expect(outcome.isError).toBe(false);
    expect(JSON.parse(outcome.text)).toEqual({ status: "not_in_checked_data", input: { term } });
  });
});
