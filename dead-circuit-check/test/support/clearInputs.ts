import { fireEvent, screen } from "@testing-library/react";

/** Empties every number input and select, so a test starts from the no-result state. */
export function clearInputs(): void {
  for (const el of screen.queryAllByRole("spinbutton")) fireEvent.change(el, { target: { value: "" } });
  for (const el of screen.queryAllByRole("combobox")) fireEvent.change(el, { target: { value: "" } });
}
