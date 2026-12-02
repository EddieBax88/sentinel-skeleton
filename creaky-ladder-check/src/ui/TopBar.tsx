import { AudioSwitch } from "@sentinel/ghost-voltage";
import { useState } from "react";
import { FIXED, READER } from "../copy/strings";
import { ThemeButton } from "./AppTheme";

/**
 * The top bar of both screens. Left: the brand dot and the pack's name. Right: the Audio switch, the theme button, then a
 * pill of two plain links, neither marked current. Each theme change is announced through one polite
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
        <nav className="clc-apps" aria-label={READER.appLinks}>
          <a href={FIXED.switcherMidnightHref}>{FIXED.switcherMidnightName}</a>
          <a href={FIXED.switcherDeadHref}>{FIXED.switcherDeadName}</a>
        </nav>
      </div>
      <p aria-live="polite" aria-atomic="true" className="sr-only">
        {message}
      </p>
    </header>
  );
}
