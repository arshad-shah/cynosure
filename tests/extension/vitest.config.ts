import { defineConfig } from "vitest/config";

// The MV3 fixture runs in Node and drives Chromium itself (extensions need a persistent context, which Vitest's
// browser mode does not give), so this is its own Vitest root, as tests/react18 is.
export default defineConfig({
  test: {
    include: ["extension.test.ts"],
    environment: "node",
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
