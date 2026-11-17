// T-ambig: two checked entries that share a name and differ in key, in one names file.
// Validates: Requirements 10.15, 10.16
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SOURCE_KINDS, TOOL_NAMES } from "../src/contracts/names";
import { AMBIGUOUS_TEXT } from "../src/io/errors";
import { buildMirror, duplicateNamesEntry, type DuplicateMode, type Mirror, type NamesEntry } from "./support/mirror";
import { oracleName, realData } from "./support/oracle";
import { startServer, useSessionCleanup, type ServerSession } from "./support/mcpClient";

useSessionCleanup();

type Hit = { sourceKind: string; id: string; edition: number | string };
type Found = { status: string; matches: Array<{ level: string; sources: Hit[] }> };

const real = realData();
const [mainFile, otherFile] = real.namesFiles;
const mirrors: Mirror[] = [];

/** A name held by a drill or a calculator trail (both kinds when one name has both). */
function sharedTrailName(): string {
  const kindsByName = new Map<string, Set<string>>();
  for (const drill of real.drills) {
    for (const trail of drill.def.trails) {
      for (const name of [trail.keyword, ...trail.legs.flat().map((s) => s.value)]) {
        kindsByName.set(name, (kindsByName.get(name) ?? new Set()).add(SOURCE_KINDS.drill));
      }
    }
  }
  for (const calc of real.calculators) {
    const { toc, index } = calc.dataSet.trails;
    for (const trail of [toc, index]) {
      if (trail === undefined) continue;
      for (const name of [trail.keyword, ...trail.legs.flat().map((s) => s.value)]) {
        kindsByName.set(name, (kindsByName.get(name) ?? new Set()).add(SOURCE_KINDS.calculator));
      }
    }
  }
  const names = [...kindsByName.keys()].filter((n) => n.trim() === n && n.length > 0);
  const both = names.find((n) => kindsByName.get(n)?.size === 2);
  const chosen = both ?? names[0];
  if (chosen === undefined) throw new Error("no trail name found in the data");
  return chosen;
}

const NAME = sharedTrailName();

async function sessionWith(mode: DuplicateMode): Promise<ServerSession> {
  const mirror = buildMirror();
  mirrors.push(mirror);
  const entries: NamesEntry[] = [
    { key: "first-entry", shortDescription: NAME, checked: true },
    { key: "control-entry", shortDescription: "held by the control entry", checked: true },
  ];
  duplicateNamesEntry(mirror, { file: "names2026", entries, index: 0, mode });
  return startServer({ command: process.execPath, args: [mirror.startPath], reportTiming: false });
}

let ambiguous: ServerSession;
let identical: ServerSession;

beforeAll(async () => {
  ambiguous = await sessionWith("differentKey");
  identical = await sessionWith("sameKey");
}, 120_000);

afterAll(async () => {
  await ambiguous?.close();
  await identical?.close();
  for (const m of mirrors) m.dispose();
}, 60_000);

describe("T-ambig", () => {
  it("the name is held by a trail source in the real data", () => {
    const answer = oracleName(real, NAME);
    expect(answer.kind).toBe("found");
    if (answer.kind !== "found") return;
    const kinds = answer.matches.flatMap((m) => m.sources.map((s) => s.sourceKind));
    expect(kinds.some((k) => k === SOURCE_KINDS.drill || k === SOURCE_KINDS.calculator)).toBe(true);
  });

  it("an omitted edition returns the ambiguity error and no hit", async () => {
    const outcome = await ambiguous.callTool(TOOL_NAMES.checkName, { name: NAME });
    expect(outcome.isError).toBe(true);
    expect(outcome.text).toBe(AMBIGUOUS_TEXT);
  });

  it("the file's own edition returns the ambiguity error and no hit", async () => {
    const outcome = await ambiguous.callTool(TOOL_NAMES.checkName, { name: NAME, edition: mainFile.edition });
    expect(outcome.isError).toBe(true);
    expect(outcome.text).toBe(AMBIGUOUS_TEXT);
    expect(outcome.text).not.toContain(NAME);
  });

  it("the other edition does not raise the error", async () => {
    expect(otherFile.edition).not.toBe(mainFile.edition);
    const outcome = await ambiguous.callTool(TOOL_NAMES.checkName, { name: NAME, edition: otherFile.edition });
    expect(outcome.isError).toBe(false);
    const body = JSON.parse(outcome.text) as Found;
    const names = body.status === "found" ? body.matches.flatMap((m) => m.sources) : [];
    expect(names.filter((s) => s.sourceKind === SOURCE_KINDS.namesFile)).toEqual([]);
  });

  it("two entries with the same name and the same key give one hit", async () => {
    for (const edition of [undefined, mainFile.edition]) {
      const outcome = await identical.callTool(TOOL_NAMES.checkName, edition === undefined ? { name: NAME } : { name: NAME, edition });
      expect(outcome.isError).toBe(false);
      const body = JSON.parse(outcome.text) as Found;
      expect(body.status).toBe("found");
      const fileHits = body.matches.flatMap((m) => m.sources).filter((s) => s.sourceKind === SOURCE_KINDS.namesFile);
      expect(fileHits).toHaveLength(1);
      expect(fileHits[0].id).toBe("first-entry");
    }
  });
});
