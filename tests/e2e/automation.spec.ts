import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";
test.describe.configure({ mode: "serial" });
async function login(page: Page) {
  await page.goto("/admin/login");
  await page
    .getByLabel("نام کاربری", { exact: true })
    .fill("content-test-admin");
  await page
    .getByLabel("رمز عبور", { exact: true })
    .fill(process.env.AUTOMATION_TEST_PASSWORD!);
  await page.getByRole("button", { name: "ورود به پنل", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
}
test("automation public forms: Persian and English requests require consent, persist in the real backend and keep attribution private", async ({
  page,
  request,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const language of ["fa", "en"]) {
    await page.goto(
      language === "fa"
        ? "/مقاله-آزمایشی-فرم-فارسی"
        : "/english-lead-form-acceptance-article",
    );
    const form = page.locator(".article-lead-form");
    await expect(form).toBeVisible();
    await expect(page.locator("h1")).toHaveCount(1);
    await form
      .getByRole("button", {
        name: language === "fa" ? "ثبت درخواست" : "Send request",
        exact: true,
      })
      .click();
    await expect(form.locator('[aria-invalid="true"]').first()).toBeVisible();
    await form
      .getByLabel(language === "fa" ? "نام و نام خانوادگی" : "Full name", {
        exact: false,
      })
      .fill(language === "fa" ? "متقاضی آزمون فارسی" : "English Test Request");
    await form
      .getByLabel(language === "fa" ? "شماره تماس" : "Phone number", {
        exact: false,
      })
      .fill(language === "fa" ? "+989123456789" : "+442079460123");
    await form
      .getByLabel(language === "fa" ? "ایمیل" : "Email address", {
        exact: false,
      })
      .fill(
        language === "fa"
          ? "fa-acceptance@example.com"
          : "en-acceptance@example.com",
      );
    await form
      .getByLabel(
        language === "fa"
          ? "نام شرکت یا مجموعه (اختیاری)"
          : "Company or organization (optional)",
        { exact: true },
      )
      .fill("=1+1");
    await form
      .getByLabel(
        language === "fa"
          ? "توضیحات درخواست یا پروژه"
          : "Tell us about your request or project",
        { exact: false },
      )
      .fill(
        language === "fa"
          ? "درخواست آزمایشی محلی برای بررسی ثبت پایدار و پیگیری امن اطلاعات."
          : "This is a local acceptance request to verify consent and private follow-up.",
      );
    await form.locator('input[name="consent"]').check();
    await page.waitForTimeout(2100);
    const saved = page.waitForResponse(
      (r) =>
        r.url().endsWith("/api/article-leads") &&
        r.request().method() === "POST",
    );
    await form
      .getByRole("button", {
        name: language === "fa" ? "ثبت درخواست" : "Send request",
        exact: true,
      })
      .click();
    const response = await saved;
    expect(response.status()).toBe(201);
    await expect(
      page.getByRole("status").filter({
        hasText:
          language === "fa"
            ? "درخواست شما ثبت شد"
            : "Your request has been saved",
      }),
    ).toBeVisible();
  }
  expect((await request.get("/api/admin/leads")).status()).toBe(401);
  expect((await request.get("/api/admin/leads?format=csv")).status()).toBe(401);
  expect(
    (
      await request.post("/api/article-leads", {
        data: {},
        headers: { Origin: "https://attacker.example" },
      })
    ).status(),
  ).toBe(403);
  expect(errors).toEqual([]);
});
test("automation admin leads: search, status, assignment, note history and spreadsheet-safe export use real records", async ({
  page,
}) => {
  await login(page);
  await page.getByRole("link", { name: /درخواست‌ها \(/ }).click();
  await expect(
    page.getByRole("heading", {
      name: "درخواست‌های مشاوره و همکاری",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator(".lead-list-card")).toHaveCount(2);
  await page
    .getByLabel("جست‌وجوی درخواست", { exact: true })
    .fill("English Test");
  await page
    .getByRole("button", { name: "جست‌وجو و به‌روزرسانی", exact: true })
    .click();
  await expect(page.locator(".lead-list-card")).toHaveCount(1);
  await page
    .getByRole("button", { name: "مشاهده و پیگیری", exact: true })
    .click();
  await expect(page.locator(".lead-detail")).toContainText(
    "English lead form acceptance article",
  );
  await expect(page.locator(".lead-detail")).toContainText("انگلیسی");
  await page
    .getByRole("combobox", { name: "وضعیت درخواست", exact: true })
    .selectOption("reviewing");
  await page
    .getByRole("combobox", { name: "مسئول پیگیری", exact: true })
    .selectOption({ label: "مدیر آزمون محتوا" });
  await page
    .getByLabel("یادداشت داخلی", { exact: true })
    .fill("<script>window.attack=1</script> یادداشت ساده آزمون");
  await page.getByRole("button", { name: "ذخیره پیگیری", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "پیگیری ذخیره شد" }),
  ).toBeVisible();
  await expect(page.locator(".lead-detail ol")).toContainText(
    "<script>window.attack=1</script>",
  );
  expect(await page.evaluate(() => Object.hasOwn(window, "attack"))).toBe(
    false,
  );
  const csv = await page.request.get("/api/admin/leads?format=csv");
  expect(csv.status()).toBe(200);
  expect(csv.headers()["content-type"]).toContain("text/csv");
  expect(await csv.text()).toContain("'=1+1");
  await page.reload();
  await expect(
    page.locator(".lead-list-card").filter({ hasText: "English Test Request" }),
  ).toContainText("در حال بررسی");
});
test("automation dashboard: owner topics, independent clocks, no unconfigured activation, order, removal and import deduplication", async ({
  page,
}) => {
  await login(page);
  await page.getByRole("link", { name: "انتشار خودکار", exact: true }).click();
  await expect(
    page.getByRole("heading", {
      name: "مدیریت انتشار خودکار مقالات",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator(".automation-campaign")).toHaveCount(2);
  await expect(page.getByText("Asia/Tehran", { exact: true })).toBeVisible();
  await expect(page.getByText("Europe/London", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "فعال‌سازی کمپین", exact: true }).first(),
  ).toBeDisabled();
  const persian = page.getByRole("region", {
    name: "برنامه فارسی",
    exact: true,
  });
  await persian.getByLabel("ساعت محلی انتشار", { exact: true }).fill("13:15");
  await persian
    .getByRole("button", { name: "ذخیره تنظیمات", exact: true })
    .click();
  await expect(
    persian.getByLabel("ساعت محلی انتشار", { exact: true }),
  ).toHaveValue("13:15");
  await expect(
    page
      .getByRole("region", { name: "برنامه انگلیسی", exact: true })
      .getByLabel("ساعت محلی انتشار", { exact: true }),
  ).toHaveValue("12:00");
  const before = await page.locator(".automation-topic h3").first().innerText();
  await page
    .locator(".automation-topic")
    .first()
    .getByRole("button", { name: "پایین‌تر", exact: true })
    .click();
  await expect(page.locator(".automation-topic h3").first()).not.toHaveText(
    before,
  );
  const target = page.locator(".automation-topic").first();
  page.once("dialog", (d) => d.accept());
  await target.getByRole("button", { name: "خروج از صف", exact: true }).click();
  await expect(target.getByText(/خارج از صف/).first()).toBeVisible();
  await target
    .getByRole("button", { name: "تلاش مجدد یا بازگردانی", exact: true })
    .click();
  await expect(target.getByText(/در صف/).first()).toBeVisible();
  await page
    .getByLabel("فایل موضوعات", { exact: true })
    .setInputFiles("assets/content/owner-topics-20261117.txt");
  await page.getByRole("button", { name: "ثبت موضوعات", exact: true }).click();
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "0 عنوان ثبت شد؛ 60 عنوان قبلاً موجود بود." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "موضوعات بعدی", exact: true }).click();
  await expect(
    page.getByRole("navigation", { name: "صفحه‌بندی موضوعات", exact: true }),
  ).toContainText("2 از 6");
  const snapshot = await (
    await page.request.get("/api/admin/automation")
  ).json();
  expect(snapshot.topics).toHaveLength(60);
  expect(
    snapshot.campaigns.every((c: { active: boolean }) => c.active === false),
  ).toBe(true);
  expect(
    snapshot.jobs.filter(
      (j: { kind: string }) => j.kind === "prepare" || j.kind === "publish",
    ),
  ).toHaveLength(0);
  expect(
    snapshot.jobs.filter((j: { kind: string }) => j.kind === "lead_email"),
  ).toHaveLength(2);
  expect(snapshot.provider.ready).toBe(false);
});
test("automation responsive and accessibility: bilingual forms and private dashboards at 375, 768 and 1440 pixels", async ({
  page,
}) => {
  await login(page);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await mkdir("docs/screenshots/automation", { recursive: true });
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const [path, name] of [
      ["/admin/automation", "dashboard"],
      ["/admin/leads", "leads"],
      ["/مقاله-آزمایشی-فرم-فارسی", "article-fa"],
      ["/english-lead-form-acceptance-article", "article-en"],
    ]) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await expect(page.locator("h1")).toHaveCount(1);
      if (name.startsWith("article"))
        await page.locator(".article-lead-section").scrollIntoViewIfNeeded();
      const audit = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(
        audit.violations,
        JSON.stringify(
          audit.violations.map((v) => ({
            id: v.id,
            nodes: v.nodes.map((n) => n.target),
          })),
        ),
      ).toEqual([]);
      await page.evaluate(() => {
        (document.activeElement as HTMLElement)?.blur();
        window.scrollTo(0, 0);
      });
      await page.screenshot({
        path: `docs/screenshots/automation/${name}-${width}.png`,
        fullPage: true,
      });
    }
  }
  expect(errors).toEqual([]);
});
