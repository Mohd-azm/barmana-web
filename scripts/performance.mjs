import lighthouse from "lighthouse";
import { chromium } from "@playwright/test";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:net";

const url = process.env.PERFORMANCE_URL ?? "http://127.0.0.1:3100";
const reportPrefix = process.env.PERFORMANCE_REPORT_PREFIX ?? "";
if (reportPrefix && !/^pages\/[a-z]+-$/.test(reportPrefix))
  throw new Error("Invalid performance report prefix.");
await mkdir("docs/reports", { recursive: true });
if (reportPrefix) await mkdir("docs/reports/pages", { recursive: true });
async function launchMeasurementBrowser() {
  const reservation = createServer();
  await new Promise((resolve, reject) => {
    reservation.once("error", reject);
    reservation.listen(0, "127.0.0.1", resolve);
  });
  const { port } = reservation.address();
  await new Promise((resolve, reject) =>
    reservation.close((error) => (error ? reject(error) : resolve())),
  );
  const browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    headless: true,
    args: [
      `--remote-debugging-port=${port}`,
      "--remote-debugging-address=127.0.0.1",
    ],
  });
  return { browser, port };
}
const modes = (process.env.PERFORMANCE_MODES ?? "desktop,mobile").split(",");
if (modes.some((mode) => !["desktop", "mobile"].includes(mode)))
  throw new Error("Invalid measurement mode.");
const summaryPath = `docs/reports/${reportPrefix}performance-summary.json`;
let summaries = [];
if (process.env.PERFORMANCE_MODES)
  summaries = JSON.parse(await readFile(summaryPath, "utf8"));
for (const mode of modes) {
  const { browser, port } = await launchMeasurementBrowser();
  try {
    const options = {
      port,
      output: ["html", "json"],
      onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
      logLevel: "error",
    };
    if (mode === "desktop") {
      options.formFactor = "desktop";
      options.screenEmulation = {
        mobile: false,
        width: 1440,
        height: 1000,
        deviceScaleFactor: 1,
        disabled: false,
      };
      options.throttling = {
        rttMs: 40,
        throughputKbps: 10240,
        cpuSlowdownMultiplier: 1,
        requestLatencyMs: 0,
        downloadThroughputKbps: 0,
        uploadThroughputKbps: 0,
      };
    }
    const result = await lighthouse(url, options);
    if (!result) throw new Error("Lighthouse returned no result.");
    await writeFile(
      `docs/reports/${reportPrefix}lighthouse-${mode}.html`,
      result.report[0],
    );
    await writeFile(
      `docs/reports/${reportPrefix}lighthouse-${mode}.json`,
      result.report[1],
    );
    const { lhr } = result;
    const summary = {
      mode,
      url,
      fetchedAt: lhr.fetchTime,
      lighthouseVersion: lhr.lighthouseVersion,
      userAgent: lhr.environment.hostUserAgent,
      throttling: lhr.configSettings.throttling,
      measurementValid:
        !lhr.runtimeError &&
        Number.isFinite(lhr.audits["largest-contentful-paint"].numericValue),
      runtimeError: lhr.runtimeError
        ? { code: lhr.runtimeError.code, message: lhr.runtimeError.message }
        : null,
      scores: Object.fromEntries(
        Object.entries(lhr.categories).map(([key, category]) => [
          key,
          category.score === null ? null : Math.round(category.score * 100),
        ]),
      ),
      metrics: Object.fromEntries(
        [
          "first-contentful-paint",
          "largest-contentful-paint",
          "cumulative-layout-shift",
          "total-blocking-time",
          "speed-index",
        ].map((key) => [
          key,
          {
            value: lhr.audits[key].numericValue ?? null,
            display: lhr.audits[key].displayValue ?? null,
          },
        ]),
      ),
      failedAudits: Object.entries(lhr.audits)
        .filter(
          ([, audit]) =>
            audit.score !== null &&
            audit.score < 0.9 &&
            audit.scoreDisplayMode !== "notApplicable",
        )
        .map(([key, audit]) => ({
          id: key,
          title: audit.title,
          score: audit.score,
        })),
      inp: "Not measured: requires representative real-user interaction data; lab TBT is reported separately.",
    };
    summaries = [...summaries.filter((item) => item.mode !== mode), summary];
    if (!summary.measurementValid) process.exitCode = 1;
    console.log(JSON.stringify(summary, null, 2));
  } catch (error) {
    const failure = {
      mode,
      url,
      measurementValid: false,
      runtimeError: {
        message: error instanceof Error ? error.message : String(error),
      },
      scores: null,
      metrics: {},
    };
    summaries = [...summaries.filter((item) => item.mode !== mode), failure];
    process.exitCode = 1;
    console.log(JSON.stringify(failure, null, 2));
  } finally {
    await browser.close();
  }
}
await writeFile(summaryPath, JSON.stringify(summaries, null, 2));
