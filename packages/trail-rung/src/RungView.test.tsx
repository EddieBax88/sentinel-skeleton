import { render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { propsFor, stepsFor, WORDS } from "../test/support";
import { RungView } from "./RungView";
import { staticFrame } from "./sweep";
import type { StepState } from "./types";

function shapeOf(container: HTMLElement, n: number): string | null {
  return container.querySelector(`li[data-n="${n}"] .tr-contact`)!.getAttribute("data-shape");
}
function markOf(container: HTMLElement, n: number): string | null {
  return container.querySelector(`li[data-n="${n}"] .tr-mark`)!.getAttribute("data-mark");
}

describe("TR-D1: each state has its word, its own shape, and its own mark", () => {
  const states: StepState[] = ["closed", "open", "fault", "unpowered"];

  it("shows the four step states, each with a word, a drawing shape, and a badge mark", () => {
    const { container } = render(<RungView {...propsFor(states, false, 99)} />);
    states.forEach((s, i) => {
      const li = container.querySelector(`li[data-n="${i + 1}"]`)!;
      expect(li.getAttribute("data-state")).toBe(s);
      expect(li.textContent).toContain(WORDS[s]);
    });
    // A static final frame draws each step in its own state.
    const shapes = states.map((_, i) => shapeOf(container, i + 1));
    const marks = states.map((_, i) => markOf(container, i + 1));
    expect(shapes).toEqual(states);
    expect(marks).toEqual(states);
    expect(new Set(shapes).size).toBe(4);
    expect(new Set(marks).size).toBe(4);
  });

  it("shows both light states with their own drawing", () => {
    const lit = render(<RungView {...propsFor(["closed"], true)} />);
    expect(lit.container.querySelector(".tr-light")!.getAttribute("data-lit")).toBe("true");
    expect(lit.container.querySelectorAll('[data-part="ray"]').length).toBeGreaterThan(0);
    lit.unmount();
    const unlit = render(<RungView {...propsFor(["fault"], false)} />);
    expect(unlit.container.querySelector(".tr-light")!.getAttribute("data-lit")).toBe("false");
    expect(unlit.container.querySelectorAll('[data-part="ray"]')).toHaveLength(0);
    expect(unlit.container.querySelector('[data-part="x"]')).not.toBeNull();
  });
});

describe("TR-D2: light and meter text", () => {
  it("a pending frame shows the unlit word and the pending reading", () => {
    const props = propsFor(["closed", "closed"], true, 1);
    const { container } = render(<RungView {...props} />);
    expect(screen.getByText("Light unlit")).toBeInTheDocument();
    const meter = container.querySelector(".tr-meter")!;
    expect(meter.textContent).toBe("Read low");
    expect(meter.getAttribute("data-pending")).toBe("true");
  });

  it("a final lit frame shows no unlit word and the lit reading", () => {
    const { container } = render(<RungView {...propsFor(["closed", "closed"], true)} />);
    expect(screen.queryByText("Light unlit")).toBeNull();
    const meter = container.querySelector(".tr-meter")!;
    expect(meter.textContent).toBe("Read high Word lit");
  });

  it("a final unlit frame shows the unlit word and the unlit reading", () => {
    const { container } = render(<RungView {...propsFor(["closed", "fault"], false)} />);
    expect(screen.getByText("Light unlit")).toBeInTheDocument();
    expect(container.querySelector(".tr-meter")!.textContent).toBe("Read low Word broken");
  });

  it("holds the reading and the word in one element with a line break between", () => {
    const { container } = render(<RungView {...propsFor(["closed"], true)} />);
    const meters = container.querySelectorAll(".tr-meter");
    expect(meters).toHaveLength(1);
    const kids = [...meters[0]!.childNodes].map((n) => n.nodeName);
    expect(kids).toEqual(["#text", "#text", "BR", "#text"]);
    // The word alone is not the own text of any element, so a host's banner title stays unique.
    expect(screen.queryByText("Word lit")).toBeNull();
  });
});

describe("TR-D7: host content and the trailing item", () => {
  it("renders any node inside the pick span unchanged", () => {
    const base = propsFor(["closed"], true);
    const steps = stepsFor(["closed"], {
      pick: (
        <>
          Host text{" "}
          <span lang="xx" data-x="1">
            Host line
          </span>
        </>
      ),
    });
    const { container } = render(<RungView {...base} steps={steps} />);
    const pick = container.querySelector("li > span:nth-child(2)")!;
    expect(pick.attributes.length).toBe(0);
    expect(pick.innerHTML).toBe('Host text <span lang="xx" data-x="1">Host line</span>');
  });

  it("renders the trailing node as one extra list item that is not a step", () => {
    const base = propsFor(["closed", "fault"], false);
    const view: ReactElement = <RungView {...base} trailing={<span>Note text</span>} />;
    const { container } = render(view);
    const items = container.querySelectorAll("ol > li");
    expect(items).toHaveLength(3);
    const last = items[2]!;
    expect(last.classList.contains("tr-note")).toBe(true);
    expect(last.hasAttribute("data-state")).toBe(false);
    expect(last.hasAttribute("data-n")).toBe(false);
    expect(container.querySelectorAll("li.tr-step")).toHaveLength(2);
  });

  it("leaves out the pick span when a step has no pick", () => {
    const steps = stepsFor(["open"], { pick: undefined });
    const { container } = render(
      <RungView {...propsFor(["open"], false)} steps={steps} frame={staticFrame({ states: ["open"], lit: false }, false)} />,
    );
    const li = container.querySelector("li")!;
    expect([...li.children].map((c) => c.tagName)).toEqual(["SPAN", "SPAN", "svg"]);
  });
});
