import { describe, expect, it } from "vitest";
import { BookMap } from "@sentinel/book-map";

// MU-D12 and DU-D15. Validates: Requirement 1.3. The package resolves through the alias.

describe("@sentinel/book-map alias", () => {
  it("resolves the package source through the alias", () => {
    expect(typeof BookMap).toBe("function");
  });
});
