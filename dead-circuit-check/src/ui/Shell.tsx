import { AppSwitcher, AudioSwitch } from "@sentinel/ghost-voltage";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { SWITCHER_URL } from "../config";
import { Footer } from "./Footer";
import { FIXED, PROSE } from "../copy/strings";
import { GAP_CLASS, TARGET_CLASS } from "./layout";
import { LightsContext, type Lights } from "./lights";
import { AnnouncerContext, type Announce } from "./providers";
import { ThemeChanger } from "./ThemeChanger";

export interface ShellProps {
  /** Text of the single <h1> for this screen. */
  title: string;
  /** Mode control, rendered under the header. */
  modeArea?: ReactNode;
  children: ReactNode;
}

/**
 * Page frame: the blueprint page, one <h1>, the Audio switch, the theme changer, then the
 * two-app pill (focus order), the mode area, <main>, footer, and the single polite live
 * region, rendered on first mount so it exists before any announcement.
 */
export function Shell({ title, modeArea, children }: ShellProps) {
  const [message, setMessage] = useState("");
  const announce = useCallback<Announce>((next) => setMessage(next), []);
  const [lightsOn, setLightsOn] = useState(false);
  const lights = useMemo<Lights>(() => ({ set: setLightsOn }), []);

  return (
    <AnnouncerContext.Provider value={announce}>
      <LightsContext.Provider value={lights}>
        <div
          className="dcc-app relative isolate flex min-h-screen flex-col"
          data-lights={lightsOn ? "on" : "off"}
        >
          <div className="dcc-night" aria-hidden="true">
            <div className="dcc-grid" />
            <div className="dcc-beam" />
          </div>
          <header
            className={`mx-auto flex w-full max-w-6xl flex-col px-4 pt-4 md:flex-row md:items-center md:justify-between ${GAP_CLASS}`}
          >
            <div className="flex flex-col gap-1">
              <h1 className="dcc-title text-ink">{title}</h1>
              <p className="text-ink">{PROSE.appLead}</p>
            </div>
            <div className={`flex flex-wrap items-center ${GAP_CLASS}`}>
              <AudioSwitch
                label={FIXED.audioLabel}
                onWord={FIXED.audioOn}
                offWord={FIXED.audioOff}
                className={`${TARGET_CLASS} font-semibold text-ink`}
              />
              <ThemeChanger />
              <AppSwitcher
                apps={[
                  { name: FIXED.switcherLinkText, href: SWITCHER_URL, current: false },
                  { name: FIXED.appTitle, href: null, current: true },
                ]}
              />
            </div>
          </header>
          {modeArea ? (
            <div className={`mx-auto flex w-full max-w-6xl flex-col px-4 pt-2 ${GAP_CLASS}`}>
              {modeArea}
            </div>
          ) : null}
          <main className="flex w-full flex-1 flex-col">{children}</main>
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
