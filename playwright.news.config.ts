import { defineConfig } from "@playwright/test";
import { resolve } from "node:path";
import base from "./playwright.config";
const baseURL = "http://127.0.0.1:3330";
process.env.NEWS_TEST_DATA_DIR ||= resolve(`.cache/news-e2e-${Date.now()}`);
export default defineConfig({
  ...base,
  outputDir: ".cache/news-playwright-artifacts",
  testMatch: "news.spec.ts",
  testIgnore: [],
  globalSetup: "./tests/news-setup.ts",
  fullyParallel: false,
  workers: 1,
  timeout: 120000,
  retries: 0,
  reporter: [
    ["list"],
    ["json", { outputFile: "docs/reports/news-playwright.json" }],
  ],
  use: { ...base.use, baseURL, channel: "chrome", actionTimeout: 15000 },
  webServer: {
    command: "npm run start -- --port 3330",
    url: baseURL + "/admin/login",
    reuseExistingServer: false,
    timeout: 90000,
    env: {
      CMS_DATA_DIR: process.env.NEWS_TEST_DATA_DIR,
      CMS_ORIGIN: baseURL,
      CMS_ALLOW_LOCAL_HTTP: "true",
      CONTENT_AI_ENABLED: "false",
      CONTACT_MAIL_ENABLED: "false",
    },
  },
});
