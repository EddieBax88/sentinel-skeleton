// DU-L2: a link with ?mode=step opens Work it step by step on the first Calculator's first step Preset.
// Founder change of Dec 1, 2026.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App, shippedEntries } from "./App";
import { PROSE } from "./copy/strings";
import { ThemeProvider } from "./ui/ThemeProvider";

vi.mock("./config", () => ({ SWITCHER_URL: "https://example.com/midnight-code-hunt" }));

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

function open(url: string) {
  window.history.replaceState(null, "", url);
  render(
    <ThemeProvider>
      <App entries={shippedEntries()} buildMode="test" />
    </ThemeProvider>,
  );
}

const selected = (name: string) => screen.getByRole("radio", { name }).getAttribute("aria-checked") === "true";

describe("DU-L2: the step link", () => {
  it("opens Work it step by step on Box fill and its first step Preset", () => {
    open("/?mode=step");
    expect(selected("Work it step by step")).toBe(true);
    expect(selected("Live calculator")).toBe(false);
    expect(selected("Box fill")).toBe(true);
    expect(selected("4-inch square box")).toBe(true);
    expect(screen.getByTestId("step-ghost-intro").textContent).toBe(PROSE.ghostIntro);
  });

  it.each(["/", "/?mode=live", "/?mode=STEP", "/?mode=steps"])("%s opens the Live calculator", (url) => {
    open(url);
    expect(selected("Live calculator")).toBe(true);
    expect(selected("Work it step by step")).toBe(false);
    expect(screen.queryByTestId("step-ghost-intro")).toBeNull();
  });
});
