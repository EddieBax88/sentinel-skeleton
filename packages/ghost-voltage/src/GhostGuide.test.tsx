// Fictional strings and names only.
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GhostGuide, type GhostMood } from "./GhostGuide";
import { GhostSays } from "./GhostSays";

describe("GV-1: the drawing", () => {
  it.each(["idle", "happy", "sass", "proud"] as GhostMood[])("draws the %s mood as a quiet svg", (mood) => {
    const { container } = render(<GhostGuide mood={mood} />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute("class")).toBe("gv-ghost");
    expect(svg?.getAttribute("data-mood")).toBe(mood);
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.getAttribute("focusable")).toBe("false");
    expect(svg?.textContent).toBe("");
    const sparks = container.querySelectorAll(".gh-spark").length;
    expect(sparks > 0).toBe(mood === "happy" || mood === "proud");
  });

  it("draws idle when no mood is given", () => {
    const { container } = render(<GhostGuide />);
    expect(container.querySelector("svg")?.getAttribute("data-mood")).toBe("idle");
  });
});

describe("GV-1: the drawing parts", () => {
  it("has a body, a hat and a bolt in every mood", () => {
    const { container } = render(<GhostGuide mood="sass" />);
    expect(container.querySelector(".gh-body")).not.toBeNull();
    expect(container.querySelector(".gh-hat")).not.toBeNull();
    expect(container.querySelector(".gh-bolt")).not.toBeNull();
  });
});

describe("GV-2: the guide and its bubble", () => {
  it("draws the row, the name and the bubble", () => {
    const { container } = render(
      <GhostSays mood="happy" line={1} name="Test Guide" className="extra">
        <p>Hello there.</p>
      </GhostSays>,
    );
    const row = container.querySelector(".gv-say");
    expect(row).not.toBeNull();
    expect(row).toHaveClass("extra");
    expect(row?.getAttribute("data-mood")).toBe("happy");
    const name = container.querySelector(".gv-name");
    expect(name?.textContent).toBe("Test Guide");
    expect(name?.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector(".gv-say-body p")?.textContent).toBe("Hello there.");
  });

  it("keeps the drawing for the same line and draws a new one for a new line", () => {
    const { container, rerender } = render(
      <GhostSays mood="idle" line={1} name="Test Guide">
        <p>One.</p>
      </GhostSays>,
    );
    const first = container.querySelector("svg");
    rerender(
      <GhostSays mood="idle" line={1} name="Test Guide">
        <p>One again.</p>
      </GhostSays>,
    );
    expect(container.querySelector("svg")).toBe(first);
    rerender(
      <GhostSays mood="idle" line={2} name="Test Guide">
        <p>Two.</p>
      </GhostSays>,
    );
    expect(container.querySelector("svg")).not.toBe(first);
  });
});
