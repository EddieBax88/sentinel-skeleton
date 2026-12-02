import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Shell } from "./Shell";

const SWITCHER_URL = "https://example.com/midnight-code-hunt";
vi.mock("../config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));
import { ThemeProvider } from "./ThemeProvider";

beforeEach(() => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  });
});

afterEach(cleanup);

function setup() {
  return render(
    <ThemeProvider>
      <Shell title="Dead Circuit Check" modeArea={<div>mode area</div>}>
        <p>body</p>
      </Shell>
    </ThemeProvider>,
  );
}

describe("Shell", () => {
  it("renders exactly one h1 with the title", () => {
    setup();
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0].textContent).toBe("Dead Circuit Check");
  });

  it("renders one polite live region on first mount", () => {
    const { container } = setup();
    const regions = container.querySelectorAll('[aria-live]');
    expect(regions).toHaveLength(1);
    expect(regions[0].getAttribute("aria-live")).toBe("polite");
    expect(regions[0].getAttribute("role")).toBe("status");
    expect(regions[0].textContent).toBe("");
  });

  it("hides every icon from assistive technology and from taps", () => {
    const { container } = setup();
    const motifs = container.querySelectorAll("svg");
    // One icon since Dec 2026: the theme button shows one icon at a time.
    expect(motifs.length).toBeGreaterThanOrEqual(1);
    for (const svg of Array.from(motifs)) {
      expect(svg.getAttribute("aria-hidden")).toBe("true");
      expect(svg.getAttribute("class") ?? "").toContain("pointer-events-none");
    }
  });

  it("places the theme changer before the switcher link in tab order", () => {
    const { container } = setup();
    const theme = container.querySelector("button[data-theme-cycler]") as HTMLElement;
    const link = Array.from(container.querySelectorAll("a")).find(
      (a) => a.getAttribute("href") === SWITCHER_URL,
    );
    expect(link).toBeTruthy();
    expect(
      theme.compareDocumentPosition(link as Element) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    for (const el of Array.from(container.querySelectorAll("[tabindex]"))) {
      expect(Number(el.getAttribute("tabindex"))).toBeLessThanOrEqual(0);
    }
  });
});
