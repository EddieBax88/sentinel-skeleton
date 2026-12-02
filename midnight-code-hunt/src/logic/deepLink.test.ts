// DL-1: the drill link. Founder change of Dec 1, 2026 (job W1).
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { drillFromSearch } from "./deepLink";

const listed = ["box-fill-4-square", "gfci-bathroom"];

describe("DL-1: drillFromSearch", () => {
  it.each([
    ["?drill=box-fill-4-square", "box-fill-4-square"],
    ["drill=box-fill-4-square", "box-fill-4-square"],
    ["?mode=x&drill=gfci-bathroom", "gfci-bathroom"],
    ["?drill=box-fill-4-square&drill=gfci-bathroom", "box-fill-4-square"],
    ["?drill=box%2Dfill%2D4%2Dsquare", "box-fill-4-square"],
    ["", undefined],
    ["?", undefined],
    ["?drill=", undefined],
    ["?drill=Box-Fill-4-Square", undefined],
    ["?drill=box-fill-4-square%20", undefined],
    ["?drill=not-a-drill", undefined],
    ["?drills=box-fill-4-square", undefined],
  ] as const)("%j gives %j", (search, expected) => {
    expect(drillFromSearch(search, listed)).toBe(expected);
  });

  it("gives the id exactly when the list includes it", () => {
    fc.assert(
      fc.property(fc.string(), fc.array(fc.string()), (id, list) => {
        const got = drillFromSearch(`?drill=${encodeURIComponent(id)}`, list);
        expect(got).toBe(list.includes(id) ? id : undefined);
      }),
    );
  });

  it("gives undefined or a listed id for any query string", () => {
    fc.assert(
      fc.property(fc.string(), (search) => {
        const got = drillFromSearch(search, listed);
        expect(got === undefined || listed.includes(got)).toBe(true);
      }),
    );
  });
});
