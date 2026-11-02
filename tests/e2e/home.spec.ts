import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";
import { companyContact } from "../../src/content/company-profile";
import { featuredProjectIds, portfolio } from "../../src/content/portfolio";

async function ready(page: Page) {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

test("home has Persian semantics, complete sections and honest company content", async ({
  page,
}) => {
  await ready(page);
  await expect(page.locator("html")).toHaveAttribute("lang", "fa");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.locator(".service-card")).toHaveCount(6);
  await expect(page.locator(".process-step")).toHaveCount(4);
  await expect(page.locator("#project-gallery .portfolio-card")).toHaveCount(3);
  await expect(
    page.locator("#project-gallery .project-cover-label"),
  ).toHaveCount(1);
  await expect(page.locator(".stat-card")).toHaveCount(4);
  await expect(page.locator(".company-stats")).not.toContainText(
    /۳۰۰|۱۰ سال|۲۴\/۷|۹۹٪/,
  );
  await expect(page.locator(".testimonial-empty")).toContainText(
    "دریافت اجازه انتشار",
  );
  await expect(page.locator(".brand-logo img").first()).toHaveAttribute(
    "src",
    "/brand/barmana-official-128.webp",
  );
  await expect(page.locator(".brand-logo img").last()).toHaveAttribute(
    "src",
    "/brand/barmana-official-128.webp",
  );
  const font = await page
    .locator("body")
    .evaluate((element) => getComputedStyle(element).fontFamily);
  expect(font).toContain("vazirmatn");
});

test("page loads without console errors, failed requests or broken images", async ({
  page,
}) => {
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
  await ready(page);
  await page.locator("#portfolio").scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      page
        .locator(".portfolio-card img")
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
  await page.locator(".site-footer").scrollIntoViewIfNeeded();
  await expect(page.locator(".call-to-action img")).toBeVisible();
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
  expect(errors).toEqual([]);
  expect(failures).toEqual([]);
});

test("desktop navigation opens pages and indicates active route", async ({
  page,
}) => {
  await ready(page);
  const navigation = page.getByRole("navigation", {
    name: "منوی اصلی",
    exact: true,
  });
  await navigation.getByRole("link", { name: "خدمات", exact: true }).click();
  await expect(page).toHaveURL(/\/services$/);
  await expect(
    navigation.getByRole("link", { name: "خدمات", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await navigation
    .getByRole("link", { name: "نمونه‌کارها", exact: true })
    .click();
  await expect(page).toHaveURL(/\/portfolio$/);
  await navigation
    .getByRole("link", { name: "درباره ما", exact: true })
    .click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(
    navigation.getByRole("link", { name: "درباره ما", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page.locator(".site-footer").scrollIntoViewIfNeeded();
  await expect(page.locator(".site-header")).toHaveClass(/is-scrolled/);
  await page.getByRole("link", { name: "بازگشت به بالا" }).click();
  await expect(page).toHaveURL(/#top$/);
});

test("each service opens meaningful details and passes selection to the contact form", async ({
  page,
}) => {
  await ready(page);
  for (const title of [
    "توسعه نرم‌افزار و وب‌سایت اختصاصی",
    "توسعه بک‌اند و یکپارچه‌سازی",
    "تجربه دیجیتال پرو مجازی پوشاک",
    "پیاده‌سازی سامانه‌های سازمانی",
    "راهکارها و دستیارهای هوش مصنوعی",
    "پردازش اسناد و خودکارسازی فرم‌ها",
  ]) {
    await page
      .getByRole("button", {
        name: `اطلاعات بیشتر درباره ${title}`,
        exact: true,
      })
      .click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { level: 2 })).toHaveText(title);
    expect(
      await dialog.locator(".detail-features li").count(),
    ).toBeGreaterThanOrEqual(3);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  }
  await page
    .getByRole("button", {
      name: "اطلاعات بیشتر درباره تجربه دیجیتال پرو مجازی پوشاک",
      exact: true,
    })
    .click();
  await page.getByRole("button", { name: "گفت‌وگو درباره این خدمت" }).click();
  await expect(page.getByLabel("زمینه همکاری")).toHaveValue("virtual-try-on");
});

for (const id of featuredProjectIds) {
  test(`featured approved project ${id} opens its real detail with accurate status and disclosed image`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await ready(page);
    await page.locator(`#project-gallery a[href="/portfolio/${id}"]`).click();
    await expect(page).toHaveURL(new RegExp(`/portfolio/${id}$`));
    await expect(page.locator("h1")).toHaveCount(1);
    const project = portfolio.find((item) => item.id === id)!;
    await expect(
      page.locator(".project-detail-cover figcaption"),
    ).toContainText(
      project.coverKind === "screenshot"
        ? "نمای واقعی وب‌سایت"
        : "تصویر واقعی رابط کاربری پروژه نیست",
    );
    if (project.status === "in-development")
      await expect(page.locator(".source-disclosure")).toContainText(
        "در حال توسعه",
      );
    const website = page
      .locator(".article-actions")
      .getByRole("link", { name: /^مشاهده وب‌سایت/ });
    await expect(website).toHaveCount(project.publicUrl ? 1 : 0);
    if (project.publicUrl)
      await expect(website).toHaveAttribute("href", project.publicUrl);
  });
}

test("project and consultation calls to action work in hero, banner and footer", async ({
  page,
}) => {
  await ready(page);
  for (const selector of [".hero__actions", ".call-to-action__buttons"]) {
    await page
      .locator(selector)
      .getByRole("button", { name: "شروع همکاری", exact: true })
      .click();
    await expect(
      page.getByRole("dialog").getByRole("heading", { level: 2 }),
    ).toHaveText("از ایده شما شروع کنیم");
    await page.keyboard.press("Escape");
    await expect(
      page
        .locator(selector)
        .getByRole("link", { name: "مشاوره رایگان", exact: true }),
    ).toHaveAttribute("href", companyContact.phoneHref);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  await expect(
    page.getByRole("link", { name: "تماس برای مشاوره رایگان", exact: true }),
  ).toHaveAttribute("href", companyContact.phoneHref);
});

test("form validates Persian fields and sends exactly one accepted email request without browser persistence", async ({
  page,
}) => {
  await ready(page);
  await page
    .locator(".hero__actions")
    .getByRole("button", { name: "شروع همکاری", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await page.route("**/api/contact", async (route) => {
    const data = route.request().postDataJSON();
    await route.fulfill({
      status: 202,
      json: { status: "accepted", requestId: data.requestId },
    });
  });
  await dialog.getByRole("button", { name: "ارسال درخواست" }).click();
  await expect(dialog.getByLabel("نام و نام خانوادگی")).toBeFocused();
  await expect(dialog.locator('[aria-invalid="true"]')).toHaveCount(3);
  await expect(dialog.getByRole("alert")).toBeVisible();
  await dialog.getByLabel("نام و نام خانوادگی").fill("کاربر آزمون");
  await dialog.getByLabel("شماره همراه").fill("۰۹۱۲۳۴۵۶۷۸۹");
  await dialog.getByLabel("ایمیل (اختیاری)").fill("invalid");
  await dialog
    .getByLabel("کمی درباره درخواست‌تان بنویسید")
    .fill("این فقط داده آزمون برای بررسی اعتبارسنجی فرم است.");
  await dialog.getByRole("button", { name: "ارسال درخواست" }).click();
  await expect(dialog.getByLabel("ایمیل (اختیاری)")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await dialog.getByLabel("ایمیل (اختیاری)").fill("test@example.com");
  const submissions: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") submissions.push(request.url());
  });
  await dialog.getByRole("button", { name: "ارسال درخواست" }).click();
  await expect(dialog.getByRole("status")).toContainText(
    "درخواست شما برای ارسال به تیم بارمانا پذیرفته شد",
  );
  expect(submissions).toHaveLength(1);
  expect(
    await page.evaluate(() => ({
      local: localStorage.length,
      session: sessionStorage.length,
    })),
  ).toEqual({ local: 0, session: 0 });
  await page.keyboard.press("Escape");
  await page
    .locator(".hero__actions")
    .getByRole("button", { name: "شروع همکاری", exact: true })
    .click();
  await expect(page.getByLabel("نام و نام خانوادگی")).toHaveValue("");
  await expect(page.getByLabel("شماره همراه")).toHaveValue("");
});

test("dialog traps keyboard focus, closes with Escape and restores focus", async ({
  page,
}) => {
  await ready(page);
  const trigger = page
    .locator(".hero__actions")
    .getByRole("button", { name: "شروع همکاری", exact: true });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  for (let index = 0; index < 12; index++) {
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() =>
        Boolean(
          document.querySelector("dialog")?.contains(document.activeElement),
        ),
      ),
    ).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
});

test("legal information and blog navigation work", async ({ page }) => {
  await ready(page);
  for (const label of ["حریم خصوصی", "شرایط استفاده"]) {
    await page.getByRole("button", { name: label, exact: true }).click();
    await expect(
      page.getByRole("dialog").getByRole("heading", { level: 2 }),
    ).toHaveText(label);
    await page.getByRole("button", { name: "بستن پنجره", exact: true }).click();
  }
  await page
    .getByRole("navigation", { name: "منوی اصلی", exact: true })
    .getByRole("link", { name: "بلاگ", exact: true })
    .click();
  await expect(page).toHaveURL(/\/blog$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "وبلاگ بارمانا",
  );
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const invalidAnchors = await page
    .locator('a[href^="#"]')
    .evaluateAll((anchors) =>
      anchors
        .map((anchor) => anchor.getAttribute("href") ?? "")
        .filter(
          (href) => href.length < 2 || !document.getElementById(href.slice(1)),
        ),
    );
  expect(invalidAnchors).toEqual([]);
});

test("mobile menu opens, navigates, opens forms, closes with Escape and on resize", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await ready(page);
  const toggle = page.getByRole("button", {
    name: "باز کردن منو",
    exact: true,
  });
  await toggle.click();
  const menu = page.getByRole("navigation", {
    name: "منوی اصلی موبایل",
    exact: true,
  });
  await expect(menu).toBeVisible();
  await menu.getByRole("link", { name: "خدمات", exact: true }).click();
  await expect(menu).toBeHidden();
  await expect(page).toHaveURL(/\/services$/);
  await toggle.click();
  await menu.getByRole("button", { name: "شروع همکاری", exact: true }).click();
  await expect(menu).toBeHidden();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await toggle.click();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(toggle).toBeFocused();
  await toggle.click();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(menu).toBeHidden();
});

test("home and open contact modal pass automated WCAG 2.2 AA checks", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await ready(page);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
  await page
    .locator(".hero__actions")
    .getByRole("button", { name: "شروع همکاری", exact: true })
    .click();
  const modal = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(modal.violations).toEqual([]);
});

test("mobile home and mobile navigation pass automated WCAG checks", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 375, height: 812 });
  await ready(page);
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.getByRole("button", { name: "باز کردن منو", exact: true }).click();
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
});

test("security headers and untrusted form text remain safe", async ({
  page,
  request,
}) => {
  const response = await request.get("/");
  expect(response.headers()["x-content-type-options"]).toBe("nosniff");
  expect(response.headers()["x-frame-options"]).toBe("DENY");
  expect(response.headers()["content-security-policy"]).toContain(
    "object-src 'none'",
  );
  expect(response.headers()["content-security-policy"]).toContain(
    "frame-ancestors 'none'",
  );
  expect(response.headers()["x-powered-by"]).toBeUndefined();
  await ready(page);
  await page
    .locator(".hero__actions")
    .getByRole("button", { name: "شروع همکاری", exact: true })
    .click();
  await page
    .getByLabel("نام و نام خانوادگی")
    .fill('<img src=x onerror="window.xss=1">');
  await page.getByLabel("شماره همراه").fill("٠٩١٢٣٤٥٦٧٨٩");
  await page
    .getByLabel("کمی درباره درخواست‌تان بنویسید")
    .fill("<script>window.xss=1</script>");
  await page.route("**/api/contact", async (route) => {
    const data = route.request().postDataJSON();
    await route.fulfill({
      status: 202,
      json: { status: "accepted", requestId: data.requestId },
    });
  });
  await page.getByRole("button", { name: "ارسال درخواست" }).click();
  await expect(page.getByRole("status")).toContainText("پذیرفته شد");
  expect(await page.evaluate(() => "xss" in window)).toBe(false);
  await expect(page.getByRole("dialog").locator("img, script")).toHaveCount(0);
  await expect(page.getByLabel("شماره همراه")).toHaveAttribute("dir", "ltr");
  await expect(page.getByLabel("ایمیل (اختیاری)")).toHaveAttribute(
    "dir",
    "ltr",
  );
});

test("reduced motion and visible keyboard focus are respected", async ({
  page,
}) => {
  await ready(page);
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior,
    ),
  ).toBe("auto");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "رفتن به محتوای اصلی", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  const outline = await page.evaluate(() =>
    document.activeElement
      ? getComputedStyle(document.activeElement).outlineWidth
      : "0px",
  );
  expect(parseInt(outline)).toBeGreaterThanOrEqual(2);
});

test("unknown routes return a Persian accessible 404 with a working home link", async ({
  page,
}) => {
  const response = await page.goto("/not-an-existing-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "این نشانی به صفحه‌ای نمی‌رسد.",
  );
  await page
    .getByRole("link", { name: "بازگشت به صفحه اصلی", exact: true })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "توسعه نرم‌افزار هوشمند",
  );
});

for (const width of [320, 375, 430, 768, 1024, 1280, 1440, 1920]) {
  test(`responsive layout at ${width}px has no overflow and saves full-page evidence`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: width < 768 ? 900 : 1000 });
    await ready(page);
    await page.locator("#portfolio").scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        page
          .locator(".portfolio-card img")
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
    await page.locator(".site-footer").scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        page
          .locator(".call-to-action img")
          .evaluate((image) => (image as HTMLImageElement).complete),
      )
      .toBe(true);
    await page.getByRole("link", { name: "بازگشت به بالا" }).click();
    const dimensions = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.client);
    const overlap = await page.evaluate(() => {
      const illustration = document
        .querySelector(".hero-devices")!
        .getBoundingClientRect();
      return Array.from(
        document.querySelectorAll(
          ".hero__copy > p, .hero__copy h1, .hero__actions",
        ),
      ).reduce((area, element) => {
        const text = element.getBoundingClientRect();
        return (
          area +
          Math.max(
            0,
            Math.min(illustration.right, text.right) -
              Math.max(illustration.left, text.left),
          ) *
            Math.max(
              0,
              Math.min(illustration.bottom, text.bottom) -
                Math.max(illustration.top, text.top),
            )
        );
      }, 0);
    });
    expect(overlap).toBe(0);
    const cards = page.locator(".service-card");
    const first = await cards.nth(0).boundingBox();
    const second = await cards.nth(1).boundingBox();
    expect(first && second).toBeTruthy();
    if (width < 768)
      expect(second!.y).toBeGreaterThan(first!.y + first!.height - 1);
    else expect(second!.y).toBe(first!.y);
    await mkdir("docs/screenshots", { recursive: true });
    await page.mouse.move(0, 0);
    await page.screenshot({
      path: `docs/screenshots/home-${width}.png`,
      fullPage: true,
      animations: "disabled",
    });
    if (width < 768) {
      await page
        .getByRole("button", { name: "باز کردن منو", exact: true })
        .click();
      await expect(
        page.getByRole("navigation", { name: "منوی اصلی موبایل", exact: true }),
      ).toBeVisible();
      await page.keyboard.press("Escape");
    }
  });
}
