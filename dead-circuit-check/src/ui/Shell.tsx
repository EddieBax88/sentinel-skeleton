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
  /** Extra controls at the end of the title row, after the lead (the judge demo button). */
  toolsArea?: ReactNode;
  children: ReactNode;
}

/**
 * Page frame: the blueprint page, one slim top bar (Audio switch, theme button, two-app pill), the
 * one <h1> and its lead under the bar, the mode area, <main>, footer, and the single polite live
 * region, rendered on first mount so it exists before any announcement.
 */
export function Shell({ title, modeArea, toolsArea, children }: ShellProps) {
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
          <header className="mx-auto w-full max-w-6xl px-4 pt-3">
            <div className={`dcc-bar flex flex-wrap items-center ${GAP_CLASS}`}>
              <p className="dcc-brand font-label">{FIXED.appTitle}</p>
              <div className={`dcc-bar-tools ml-auto flex flex-wrap items-center ${GAP_CLASS}`}>
                <AudioSwitch
                  label={FIXED.audioLabel}
                  onWord={FIXED.audioOn}
                  offWord={FIXED.audioOff}
                  className={`${TARGET_CLASS} font-label uppercase tracking-wide`}
                />
                <ThemeChanger />
                <AppSwitcher
                  apps={[
                    { name: FIXED.switcherLinkText, href: SWITCHER_URL, current: false, title: FIXED.switcherLinkTip },
                    { name: FIXED.appTitle, href: null, current: true, title: FIXED.switcherCurrentTip },
                    { name: FIXED.creakyLinkText, href: FIXED.creakyLinkUrl, current: false, title: FIXED.creakyLinkTip },
                  ]}
                />
              </div>
            </div>
            <div className={`dcc-intro flex flex-wrap items-center justify-between pt-2 ${GAP_CLASS}`}>
              <div className="flex flex-col gap-1">
                <h1 className="dcc-title text-ink">{title}</h1>
                <p className="text-ink">{PROSE.appLead}</p>
              </div>
              {toolsArea}
            </div>
          </header>
          {modeArea ? (
            <div className={`dcc-modes mx-auto flex w-full max-w-6xl flex-row flex-wrap items-start gap-x-6 px-4 pt-2 ${GAP_CLASS}`}>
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
