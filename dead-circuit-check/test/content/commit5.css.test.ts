// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { APP_ROOT } from "../support/files";

// Master polish, Commit 5 (Dec 2, 2026): the title-row Ghost Voltage, from 40rem wide.
const css = readFileSync(join(APP_ROOT, "src", "styles", "index.css"), "utf8");

describe("Ghost Voltage in the title row, from 40rem", () => {
  it("has no 75rem limit left for the title-row group", () => {
    expect(css).not.toMatch(/min-width:\s*75rem/);
  });

  it("is drawn 7rem by 7.875rem and shown from 40rem, with the bubble at 19rem and 17 px", () => {
    const at = css.indexOf("@media (min-width: 40rem)");
    expect(at).toBeGreaterThan(0);
    const rest = css.slice(at, css.indexOf("\n}\n\n", at));
    expect(rest).toMatch(/\.dcc-intro \.dcc-title-ghost \{[^}]*display:\s*flex/);
    expect(rest).toMatch(/\.dcc-title-ghost \.gv-ghost \{[^}]*width:\s*7rem;[^}]*height:\s*7\.875rem/);
    expect(rest).toMatch(/\.dcc-title-ghost \.dcc-bubble \{[^}]*max-width:\s*19rem;[^}]*font-size:\s*17px/);
  });

  it("is hidden below 40rem by the default rule", () => {
    expect(css).toMatch(/\.dcc-intro \.dcc-title-ghost \{\s*display:\s*none/);
  });
});
