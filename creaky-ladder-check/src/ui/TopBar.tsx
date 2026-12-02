import { AppSwitcher, AudioSwitch } from "@sentinel/ghost-voltage";
import { useState } from "react";
import { FIXED, READER } from "../copy/strings";
import { ThemeButton } from "./AppTheme";

/**
 * The top bar of both screens. Left: the brand dot and the pack's name. Right: the Audio switch, the theme button, then a
 * pill of three entries drawn by the shared app switcher: two links and this pack, marked current. Each theme change is announced through one polite
 * live region. The one Audio switch comes before the theme button.
 */
export function TopBar() {
  const [message, setMessage] = useState("");
  return (
    <header className="clc-bar" aria-label={READER.topBar}>
      <p className="clc-brand font-label">{FIXED.pageTitle}</p>
      <div className="clc-bar-tools">
        <AudioSwitch label={FIXED.audioLabel} onWord={FIXED.audioOn} offWord={FIXED.audioOff} className="clc-audio" />
        <ThemeButton announce={setMessage} />
        <AppSwitcher
          apps={[
            { name: FIXED.switcherMidnightName, href: FIXED.switcherMidnightHref, current: false, title: FIXED.switcherMidnightTip },
            { name: FIXED.switcherDeadName, href: FIXED.switcherDeadHref, current: false, title: FIXED.switcherDeadTip },
            { name: FIXED.pageTitle, href: null, current: true, title: FIXED.switcherCurrentTip },
          ]}
        />
      </div>
      <p aria-live="polite" aria-atomic="true" className="sr-only">
        {message}
      </p>
    </header>
  );
}
