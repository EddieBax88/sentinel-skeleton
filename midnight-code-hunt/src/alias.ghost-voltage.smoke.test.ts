// Uses fictional fixtures only. Checks that the alias reaches the shared package.
import { describe, expect, it } from "vitest";
import * as ghost from "@sentinel/ghost-voltage";

describe("the @sentinel/ghost-voltage alias", () => {
  it("reaches the shared package and its pieces", () => {
    for (const name of [
      "GhostGuide",
      "GhostSays",
      "AudioProvider",
      "useAudio",
      "AudioSwitch",
      "AppSwitcher",
      "createSoundEngine",
      "speakable",
    ] as const) {
      expect(typeof ghost[name]).toBe("function");
    }
    expect(ghost.VOICE_RATE).toBe(1.08);
  });
});
