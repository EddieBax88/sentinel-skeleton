import { describe, expect, it } from "vitest";
import * as gv from "@sentinel/ghost-voltage";

// The alias for @sentinel/ghost-voltage resolves to the shared package and gives the pieces the app uses.

describe("the @sentinel/ghost-voltage alias", () => {
  it("exports the guide, the Audio parts, the pill and the sound helpers", () => {
    for (const name of ["GhostGuide", "GhostSays", "AudioProvider", "useAudio", "AudioSwitch", "AppSwitcher", "createSoundEngine", "speakable"] as const) {
      expect(typeof gv[name], name).toBe("function");
    }
    expect(gv.VOICE_RATE).toBe(1.08);
  });
});
