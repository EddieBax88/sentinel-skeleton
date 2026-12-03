import "./ghost-voltage.css";

export interface SwitcherApp {
  readonly name: string;
  /** The address of the app, or null when it has none yet. */
  readonly href: string | null;
  readonly current: boolean;
  /** A short tooltip that says what the app is for. */
  readonly title?: string;
}

export interface AppSwitcherProps {
  apps: readonly SwitcherApp[];
  className?: string;
}

/** A pill that names the current app and links to the other. Nothing is drawn when no link exists. */
export function AppSwitcher({ apps, className = "" }: AppSwitcherProps) {
  if (!apps.some((app) => !app.current && app.href !== null)) return null;
  return (
    <div className={`gv-apps ${className}`.trim()}>
      {apps.map((app) => {
        if (app.current) {
          return (
            <span key={app.name} className="gv-app" aria-current="page" title={app.title}>
              {app.name}
            </span>
          );
        }
        if (app.href !== null) {
          return (
            <a key={app.name} className="gv-app" href={app.href} title={app.title}>
              {app.name}
            </a>
          );
        }
        return null;
      })}
    </div>
  );
}

export default AppSwitcher;
