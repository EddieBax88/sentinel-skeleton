// Renders the whole app on the shipped Data_Sets, one Calculator at a time, for the layout guards.

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { App, shippedEntries } from "../../src/App";
import { ThemeProvider } from "../../src/ui/ThemeProvider";

/** Renders the app on the Live screen of the Calculator at `index` of the picker. Returns the container. */
export function renderLiveScreen(index: number): HTMLElement {
  cleanup();
  const { container } = render(
    <ThemeProvider>
      <App entries={shippedEntries()} buildMode="test" />
    </ThemeProvider>,
  );
  const picker = screen.getByRole("radiogroup", { name: "Calculator" });
  fireEvent.click(within(picker).getAllByRole("radio")[index] as HTMLElement);
  return container;
}

/** How many Calculators the shipped build offers (read at run time). */
export function shippedCount(): number {
  return shippedEntries().length;
}
