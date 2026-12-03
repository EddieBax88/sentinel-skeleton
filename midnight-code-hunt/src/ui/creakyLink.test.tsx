// Master polish, Commit 6 (Dec 2, 2026), item C: the app switcher links to Creaky Ladder Check.
import { AudioProvider } from "@sentinel/ghost-voltage";
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FIXED } from "../copy/strings";
import { ThemeProvider } from "./AppTheme";
import { Shell } from "./Shell";

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.test/dead-circuit-check" }));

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
      <AudioProvider speech={null} readyLine={FIXED.voiceReady}>
        <Shell title="Midnight Code Hunt">
          <p>body</p>
        </Shell>
      </AudioProvider>
    </ThemeProvider>,
  );
}

describe("the app switcher of Midnight Code Hunt", () => {
  it("holds the fixed strings word for word", () => {
    expect(FIXED.creakyLinkText).toBe("Creaky Ladder Check");
    expect(FIXED.creakyLinkUrl).toBe("https://creaky-ladder-check.vercel.app");
    expect(FIXED.creakyLinkTip).toBe("Example pack on the same kit");
  });

  it("shows three entries in order, the third being Creaky Ladder Check and never the current one", () => {
    const { container } = setup();
    const entries = [...container.querySelectorAll(".gv-apps > .gv-app")];
    expect(entries.map((e) => e.textContent)).toEqual(["Midnight Code Hunt", "Dead Circuit Check", "Creaky Ladder Check"]);
    const third = entries[2] as HTMLAnchorElement;
    expect(third.tagName).toBe("A");
    expect(third.getAttribute("href")).toBe("https://creaky-ladder-check.vercel.app");
    expect(third.getAttribute("title")).toBe("Example pack on the same kit");
    expect(third.getAttribute("aria-current")).toBeNull();
    expect(container.querySelectorAll(".gv-apps [aria-current='page']")).toHaveLength(1);
  });

  it("still shows the link when the other app has no address", async () => {
    vi.resetModules();
    vi.doMock("../config", () => ({ SWITCHER_URL: null }));
    const { Shell: Plain } = await import("./Shell");
    const { ThemeProvider: Theme } = await import("./AppTheme");
    const { container } = render(
      <Theme>
        <AudioProvider speech={null} readyLine={FIXED.voiceReady}>
          <Plain title="Midnight Code Hunt">
            <p>body</p>
          </Plain>
        </AudioProvider>
      </Theme>,
    );
    const entries = [...container.querySelectorAll(".gv-apps > .gv-app")];
    expect(entries.at(-1)!.textContent).toBe("Creaky Ladder Check");
  });
});
