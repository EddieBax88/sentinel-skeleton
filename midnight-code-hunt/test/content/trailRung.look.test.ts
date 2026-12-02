// Uses fictional fixtures only. Not real NEC content.
// Requirement 7 (trail-rung spec): tokens, fonts, and the look of every screen.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FIXED } from "../../src/copy/strings";
import {
  openGuidedToc,
  openTimed,
  pick,
  renderApp,
  toBrokenResult,
  toCorrectResult,
  toGuidedEnd,
} from "../support/appHarness";
import { articleWithPartsDrill } from "../fixtures/fixtureDrills";
import { guidedKeywordSectionWhyDrill } from "../fixtures/guidedDrills";
import { tryDrill } from "../fixtures/tryDrill";
import { APP_ROOT, read, sourceFiles, walkFiles } from "../support/files";

// The dark tokens are the block before the light and high-contrast overrides (added Dec 2026). Each
// founder value is still declared once there; the two override blocks only restate some of them.
const theme = read(join(APP_ROOT, "src", "styles", "theme.css")).split('[data-theme="light"]')[0]!;
const indexCss = read(join(APP_ROOT, "src", "styles", "index.css"));

function declarations(name: string): string[] {
  return [...theme.matchAll(new RegExp(`--color-${name}:\\s*([^;]+);`, "g"))].map((m) => m[1]!.trim());
}

describe("MU-D8: theme tokens", () => {
  const founder: Record<string, string> = {
    live: "#f5c400",
    fault: "#ff4558",
    dead: "#5f6a7b",
    "dead-text": "#8d97a6",
    panel: "#11141a",
    plate: "#171b22",
    hairline: "#272d38",
    ink: "#eef0f2",
    muted: "#a6afbb",
  };

  it.each(Object.entries(founder))("defines %s once with the founder value", (name, value) => {
    expect(declarations(name)).toEqual([value]);
  });

  it("keeps primary and night, drops ok and surface, and makes danger the fault value by reference", () => {
    expect(declarations("primary")).toEqual(["oklch(0.83 0.185 88)"]);
    expect(declarations("night")).toEqual(["#050607"]);
    expect(declarations("ok")).toEqual([]);
    expect(declarations("surface")).toEqual([]);
    expect(declarations("danger")).toEqual(["var(--color-fault)"]);
  });

  it("starts with the comment of Gated Edit 6", () => {
    expect(theme.split("\n")[0]).toBe(
      "/* Sentinel dark theme tokens. This is the only file under src that defines color values. The shared trail rung and Book Map packages define none and read these tokens. The page icon file in public holds copies of values from this file. */",
    );
  });

  it("maps the --rung names in index.css with no color literal and no font name", () => {
    for (const name of [
      "live",
      "fault",
      "dead",
      "dead-text",
      "plate",
      "hairline",
      "ink",
      "muted",
      "night",
      "font-label",
      "font-number",
    ]) {
      expect(indexCss).toMatch(new RegExp(`--rung-${name}:\\s*var\\(--(color|font)-[a-z-]+\\);`));
    }
    expect(indexCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b|oklch\(|rgb\(|hsl\(/);
    expect(indexCss).not.toMatch(/Barlow|Plex/);
  });
});

describe("MU-D8: source rules", () => {
  const ui = sourceFiles().filter((f) => /\.tsx$/.test(f));

  it("uses no removed token class anywhere in src", () => {
    for (const f of sourceFiles()) {
      const text = read(f);
      expect(text, f).not.toMatch(/\b(text|bg|border)-(ok|surface|danger)\b/);
    }
  });

  it("sets no heading in the primary color", () => {
    for (const f of ui) {
      for (const m of read(f).matchAll(/<h[12]\b[^>]*className=\{?[`"]([^`"]*)/g)) {
        expect(m[1], f).not.toMatch(/text-primary/);
      }
    }
  });
});

function headings(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>("h1, h2")];
}
function primaryButtons(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>("button")].filter((b) =>
    b.className.split(/\s+/).includes("bg-primary"),
  );
}

function checkScreen(): void {
  const hs = headings();
  expect(hs.length).toBeGreaterThan(0);
  for (const h of hs) expect(h.className.split(/\s+/)).toContain("text-ink");
  const pb = primaryButtons();
  expect(pb.length).toBeLessThanOrEqual(1);
  for (const b of pb) expect(b.className.split(/\s+/)).toContain("text-night");
  // The links of the two-app pill belong to the shared guide, which styles them with its own
  // --ghost-* tokens (Commit 6 put one there that is always present).
  for (const a of document.querySelectorAll<HTMLElement>("a[href]:not(.gv-app)")) {
    expect(a.className.split(/\s+/)).toContain("text-primary");
  }
}

describe("MU-D8: the look holds on every screen", () => {
  it("the picker", () => {
    renderApp();
    checkScreen();
  });

  it("the Timed drill screen, with its one primary button", async () => {
    const { user } = renderApp();
    await openTimed(user);
    checkScreen();
    expect(primaryButtons()).toHaveLength(1);
    await pick(user, "Keyword", "Fictional gizmo wiring");
    checkScreen();
  });

  it("the Timed result screen, correct and broken", async () => {
    const first = renderApp();
    await toCorrectResult(first.user);
    checkScreen();
    expect(primaryButtons().map((b) => b.textContent)).toEqual([FIXED.tryAgainButton]);
    first.unmount();
    const second = renderApp();
    await toBrokenResult(second.user);
    checkScreen();
  });

  it("the Guided drill screen and the Guided end screen", async () => {
    const { user } = renderApp({ drills: [guidedKeywordSectionWhyDrill] });
    await openGuidedToc(user);
    checkScreen();
    await pick(user, "Keyword", "Fictional gadgets");
    checkScreen();
    // The accepted pick uses the live color together with its mark and its word.
    const line = [...document.querySelectorAll<HTMLElement>("p.text-live")].find((p) =>
      (p.textContent ?? "").includes(FIXED.verdictCorrect),
    );
    expect(line).toBeDefined();
    expect(line!.textContent).toContain("\u2713");
  });

  it("the Guided end screen", async () => {
    const { user } = renderApp({ drills: [guidedKeywordSectionWhyDrill] });
    await toGuidedEnd(user);
    expect(screen.getByRole("region", { name: FIXED.guidedEndHeading })).toBeInTheDocument();
    checkScreen();
  });
});

describe("MU-D11: no moon, bat, or cobweb art", () => {
  it("has no motifs folder and no motif component file", () => {
    expect(existsSync(join(APP_ROOT, "src", "ui", "motifs"))).toBe(false);
    for (const f of sourceFiles()) expect(f).not.toMatch(/(Moon|Bat|Cobweb)\.tsx$/);
  });

  it("imports no motif anywhere in src or test", () => {
    const files = [...sourceFiles(), ...walkFiles(join(APP_ROOT, "test"))];
    for (const f of files) {
      if (f.endsWith("trailRung.look.test.ts")) continue;
      expect(read(f), f).not.toMatch(/from\s+["'][^"']*motifs[^"']*["']|\b(Moon|Bat|Cobweb)\b\s*[,}]?\s*from/);
    }
  });

  it("draws only Ghost Voltage and the demo rung as svg, and none in the header", () => {
    renderApp({ drills: [tryDrill, articleWithPartsDrill] });
    const svgs = [...document.querySelectorAll("svg")];
    expect(svgs.length).toBeGreaterThan(0);
    for (const svg of svgs) {
      // The theme button's icon is a control glyph, not art (added Dec 2026).
      const ok =
        svg.classList.contains("gv-ghost") ||
        svg.closest(".mch-replay") !== null ||
        svg.closest("[data-theme-cycler]") !== null;
      expect(ok, svg.outerHTML.slice(0, 80)).toBe(true);
    }
    const headerSvgs = [...document.querySelector("header")!.querySelectorAll("svg")];
    expect(headerSvgs.every((svg) => svg.closest("[data-theme-cycler]") !== null)).toBe(true);
    expect(headerSvgs).toHaveLength(1);
  });

  it("keeps the app name in the copy file and the page title", () => {
    expect(FIXED.appTitle).toBe("Midnight Code Hunt");
    expect(read(join(APP_ROOT, "index.html"))).toMatch(/<title>\s*Midnight Code Hunt\s*<\/title>/);
  });
});
