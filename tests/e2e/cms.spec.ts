import { test, expect, type Page } from "@playwright/test";
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
test.describe.configure({ mode: "serial" });
const titleFa = `مقاله آزمایشی فارسی ${Date.now()}`,
  titleEn = "English CMS acceptance article";
const contentFa =
  "این یک مقاله آزمایشی در محیط آزمون است. نیم‌فاصله، نشانه‌گذاری فارسی و ذخیره‌سازی پایدار محتوا در این متن بررسی می‌شوند. این محتوا برای انتشار در محیط تولید ساخته نشده است.";
const contentEn =
  "This is an English acceptance article in an isolated local test database. It validates secure publication, readable content and English URLs without publishing test content to the production website.";
async function saved(page: Page) {
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: /ذخیره شد|منتشر شد/ })
      .first(),
  ).toBeVisible({ timeout: 25000 });
}
async function media(page: Page, place: string, width = 1280) {
  await page.getByRole("button", { name: place, exact: true }).click();
  const dialog = page.getByRole("dialog");
  const buffer = await sharp({
    create: { width, height: 800, channels: 3, background: "#052847" },
  })
    .png()
    .toBuffer();
  await dialog
    .locator('input[type="file"]')
    .setInputFiles({ name: "acceptance.png", mimeType: "image/png", buffer });
  await expect(dialog.getByLabel("متن جایگزین", { exact: true })).toBeVisible();
  await dialog
    .getByLabel("متن جایگزین", { exact: true })
    .fill("تصویر آزمایشی CMS در پایگاه آزمون");
  await dialog.getByLabel("عنوان تصویر", { exact: true }).fill("رسانه آزمون");
  await dialog
    .getByLabel("توضیح زیر تصویر", { exact: true })
    .fill("این تصویر فقط برای آزمون ایجاد شده است.");
  await dialog
    .getByRole("button", { name: "انتخاب این تصویر", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
}
test("CMS access boundaries: anonymous APIs, CSRF, login page and private responses", async ({
  request,
  page,
}) => {
  expect((await request.get("/api/admin/articles")).status()).toBe(401);
  expect(
    (
      await request.post("/api/admin/login", {
        data: { username: "cms-test-admin", password: "invalid" },
        headers: { Origin: "https://attacker.example" },
      })
    ).status(),
  ).toBe(403);
  await page.goto("/admin/articles");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole("heading", { name: "ورود مدیر" })).toBeVisible();
  expect(
    (await request.get("/admin/login")).headers()["x-robots-tag"],
  ).toContain("noindex");
});
test("CMS real editorial lifecycle: login, rotation, taxonomy, Persian and English publication, media, revisions, SEO and 301", async ({
  page,
  request,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/admin/login");
  await page.getByLabel("نام کاربری", { exact: true }).fill("cms-test-admin");
  await page
    .getByLabel("رمز عبور", { exact: true })
    .fill(process.env.CMS_TEST_PASSWORD!);
  await page.getByRole("button", { name: "ورود به پنل" }).click();
  await expect(page).toHaveURL(/\/admin\/password$/);
  await page
    .getByLabel("رمز فعلی", { exact: true })
    .fill(process.env.CMS_TEST_PASSWORD!);
  await page
    .getByLabel("رمز جدید", { exact: true })
    .fill(process.env.CMS_TEST_FINAL_PASSWORD!);
  await page
    .getByLabel("تکرار رمز جدید", { exact: true })
    .fill(process.env.CMS_TEST_FINAL_PASSWORD!);
  await page.getByRole("button", { name: "ثبت رمز جدید" }).click();
  await expect(
    page.getByRole("heading", { name: "داشبورد محتوا" }),
  ).toBeVisible();
  const cookies = await page.context().cookies();
  const session = cookies.find((c) => c.name === "barmana_admin")!;
  expect(session.httpOnly).toBe(true);
  expect(session.sameSite).toBe("Strict");
  await page
    .getByRole("link", { name: "دسته‌بندی و برچسب", exact: true })
    .click();
  await page.getByLabel("عنوان", { exact: true }).fill("فناوری آزمون");
  await page.getByRole("button", { name: "افزودن", exact: true }).click();
  await expect(page.locator(".cms-taxonomy-list")).toContainText(
    "فناوری آزمون",
  );
  await page.getByLabel("عنوان", { exact: true }).fill("برچسب آزمون");
  await page.getByLabel("نوع", { exact: true }).selectOption("tag");
  await page.getByRole("button", { name: "افزودن", exact: true }).click();
  await expect(page.locator(".cms-taxonomy-list")).toContainText("برچسب آزمون");
  await page.goto("/admin/articles/new");
  await page.getByLabel("عنوان مقاله", { exact: true }).fill(titleFa);
  await page
    .getByLabel("خلاصه مقاله", { exact: true })
    .fill(
      "خلاصه مقاله فارسی آزمایشی برای بررسی عملکرد واقعی پنل مدیریت محتوا و سئوی فنی سایت.",
    );
  await page
    .getByLabel("دسته‌بندی", { exact: true })
    .selectOption({ label: "فناوری آزمون" });
  await page
    .getByRole("textbox", { name: "متن مقاله", exact: true })
    .fill(contentFa);
  await page.getByLabel("برچسب آزمون", { exact: true }).check();
  await saved(page);
  const draftId = page.url().split("/").pop()!,
    slugFa = await page
      .getByLabel("نامک و آدرس مقاله", { exact: true })
      .inputValue();
  expect((await request.get(`/${encodeURIComponent(slugFa)}`)).status()).toBe(
    404,
  );
  await media(page, "انتخاب تصویر شاخص");
  await saved(page);
  await page.getByRole("textbox", { name: "متن مقاله", exact: true }).click();
  await page.keyboard.press("Control+End");
  await media(page, "افزودن تصویر", 320);
  await page.locator(".cms-tiptap figure img").click();
  await page.getByRole("button", { name: "وسط‌چین", exact: true }).click();
  await expect(page.locator(".cms-tiptap figure")).toHaveCSS(
    "text-align",
    "center",
  );
  await expect(page.locator(".cms-tiptap figure img")).toHaveCSS(
    "display",
    "inline-block",
  );
  await saved(page);
  await page.locator(".cms-block-outline summary").click();
  expect(
    await page.locator(".cms-block-outline li").count(),
  ).toBeGreaterThanOrEqual(2);
  const blockBefore = await page
    .locator(".cms-block-outline li")
    .first()
    .innerText();
  await page
    .getByRole("button", { name: "بلوک 1 به پایین", exact: true })
    .click();
  expect(
    await page.locator(".cms-block-outline li").first().innerText(),
  ).not.toBe(blockBefore);
  await page
    .getByRole("button", { name: "بلوک 2 به بالا", exact: true })
    .click();
  await page.getByRole("button", { name: "جدول", exact: true }).click();
  await expect(page.locator(".cms-tiptap table")).toBeVisible();
  await page.getByRole("button", { name: "واگرد", exact: true }).click();
  await expect(page.locator(".cms-tiptap table")).not.toBeVisible();
  await page.getByRole("button", { name: "ازنو", exact: true }).click();
  await expect(page.locator(".cms-tiptap table")).toBeVisible();
  for (let i = 0; i < 3; i++) {
    await page.locator(".cms-tiptap th p").nth(i).click();
    await page.keyboard.type(`عنوان ستون ${i + 1}`);
  }
  await saved(page);
  await page.getByRole("button", { name: "پیش‌نمایش", exact: true }).click();
  await expect(page.locator(".cms-preview-notice")).toBeVisible();
  const figure = page.locator(".cms-prose figure");
  await expect(figure).toHaveCSS("text-align", "center");
  const figureBox = await figure.boundingBox(),
    imageBox = await figure.locator("img").boundingBox();
  expect(figureBox).not.toBeNull();
  expect(imageBox).not.toBeNull();
  expect(
    Math.abs(
      imageBox!.x + imageBox!.width / 2 - figureBox!.x - figureBox!.width / 2,
    ),
  ).toBeLessThan(2);
  await expect(
    page.getByRole("heading", { level: 1, name: titleFa }),
  ).toBeVisible();
  await page.getByRole("link", { name: "بازگشت به ویرایشگر" }).click();
  await page.getByRole("button", { name: "انتشار مقاله", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "مقاله منتشر شد" }),
  ).toBeVisible();
  let response = await request.get(`/${encodeURIComponent(slugFa)}`);
  expect(response.status()).toBe(200);
  let html = await response.text();
  expect(html).toContain(contentFa);
  expect(html).toContain('<figure style="text-align:center">');
  expect(html).toContain('"@type":"BlogPosting"');
  expect(html).toContain('"@type":"BreadcrumbList"');
  expect(html).toContain('name="twitter:card"');
  expect(html).toContain('rel="canonical"');
  expect(html).not.toContain("onclick=");
  expect(await (await request.get("/sitemap.xml")).text()).toContain(
    encodeURIComponent(slugFa),
  );
  await page.getByLabel("عدم ایندکس این مقاله", { exact: true }).check();
  await saved(page);
  await page.getByRole("button", { name: "انتشار مقاله", exact: true }).click();
  await saved(page);
  expect(await (await request.get("/sitemap.xml")).text()).not.toContain(
    encodeURIComponent(slugFa),
  );
  expect(
    await (await request.get(`/${encodeURIComponent(slugFa)}`)).text(),
  ).toMatch(/name="robots" content="noindex/);
  await page.getByLabel("عدم ایندکس این مقاله", { exact: true }).uncheck();
  await saved(page);
  await page.getByRole("button", { name: "انتشار مقاله", exact: true }).click();
  await saved(page);
  await page
    .getByLabel("عنوان مقاله", { exact: true })
    .fill("این تغییر هنوز منتشر نشده است");
  await saved(page);
  html = await (await request.get(`/${encodeURIComponent(slugFa)}`)).text();
  expect(html).toContain(titleFa);
  expect(html).not.toContain("این تغییر هنوز منتشر نشده است");
  await page
    .getByLabel("نامک و آدرس مقاله", { exact: true })
    .fill("نامک-جدید-آزمون-فارسی");
  await saved(page);
  expect(
    (
      await request.get(`/${encodeURIComponent(slugFa)}`, { maxRedirects: 0 })
    ).status(),
  ).toBe(200);
  await page.getByRole("button", { name: "انتشار مقاله", exact: true }).click();
  await saved(page);
  response = await request.get(`/${encodeURIComponent(slugFa)}`, {
    maxRedirects: 0,
  });
  expect(response.status()).toBe(301);
  expect(
    new URL(response.headers().location, "http://127.0.0.1:3316").origin,
  ).toBe("http://127.0.0.1:3316");
  const poisoned = await request.get(`/${encodeURIComponent(slugFa)}`, {
    maxRedirects: 0,
    headers: {
      "X-Forwarded-Host": "attacker.example",
      "X-Forwarded-Proto": "http",
    },
  });
  expect(poisoned.status()).toBe(301);
  expect(
    new URL(poisoned.headers().location, "http://127.0.0.1:3316").origin,
  ).toBe("http://127.0.0.1:3316");
  expect(decodeURIComponent(response.headers().location)).toContain(
    "نامک-جدید-آزمون-فارسی",
  );
  const me = await page.request.get("/api/admin/me"),
    identity = await me.json();
  expect(
    (
      await page.request.put(`/api/admin/articles/${draftId}`, {
        data: { title: "forged" },
        headers: { Origin: "http://127.0.0.1:3316" },
      })
    ).status(),
  ).toBe(403);
  const article = await (
    await page.request.get(`/api/admin/articles/${draftId}`)
  ).json();
  const bad = await page.request.put(`/api/admin/articles/${draftId}`, {
    data: {
      ...article,
      tagIds: article.tags.map((t: { id: string }) => t.id),
      intent: "save",
      document: {
        type: "doc",
        content: [{ type: "script", text: "alert(1)" }],
      },
    },
    headers: {
      Origin: "http://127.0.0.1:3316",
      "X-CSRF-Token": identity.csrfToken,
    },
  });
  expect(bad.status()).toBe(422);
  const group = crypto.randomUUID();
  await page.getByLabel("گروه ترجمه مشترک", { exact: true }).fill(group);
  await saved(page);
  await page.getByRole("button", { name: "انتشار مقاله", exact: true }).click();
  await saved(page);
  await page.goto("/admin/articles/new");
  await page.getByLabel("زبان مقاله", { exact: true }).selectOption("en");
  await page.getByLabel("عنوان مقاله", { exact: true }).fill(titleEn);
  await page
    .getByLabel("خلاصه مقاله", { exact: true })
    .fill(
      "An English summary for the CMS acceptance workflow in an isolated test environment.",
    );
  await page
    .getByLabel("دسته‌بندی", { exact: true })
    .selectOption({ label: "فناوری آزمون" });
  await page
    .getByRole("textbox", { name: "متن مقاله", exact: true })
    .fill(contentEn);
  await page.getByLabel("گروه ترجمه مشترک", { exact: true }).fill(group);
  await media(page, "انتخاب تصویر شاخص");
  await saved(page);
  await page.getByRole("button", { name: "انتشار مقاله", exact: true }).click();
  await saved(page);
  const enId = page.url().split("/").pop()!,
    slugEn = await page
      .getByLabel("نامک و آدرس مقاله", { exact: true })
      .inputValue();
  expect(slugEn).toBe("english-cms-acceptance-article");
  await page.goto(`/${slugEn}`);
  await expect(page.locator('main[lang="en"][dir="ltr"]')).toBeVisible();
  response = await request.get(`/${slugEn}`);
  html = await response.text();
  expect(html).toContain(contentEn);
  expect(html).toContain('hrefLang="fa"');
  await mkdir("docs/screenshots/cms", { recursive: true });
  await page.screenshot({
    path: "docs/screenshots/cms/article-en-1440.png",
    fullPage: true,
  });
  await page.goto("/blog");
  await page
    .getByRole("searchbox", { name: "جست‌وجو در مقالات" })
    .fill("English");
  await expect(page.locator(".blog-grid")).toContainText(titleEn);
  await page
    .getByRole("searchbox", { name: "جست‌وجو در مقالات" })
    .fill("nomatchcms123");
  await expect(
    page.getByRole("heading", { name: "مقاله‌ای پیدا نشد" }),
  ).toBeVisible();
  await page.goto(`/admin/articles/${enId}`);
  page.once("dialog", (d) => d.accept());
  await page
    .getByLabel("تغییر وضعیت", { exact: true })
    .selectOption("disabled");
  await page.getByRole("button", { name: "اعمال وضعیت", exact: true }).click();
  await saved(page);
  expect((await request.get(`/${slugEn}`)).status()).toBe(404);
  await page.getByRole("button", { name: "انتشار مقاله", exact: true }).click();
  await saved(page);
  expect((await request.get(`/${slugEn}`)).status()).toBe(200);
  await page
    .getByRole("button", { name: "نمایش نسخه‌های قبلی", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "بازیابی", exact: true }).first(),
  ).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page
    .getByRole("button", { name: "بازیابی", exact: true })
    .first()
    .click();
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "نسخه قبلی به‌عنوان پیش‌نویس بازیابی شد" }),
  ).toBeVisible();
  expect((await request.get(`/${slugEn}`)).status()).toBe(404);
  await page.getByRole("button", { name: "انتشار مقاله", exact: true }).click();
  await saved(page);
  await page.goto("/admin/articles");
  page.once("dialog", (d) => d.accept());
  await page
    .locator(".cms-article-row")
    .filter({ hasText: titleEn })
    .getByRole("button", { name: "حذف", exact: true })
    .click();
  await expect(
    page.locator(".cms-article-row").filter({ hasText: titleEn }),
  ).not.toBeVisible();
  expect((await request.get(`/${slugEn}`)).status()).toBe(410);
  await page.getByLabel("فیلتر وضعیت", { exact: true }).selectOption("trash");
  await page
    .locator(".cms-article-row")
    .filter({ hasText: titleEn })
    .getByRole("button", { name: "بازگردانی به پیش‌نویس", exact: true })
    .click();
  await page.goto(`/admin/articles/${enId}`);
  await page.getByRole("button", { name: "انتشار مقاله", exact: true }).click();
  await saved(page);
  expect((await request.get(`/${slugEn}`)).status()).toBe(200);
  await page.getByRole("button", { name: "خروج", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  expect((await page.request.get("/api/admin/articles")).status()).toBe(401);
  expect(errors).toEqual([]);
});
test("CMS responsive and accessible public reading and admin editor at 375, 768 and 1440", async ({
  page,
}) => {
  await page.request.post("/api/admin/login", {
    data: {
      username: "cms-test-admin",
      password: process.env.CMS_TEST_FINAL_PASSWORD,
    },
    headers: { Origin: "http://127.0.0.1:3316" },
  });
  const all = (await (
    await page.request.get("/api/admin/articles")
  ).json()) as { id: string; slug: string; language: string; status: string }[];
  const fa = all.find((a) => a.language === "fa" && a.status === "published")!;
  const en = all.find((a) => a.language === "en" && a.status === "published")!;
  expect(fa).toBeTruthy();
  expect(en).toBeTruthy();
  await mkdir("docs/screenshots/cms", { recursive: true });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const [name, path] of [
      ["dashboard", "/admin"],
      ["editor", `/admin/articles/${fa.id}`],
      ["article-fa", `/${encodeURIComponent(fa.slug)}`],
      ["article-en", `/${en.slug}`],
      ["blog", "/blog"],
    ]) {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
      await page.screenshot({
        path: `docs/screenshots/cms/${name}-${width}.png`,
        fullPage: true,
      });
      if (width === 1440) {
        const axe = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze();
        expect(axe.violations).toEqual([]);
      }
    }
  }
  expect(errors).toEqual([]);
});
test("CMS autosave failure preserves edits and an explicit retry persists the real record", async ({
  page,
}) => {
  await page.request.post("/api/admin/login", {
    data: {
      username: "cms-test-admin",
      password: process.env.CMS_TEST_FINAL_PASSWORD,
    },
    headers: { Origin: "http://127.0.0.1:3316" },
  });
  const records = (await (
    await page.request.get("/api/admin/articles")
  ).json()) as { id: string; language: string }[];
  const article = records.find((a) => a.language === "fa")!;
  await page.goto(`/admin/articles/${article.id}`);
  const edited = "این تغییر پس از قطع شبکه حفظ می‌شود";
  await page.route(`**/api/admin/articles/${article.id}`, (route) =>
    route.request().method() === "PUT"
      ? route.abort("failed")
      : route.continue(),
  );
  await page.getByLabel("عنوان مقاله", { exact: true }).fill(edited);
  await expect(
    page.getByRole("alert").filter({ hasText: "ارتباط برقرار نشد" }),
  ).toBeVisible({ timeout: 15000 });
  await expect(page.getByLabel("عنوان مقاله", { exact: true })).toHaveValue(
    edited,
  );
  await page.unroute(`**/api/admin/articles/${article.id}`);
  await page
    .getByRole("button", { name: "ذخیره پیش‌نویس", exact: true })
    .click();
  await saved(page);
  const persisted = await (
    await page.request.get(`/api/admin/articles/${article.id}`)
  ).json();
  expect(persisted.title).toBe(edited);
  expect(persisted.status).toBe("published");
  const publicPage = await page.request.get("/نامک-جدید-آزمون-فارسی");
  expect(await publicPage.text()).not.toContain(edited);
});
