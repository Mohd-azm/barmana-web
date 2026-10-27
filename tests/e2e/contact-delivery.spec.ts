import { test, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";

async function completeForm(page: import("@playwright/test").Page) {
  await page.goto("/contact?topic=consultation");
  const form = page.locator(".contact-form");
  await form.getByLabel("نام و نام خانوادگی").fill("کاربر آزمون");
  await form.getByLabel("شماره همراه").fill("۰۹۱۲۳۴۵۶۷۸۹");
  await form.getByLabel("ایمیل").fill("test@example.com");
  await form
    .getByLabel("کمی درباره درخواست‌تان بنویسید")
    .fill("درخواست آزمایشی برای بررسی ارتباط فرم با سرویس ارسال");
  return form;
}

test("email form exposes a pending state, prevents double submission and shows a real acceptance receipt", async ({
  page,
}) => {
  let calls = 0;
  await page.route("**/api/contact", async (route) => {
    calls++;
    const data = route.request().postDataJSON();
    expect(data.kind).toBe("contact");
    expect(data.sourcePath).toBe("/contact");
    expect(data).not.toHaveProperty("to");
    expect(data).not.toHaveProperty("from");
    await new Promise((resolve) => setTimeout(resolve, 600));
    await route.fulfill({
      status: 202,
      json: { status: "accepted", requestId: data.requestId },
    });
  });
  const form = await completeForm(page);
  await form
    .getByRole("button", { name: "ارسال درخواست", exact: true })
    .click();
  await expect(
    form.getByRole("button", { name: "ارسال درخواست", exact: true }),
  ).toBeDisabled();
  await expect(form.getByRole("status")).toContainText("پذیرفته شد");
  await expect(form.locator(".contact-request-id")).toHaveText(/[0-9a-f-]{36}/);
  expect(calls).toBe(1);
  expect(
    await page.evaluate(() => [localStorage.length, sessionStorage.length]),
  ).toEqual([0, 0]);
});

test("SMTP/network failure preserves visitor inputs and never displays an acceptance message", async ({
  page,
}) => {
  await page.route("**/api/contact", (route) =>
    route.fulfill({
      status: 503,
      json: {
        code: "unavailable",
        message: "ارسال ایمیل در دسترس نیست؛ دوباره تلاش کنید.",
      },
    }),
  );
  const form = await completeForm(page);
  await form
    .getByRole("button", { name: "ارسال درخواست", exact: true })
    .click();
  await expect(form.getByRole("alert")).toContainText("در دسترس نیست");
  await expect(form.getByLabel("نام و نام خانوادگی")).toHaveValue(
    "کاربر آزمون",
  );
  await expect(
    form.getByRole("button", { name: "ارسال درخواست", exact: true }),
  ).toBeEnabled();
  await expect(form.getByRole("status")).not.toContainText("پذیرفته شد");
});

test("server field errors and rate limits are presented accessibly without losing the request", async ({
  page,
}) => {
  let count = 0;
  await page.route("**/api/contact", (route) => {
    count++;
    return route.fulfill({
      status: count === 1 ? 422 : 429,
      json:
        count === 1
          ? {
              errors: { email: "ایمیل را اصلاح کنید." },
              message: "اطلاعات فرم را اصلاح کنید.",
            }
          : {
              code: "rate_limit",
              message: "تعداد درخواست‌ها زیاد است؛ چند دقیقه دیگر تلاش کنید.",
            },
    });
  });
  const form = await completeForm(page);
  await form
    .getByRole("button", { name: "ارسال درخواست", exact: true })
    .click();
  await expect(form.getByLabel("ایمیل")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await form.getByLabel("ایمیل").fill("second@example.com");
  await form
    .getByRole("button", { name: "ارسال درخواست", exact: true })
    .click();
  await expect(form.getByRole("alert")).toContainText(
    "تعداد درخواست‌ها زیاد است",
  );
  await expect(
    form.getByLabel("کمی درباره درخواست‌تان بنویسید"),
  ).not.toHaveValue("");
});

test("a mobile email receipt wraps correctly and keeps the form within a 320px screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.route("**/api/contact", async (route) => {
    const data = route.request().postDataJSON();
    await route.fulfill({
      status: 202,
      json: { status: "accepted", requestId: data.requestId },
    });
  });
  const form = await completeForm(page);
  await form
    .getByRole("button", { name: "ارسال درخواست", exact: true })
    .click();
  await expect(form.getByRole("status")).toContainText("پذیرفته شد");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
  ).toBe(false);
  await mkdir("docs/screenshots/contact-delivery", { recursive: true });
  await page.screenshot({
    path: "docs/screenshots/contact-delivery/accepted-320.png",
    fullPage: true,
  });
});
