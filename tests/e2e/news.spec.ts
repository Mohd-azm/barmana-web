import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";
test.describe.configure({ mode: "serial" });
async function login(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("نام کاربری", { exact: true }).fill("news-test-admin");
  await page
    .getByLabel("رمز عبور", { exact: true })
    .fill(process.env.NEWS_TEST_PASSWORD!);
  await page.getByRole("button", { name: "ورود به پنل", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
}
test("news: public archives preserve language, search, topic filtering, pagination and the existing blog", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/news");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator(".news-grid .blog-card")).toHaveCount(12);
  await expect(
    page.locator('.desktop-navigation a[aria-current="page"]'),
  ).toHaveText("اخبار");
  await page.getByRole("link", { name: "صفحه ۲", exact: true }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.locator(".news-grid .blog-card")).toHaveCount(1);
  await page.locator('.news-language a[lang="en"]').click();
  await expect(page.locator("main")).toHaveAttribute("lang", "en");
  await expect(page.locator("main")).toHaveAttribute("dir", "ltr");
  await expect(page.locator(".news-grid .blog-card")).toHaveCount(12);
  await expect(page.locator(".news-grid")).toContainText("Read more");
  await page.getByLabel("Search news", { exact: true }).fill("does-not-exist");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(
    page.getByText("No reports to show yet", { exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Clear filters", exact: true }).click();
  await expect(page.locator(".news-grid .blog-card")).toHaveCount(12);
  await page.goto("/news?topic=fintech");
  await expect(
    page.getByText("خبری برای نمایش پیدا نشد", { exact: true }),
  ).toBeVisible();
  await page.goto("/news?q=كسب‌وكار+٥");
  await expect(page.locator(".news-grid .blog-card")).toHaveCount(12);
  await page.goto("/blog");
  await expect(page.locator(".blog-grid .blog-card")).toHaveCount(1);
  await expect(page.locator(".blog-grid")).not.toContainText(
    "تحلیل کاربردی هوش مصنوعی",
  );
  expect(errors).toEqual([]);
});
test("news: bilingual reports render with source attribution, semantic SEO, alternates, safe images and private drafts", async ({
  page,
  request,
}) => {
  await page.goto("/news");
  const card = page.locator(".news-grid .blog-card").first();
  const link = card.getByRole("link", { name: /^مطالعه بیشتر/ });
  const fa = await link.getAttribute("href");
  await expect(card).toHaveAttribute("dir", "rtl");
  await expect(link.locator(".lucide-arrow-left")).toHaveCount(1);
  await link.click();
  await expect(page.locator("main")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator(".news-source-panel")).toContainText(
    "Fixture Publisher",
  );
  await expect(page.locator(".news-image-caption")).toContainText("مفهومی");
  await expect(page.locator(".article-lead-form")).toBeVisible();
  const schemas = await page
    .locator('script[type="application/ld+json"]')
    .allTextContents();
  expect(schemas.some((s) => JSON.parse(s)["@type"] === "NewsArticle")).toBe(
    true,
  );
  expect(schemas.some((s) => JSON.parse(s)["@type"] === "BreadcrumbList")).toBe(
    true,
  );
  const canonical = await page
    .locator('link[rel="canonical"]')
    .getAttribute("href");
  expect(decodeURI(canonical!)).toContain(decodeURI(fa!));
  const en = await page
    .locator('link[rel="alternate"][hreflang="en"]')
    .getAttribute("href");
  expect(en).toContain("/news/");
  await page.goto(new URL(en!).pathname);
  await expect(page.locator("main")).toHaveAttribute("lang", "en");
  await expect(
    page.getByText("Sources and reporting", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Back to news", exact: true }),
  ).toBeVisible();
  const index = await request.get("/news/sitemap.xml");
  expect(index.status()).toBe(200);
  expect(await index.text()).toContain("/news/sitemaps/recent/0.xml");
  const recent = await request.get("/news/sitemaps/recent/0.xml");
  expect(await recent.text()).toContain("<news:publication_date>");
  expect(await recent.text()).toContain("<news:language>en</news:language>");
  expect((await request.get("/news/feed.xml?lang=en")).status()).toBe(200);
  expect(await (await request.get("/robots.txt")).text()).toContain(
    "/news/sitemap.xml",
  );
  const noJs = await page
    .context()
    .browser()!
    .newContext({ baseURL: "http://127.0.0.1:3330", javaScriptEnabled: false });
  const staticPage = await noJs.newPage();
  await staticPage.goto(fa!);
  await expect(staticPage.locator("h1")).toHaveCount(1);
  await expect(staticPage.locator(".news-source-panel")).toBeVisible();
  await noJs.close();
});
test("news cards keep the cover ratio and keyboard navigation when the image fails", async ({
  page,
}) => {
  let releaseCovers: () => void = () => {};
  const pendingCovers = new Promise<void>((resolve) => {
    releaseCovers = resolve;
  });
  await page.route("**/media/*/960", async (route) => {
    await pendingCovers;
    await route.fulfill({ status: 404, body: "" });
  });
  await page.setViewportSize({ width: 320, height: 950 });
  await page.goto("/news?lang=en", { waitUntil: "domcontentloaded" });
  const card = page.locator(".news-grid .blog-card").first();
  const cover = card.locator(".blog-card__image");
  const image = cover.locator("img");
  const coverSize = () =>
    cover.evaluate((element) => [element.clientWidth, element.clientHeight]);
  let alt: string | null;
  let size: number[];
  try {
    await expect(card).toHaveAttribute("lang", "en");
    await expect(card).toHaveAttribute("dir", "ltr");
    await cover.scrollIntoViewIfNeeded();
    await expect(image).toHaveAttribute("loading", "lazy");
    expect(await image.evaluate((i: HTMLImageElement) => i.complete)).toBe(
      false,
    );
    alt = await image.getAttribute("alt");
    expect(alt).toBeTruthy();
    size = await coverSize();
    expect(size[0] / size[1]).toBeCloseTo(1.85, 1);
  } finally {
    releaseCovers();
  }
  await expect(cover.getByRole("img", { name: alt! })).toBeVisible();
  await expect(image).toHaveCount(0);
  expect(await coverSize()).toEqual(size);

  const title = await card.getByRole("heading", { level: 2 }).innerText();
  const link = card.getByRole("link", { name: `Read more ${title}` });
  await expect(card.getByRole("link")).toHaveCount(1);
  await expect(link.locator(".lucide-arrow-right")).toHaveCount(1);
  await page.keyboard.press("Tab");
  await link.focus();
  await expect(link).toBeFocused();
  await expect(link).toHaveCSS("outline-style", "solid");
  await link.press("Enter");
  await expect(
    page.getByRole("heading", { name: title, level: 1 }),
  ).toBeVisible();
});
test("news admin: access control, source and campaign controls, real queue and shared editor", async ({
  page,
  request,
}) => {
  expect((await request.get("/api/admin/news")).status()).toBe(401);
  await page.goto("/admin/newsdesk");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await login(page);
  await page.goto("/admin/newsdesk");
  await expect(
    page.getByRole("heading", { name: "پایش و انتشار اخبار", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Isolated Acceptance Publisher", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "توقف پایش و انتشار", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "فعال‌سازی پایش اخبار", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "فعال‌سازی پایش اخبار", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "توقف پایش و انتشار", exact: true }),
  ).toBeVisible();
  page.once("dialog", (dialog) => void dialog.accept());
  await page
    .getByRole("button", { name: "بررسی و انتشار دو نسخه", exact: true })
    .click();
  await expect(
    page.getByText("هر دو نسخه خبر منتشر شدند.", { exact: true }),
  ).toBeVisible();
  const unauthorized = await page.request.post("/api/admin/news", {
    headers: { Origin: "http://127.0.0.1:3330" },
    data: { action: "settings", enabled: false, version: 1 },
  });
  expect(unauthorized.status()).toBe(403);
  await page.goto("/admin/news");
  await expect(
    page.getByRole("heading", { name: "مدیریت اخبار", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "ویرایش", exact: true }).first().click();
  await expect(
    page.getByRole("heading", { name: "ویرایش خبر", exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("عنوان خبر", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "منابع و صحت خبر", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "پیش‌نمایش", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/preview\//);
  await page
    .getByRole("link", { name: "بازگشت به ویرایشگر", exact: true })
    .click();
  await expect(page).toHaveURL(/\/admin\/news\//);
  const data = await (
    await page.request.get("/api/admin/news?next=true")
  ).json();
  expect(data.event.status).toBe("queued");
});
test("news: responsive layouts, navigation, keyboard focus and accessibility across all required widths", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await mkdir("docs/screenshots/news", { recursive: true });
  for (const width of [320, 375, 430, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/news");
    await page.evaluate(async () => {
      await document.fonts.ready;
      for (let y = 0; y < document.body.scrollHeight; y += 850) {
        scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 30));
      }
      await Promise.all(
        [...document.images].map((i) => i.decode().catch(() => {})),
      );
      scrollTo(0, 0);
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await expect(page.locator(".news-grid .blog-card__fallback")).toHaveCount(
      0,
    );
    expect(
      await page
        .locator("main img")
        .evaluateAll((items) =>
          items.every(
            (i) =>
              (i as HTMLImageElement).complete &&
              (i as HTMLImageElement).naturalWidth > 0,
          ),
        ),
    ).toBe(true);
    const header = await page
      .locator(".site-header__inner > *:visible")
      .evaluateAll((items) =>
        items.map((i) => {
          const r = i.getBoundingClientRect();
          return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
        }),
      );
    for (let i = 0; i < header.length; i++)
      for (let j = i + 1; j < header.length; j++)
        expect(
          Math.min(header[i].right, header[j].right) -
            Math.max(header[i].left, header[j].left) <
            1 ||
            Math.min(header[i].bottom, header[j].bottom) -
              Math.max(header[i].top, header[j].top) <
              1,
        ).toBe(true);
    await page.screenshot({
      path: `docs/screenshots/news/archive-${width}.png`,
      fullPage: true,
    });
  }
  await page.setViewportSize({ width: 375, height: 900 });
  await page.goto("/news?lang=en");
  const menu = page.getByRole("button", { name: "باز کردن منو" });
  await menu.click();
  await expect(page.locator("#mobile-navigation")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  const a11y = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(a11y.violations).toEqual([]);
  expect(errors).toEqual([]);
});
