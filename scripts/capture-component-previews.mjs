import { chromium } from "@playwright/test";
import { mkdir, readFile } from "node:fs/promises";
const bundle = await readFile(".cache/test-harness/components.js", "utf8");
const origin = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3100";
await mkdir("docs/screenshots/components", { recursive: true });
const browser = await chromium.launch();
try {
  for (const [kind, selector] of [
    ["portfolio", ".project-listing-card"],
    ["blog", ".blog-card"],
    ["team", ".team-card"],
  ]) {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
      reducedMotion: "reduce",
    });
    await page.goto(new URL("/services", origin).href);
    const fontClass = await page.locator("html").getAttribute("class");
    const styles = await page
      .locator('link[rel="stylesheet"]')
      .evaluateAll((links) => links.map((link) => link.href));
    await page.setContent(
      `<html lang="fa" dir="rtl" class="${fontClass}"><head>${styles.map((href) => `<link rel="stylesheet" href="${href}">`).join("")}</head><body><p style="padding:16px;text-align:center;background:var(--color-brand-soft);color:var(--color-ink)">محیط آزمون اجزا — تمام نام‌ها و داده‌های این تصویر صرفاً آزمایشی‌اند.</p><main id="qa-root"></main></body></html>`,
    );
    await page.evaluate((value) => {
      window.__BARMANA_TEST_KIND__ = value;
    }, kind);
    await page.addScriptTag({ content: bundle });
    await page.locator(selector).first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.locator("img").evaluateAll((images) =>
      images.forEach((image) => {
        image.loading = "eager";
      }),
    );
    await page.waitForFunction(() =>
      [...document.images].every(
        (image) => image.complete && image.naturalWidth > 0,
      ),
    );
    await page.screenshot({
      path: `docs/screenshots/components/${kind}-fixture-1440.png`,
      fullPage: true,
    });
    await page.close();
  }
} finally {
  await browser.close();
}
console.log(
  "Saved three explicitly labelled QA fixture previews; no production records were added.",
);
