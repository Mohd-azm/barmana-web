import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { expectProjectWebsiteActionsInsideCards } from "./portfolio-assertions";
import { mkdir } from "node:fs/promises";
import {
  companyContact,
  companyStatistics,
} from "../../src/content/company-profile";

test.setTimeout(60_000);
const fa = (value: number) => new Intl.NumberFormat("fa-IR").format(value);
async function next(page: Page) {
  await page.getByRole("button", { name: "مرحله بعد", exact: true }).click();
}
async function menuEstimate(page: Page) {
  await page.goto("/pricing-calculator?project=digital-menu");
  await next(page);
  await page.getByRole("radio", { name: /کدنویسی اختصاصی/ }).check();
  await next(page);
  await page.getByRole("checkbox", { name: /اتصال به چت‌بات هوشمند/ }).check();
  await expect(
    page.getByRole("checkbox", { name: /^قابلیت‌های هوش مصنوعی/ }),
  ).toBeChecked();
  await next(page);
  await page.getByRole("radio", { name: /متوسط/ }).check();
  await page
    .getByRole("button", { name: "مشاهده برآورد", exact: true })
    .click();
}
async function fillRequest(page: Page) {
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("نام و نام خانوادگی").fill("آزمون محاسبه‌گر");
  await dialog.getByLabel("شماره همراه").fill("۰۹۱۲۳۴۵۶۷۸۹");
  await dialog
    .getByLabel("کمی درباره درخواست‌تان بنویسید")
    .fill(
      "این پیام صرفاً داده آزمون خودکار است و به ایمیل واقعی ارسال نمی‌شود.",
    );
  return dialog;
}

test("sales: project totals are derived consistently and new completed projects expose verified safe website links", async ({
  page,
}) => {
  for (const path of ["/", "/about"]) {
    await page.goto(path);
    await expect(page.locator(".company-stats .stat-card strong")).toHaveText([
      fa(companyStatistics.profileTotal),
      fa(companyStatistics.active),
      fa(companyStatistics.directCompleted),
      fa(companyStatistics.teamEngagements),
    ]);
  }
  await page.goto("/portfolio");
  await expect(
    page.getByRole("button", { name: /^همه پروژه‌ها و سوابق/ }),
  ).toContainText("۳۴");
  await expect(
    page.getByRole("button", { name: /^پروژه‌های بارمانا/ }),
  ).toContainText("۱۳");
  for (const [id, url, title] of [
    ["kth", "https://kthpart.ir/", "KTH"],
    ["lalezar", "https://lalezar-parse.ir/", "لاله‌زار"],
  ]) {
    await page.goto(`/portfolio/${id}`);
    await expect(page.locator("h1")).toContainText(title);
    await expect(
      page.locator(".project-detail-cover figcaption"),
    ).toContainText("نمای واقعی");
    const link = page.getByRole("link", {
      name: new RegExp(
        `مشاهده وب‌سایت ${id === "kth" ? "KTH" : "لاله‌زار پارسه"}`,
      ),
    });
    await expect(link).toHaveAttribute("href", url);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    await expect(page.locator(".source-reference")).toContainText("تأیید");
  }
  await page.goto("/portfolio");
  await expect(
    page.locator(".project-listing-card>.project-website-link"),
  ).toHaveCount(2);
  await expectProjectWebsiteActionsInsideCards(page);
});
test("sales: direct consultation has a telephone link and never opens the project form, including mobile navigation", async ({
  page,
}) => {
  await page.goto("/");
  const header = page.locator("header.site-header");
  await expect(
    header.getByRole("link", { name: "مشاوره رایگان", exact: true }),
  ).toHaveAttribute("href", companyContact.phoneHref);
  await expect(
    header.getByRole("button", { name: "مشاوره رایگان", exact: true }),
  ).toHaveCount(0);
  await header
    .getByRole("button", { name: "شروع همکاری", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 375, height: 900 });
  await header
    .getByRole("button", { name: "باز کردن منو", exact: true })
    .click();
  await page.evaluate(() =>
    document.addEventListener(
      "click",
      (event) => {
        if ((event.target as Element)?.closest('a[href^="tel:"]'))
          event.preventDefault();
      },
      true,
    ),
  );
  const nav = page.getByRole("navigation", { name: "منوی اصلی موبایل" });
  await nav.getByRole("link", { name: "مشاوره رایگان", exact: true }).click();
  await expect(nav).toBeHidden();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
test("sales: calculator enforces relevant methods, expands dependencies and preserves compatible choices on return", async ({
  page,
}) => {
  await page.goto("/pricing-calculator");
  await next(page);
  await expect(
    page.locator(".calculator-card").getByRole("alert"),
  ).toContainText("نوع پروژه");
  await page.getByRole("radio", { name: /اپلیکیشن موبایل/ }).check();
  await next(page);
  await expect(page.getByRole("radio", { name: /وردپرس/ })).toHaveCount(0);
  await page.getByRole("radio", { name: /کدنویسی اختصاصی/ }).check();
  await next(page);
  await page.getByRole("checkbox", { name: /درگاه پرداخت/ }).check();
  await expect(
    page.getByRole("checkbox", { name: /^فروشگاه اینترنتی یا ثبت سفارش/ }),
  ).toBeChecked();
  await page.getByRole("checkbox", { name: /نقش‌ها و سطح دسترسی/ }).check();
  await expect(
    page.getByRole("checkbox", { name: /^ثبت‌نام و ورود کاربران/ }),
  ).toBeChecked();
  await next(page);
  await page.getByRole("radio", { name: /پیشرفته/ }).check();
  await page.getByRole("button", { name: "مرحله قبل", exact: true }).click();
  await expect(
    page.getByRole("checkbox", { name: /درگاه پرداخت/ }),
  ).toBeChecked();
  await page
    .getByRole("checkbox", { name: /^فروشگاه اینترنتی یا ثبت سفارش/ })
    .uncheck();
  await expect(
    page.getByRole("checkbox", { name: /درگاه پرداخت/ }),
  ).not.toBeChecked();
  await next(page);
  await expect(page.getByRole("radio", { name: /پیشرفته/ })).toBeChecked();
  await page
    .getByRole("button", { name: "مشاهده برآورد", exact: true })
    .click();
  await expect(page.locator(".estimate-summary")).toContainText(
    "نیازمند بررسی و استعلام",
  );
  expect(
    await page.evaluate(() => ({
      local: localStorage.length,
      session: sessionStorage.length,
    })),
  ).toEqual({ local: 0, session: 0 });
});
test("sales: calculator summary is attached only with explicit consent and a single accepted request", async ({
  page,
}) => {
  await menuEstimate(page);
  await expect(page.locator(".estimate-summary")).toContainText(
    "۵٬۰۰۰٬۰۰۰ تومان",
  );
  await expect(page.locator(".estimate-summary")).toContainText(
    "هزینه کل این انتخاب‌ها نیست",
  );
  const requests: Record<string, unknown>[] = [];
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/contact", async (route) => {
    const data = route.request().postDataJSON();
    requests.push(data);
    await pending;
    await route.fulfill({
      status: 202,
      json: { status: "accepted", requestId: data.requestId },
    });
  });
  await page
    .getByRole("button", { name: "ارسال درخواست بررسی دقیق", exact: true })
    .click();
  const dialog = await fillRequest(page);
  const consent = dialog.getByRole("checkbox", { name: /مایلم این خلاصه/ });
  await expect(consent).not.toBeChecked();
  await consent.check();
  await dialog
    .getByRole("button", { name: "ارسال درخواست", exact: true })
    .click();
  try {
    const fields = dialog.locator("fieldset");
    await expect(fields).toHaveJSProperty("disabled", true);
    await expect(fields).toHaveAttribute("aria-busy", "true");
    for (const control of await fields
      .locator("input, select, textarea, button")
      .all())
      await expect(control).toBeDisabled();
    await expect.poll(() => requests.length).toBe(1);
    // Even a repeated submit event cannot bypass the in-flight guard.
    await dialog
      .locator("form")
      .evaluate((form) =>
        form.dispatchEvent(
          new Event("submit", { bubbles: true, cancelable: true }),
        ),
      );
    expect(requests).toHaveLength(1);
    expect(requests[0].estimateConsent).toBe(true);
    expect(requests[0].estimate).toMatchObject({
      projectType: "digital-menu",
      method: "custom",
      features: ["ai", "chatbot"],
      complexity: "medium",
    });
    expect(requests[0].service).toBe("digital-menu");
  } finally {
    release();
  }
  await expect(dialog.getByRole("status")).toContainText("پذیرفته شد");
});
test("sales: a request without consent omits selections and an interrupted network preserves the form", async ({
  page,
}) => {
  await menuEstimate(page);
  let data: Record<string, unknown> | undefined;
  await page.route("**/api/contact", async (route) => {
    data = route.request().postDataJSON();
    await route.abort("connectionfailed");
  });
  await page
    .getByRole("button", { name: "ارسال درخواست بررسی دقیق", exact: true })
    .click();
  const dialog = await fillRequest(page);
  await dialog
    .getByRole("button", { name: "ارسال درخواست", exact: true })
    .click();
  await expect(dialog.getByRole("alert")).toContainText("ارتباط");
  await expect(dialog.getByLabel("نام و نام خانوادگی")).toHaveValue(
    "آزمون محاسبه‌گر",
  );
  expect(data).not.toHaveProperty("estimate");
  expect(data).not.toHaveProperty("estimateConsent");
  await expect(dialog.getByRole("status")).not.toContainText("پذیرفته شد");
});
test("sales: digital menu offers a starting price, honest interactive preview, FAQ and the existing request flow", async ({
  page,
}) => {
  await page.goto("/services/digital-menu");
  await expect(page.locator(".menu-starting-price")).toContainText(
    "۵٬۰۰۰٬۰۰۰ تومان",
  );
  await expect(page.locator(".menu-feature-columns")).toContainText(
    "در قیمت شروع لحاظ نشده‌اند",
  );
  await expect(page.locator(".digital-menu-preview figcaption")).toContainText(
    "پروژه واقعی نیست",
  );
  await page.getByRole("button", { name: "خوراک", exact: true }).click();
  await expect(page.locator(".menu-demo-items")).toContainText("ساندویچ");
  await expect(page.locator(".menu-demo-items")).not.toContainText("لاته");
  await page
    .getByText("قیمت شروع شامل چه امکاناتی است؟", { exact: true })
    .click();
  await expect(
    page.getByText(/همه امکانات این صفحه در قیمت شروع وعده داده نمی‌شوند/),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "درخواست طراحی منوی دیجیتال", exact: true })
    .click();
  await expect(page.getByRole("dialog").getByLabel("زمینه همکاری")).toHaveValue(
    "digital-menu",
  );
});
test("sales: public article empty state, company identity and SEO routes remain truthful", async ({
  page,
}) => {
  await page.goto("/blog");
  await expect(page.locator(".blog-card")).toHaveCount(0);
  await expect(page.locator(".blog-reading-paths a")).toHaveCount(3);
  await page.getByRole("searchbox").fill("عبارت پیدا نشدنی");
  await expect(page.locator(".empty-state")).toContainText("مقاله‌ای پیدا نشد");
  await page
    .getByRole("button", { name: "پاک کردن فیلترها", exact: true })
    .click();
  await page.goto("/about");
  await expect(page.locator(".company-legal-name")).toContainText(
    "بارمان علوم گستر",
  );
  await expect(page.locator(".about-specialties article")).toHaveCount(4);
  await expect(page.locator(".process-step")).toHaveCount(4);
  const map = await page.request.get("/sitemap.xml");
  const xml = await map.text();
  for (const path of [
    "/pricing-calculator",
    "/services/digital-menu",
    "/portfolio/kth",
    "/portfolio/lalezar",
  ])
    expect(xml).toContain(path);
  expect(xml).not.toContain("unit-only");
  expect((await page.request.get("/blog/unpublished-article")).status()).toBe(
    404,
  );
});
for (const path of ["/pricing-calculator", "/services/digital-menu"]) {
  for (const width of [320, 375, 430, 768, 1024, 1280, 1440, 1920]) {
    test(`sales responsive: ${path} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      const failures: string[] = [];
      page.on("pageerror", (error) => failures.push(error.message));
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator("h1")).toHaveCount(1);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
      ).toBe(false);
      if (width === 375 || width === 1440) {
        const audit = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze();
        expect(audit.violations).toEqual([]);
      }
      await mkdir("docs/screenshots/sales/after", { recursive: true });
      await page.screenshot({
        path: `docs/screenshots/sales/after/${path.includes("digital-menu") ? "digital-menu" : "pricing"}-${width}.png`,
        fullPage: true,
      });
      expect(failures).toEqual([]);
    });
  }
}
