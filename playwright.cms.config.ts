import { defineConfig } from "@playwright/test";
import { resolve } from "node:path";
import base from "./playwright.config";
const baseURL = "http://127.0.0.1:3316";
process.env.CMS_TEST_DATA_DIR ||= resolve(`.cache/cms-e2e-${Date.now()}`);
export default defineConfig({
  ...base,
  outputDir: ".cache/cms-playwright-artifacts",
  testMatch: "cms.spec.ts",
  testIgnore: [],
  globalSetup: "./tests/cms-setup.ts",
  fullyParallel: false,
  workers: 1,
  timeout: 180000,
  retries: 0,
  reporter: [
    ["list"],
    ["json", { outputFile: "docs/reports/cms-playwright.json" }],
  ],
  use: { ...base.use, baseURL, channel: "chrome", actionTimeout: 15000 },
  webServer: {
    command: "npm run start -- --port 3316",
    url: `${baseURL}/admin/login`,
    reuseExistingServer: false,
    timeout: 90000,
    env: {
      CMS_DATA_DIR: process.env.CMS_TEST_DATA_DIR,
      CMS_ORIGIN: baseURL,
      CMS_ALLOW_LOCAL_HTTP: "true",
    },
  },
});
