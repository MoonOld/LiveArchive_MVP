import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  timeout: 90000,
  expect: { timeout: 6000 },
  use: {
    baseURL: process.env.TEST_URL || "http://127.0.0.1:8261",
    channel: process.env.CHROME_CHANNEL || undefined,
    viewport: { width: 1360, height: 1080 },
    screenshot: "only-on-failure",
  },
});
