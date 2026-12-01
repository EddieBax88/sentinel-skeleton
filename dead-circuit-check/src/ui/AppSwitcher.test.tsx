import { AppSwitcher } from "@sentinel/ghost-voltage";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FIXED } from "../copy/strings";
import { parseSwitcherUrl } from "../logic/switcher";

// The two-app pill with parseSwitcherUrl (founder change of Nov 30, 2026, item 5). The cases are the
// ones the old switcher link test held, now seen through the pill.

function renderFor(raw: unknown) {
  return render(
    <AppSwitcher
      apps={[
        { name: FIXED.switcherLinkText, href: parseSwitcherUrl(raw), current: false },
        { name: FIXED.appTitle, href: null, current: true },
      ]}
    />,
  );
}

describe("AppSwitcher with parseSwitcherUrl", () => {
  it.each([
    ["https://example.test/mch"],
    ["http://example.test/mch"],
    ["/midnight-code-hunt/"],
  ])("renders the link for valid value %s and this app's name as current", (value) => {
    renderFor(value);
    const link = screen.getByRole("link", { name: FIXED.switcherLinkText });
    expect(link.getAttribute("href")).toBe(value);
    expect(link.textContent).toBe("Midnight Code Hunt");
    expect(screen.getByText(FIXED.appTitle).getAttribute("aria-current")).toBe("page");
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
  ])("renders nothing for %s", (_label, value) => {
    const { container } = renderFor(value);
    expect(screen.queryByRole("link")).toBeNull();
    expect(container.textContent).toBe("");
  });
});
