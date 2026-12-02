// Uses fictional fixtures only. Not real NEC content.
// MU-D3, as changed by the founder change of Nov 30, 2026 (job A2a): one Audio switch replaces
// the Sound and Voice switches. It is On at every load, kept in memory only, first in the Tab
// order, and it mutes both the cues and the voice. Item 3, approved by the founder.
import { AudioProvider, createSoundEngine, useAudio, type SoundCue, type SoundEngine } from "@sentinel/ghost-voltage";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The pill reads SWITCHER_URL from config; let each test set it.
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
import { Shell } from "./Shell";

function fakeEngine() {
  const calls: string[] = [];
  const engine: SoundEngine = {
    unlock: () => void calls.push("unlock"),
    play: (cue: SoundCue) => void calls.push(cue),
  };
  return { engine, calls };
}

const wrapWith = (engine: SoundEngine) => (children: React.ReactNode) => (
  <AudioProvider engine={engine} speech={null}>
    {children}
  </AudioProvider>
);

const sw = () => screen.getByRole("switch", { name: FIXED.audioLabel });

beforeEach(() => {
  cfg.url = null;
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("MU-D3: the switch", () => {
  it("is On on a fresh mount, with the role switch, the name Audio, and a visible On", () => {
    const { engine } = fakeEngine();
    renderApp({ wrap: wrapWith(engine) });
    expect(sw()).toBeChecked();
    expect(sw()).toHaveAttribute("type", "checkbox");
    expect(FIXED.audioLabel).toBe("Audio");
    expect(screen.getByText(FIXED.soundOn)).toBeInTheDocument();
    expect(screen.getByText(FIXED.soundOn)).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByText(FIXED.soundOff)).toBeNull();
  });

  it("leaves no switch named Sound or Voice", () => {
    const { engine } = fakeEngine();
    renderApp({ wrap: wrapWith(engine) });
    expect(screen.queryByRole("switch", { name: FIXED.soundLabel })).toBeNull();
    expect(screen.queryByRole("switch", { name: FIXED.voiceLabel })).toBeNull();
    expect(screen.getAllByRole("switch")).toHaveLength(1);
  });

  it("turns Off and On with clicks, and the engine unlocks on the first tap and on turning On", async () => {
    const { engine, calls } = fakeEngine();
    const { user } = renderApp({ wrap: wrapWith(engine) });
    await user.click(sw());
    expect(sw()).not.toBeChecked();
    expect(screen.getByText(FIXED.soundOff)).toHaveAttribute("aria-hidden", "true");
    await user.click(sw());
    expect(sw()).toBeChecked();
    expect(screen.getByText(FIXED.soundOn)).toHaveAttribute("aria-hidden", "true");
    expect(calls).toEqual(["unlock", "unlock"]);
  });

  it("is the first Tab stop and toggles with Space", async () => {
    const { engine } = fakeEngine();
    const { user } = renderApp({ wrap: wrapWith(engine) });
    await user.tab();
    expect(sw()).toHaveFocus();
    await user.keyboard(" ");
    expect(sw()).not.toBeChecked();
    await user.keyboard(" ");
    expect(sw()).toBeChecked();
  });

  it("comes right after the h1, before the pill's link in the DOM and the Tab order, and the pill is last", async () => {
    cfg.url = "https://example.test/dead-circuit-check";
    const { engine } = fakeEngine();
    const { user } = renderApp({ wrap: wrapWith(engine) });
    const header = screen.getByRole("banner");
    const h1 = within(header).getByRole("heading", { level: 1 });
    const link = within(header).getByRole("link", { name: FIXED.switcherLinkText });
    const label = sw().closest("label")!;
    expect(h1.nextElementSibling).toBe(label);
    expect(label.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(header.lastElementChild).toHaveClass("gv-apps");
    expect(header.lastElementChild?.contains(link)).toBe(true);
    await user.tab();
    expect(sw()).toHaveFocus();
    await user.tab();
    // The theme button sits between the switch and the pill (added Dec 2026).
    expect(document.querySelector("[data-theme-cycler]")).toHaveFocus();
    await user.tab();
    expect(link).toHaveFocus();
  });

  it("is the first Tab stop and has no link to the other app when there is no address", async () => {
    const { engine } = fakeEngine();
    const { user } = renderApp({ wrap: wrapWith(engine) });
    expect(screen.queryByRole("link", { name: FIXED.switcherLinkText })).toBeNull();
    // Commit 6: the pill still holds this app's name and the link to Creaky Ladder Check, and no other entry.
    const entries = [...screen.getByRole("banner").querySelectorAll(".gv-apps > .gv-app")];
    expect(entries.map((e) => e.textContent)).toEqual([FIXED.appTitle, FIXED.creakyLinkText]);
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
    for (const r of roles) {
      expect(within(sw().closest("label")!).queryAllByRole(r)).toHaveLength(0);
    }
  });
});

describe("MU-D3: the Audio state", () => {
  it("stays Off across the picker, a drill, a result, a second drill, and Guided, and is On on a fresh mount", async () => {
    const { engine } = fakeEngine();
    const first = renderApp({ drills: [articleWithPartsDrill, articleNoPartsDrill, guidedKeywordSectionWhyDrill], wrap: wrapWith(engine) });
    const { user } = first;
    await user.click(sw());
    expect(sw()).not.toBeChecked();
    await openTimed(user);
    expect(sw()).not.toBeChecked();
    await walkArticle(user);
    await user.click(checkButton());
    expect(sw()).not.toBeChecked();
    await user.click(screen.getByRole("button", { name: FIXED.backButton }));
    expect(sw()).not.toBeChecked();
    await openTimed(user, articleNoPartsDrill);
    expect(sw()).not.toBeChecked();
    await user.click(screen.getByRole("button", { name: FIXED.backButton }));
    await openGuidedToc(user, guidedKeywordSectionWhyDrill.def.label);
    expect(sw()).not.toBeChecked();
    first.unmount();
    const { engine: other } = fakeEngine();
    renderApp({ wrap: wrapWith(other) });
    expect(sw()).toBeChecked();
  });

  it("writes and reads nothing about sound, audio, or voice in localStorage, sessionStorage, or cookies", async () => {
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
    expect(calls.filter((c) => /sound|audio|voice/i.test(c))).toEqual([]);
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

  it("logs nothing but one unlock at load and on Timed picks, with Audio On", async () => {
    const { engine, calls } = fakeEngine();
    const { user } = renderApp({ wrap: wrapWith(engine) });
    expect(calls).toEqual([]);
    await openTimed(user);
    await pick(user, "Keyword", "Fictional gizmo wiring");
    await pick(user, "Chapter", "Ch 4 Use: equipment");
    expect(calls).toEqual(["unlock"]);
  });

  it("plays nothing through useAudio().play while Off", () => {
    const { engine, calls } = fakeEngine();
    function Probe() {
      const audio = useAudio();
      return (
        <button
          onClick={() => {
            audio.setOn(false);
            audio.play("tone");
          }}
        >
          probe
        </button>
      );
    }
    render(
      <AudioProvider engine={engine} speech={null}>
        <Probe />
      </AudioProvider>,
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

  it("creates no audio object before the first tap, and exactly one after", async () => {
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
