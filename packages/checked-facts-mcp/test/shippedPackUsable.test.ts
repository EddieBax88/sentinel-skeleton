// Feature: term-pack, task 12.4 test a: the shipped Pack_Pairs are Usable_Packs
// **Validates: Requirements 6.8**
import { describe, expect, it } from "vitest";
import { validateTermPack, validateTermPackAudit } from "@sentinel/skeleton-core";
import { loadSources, SOURCE_FILES } from "../src/sources";

describe("shipped term pack data", () => {
  it("loads both Pack_Pairs through the source table and each is a Usable_Pack", async () => {
    const sources = await loadSources();
    expect(SOURCE_FILES).toHaveLength(10);
    expect(sources.termPacks).toHaveLength(2);
    for (const pair of sources.termPacks) {
      const packResult = validateTermPack(pair.pack);
      expect(packResult, `${pair.packPath} term pack`).toEqual({ ok: true });
      const auditResult = validateTermPackAudit(pair.pack, pair.audit);
      expect(auditResult, `${pair.auditPath} audit`).toEqual({ ok: true });
    }
  }, 60_000);
});
