// @vitest-environment node
import { describe, expect, it } from "vitest";
import { resolve } from "node:path";
import { APP_ROOT } from "../support/files";
import { ICON_FILES, imageFiles, imageProblems } from "../support/pageIcon";

// Guard MU-G4 (G-D). Validates: Requirements 1.9, 7.5
// The image files of the repository (svg, png, jpg, jpeg, gif, webp, avif, ico, bmp, outside
// node_modules, dist, and .git) are exactly the two public/icon.svg files.
// Planted cases: the list of paths with packages/book-map/src/x.png added, and with a second .svg in public.

const REPO = resolve(APP_ROOT, "..");

describe("MU-G4: the only image files are the two page icons", () => {
  it("holds in the repository", () => {
    const problems = imageProblems(imageFiles(REPO));
    expect(problems, problems.join("; ")).toEqual([]);
  });

  it("names an image added to the Book Map package (planted case)", () => {
    const problems = imageProblems([...ICON_FILES, "packages/book-map/src/x.png"].sort());
    expect(problems).toEqual(["packages/book-map/src/x.png: an image file that is not a page icon"]);
  });

  it("names a second image in public (planted case)", () => {
    const problems = imageProblems([...ICON_FILES, "midnight-code-hunt/public/other.svg"].sort());
    expect(problems).toEqual(["midnight-code-hunt/public/other.svg: an image file that is not a page icon"]);
  });
});
