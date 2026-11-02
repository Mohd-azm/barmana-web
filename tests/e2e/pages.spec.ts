import { test, expect, type Page } from "@playwright/test";
import { expectProjectWebsiteActionsInsideCards } from "./portfolio-assertions";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";
test.setTimeout(60_000);
const pages = [
  { path: "services", title: "خدمات نرم‌افزاری بارمانا", menu: "خدمات" },
  { path: "portfolio", title: "نمونه‌کارهای ما", menu: "نمونه‌کارها" },
  { path: "about", title: "درباره بارمانا", menu: "درباره ما" },
  { path: "blog", title: "وبلاگ بارمانا", menu: "بلاگ" },
  { path: "contact", title: "تماس با بارمانا", menu: "تماس با ما" },
];
async function visit(page: Page, path: string) {
  const response = await page.goto(`/${path}`);
  if (!response) throw new Error("Page navigation returned no HTTP response.");
  expect(response?.status()).toBe(200);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  return response;
}
for (const target of pages) {
  test(`${target.path}: semantics, metadata, active menu, links, images and console`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const errors: string[] = [];
    const failures: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (["error", "warning"].includes(message.type()))
        errors.push(message.text());
    });
    page.on("requestfailed", (request) => failures.push(request.url()));
    page.on("response", (response) => {
      if (response.status() >= 400)
        failures.push(`${response.status()} ${response.url()}`);
    });
    const response = await visit(page, target.path);
    expect(response.headers()["x-content-type-options"]).toBe("nosniff");
    expect(response.headers()["content-security-policy"]).toContain(
      "frame-ancestors 'none'",
    );
    await expect(page.locator('a[href^="javascript:"]')).toHaveCount(0);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      target.title,
    );
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("header.site-header")).toHaveCount(1);
    await expect(page.locator("footer.site-footer")).toHaveCount(1);
    await expect(
      page
        .getByRole("navigation", { name: "منوی اصلی", exact: true })
        .getByRole("link", { name: target.menu, exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await expect(page).toHaveTitle(/بارمانا/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /.+/,
    );
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute(
      "content",
      "fa_IR",
    );
    for (const image of await page.locator("img").all()) {
      await image.scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          image.evaluate(
            (element) =>
              (element as HTMLImageElement).complete &&
              (element as HTMLImageElement).naturalWidth > 0,
          ),
        )
        .toBe(true);
    }
    const anchors = await page
      .locator('a[href^="#"]')
      .evaluateAll((elements) =>
        elements
          .map((e) => e.getAttribute("href") ?? "")
          .filter(
            (href) =>
              href.length < 2 || !document.getElementById(href.slice(1)),
          ),
      );
    expect(anchors).toEqual([]);
    const internal = await page
      .locator('a[href^="/"]')
      .evaluateAll((elements) => [
        ...new Set(elements.map((e) => e.getAttribute("href")!)),
      ]);
    for (const href of internal)
      expect((await page.request.get(href)).status(), href).toBe(200);
    expect(errors).toEqual([]);
    expect(failures).toEqual([]);
  });
  test(`${target.path}: desktop and mobile pass automated WCAG 2.2 AA`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    for (const width of [1440, 375]) {
      await page.setViewportSize({ width, height: 1000 });
      await visit(page, target.path);
      if (width === 375)
        await page
          .getByRole("button", { name: "باز کردن منو", exact: true })
          .click();
      const audit = await new AxeBuilder({ page })
        .withTags([
          "wcag2a",
          "wcag2aa",
          "wcag21aa",
          "wcag22aa",
          "best-practice",
        ])
        .analyze();
      expect(audit.violations).toEqual([]);
    }
  });
  for (const width of [320, 375, 430, 768, 1024, 1280, 1440, 1920]) {
    test(`${target.path}: responsive ${width}px and full-page screenshot`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1000 });
      await visit(page, target.path);
      await page.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += 750) {
          window.scrollTo(0, y);
          await new Promise((resolve) => setTimeout(resolve, 45));
        }
      });
      await page.locator(".site-footer").scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          page
            .locator("img")
            .evaluateAll((images) =>
              images.every(
                (image) =>
                  image instanceof HTMLImageElement &&
                  image.complete &&
                  image.naturalWidth > 0,
              ),
            ),
        )
        .toBe(true);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      ).toBe(true);
      const escaped = await page
        .locator(
          "main h1, main h2, main p, .service-card, .contact-form-panel, .empty-state, .value-card",
        )
        .evaluateAll((elements) =>
          elements
            .filter((e) => {
              const r = e.getBoundingClientRect();
              return r.width > 0 && (r.left < -1 || r.right > innerWidth + 1);
            })
            .map((e) => ({
              tag: e.tagName,
              text: e.textContent?.slice(0, 50),
            })),
        );
      expect(escaped).toEqual([]);
      if (target.path === "portfolio" || target.path === "about")
        await expectProjectWebsiteActionsInsideCards(page);
      if (target.path === "about") {
        const label = await page
          .locator(".story-visual figcaption")
          .boundingBox();
        const note = await page.locator(".story-visual__note").boundingBox();
        expect(label).not.toBeNull();
        expect(note).not.toBeNull();
        expect(
          label!.x + label!.width <= note!.x ||
            note!.x + note!.width <= label!.x ||
            label!.y + label!.height <= note!.y ||
            note!.y + note!.height <= label!.y,
          "Story caption must not overlap the floating note",
        ).toBe(true);
      }
      if (width >= 1100)
        await expect(page.locator(".desktop-navigation")).toBeVisible();
      else
        await expect(
          page.getByRole("button", { name: "باز کردن منو", exact: true }),
        ).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.mouse.move(0, 0);
      await mkdir("docs/screenshots/pages", { recursive: true });
      await page.screenshot({
        path: `docs/screenshots/pages/${target.path}-${width}.png`,
        fullPage: true,
      });
    });
  }
}
test("services: all approved service pages preserve selected service in project requests", async ({
  page,
}) => {
  await visit(page, "services");
  await expect(page.locator(".service-card--expanded")).toHaveCount(10);
  await page
    .locator(".service-card")
    .filter({ hasText: "توسعه نرم‌افزار و وب‌سایت اختصاصی" })
    .getByRole("link", { name: /اطلاعات بیشتر/ })
    .click();
  await expect(page).toHaveURL(/\/services\/website$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "توسعه نرم‌افزار و وب‌سایت اختصاصی",
  );
  await expect(
    page.locator('.desktop-navigation a[aria-current="page"]'),
  ).toHaveText("خدمات");
  await page.getByRole("button", { name: "درخواست بررسی این خدمت" }).click();
  await expect(page.getByRole("dialog").getByLabel("زمینه همکاری")).toHaveValue(
    "website",
  );
  await page.keyboard.press("Escape");
});
test("catalogs preserve URL search state, empty results and real pagination after reset", async ({
  page,
}) => {
  for (const path of ["portfolio", "blog"]) {
    await visit(page, `${path}?q=ابتدا&category=website&page=5`);
    await expect(page.getByRole("searchbox")).toHaveValue("ابتدا");
    await page.getByRole("searchbox").fill("كاربري");
    await expect(page).not.toHaveURL(/page=/);
    await expect(page.locator(".empty-state")).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "صفحه‌بندی نتایج" }),
    ).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("searchbox")).toHaveValue("كاربري");
    await page.getByRole("button", { name: "پاک کردن فیلترها" }).click();
    await expect(page.getByRole("searchbox")).toHaveValue("");
    await expect(page).not.toHaveURL(/\?/);
    if (path === "portfolio") {
      await expect(page.locator(".project-listing-card")).toHaveCount(8);
      await expect(
        page.getByRole("navigation", { name: "صفحه‌بندی نتایج" }),
      ).toBeVisible();
    }
    await page.getByRole("searchbox").fill("تازه");
    await page.locator('.desktop-navigation a[aria-current="page"]').click();
    await expect(page).not.toHaveURL(/\?/);
    await expect(page.getByRole("searchbox")).toHaveValue("");
  }
});
test("contact validates fields and sends one accepted request; FAQ supports mouse and keyboard", async ({
  page,
}) => {
  const posts: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST") posts.push(request.url());
  });
  await page.route("**/api/contact", async (route) => {
    const data = route.request().postDataJSON();
    await route.fulfill({
      status: 202,
      json: { status: "accepted", requestId: data.requestId },
    });
  });
  await visit(page, "contact?topic=consultation");
  const form = page.locator(".contact-form");
  await expect(form.getByLabel("موضوع پیام")).toHaveValue("consultation");
  await form.getByRole("button", { name: "ارسال درخواست" }).click();
  await expect(form.locator('[aria-invalid="true"]')).toHaveCount(3);
  await form.getByLabel("نام و نام خانوادگی").fill("کاربر آزمایشی");
  await form.getByLabel("شماره همراه").fill("۰۹۱۲۳۴۵۶۷۸۹");
  await form.getByLabel("ایمیل").fill("bad");
  await form
    .getByLabel("کمی درباره درخواست‌تان بنویسید")
    .fill("شرح درخواست برای بررسی پروژه و نیازهای کسب‌وکار");
  await form.getByRole("button", { name: "ارسال درخواست" }).click();
  await expect(form.getByLabel("ایمیل")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await form.getByLabel("ایمیل").fill("test@example.com");
  await form.getByRole("button", { name: "ارسال درخواست" }).click();
  await expect(form.getByRole("status")).toContainText("پذیرفته شد");
  expect(posts).toHaveLength(1);
  expect(
    await page.evaluate(() => [localStorage.length, sessionStorage.length]),
  ).toEqual([0, 0]);
  const first = page.locator(".accordion-item").first();
  await first.locator("summary").click();
  await expect(first).toHaveAttribute("open", "");
  await first.locator("summary").press("Enter");
  await expect(first).not.toHaveAttribute("open", "");
  await first.locator("summary").press("Space");
  await expect(first).toHaveAttribute("open", "");
  await expect(
    page.locator('input[type="file"], .office-panel button, iframe'),
  ).toHaveCount(0);
});
test("newsletter validates email and clearly reports that subscription is not connected", async ({
  page,
}) => {
  await visit(page, "blog");
  const newsletter = page.locator(".newsletter");
  await newsletter.getByRole("button", { name: "بررسی ایمیل" }).click();
  await expect(newsletter.getByRole("alert")).toContainText("ایمیل معتبر");
  await newsletter.getByLabel("ایمیل خبرنامه").fill("test@example.com");
  await newsletter.getByRole("button", { name: "بررسی ایمیل" }).click();
  await expect(newsletter.getByRole("status")).toContainText(
    "عضویت ثبت نشده است",
  );
});
test("offline forms cannot serialize visitor data before hydration or with JavaScript disabled", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    baseURL,
  });
  const page = await context.newPage();
  const outgoing: string[] = [];
  page.on("request", (request) => {
    if (
      request.method() === "POST" ||
      request.url().includes("PRIVATE_TEST_VALUE")
    )
      outgoing.push(request.url());
  });
  try {
    for (const [path, selector] of [
      ["contact", ".contact-form"],
      ["blog", ".newsletter form"],
    ]) {
      await page.goto(`/${path}`);
      const form = page.locator(selector);
      await expect(form.locator("fieldset")).toHaveJSProperty("disabled", true);
      for (const control of await form
        .locator("input, select, textarea, button")
        .all())
        await expect(control).toBeDisabled();
      await expect(form.getByRole("button")).toBeDisabled();
      const data = await form.evaluate((element) => {
        const input = element.querySelector("input");
        if (input) input.value = "PRIVATE_TEST_VALUE";
        return Array.from(new FormData(element as HTMLFormElement).entries());
      });
      expect(data).toEqual([]);
    }
    expect(outgoing).toEqual([]);
  } finally {
    await context.close();
  }
});

test("mobile navigation reaches every page, updates active state and restores toggle focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await visit(page, "services");
  for (const target of pages) {
    await page
      .getByRole("button", { name: "باز کردن منو", exact: true })
      .click();
    const menu = page.getByRole("navigation", {
      name: "منوی اصلی موبایل",
      exact: true,
    });
    await menu.getByRole("link", { name: target.menu, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/${target.path}$`));
    await expect(menu).toBeHidden();
    await page
      .getByRole("button", { name: "باز کردن منو", exact: true })
      .click();
    await expect(
      menu.getByRole("link", { name: target.menu, exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: "باز کردن منو", exact: true }),
    ).toBeFocused();
  }
});
