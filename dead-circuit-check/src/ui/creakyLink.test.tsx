// Master polish, Commit 6 (Dec 2, 2026), item C: the app switcher links to Creaky Ladder Check.
import { AudioProvider } from "@sentinel/ghost-voltage";
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FIXED } from "../copy/strings";
import { Shell } from "./Shell";
import { ThemeProvider } from "./ThemeProvider";

vi.mock("../config", () => ({ SWITCHER_URL: "https://example.test/midnight-code-hunt" }));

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
      <AudioProvider speech={null} readyLine="">
        <Shell title="Dead Circuit Check">
          <p>body</p>
        </Shell>
      </AudioProvider>
    </ThemeProvider>,
  );
}

describe("the app switcher of Dead Circuit Check", () => {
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
});
