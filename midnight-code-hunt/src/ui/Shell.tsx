import { useCallback, useMemo, useState, type ReactNode } from "react";
import { SWITCHER_URL } from "../config";
import { FIXED } from "../copy/strings";
import { Footer } from "./Footer";
import { AnnouncerContext, type Announce } from "./providers";
import { LightsContext, type Lights } from "./lights";
import { NightField } from "./NightField";
import { SoundSwitch } from "./SoundSwitch";
import { SwitcherLink } from "./SwitcherLink";
import { GAP_CLASS } from "./layout";
import { VoiceSwitch } from "./VoiceSwitch";

export interface ShellProps {
  /** Text of the single <h1> for this screen. */
  title: string;
  /** True on the first screen: a larger title. */
  hero?: boolean;
  children: ReactNode;
}

/**
 * Page frame for every screen: one <h1>, switcher link,
 * <main> landmark, footer, and the single polite live region. The live
 * region is rendered on first mount, so it exists before any announcement.
 */
export function Shell({ title, hero = false, children }: ShellProps) {
  const [message, setMessage] = useState("");
  const announce = useCallback<Announce>((next) => setMessage(next), []);
  const [lightsOn, setLightsOn] = useState(false);
  const lights = useMemo<Lights>(() => ({ set: setLightsOn }), []);

  return (
    <AnnouncerContext.Provider value={announce}>
      <LightsContext.Provider value={lights}>
        <div
          className="mch-app relative isolate flex min-h-screen flex-col overflow-hidden"
          data-hero={hero}
          data-energized={lightsOn}
        >
          <NightField />
          <header className={`mch-header mx-auto w-full max-w-3xl px-4 pt-4 ${GAP_CLASS}`}>
            <p className="mch-brand font-label">{FIXED.appTitle}</p>
            <h1 className="mch-title font-label text-2xl font-bold text-ink md:text-3xl">{title}</h1>
            <SwitcherLink href={SWITCHER_URL} />
            <SoundSwitch />
            <VoiceSwitch />
          </header>
          <main className={`mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-4 ${GAP_CLASS}`}>
            {children}
          </main>
          <Footer />
          <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
            {message}
          </div>
        </div>
      </LightsContext.Provider>
    </AnnouncerContext.Provider>
  );
}

export default Shell;
