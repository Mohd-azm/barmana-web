import { defineConfig } from "@playwright/test";
import { resolve } from "node:path";
import base from "./playwright.config";
const baseURL = "http://127.0.0.1:3320";
process.env.AUTOMATION_TEST_DATA_DIR ||= resolve(
  `.cache/automation-e2e-${Date.now()}`,
);
export default defineConfig({
  ...base,
  outputDir: ".cache/automation-playwright-artifacts",
  testMatch: "automation.spec.ts",
  testIgnore: [],
  globalSetup: "./tests/automation-setup.ts",
  fullyParallel: false,
  workers: 1,
  timeout: 120000,
  retries: 0,
  reporter: [
    ["list"],
    ["json", { outputFile: "docs/reports/automation-playwright.json" }],
  ],
  use: { ...base.use, baseURL, channel: "chrome", actionTimeout: 15000 },
  webServer: {
    command: "npm run start -- --port 3320",
    url: baseURL + "/admin/login",
    reuseExistingServer: false,
    timeout: 90000,
    env: {
      CMS_DATA_DIR: process.env.AUTOMATION_TEST_DATA_DIR,
      CMS_ORIGIN: baseURL,
      CMS_ALLOW_LOCAL_HTTP: "true",
      CONTENT_AI_ENABLED: "false",
      CONTACT_MAIL_ENABLED: "false",
    },
  },
});
