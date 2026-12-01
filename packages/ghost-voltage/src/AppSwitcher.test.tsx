// Fictional strings and names only.
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppSwitcher } from "./AppSwitcher";

describe("GV-5: the two-app pill", () => {
  it("names the current app and links to the other", () => {
    const { container } = render(
      <AppSwitcher
        className="host"
        apps={[
          { name: "First App", href: null, current: true },
          { name: "Second App", href: "https://second.example/", current: false },
        ]}
      />,
    );
    expect(container.firstElementChild).toHaveClass("host");
    const first = screen.getByText("First App");
    expect(first.tagName).toBe("SPAN");
    expect(first).toHaveAttribute("aria-current", "page");
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "https://second.example/");
    expect(links[0]).toHaveTextContent("Second App");
  });

  it("draws nothing when the other app has no address", () => {
    const { container } = render(
      <AppSwitcher
        apps={[
          { name: "First App", href: null, current: true },
          { name: "Second App", href: null, current: false },
        ]}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
