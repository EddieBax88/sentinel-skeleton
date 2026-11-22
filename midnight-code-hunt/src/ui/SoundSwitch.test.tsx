// Uses fictional fixtures only. Not real NEC content.
// Requirement 4 criteria 10 to 21, Requirement 6 criteria 7 and 8 (trail-rung spec).
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The Switcher_Link reads SWITCHER_URL from config; let each test set it.
const cfg = vi.hoisted(() => ({ url: null as string | null }));
vi.mock("../config", () => ({
  get SWITCHER_URL() {
    return cfg.url;
  },
  BUILD_MODE: "test",
}));

import { articleNoPartsDrill, articleWithPartsDrill } from "../../test/fixtures/fixtureDrills";
import { guidedKeywordSectionWhyDrill } from "../../test/fixtures/guidedDrills";
import {
  checkButton,
  openGuidedToc,
  openTimed,
  pick,
  renderApp,
  walkArticle,
} from "../../test/support/appHarness";
import { FIXED } from "../copy/strings";
import { createSoundEngine, type SoundCue, type SoundEngine } from "../logic/soundCues";
import { Shell } from "./Shell";
import { SoundProvider, useSound } from "./SoundProvider";

function fakeEngine() {
  const calls: string[] = [];
  const engine: SoundEngine = {
    unlock: () => void calls.push("unlock"),
    play: (cue: SoundCue) => void calls.push(cue),
  };
  return { engine, calls };
}

const wrapWith = (engine: SoundEngine) => (children: React.ReactNode) => (
  <SoundProvider engine={engine}>{children}</SoundProvider>
);

const sw = () => screen.getByRole("switch", { name: "Sound" });

beforeEach(() => {
  cfg.url = null;
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("MU-D3: the switch", () => {
  it("is Off on a fresh mount, with the role switch, the name Sound, and a visible Off", () => {
    const { engine } = fakeEngine();
    renderApp({ wrap: wrapWith(engine) });
    expect(sw()).not.toBeChecked();
    expect(sw()).toHaveAttribute("type", "checkbox");
    expect(screen.getByText(FIXED.soundOff)).toBeInTheDocument();
    expect(screen.getByText(FIXED.soundOff)).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByText(FIXED.soundOn)).toBeNull();
  });

  it("toggles with a click and shows On, and the value word stays hidden from assistive technology", async () => {
    const { engine, calls } = fakeEngine();
    const { user } = renderApp({ wrap: wrapWith(engine) });
    await user.click(sw());
    expect(sw()).toBeChecked();
    expect(screen.getByText(FIXED.soundOn)).toHaveAttribute("aria-hidden", "true");
    expect(calls).toEqual(["unlock"]);
    expect(screen.getByRole("switch", { name: "Sound" })).toBeInTheDocument();
  });

  it("is reached with Tab and toggles with Space", async () => {
    const { engine } = fakeEngine();
    const { user } = renderApp({ wrap: wrapWith(engine) });
    await user.tab();
    expect(sw()).toHaveFocus();
    await user.keyboard(" ");
    expect(sw()).toBeChecked();
    await user.keyboard(" ");
    expect(sw()).not.toBeChecked();
  });

  it("is the last item of the header, after the Switcher link, in the DOM and in the Tab order", async () => {
    cfg.url = "https://example.test/dead-circuit-check";
    const { engine } = fakeEngine();
    const { user } = renderApp({ wrap: wrapWith(engine) });
    const header = screen.getByRole("banner");
    const link = within(header).getByRole("link", { name: FIXED.switcherLinkText });
    expect(header.contains(sw())).toBe(true);
    expect(link.compareDocumentPosition(sw()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const inner = sw().closest("label")!;
    expect(header.lastElementChild).toBe(inner);
    await user.tab();
    expect(link).toHaveFocus();
    await user.tab();
    expect(sw()).toHaveFocus();
  });

  it("is the first Tab stop when there is no Switcher link", async () => {
    const { engine } = fakeEngine();
    const { user } = renderApp({ wrap: wrapWith(engine) });
    expect(screen.queryByRole("link", { name: FIXED.switcherLinkText })).toBeNull();
    await user.tab();
    expect(sw()).toHaveFocus();
  });

  it("has a 44 by 44 target", () => {
    renderApp();
    const classes = sw().closest("label")!.className.split(/\s+/);
    expect(classes).toContain("min-h-[44px]");
    expect(classes).toContain("min-w-[44px]");
  });

  it("adds no button, checkbox, list, listitem, or heading role to a screen", async () => {
    const { engine } = fakeEngine();
    const { user } = renderApp({ wrap: wrapWith(engine) });
    expect(sw().getAttribute("role")).toBe("switch");
    const roles = ["button", "checkbox", "list", "listitem", "heading"] as const;
    expect(screen.getAllByRole("checkbox")).not.toContain(sw());
    const counts = () => roles.map((r) => screen.queryAllByRole(r).length);
    const before = counts();
    await user.click(sw());
    expect(counts()).toEqual(before);
    for (const r of ["button", "checkbox", "list", "listitem", "heading"] as const) {
      expect(within(sw().closest("label")!).queryAllByRole(r)).toHaveLength(0);
    }
  });
});

describe("MU-D3: the Sound state", () => {
  it("stays On across the picker, a drill, a result, a second drill, and Guided, and is Off on a fresh mount", async () => {
    const { engine } = fakeEngine();
    const first = renderApp({ drills: [articleWithPartsDrill, articleNoPartsDrill, guidedKeywordSectionWhyDrill], wrap: wrapWith(engine) });
    const { user } = first;
    await user.click(sw());
    expect(sw()).toBeChecked();
    await openTimed(user);
    expect(sw()).toBeChecked();
    await walkArticle(user);
    await user.click(checkButton());
    expect(sw()).toBeChecked();
    await user.click(screen.getByRole("button", { name: FIXED.backButton }));
    expect(sw()).toBeChecked();
    await openTimed(user, articleNoPartsDrill);
    expect(sw()).toBeChecked();
    await user.click(screen.getByRole("button", { name: FIXED.backButton }));
    await openGuidedToc(user, guidedKeywordSectionWhyDrill.def.label);
    expect(sw()).toBeChecked();
    first.unmount();
    const { engine: other } = fakeEngine();
    renderApp({ wrap: wrapWith(other) });
    expect(sw()).not.toBeChecked();
  });

  it("writes and reads nothing about Sound in localStorage, sessionStorage, or cookies", async () => {
    const calls: string[] = [];
    for (const name of ["getItem", "setItem", "removeItem", "clear", "key"] as const) {
      const original = Storage.prototype[name] as (...a: unknown[]) => unknown;
      vi.spyOn(Storage.prototype, name).mockImplementation(function (this: Storage, ...args: unknown[]) {
        calls.push(`${this === window.sessionStorage ? "session" : "local"}.${name}:${String(args[0] ?? "")}`);
        return original.apply(this, args);
      } as never);
    }
    const cookieSpy = vi.spyOn(document, "cookie", "set");
    const { engine } = fakeEngine();
    const { user } = renderApp({ wrap: wrapWith(engine) });
    calls.length = 0;
    await user.click(sw());
    await openTimed(user);
    await user.click(sw());
    expect(calls.filter((c) => /sound/i.test(c))).toEqual([]);
    expect(cookieSpy).not.toHaveBeenCalled();
  });

  it("holds no provider: Off, and a click throws nothing and changes nothing", async () => {
    const user = userEvent.setup();
    render(
      <Shell title="Placeholder">
        <p>body</p>
      </Shell>,
    );
    expect(sw()).not.toBeChecked();
    await user.click(sw());
    expect(sw()).not.toBeChecked();
  });

  it("plays no cue at load or on a Timed pick, even with Sound On", async () => {
    const { engine, calls } = fakeEngine();
    const { user } = renderApp({ wrap: wrapWith(engine) });
    await user.click(sw());
    await openTimed(user);
    await pick(user, "Keyword", "Fictional gizmo wiring");
    await pick(user, "Chapter", "Ch 4 Use: equipment");
    expect(calls).toEqual(["unlock"]);
  });

  it("returns before touching the engine while Off", () => {
    const { engine, calls } = fakeEngine();
    function Probe() {
      const s = useSound();
      return <button onClick={() => s.play("tone")}>probe</button>;
    }
    render(
      <SoundProvider engine={engine}>
        <Probe />
      </SoundProvider>,
    );
    act(() => screen.getByRole("button", { name: "probe" }).click());
    expect(calls).toEqual([]);
  });
});

describe("MU-D3: a missing or throwing audio object", () => {
  it("makes an engine with no AudioContext silent", () => {
    const engine = createSoundEngine({});
    expect(() => {
      engine.unlock();
      engine.play("relay");
      engine.play("tone");
      engine.play("drop");
    }).not.toThrow();
  });

  it("makes an engine whose AudioContext throws silent", () => {
    const Throwing = class {
      constructor() {
        throw new Error("blocked");
      }
    } as unknown as new () => AudioContext;
    const engine = createSoundEngine({ AudioContext: Throwing });
    expect(() => {
      engine.unlock();
      engine.play("relay");
    }).not.toThrow();
  });

  it("creates no audio object until Sound is turned On, and then creates one", async () => {
    const created: unknown[] = [];
    const Spy = class {
      state = "running";
      currentTime = 0;
      sampleRate = 8000;
      destination = {};
      constructor() {
        created.push(this);
      }
      createGain() {
        return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} }, connect() {} };
      }
      createOscillator() {
        return { type: "", frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} };
      }
      createBiquadFilter() {
        return { type: "", frequency: { value: 0 }, connect() {} };
      }
      createBuffer(_c: number, n: number) {
        return { getChannelData: () => new Float32Array(n) };
      }
      createBufferSource() {
        return { buffer: null, connect() {}, start() {} };
      }
      resume() {
        return Promise.resolve();
      }
    } as unknown as new () => AudioContext;
    const engine = createSoundEngine({ AudioContext: Spy });
    const { user } = renderApp({ wrap: wrapWith(engine) });
    await openTimed(user);
    expect(created).toHaveLength(0);
    await user.click(sw());
    expect(created).toHaveLength(1);
    expect(() => {
      engine.play("relay");
      engine.play("tone");
      engine.play("drop");
    }).not.toThrow();
    expect(created).toHaveLength(1);
  });
});
