import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BookMap } from "./BookMap";

// BM-D6. Validates: Requirement 3 criterion 6 and Requirement 4 criterion 11 (N5, Decision 1)
// The stylesheet keeps a marked value on one line and lets an unmarked value wrap; the media block is unchanged.

const dir = path.dirname(fileURLToPath(import.meta.url));
const css = readFileSync(path.join(dir, "book-map.css"), "utf8");

/** Every rule outside the media block, as [selector, body]. */
const rules = (): [string, string][] => {
  const top = css.slice(0, css.search(/@media/));
  return [...top.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1]!.trim(), m[2]!]);
};

let style: HTMLStyleElement | undefined;
afterEach(() => {
  style?.remove();
  style = undefined;
});

describe("BM-D6: the stylesheet of a value kept whole", () => {
  it("sets white-space: nowrap on the marked value only", () => {
    const setting = rules().filter(([, body]) => /white-space\s*:/.test(body));
    expect(setting.map(([sel, body]) => [sel, /white-space\s*:\s*([^;]+);/.exec(body)![1]!.trim()])).toEqual([
      ['.bm-marker-value[data-whole="true"]', "nowrap"],
    ]);
  });

  it("computes nowrap for a marked value and normal for an unmarked one, with the stylesheet in the page", () => {
    style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);
    const kept = "y".repeat(30);
    const free = `${"a".repeat(12)} ${"b".repeat(12)}`;
    const { container } = render(
      <BookMap
        label="L"
        note="N."
        markers={[
          { key: "a", label: "A", value: kept, lit: true },
          { key: "b", label: "B", value: free, lit: false },
        ]}
      />,
    );
    const [a, b] = [...container.querySelectorAll(".bm-marker-value")];
    expect(getComputedStyle(a!).whiteSpace).toBe("nowrap");
    expect(getComputedStyle(b!).whiteSpace).not.toBe("nowrap");
    expect(["", "normal"]).toContain(getComputedStyle(b!).whiteSpace);
  });

  it("keeps the one media block last, at 48rem, with its one rule", () => {
    expect([...css.matchAll(/@media\s*\(([^)]*)\)/g)].map((m) => m[1])).toEqual(["min-width: 48rem"]);
    const media = /@media \(min-width: 48rem\) \{([\s\S]*)\}\s*$/.exec(css)![1]!;
    expect(media.replace(/\s+/g, " ").trim()).toBe(".bm-book { flex-wrap: nowrap; }");
  });
});
