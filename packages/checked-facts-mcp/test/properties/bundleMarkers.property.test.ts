// Feature: checked-facts-mcp, Property 18: Bundle check reports every planted marker
// Validates: Requirements 17.1, 17.2, 17.3, 17.6, 17.9
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { checkBundles, readMarkers, type BundleFinding } from "../../src/bundle/checkBundles";
import { assertProperty } from "../support/settings";

const APPS = ["app-one", "app-two"] as const;
const markers = readMarkers();

const roots: string[] = [];
afterAll(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
});

/** Filler bytes that can never form a marker: no hyphen, at sign, or slash, and a few non-ASCII bytes. */
const arbFillerByte = fc.oneof(
  { weight: 8, arbitrary: fc.integer({ min: 0x61, max: 0x7a }) },
  { weight: 2, arbitrary: fc.integer({ min: 0x30, max: 0x39 }) },
  { weight: 1, arbitrary: fc.constantFrom(0x20, 0x0a, 0x00) },
  { weight: 1, arbitrary: fc.integer({ min: 0x80, max: 0xff }) },
);
const arbFiller = fc.array(arbFillerByte, { maxLength: 40 }).map((b) => Buffer.from(b));
/** Filler that mentions zod, which is not a marker. */
const arbZodFiller = fc
  .tuple(arbFiller, arbFiller)
  .map(([a, b]) => Buffer.concat([a, Buffer.from("zod"), b]));

const arbSegment = fc.stringMatching(/^[a-z]{1,6}$/);
const arbPath = fc
  .tuple(fc.array(arbSegment, { maxLength: 2 }), arbSegment)
  .map(([dirs, name]) => [...dirs, `${name}.js`].join("/"));

interface FileSpec {
  readonly path: string;
  readonly bytes: Buffer;
  readonly marker: string | null;
}

const arbPlain = fc.oneof(arbFiller, arbZodFiller);
const arbPlainFile = fc.tuple(arbPath, arbPlain).map(
  ([path, bytes]): FileSpec => ({ path, bytes, marker: null }),
);
const arbPlantedFile = fc
  .tuple(arbPath, arbPlain, fc.constantFrom(...markers), arbPlain)
  .map(([path, before, marker, after]): FileSpec => ({
    path,
    bytes: Buffer.concat([before, Buffer.from(marker), after]),
    marker,
  }));

/** Keeps the first file for each path, and drops files whose path is a folder of another file. */
function uniquePaths(files: readonly FileSpec[]): FileSpec[] {
  const kept: FileSpec[] = [];
  for (const f of files) {
    const clash = kept.some(
      (k) => k.path === f.path || k.path.startsWith(`${f.path}/`) || f.path.startsWith(`${k.path}/`),
    );
    if (!clash) kept.push(f);
  }
  return kept;
}

function makeRepo(perApp: Record<string, readonly FileSpec[] | "empty">): URL {
  const root = mkdtempSync(join(tmpdir(), "bundle-marker-"));
  roots.push(root);
  for (const app of APPS) {
    const dist = join(root, app, "dist");
    mkdirSync(dist, { recursive: true });
    const spec = perApp[app];
    if (spec === undefined || spec === "empty") continue;
    for (const f of spec) {
      const target = join(dist, ...f.path.split("/"));
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, f.bytes);
    }
  }
  return pathToFileURL(`${root}/`);
}

function run(repoRootUrl: URL): BundleFinding[] {
  return checkBundles({
    repoRootUrl,
    apps: APPS,
    markers,
    build: () => {
      throw new Error("the build must not run when dist exists");
    },
  });
}

describe("Property 18: Bundle check reports every planted marker", () => {
  it("reads two distinct, non-empty markers and does not treat zod as one", () => {
    expect(markers).toHaveLength(2);
    expect(new Set(markers).size).toBe(2);
    expect(markers.some((m) => m.includes("zod"))).toBe(false);
  });

  it("reports app, file, and marker for every planted marker", async () => {
    await assertProperty(
      fc.property(
        fc.array(arbPlainFile, { maxLength: 3 }),
        fc.array(arbPlantedFile, { minLength: 1, maxLength: 4 }),
        fc.array(arbPlantedFile, { maxLength: 2 }),
        (plain, planted, plantedOther) => {
          const one = uniquePaths([...plain, ...planted]);
          // The second app always holds at least one file, so only markers can produce findings.
          const two = uniquePaths([...plantedOther, { path: "keep.txt", bytes: Buffer.from("ok"), marker: null }]);
          const found = run(makeRepo({ "app-one": one, "app-two": two }));

          const expected = (app: string, files: readonly FileSpec[]) =>
            files
              .filter((f) => f.marker !== null)
              .map((f) => `${app}|dist/${f.path}|${f.marker}`);
          // A planted file may also hold the other marker only by chance of the filler, which cannot form one.
          const want = [...expected("app-one", one), ...expected("app-two", two)].sort();
          const got = found
            .map((f) => {
              expect(f.kind).toBe("marker");
              return `${f.app}|${f.file}|${f.marker}`;
            })
            .sort();
          expect(got).toEqual(want);
          expect(want.length).toBeGreaterThan(0);
        },
      ),
    );
  });

  it("reports no finding for folders without a marker, including files that mention zod", async () => {
    await assertProperty(
      fc.property(
        fc.array(arbPlainFile, { minLength: 1, maxLength: 4 }),
        fc.array(arbPlainFile, { minLength: 1, maxLength: 3 }),
        arbZodFiller,
        (a, b, zod) => {
          const one = uniquePaths([...a, { path: "zod-note.txt", bytes: zod, marker: null }]);
          const two = uniquePaths(b);
          expect(run(makeRepo({ "app-one": one, "app-two": two }))).toEqual([]);
        },
      ),
    );
  });

  it("fails an empty dist with the no-files reason and names the app", async () => {
    await assertProperty(
      fc.property(fc.boolean(), fc.array(arbPlainFile, { minLength: 1, maxLength: 2 }), (firstEmpty, files) => {
        const filled = uniquePaths(files);
        const repo = makeRepo(
          firstEmpty ? { "app-one": "empty", "app-two": filled } : { "app-one": filled, "app-two": "empty" },
        );
        const found = run(repo);
        const emptyApp = firstEmpty ? "app-one" : "app-two";
        expect(found).toEqual([{ app: emptyApp, kind: "no files found to scan" }]);
      }),
    );
  });
});
