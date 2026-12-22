import { defineConfig } from "vitest/config";
import { playwright } from "@vitest/browser-playwright";

export default defineConfig({
  test: {
    // Upstream snapshot specs target jsPDF 4's plugin and binary output API.
    include: ["test/renderer.spec.ts", "test/parsing/*.spec.ts"],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: "chromium" }],
    },
  },
});
