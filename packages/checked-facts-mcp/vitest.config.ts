import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@sentinel/skeleton-core": fileURLToPath(
        new URL("../skeleton-core/src/index.ts", import.meta.url),
      ),
    },
  },
  test: {
    // Measured Nov 24, 2026: files in parallel failed in 154.71 s (server starts missed 10 s); one at a time passed 244 tests in 276.46 s.
    fileParallelism: false,
    environment: "node",
    include: ["src/**/*.test.ts", "test/**/*.test.ts"],
    testTimeout: 30000,
    maxWorkers: 4,
  },
});
