// Master polish, Commit 3 (Dec 2, 2026): the shared look on the third pack.
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import { FIXED } from "../src/copy/strings";
import { LADDER_DRILLS } from "../src/data/ladderDrills";
import { firstCheckedDrill, rightPicks } from "../src/logic/pack";

function motion(reduced: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    onchange: null,
    dispatchEvent: () => false,
  }));
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.setAttribute("data-theme", "dark");
  motion(true);
});
afterEach(() => vi.unstubAllGlobals());

const root = join(__dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("the first screen", () => {
  it("reads the founder h1, then the lead, then the method name once, in that order", () => {
    const { container } = render(<App />);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent).toBe("Same skeleton. New rule book.");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const lead = screen.getByText(FIXED.firstSentence);
    const chip = screen.getByText(FIXED.methodName);
    expect(h1.compareDocumentPosition(lead) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(lead.nextElementSibling).toBe(chip);
    expect((container.textContent ?? "").split(FIXED.methodName)).toHaveLength(2);
  });

  it("shows the method name only on the first screen", async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole("button", { name: LADDER_DRILLS[0]!.def.label }));
    expect(container.textContent ?? "").not.toContain(FIXED.methodName);
  });

  it("lists one row button for each drill, in one divided list, each at least 3rem tall by its class", () => {
    render(<App />);
    const list = screen.getByRole("list", { name: "Drills" });
    const rows = within(list).getAllByRole("listitem");
    expect(rows).toHaveLength(LADDER_DRILLS.length);
    for (const [i, li] of rows.entries()) {
      const buttons = within(li).getAllByRole("button");
      expect(buttons).toHaveLength(1);
      expect(buttons[0]!.textContent).toBe(LADDER_DRILLS[i]!.def.label);
    }
    expect(read("src/styles/index.css")).toMatch(/\.clc-row-button \{[^}]*min-height: 3rem/);
  });

  it("ends with the founder footer line", () => {
    render(<App />);
    const footer = screen.getByRole("contentinfo");
    expect(footer.textContent).toBe("Sentinel Learning is an independent study aid, not affiliated with OSHA.");
  });

  it("draws the preview lit from the first checked drill's own data, and it takes no input", () => {
    const { container } = render(<App />);
    const drill = firstCheckedDrill()!;
    expect(drill).toBe(LADDER_DRILLS.find((d) => d.owner_checked));
    const rung = container.querySelector(".tr-rung")!;
    expect(rung.getAttribute("data-lit")).toBe("true");
    const steps = [...rung.querySelectorAll("li.tr-step")];
    expect(steps).toHaveLength(rightPicks(drill).length);
    for (const li of steps) expect(li.getAttribute("data-state")).toBe("closed");
    for (const pick of rightPicks(drill)) expect(rung.textContent).toContain(pick);
    expect(rung.querySelectorAll("button, a, input, [tabindex]")).toHaveLength(0);
  });

  it("plays the preview sweep once when motion is allowed", () => {
    motion(false);
    const callbacks: Array<() => void> = [];
    const ticker = { setInterval: (cb: () => void) => (callbacks.push(cb), () => {}) };
    const { container } = render(<App ticker={ticker} />);
    expect(container.querySelector(".tr-rung")!.getAttribute("data-lit")).toBe("false");
    for (let i = 0; i < 30; i++) act(() => callbacks.forEach((cb) => cb()));
    expect(container.querySelector(".tr-rung")!.getAttribute("data-lit")).toBe("true");
  });
});

describe("the top bar", () => {
  it("is on the first screen and the drill screen, with the pack name as the brand", async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    const bar = () => container.querySelector(".clc-bar")!;
    expect(bar().querySelector(".clc-brand")!.textContent).toBe(FIXED.pageTitle);
    await user.click(screen.getByRole("button", { name: LADDER_DRILLS[0]!.def.label }));
    expect(bar().querySelector(".clc-brand")!.textContent).toBe(FIXED.pageTitle);
    expect(bar().querySelector("button[data-theme-cycler]")).not.toBeNull();
  });

  it("holds the same two links with the founder names and addresses, then this pack as the current entry, not a link", () => {
    const { container } = render(<App />);
    const pill = container.querySelector(".gv-apps")!;
    const links = [...pill.querySelectorAll("a")];
    expect(links.map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["Midnight Code Hunt", "https://midnight-code-hunt.vercel.app"],
      ["Dead Circuit Check", "https://dead-circuit-check.vercel.app"],
    ]);
    for (const a of links) expect(a.hasAttribute("aria-current")).toBe(false);
    const theme = container.querySelector("button[data-theme-cycler]")!;
    expect(theme.compareDocumentPosition(pill) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const entries = [...pill.querySelectorAll(".gv-app")];
    expect(entries.map((e) => [e.tagName, e.textContent, e.getAttribute("title")])).toEqual([
      ["A", "Midnight Code Hunt", "Code book drills"],
      ["A", "Dead Circuit Check", "Field code calculators"],
      ["SPAN", "Creaky Ladder Check", "Example pack on the same kit"],
    ]);
    expect(entries[2]!.getAttribute("aria-current")).toBe("page");
    expect(entries[2]!.closest("a")).toBeNull();
  });
});

describe("the theme button", () => {
  it("cycles three themes, saves exactly one key, and announces each change politely", async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    const button = () => container.querySelector<HTMLButtonElement>("button[data-theme-cycler]")!;
    const seen = [document.documentElement.getAttribute("data-theme")];
    const live = container.querySelector(".clc-bar [aria-live='polite']")!;
    for (let i = 0; i < 3; i++) {
      await user.click(button());
      seen.push(document.documentElement.getAttribute("data-theme"));
      expect(live.textContent).toMatch(/ theme on\.$/);
    }
    expect(new Set(seen.slice(0, 3)).size).toBe(3);
    expect(seen[3]).toBe(seen[0]);
    expect(window.localStorage.length).toBe(1);
    expect(window.localStorage.key(0)).toBe("sentinel-theme");
  });
});

describe("the page files", () => {
  it("has the pre-paint theme script, the icon link, and the tag set, with every description the first sentence", () => {
    const html = read("index.html");
    expect(html).toMatch(/localStorage\.getItem\("sentinel-theme"\)/);
    expect(html).toContain('<link rel="icon" type="image/svg+xml" href="/icon.svg" />');
    expect(html).toContain("<title>Creaky Ladder Check</title>");
    expect(html).toContain('<meta property="og:site_name" content="Sentinel Learning" />');
    const descriptions = [
      /<meta name="description" content="([^"]*)"/,
      /<meta property="og:description" content="([^"]*)"/,
      /<meta name="twitter:description" content="([^"]*)"/,
    ].map((re) => re.exec(html)?.[1]);
    expect(descriptions).toEqual([FIXED.firstSentence, FIXED.firstSentence, FIXED.firstSentence]);
    expect(html).toContain('<meta name="twitter:card" content="summary" />');
  });

  it("draws the ladder icon by the apps' rules: whole numbers, bars of 2 units or more, token fills", () => {
    const svg = read("public/icon.svg");
    const theme = read("src/styles/theme.css");
    expect(svg).toMatch(/viewBox="0 0 16 16"/);
    expect(svg).not.toMatch(/\d\.\d/);
    expect((svg.match(/<rect /g) ?? []).length).toBe(1);
    expect((svg.match(/<path /g) ?? []).length).toBe(1);
    expect(svg).not.toContain("<text");
    expect(svg).toContain(`fill="${/--color-night:\s*([^;]+);/.exec(theme)![1]}"`);
    expect(svg).toContain(`fill="${/--color-live:\s*([^;]+);/.exec(theme)![1]}"`);
    // Fill the path on a 16 by 16 grid and check every run of cells is 2 or longer.
    const d = /<path d="([^"]+)"/.exec(svg)![1]!;
    const grid = Array.from({ length: 16 }, () => Array<boolean>(16).fill(false));
    for (const part of d.split("Z").filter((x) => x.trim() !== "")) {
      const m = /M(\d+) (\d+)H(\d+)V(\d+)H(\d+)/.exec(part.trim())!;
      const [x0, y0, x1, y1] = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) grid[y]![x] = true;
    }
    const runs = (line: boolean[]) => line.join("").split("false").filter((r) => r !== "").map((r) => r.split("true").length - 1);
    for (const row of grid) for (const r of runs(row)) expect(r).toBeGreaterThanOrEqual(2);
    for (let x = 0; x < 16; x++) for (const r of runs(grid.map((row) => row[x]!))) expect(r).toBeGreaterThanOrEqual(2);
    expect(grid.flat().filter(Boolean).length).toBeGreaterThan(0);
  });
});

describe("the drill screen layout", () => {
  it("lines the text column up with the rung, and gives the osha.gov link and the spaces their size", () => {
    const css = read("src/styles/index.css");
    expect(css).toMatch(/\.clc-page > \.tr-rung\[data-steps\],\s*\.clc-page > \.book-map-slot\[data-steps\] \{[^}]*width: auto;[^}]*margin-inline: 0;/);
    expect(css).toMatch(/\.clc-result a \{[^}]*min-height: 2\.75rem/);
    expect(css).toMatch(/\.book-map-slot \{[^}]*margin-top: 1rem/);
    expect(css).toMatch(/\.clc-back \{[^}]*margin-top: 1rem/);
  });

  it("builds the page background from the pack's own tokens, with no glow in the light theme", () => {
    const css = read("src/styles/index.css");
    const light = /\[data-theme="light"\] \.clc-grid \{([^}]*)\}/.exec(css)![1]!;
    expect(light).not.toContain("radial-gradient");
    expect(light).toContain("var(--color-grid)");
    expect(/\.clc-grid \{([^}]*)\}/.exec(css)![1]).toContain("var(--color-deep)");
  });
});
