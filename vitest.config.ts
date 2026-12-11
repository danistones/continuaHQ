import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    env: { CONVEX_CLOUD_URL: "https://continua-test.convex.cloud" },
    include: ["convex/**/*.test.ts", "apps/web/lib/**/*.test.ts"],
  },
});
