import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "https://bog.co.ir";
if (new URL(baseURL).origin !== "https://bog.co.ir")
  throw new Error(
    "Production verification is restricted to https://bog.co.ir.",
  );

export default defineConfig({
  ...base,
  // The component harness is only used by component.spec.ts, not these browser tests.
  globalSetup: undefined,
  webServer: undefined,
  testMatch: "resume.spec.ts",
  reporter: [
    ["list"],
    ["json", { outputFile: "docs/reports/deployment-live-playwright.json" }],
  ],
  use: { ...base.use, baseURL },
});
