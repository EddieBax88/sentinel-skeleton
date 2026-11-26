import { useCallback, useState, type ReactNode } from "react";
import { SWITCHER_URL } from "../config";
import { Footer } from "./Footer";
import { PROSE } from "../copy/strings";
import { GAP_CLASS } from "./layout";
import { AnnouncerContext, type Announce } from "./providers";
import { SwitcherLink } from "./SwitcherLink";
import { ThemeChanger } from "./ThemeChanger";

export interface ShellProps {
  /** Text of the single <h1> for this screen. */
  title: string;
  /** Mode control, rendered under the header. */
  modeArea?: ReactNode;
  children: ReactNode;
}

/**
 * Page frame: one <h1>, mode area, theme changer then
 * switcher link (focus order), <main>, footer, and the single polite live
 * region, rendered on first mount so it exists before any announcement.
 */
export function Shell({ title, modeArea, children }: ShellProps) {
  const [message, setMessage] = useState("");
  const announce = useCallback<Announce>((next) => setMessage(next), []);

  return (
    <AnnouncerContext.Provider value={announce}>
      <div className="relative isolate flex min-h-screen flex-col">
        <header
          className={`mx-auto flex w-full max-w-6xl flex-col px-4 pt-4 md:flex-row md:items-center md:justify-between ${GAP_CLASS}`}
        >
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-ink md:text-3xl">{title}</h1>
            <p className="text-ink">{PROSE.appLead}</p>
          </div>
          <div className={`flex flex-wrap items-center ${GAP_CLASS}`}>
            <ThemeChanger />
            <SwitcherLink href={SWITCHER_URL} />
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
    </AnnouncerContext.Provider>
  );
}

export default Shell;
