import { useState } from "react";
import type { TickSource } from "@sentinel/trail-rung";
import { DRILLS } from "./logic/pack";
import { DrillScreen } from "./ui/DrillScreen";
import { ThemeProvider } from "./ui/AppTheme";
import { FirstScreen } from "./ui/FirstScreen";
import { TopBar } from "./ui/TopBar";

export interface AppProps {
  /** A test passes its own ticker. The browser uses the system one. */
  readonly ticker?: TickSource;
}

export default function App({ ticker }: AppProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const drill = DRILLS.find((d) => d.def.id === openId);
  return (
    <ThemeProvider>
      <div className="clc-app">
        <div className="clc-night" aria-hidden="true">
          <div className="clc-grid" />
        </div>
        <TopBar />
        {drill === undefined ? (
          <FirstScreen onOpen={setOpenId} {...(ticker !== undefined ? { ticker } : {})} />
        ) : (
          <DrillScreen
            key={drill.def.id}
            drill={drill}
            onBack={() => setOpenId(null)}
            {...(ticker !== undefined ? { ticker } : {})}
          />
        )}
      </div>
    </ThemeProvider>
  );
}
