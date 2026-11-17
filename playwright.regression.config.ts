import { defineConfig } from "@playwright/test";
import { resolve } from "node:path";
import base from "./playwright.config";
const baseURL = "http://127.0.0.1:3322";
export default defineConfig({
  ...base,
  outputDir: ".cache/automation-regression-artifacts",
  reporter: [
    ["list"],
    [
      "json",
      {
        outputFile:
          "docs/reports/automation-20261117/regression-playwright.json",
      },
    ],
  ],
  use: { ...base.use, baseURL, channel: "chrome" },
  webServer: {
    command: "npm run start -- --port 3322",
    url: baseURL,
    reuseExistingServer: false,
    timeout: 90000,
    env: {
      CMS_DATA_DIR: resolve(`.cache/regression-cms-${Date.now()}`),
      CMS_ORIGIN: baseURL,
      CMS_ALLOW_LOCAL_HTTP: "true",
    },
  },
});
