import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
let bundle: string;
test.beforeAll(async () => {
  bundle = await readFile(".cache/test-harness/components.js", "utf8");
});
async function mount(
  page: Page,
  kind: "portfolio" | "blog" | "team" | "article",
) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/services");
  const styles = await page
    .locator('link[rel="stylesheet"]')
    .evaluateAll((links) =>
      links.map((link) => (link as HTMLLinkElement).href),
    );
  await page.setContent(
    `<html lang="fa" dir="rtl"><head>${styles.map((href) => `<link rel="stylesheet" href="${href}">`).join("")}</head><body><${kind === "article" ? "div" : "main"} id="qa-root"></${kind === "article" ? "div" : "main"}></body></html>`,
  );
  await page.evaluate((value) => {
    window.__BARMANA_TEST_KIND__ = value;
  }, kind);
  await page.addScriptTag({ content: bundle });
  await page.evaluate(() => new Promise(requestAnimationFrame));
  expect(errors, "Isolated browser component JavaScript errors").toEqual([]);
}
test("real portfolio components filter, normalize Persian search, paginate and clear using isolated fixtures", async ({
  page,
}) => {
  await mount(page, "portfolio");
  await expect(page.locator(".project-listing-card")).toHaveCount(8);
  await page.getByRole("button", { name: "صفحه بعد", exact: true }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.locator(".project-listing-card").first()).toContainText(
    "پروژه آزمایشی 9",
  );
  await page.getByRole("button", { name: /^وب‌سایت و معرفی خدمات/ }).click();
  await expect(page).not.toHaveURL(/page=/);
  await expect(page.getByRole("status")).toContainText("۱۰ پروژه");
  await page.getByRole("searchbox").fill("كاربري نرم افزار");
  await expect(page.locator(".project-listing-card")).toHaveCount(1);
  await page.getByRole("searchbox").fill("ناموجود");
  await expect(
    page.getByRole("heading", { name: "پروژه‌ای با این مشخصات پیدا نشد" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "پاک کردن فیلترها" }).click();
  await expect(page.locator(".project-listing-card")).toHaveCount(8);
  await expect(
    page.getByRole("button", { name: "صفحه قبل", exact: true }),
  ).toBeDisabled();
});
test("real blog components search article bodies, count categories, paginate and sort verified views", async ({
  page,
}) => {
  await mount(page, "blog");
  await expect(page.locator(".blog-card")).toHaveCount(9);
  await expect(page.locator(".blog-card").first()).toContainText(
    "یادداشت آزمایشی 20",
  );
  await page.getByRole("button", { name: "صفحه بعد", exact: true }).click();
  await expect(page).toHaveURL(/page=2/);
  await page.getByRole("button", { name: "توسعه وب" }).click();
  await expect(page.getByRole("status")).toContainText("۱۰ مقاله");
  await expect(page).not.toHaveURL(/page=/);
  await page.getByRole("button", { name: "همه مقالات" }).click();
  await page.getByRole("searchbox").fill("كاربري نرم افزار");
  await expect(page.locator(".blog-card")).toHaveCount(1);
  await page.getByRole("button", { name: "پاک کردن جست‌وجو" }).click();
  await page.getByRole("button", { name: "پربازدیدترین", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "پربازدیدترین", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/sort=popular/);
});
test("team carousel changes groups with controls and RTL keyboard arrows", async ({
  page,
}) => {
  await mount(page, "team");
  await expect(page.locator(".team-card")).toHaveCount(4);
  await page.getByRole("button", { name: "اعضای بعدی" }).click();
  await expect(page.locator(".team-card")).toHaveCount(1);
  await expect(page.locator(".team-card")).toContainText("عضو آزمایشی 5");
  const carousel = page.getByRole("region", { name: "اعضای تیم" });
  await carousel.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator(".team-card")).toHaveCount(4);
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".team-card")).toHaveCount(1);
});

test("article template renders a real reading layout, optional attribution, valid schema, contents and share feedback using an isolated fixture", async ({
  page,
}) => {
  await mount(page, "article");
  await expect(page.locator("h1")).toHaveCount(1);
  const contents = page.getByRole("navigation", { name: "فهرست مطالب" });
  await expect(contents.getByRole("link")).toHaveCount(3);
  await contents
    .getByRole("link", { name: "بررسی نیازها", exact: true })
    .click();
  await expect(page).toHaveURL(/#article-section-3$/);
  await expect(page.locator("h3#article-section-3")).toBeVisible();
  await expect(page.locator(".detail-hero")).toContainText("به‌روزرسانی");
  await expect(page.locator(".detail-hero")).not.toContainText(
    "نویسنده آزمایشی",
  );
  const structured = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent()) ??
      "{}",
  );
  expect(structured["@type"]).toBe("BlogPosting");
  expect(structured.author).toBeUndefined();
  expect(structured.dateModified).toBe("2025-02-01");
  await expect(
    page.getByRole("link", {
      name: "توسعه نرم‌افزار و وب‌سایت اختصاصی",
      exact: true,
    }),
  ).toHaveAttribute("href", "/services/website");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (value: string) => {
          (window as Window & { __copied?: string }).__copied = value;
        },
      },
    });
  });
  await page
    .getByRole("button", { name: "اشتراک‌گذاری مقاله", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("پیوند مقاله کپی شد");
  expect(
    await page.evaluate(
      () => (window as Window & { __copied?: string }).__copied,
    ),
  ).toContain("#article-section-3");
});
