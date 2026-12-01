import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@sentinel/skeleton-core": fileURLToPath(
        new URL("../packages/skeleton-core/src/index.ts", import.meta.url),
      ),
      "@sentinel/trail-rung": fileURLToPath(
        new URL("../packages/trail-rung/src/index.ts", import.meta.url),
      ),
      "@sentinel/book-map": fileURLToPath(
        new URL("../packages/book-map/src/index.ts", import.meta.url),
      ),
      "@sentinel/ghost-voltage": fileURLToPath(
        new URL("../packages/ghost-voltage/src/index.ts", import.meta.url),
      ),
    },
    dedupe: ["react", "react-dom"],
  },
  build: {
    modulePreload: { polyfill: false },
  },
  test: {
    // Measured Nov 26, 2026 on the Chromebook: files in parallel failed twice (1201 of 1202, one a 5000 ms timeout); one at a time passed all 1202 in 154 s, none over 5000 ms.
    fileParallelism: false,
    environment: "jsdom",
    setupFiles: ["test/support/setup.ts"],
    include: [
      "src/**/*.test.{ts,tsx}",
      "test/**/*.test.{ts,tsx}",
      "scripts/**/*.test.ts",
    ],
  },
});
