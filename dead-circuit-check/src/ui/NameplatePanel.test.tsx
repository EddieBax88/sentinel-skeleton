// Uses the fictional motor fixture only. No NEC values.
// Validates: Requirements 11.8, 11.9, 11.17, 11.18, 21.3
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fictionalMotor } from "../../test/fixtures/fictionalMotor";
import { MotorNotes } from "./MotorNotes";
import { NameplatePanel } from "./NameplatePanel";

const standing = fictionalMotor.standingNote ?? null;
const breaker = fictionalMotor.breakerExplanation ?? null;

// The motor view shows the notes always and the panel only when a nameplate is typed.
function MotorExtras({ nameplate }: { nameplate: number | null }) {
  return (
    <>
      <MotorNotes standingNote={standing} breakerExplanation={breaker} />
      {nameplate !== null ? <NameplatePanel tableCurrent={10} nameplate={nameplate} /> : null}
    </>
  );
}

describe("MotorNotes", () => {
  it("shows the standing note and breaker explanation with their citations", () => {
    render(<MotorNotes standingNote={standing} breakerExplanation={breaker} />);
    expect(screen.getByTestId("standing-note").textContent).toContain(standing!.text);
    expect(screen.getByTestId("standing-note").textContent).toContain(standing!.citations[0]);
    expect(screen.getByTestId("breaker-explanation").textContent).toContain(breaker!.text);
  });

  it("frames both notes in one callout under the heading Motor circuit notes", () => {
    const { container } = render(<MotorNotes standingNote={standing} breakerExplanation={breaker} />);
    const callout = screen.getByTestId("motor-notes");
    expect(screen.getByRole("heading", { name: "Motor circuit notes" })).toBeTruthy();
    expect(callout.getAttribute("aria-labelledby")).toBe("motor-notes-heading");
    expect(callout.contains(screen.getByTestId("standing-note"))).toBe(true);
    expect(callout.contains(screen.getByTestId("breaker-explanation"))).toBe(true);
    for (const c of breaker!.citations) expect(screen.getByTestId("breaker-explanation").textContent).toContain(c);
    // Not collapsible: no disclosure element and nothing hidden.
    expect(container.querySelector("details, summary, [hidden], [aria-expanded]")).toBeNull();
  });

  it("renders nothing when both notes are absent", () => {
    const { container } = render(<MotorNotes standingNote={null} breakerExplanation={null} />);
    expect(container.firstChild).toBeNull();
  });

  it("shows the notes with no nameplate and with a nameplate", () => {
    const { unmount } = render(<MotorExtras nameplate={null} />);
    expect(screen.getByTestId("motor-notes")).toBeTruthy();
    expect(screen.queryByTestId("nameplate-panel")).toBeNull();
    unmount();
    render(<MotorExtras nameplate={12} />);
    expect(screen.getByTestId("motor-notes")).toBeTruthy();
  });
});

describe("NameplatePanel", () => {
  it("shows table current and nameplate current side by side", () => {
    render(<MotorExtras nameplate={12} />);
    expect(screen.getByTestId("nameplate-panel")).toBeTruthy();
    expect(screen.getByTestId("table-current").textContent).toContain("10 A");
    expect(screen.getByTestId("nameplate-current").textContent).toContain("12 A");
  });

  it("is absent until a nameplate is typed", () => {
    render(<MotorExtras nameplate={null} />);
    expect(screen.queryByTestId("nameplate-panel")).toBeNull();
  });

  it("has no warning text, red class, or status role", () => {
    const { container } = render(<NameplatePanel tableCurrent={10} nameplate={30} />);
    const html = container.innerHTML;
    expect(html).not.toMatch(/red/i);
    expect(html).not.toMatch(/warn|error|danger|alert/i);
    expect(container.querySelector('[role="status"], [role="alert"]')).toBeNull();
    expect(container.querySelector("[aria-live]")).toBeNull();
  });
});
