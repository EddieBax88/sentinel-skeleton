import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FOOTER_DISCLAIMER } from "../copy/strings";
import { Footer } from "./Footer";

const REQUIRED =
  "Sentinel Learning is an independent study aid, not affiliated with the NFPA or any licensing board. NEC\u00AE is a registered trademark of the NFPA.";

describe("footer disclaimer", () => {
  it("constant equals the required string character for character", () => {
    expect(FOOTER_DISCLAIMER).toBe(REQUIRED);
    expect(FOOTER_DISCLAIMER.includes("\u00AE")).toBe(true);
  });

  it("Footer renders exactly the required text", () => {
    render(<Footer />);
    expect(screen.getByRole("contentinfo").textContent).toBe(REQUIRED);
  });
});
