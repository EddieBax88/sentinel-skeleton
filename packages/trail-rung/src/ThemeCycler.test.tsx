import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import fc from "fast-check";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ThemeCycler, ThemeProvider, useThemeControl } from "./ThemeCycler";

afterEach(cleanup);

const ORDER = ["dark", "light", "high-contrast"];
const next = (t: string) => ORDER[(ORDER.indexOf(t) + 1) % ORDER.length] as string;

describe("ThemeCycler", () => {
  it("is one borderless icon button with a name, a tooltip, and a hidden icon", () => {
    const onCycle = vi.fn();
    render(<ThemeCycler theme="dark" label="Theme: dark." title="Dark. Click for light." onCycle={onCycle} />);
    const button = screen.getByRole("button", { name: "Theme: dark." });
    expect(button).toHaveAttribute("title", "Dark. Click for light.");
    expect(button.querySelectorAll("svg")).toHaveLength(1);
    expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(button.textContent).toBe("");
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
    fireEvent.click(button);
    expect(onCycle).toHaveBeenCalledTimes(1);
  });

  it("swaps the icon for each theme", () => {
    const icons = ORDER.map((theme) => {
      const view = render(<ThemeCycler theme={theme} label="x" title="x" onCycle={() => {}} />);
      const icon = view.container.querySelector("svg")?.getAttribute("data-icon");
      view.unmount();
      return icon;
    });
    expect(icons).toEqual(["moon", "sun", "half"]);
  });
});

describe("ThemeProvider preview", () => {
  it("shows a theme without asking the host to save it, and a later click saves again", () => {
    const commit = vi.fn();
    function Demo() {
      const { previewTheme, cycle, theme } = useThemeControl();
      return (
        <>
          <button type="button" onClick={() => previewTheme("high-contrast")}>
            preview
          </button>
          <button type="button" onClick={cycle}>
            cycle
          </button>
          <p>{theme}</p>
        </>
      );
    }
    render(
      <ThemeProvider initial={() => "dark"} next={next} commit={commit}>
        <Demo />
      </ThemeProvider>,
    );
    fireEvent.click(screen.getByText("preview"));
    expect(commit).toHaveBeenLastCalledWith("high-contrast", false);
    fireEvent.click(screen.getByText("cycle"));
    expect(commit).toHaveBeenLastCalledWith("dark", true);
  });
});

describe("ThemeProvider", () => {
  function Probe() {
    const { theme, cycle } = useThemeControl();
    return (
      <button type="button" onClick={cycle}>
        {theme}
      </button>
    );
  }

  it("starts from initial, commits on mount and on every click, and wraps after three clicks", () => {
    fc.assert(
      fc.property(fc.constantFrom(...ORDER), fc.integer({ min: 0, max: 7 }), (start, clicks) => {
        const commit = vi.fn();
        const view = render(
          <ThemeProvider initial={() => start} next={next} commit={commit}>
            <Probe />
          </ThemeProvider>,
        );
        expect(commit).toHaveBeenLastCalledWith(start, true);
        let expected = start;
        for (let i = 0; i < clicks; i += 1) {
          fireEvent.click(view.getByRole("button"));
          expected = next(expected);
          expect(commit).toHaveBeenLastCalledWith(expected, true);
        }
        expect(view.getByRole("button").textContent).toBe(expected);
        expect(commit).toHaveBeenCalledTimes(1 + clicks);
        view.unmount();
      }),
      { numRuns: 25 },
    );
  });
});
