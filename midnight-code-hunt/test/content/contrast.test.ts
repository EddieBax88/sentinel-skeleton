// Requirements 13.6, 13.7, 14.3: WCAG contrast for theme token pairs in use.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "../support/contrast";
import { APP_ROOT, read } from "../support/files";

const css = read(join(APP_ROOT, "src", "styles", "theme.css"));
const token = (name: string): string => {
  const m = new RegExp(`--color-${name}:\\s*([^;]+);`).exec(css);
  if (!m) throw new Error(`Missing token ${name}`);
  const value = m[1].trim();
  const ref = /^var\(--color-([a-z-]+)\)$/.exec(value);
  return ref ? token(ref[1]) : value;
};

const backgrounds = ["night", "panel", "plate", "deep", "glass"];
const textTokens = ["ink", "muted", "danger", "primary", "live", "fault", "dead-text"];

describe("text contrast (>= 4.5:1)", () => {
  for (const fg of textTokens) {
    for (const bg of backgrounds) {
      it(`${fg} on ${bg}`, () => {
        expect(contrastRatio(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});

describe("focus outline and boundaries (>= 3:1)", () => {
  for (const bg of backgrounds) {
    it(`primary outline on ${bg}`, () => {
      expect(contrastRatio(token("primary"), token(bg))).toBeGreaterThanOrEqual(3);
    });
  }
  it("muted boundary on night", () => {
    expect(contrastRatio(token("muted"), token("night"))).toBeGreaterThanOrEqual(3);
  });
});

describe("contrast helper", () => {
  it("black on white is 21:1", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
  });
});

// Trail rung (Requirement 7 criteria 10 to 12, Requirement 12 criterion 12).
describe("shapes that carry state (>= 3:1)", () => {
  for (const bg of ["panel", "plate"]) {
    it(`dead metal on ${bg}`, () => {
      expect(contrastRatio(token("dead"), token(bg))).toBeGreaterThanOrEqual(3);
    });
  }
  for (const fg of ["live", "fault"]) {
    it(`${fg} on plate`, () => {
      expect(contrastRatio(token(fg), token("plate"))).toBeGreaterThanOrEqual(3);
    });
  }
});

describe("the primary button and the two amber tokens", () => {
  it("night text on primary reaches 4.5:1", () => {
    expect(contrastRatio(token("night"), token("primary"))).toBeGreaterThanOrEqual(4.5);
  });

  it("ink text on primary stays below 4.5:1, so light text is never used there", () => {
    expect(contrastRatio(token("ink"), token("primary"))).toBeLessThan(4.5);
  });

  it("primary and live look the same (under 1.1:1 apart)", () => {
    expect(contrastRatio(token("primary"), token("live"))).toBeLessThan(1.1);
  });

  it("danger is the fault value", () => {
    expect(token("danger")).toBe(token("fault"));
  });
});

describe("footer text and the Spanish pill text on their tokens (>= 4.5:1)", () => {
  it("footer text, muted on night", () => {
    expect(contrastRatio(token("muted"), token("night"))).toBeGreaterThanOrEqual(4.5);
  });
  for (const bg of ["panel", "plate"]) {
    it(`pill and wording text, muted on ${bg}`, () => {
      expect(contrastRatio(token("muted"), token(bg))).toBeGreaterThanOrEqual(4.5);
    });
    it(`dead text on ${bg}`, () => {
      expect(contrastRatio(token("dead-text"), token(bg))).toBeGreaterThanOrEqual(4.5);
    });
  }
});
