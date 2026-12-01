// Uses fictional fixtures only. Not real NEC content.
// Requirement 15 criteria 2 and 3, now through the two-app pill (founder change of Nov 30, 2026).
import { AppSwitcher } from "@sentinel/ghost-voltage";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FIXED } from "../copy/strings";
import { parseSwitcherUrl } from "../logic/switcher";

function renderFor(raw: unknown) {
  return render(
    <AppSwitcher
      apps={[
        { name: FIXED.appTitle, href: null, current: true },
        { name: FIXED.switcherLinkText, href: parseSwitcherUrl(raw), current: false },
      ]}
    />,
  );
}

describe("AppSwitcher with parseSwitcherUrl", () => {
  it.each([
    ["https://example.test/dcc"],
    ["http://example.test/dcc"],
    ["/dead-circuit-check/"],
  ])("renders a link for valid value %s and marks this app as the current page", (value) => {
    renderFor(value);
    const link = screen.getByRole("link", { name: FIXED.switcherLinkText });
    expect(link.getAttribute("href")).toBe(value);
    expect(link.textContent).toBe("Dead Circuit Check");
    expect(screen.getByText(FIXED.appTitle)).toHaveAttribute("aria-current", "page");
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("accepts a value of exactly 2048 characters", () => {
    const value = "https://" + "a".repeat(2048 - "https://".length);
    renderFor(value);
    expect(screen.getByRole("link").getAttribute("href")).toBe(value);
  });

  it.each([
    ["unset", undefined],
    ["empty", ""],
    ["whitespace only", "   "],
    ["leading whitespace", " https://example.test"],
    ["over-length", "https://" + "a".repeat(2049 - "https://".length)],
    ["wrong prefix ftp", "ftp://example.test"],
    ["wrong prefix javascript", "javascript:alert(1)"],
    ["wrong prefix bare host", "example.test/app"],
    ["wrong prefix relative", "app/"],
    ["non-string", 42],
  ])("renders no pill and no link for %s", (_label, value) => {
    const { container } = renderFor(value);
    expect(screen.queryByRole("link")).toBeNull();
    expect(container.textContent).toBe("");
    expect(container).toBeEmptyDOMElement();
  });
});
