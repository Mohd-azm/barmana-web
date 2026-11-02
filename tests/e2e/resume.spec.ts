import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";
import { portfolio, services } from "../../src/content/site";
import { companyContact, brandAssets } from "../../src/content/company-profile";

test.setTimeout(60_000);
const routes = ["", "services", "portfolio", "about", "blog", "contact"];
for (const route of routes) {
  test(`resume: ${route || "home"} uses the official brand and contacts on desktop and mobile`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    for (const width of [1440, 375]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(`/${route}`);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator(".brand-logo")).toHaveCount(2);
      for (const logo of await page.locator(".brand-logo img").all()) {
        await expect(logo).toHaveAttribute("src", brandAssets.mark);
        await expect(logo).toHaveAttribute("width", "48");
        await expect(logo).toHaveAttribute("height", "48");
        const ratio = await logo.evaluate((image) => {
          const rect = image.getBoundingClientRect();
          return rect.width / rect.height;
        });
        expect(ratio).toBeCloseTo(1, 2);
      }
      const footer = page.locator(".site-footer");
      await expect(
        footer.locator(`address a[href="${companyContact.phoneHref}"]`),
      ).toContainText(companyContact.phone);
      await expect(
        footer.locator(`a[href="${companyContact.mobileHref}"]`),
      ).toContainText(companyContact.mobile);
      await expect(
        footer.locator(`a[href="mailto:${companyContact.email}"]`),
      ).toContainText(companyContact.email);
      await expect(
        footer.locator('a[href="https://t.me/barmana_co"]'),
      ).toHaveCount(1);
      const canonical = new URL(
        (await page.locator('link[rel="canonical"]').getAttribute("href"))!,
      );
      expect(canonical.origin).toBe("https://bog.co.ir");
      expect(canonical.pathname).toBe(`/${route}`);
      expect(canonical.search).toBe("");
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
        "content",
        `https://bog.co.ir${brandAssets.openGraph}`,
      );
      await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
        "href",
        "/manifest.webmanifest",
      );
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      );
      expect(overflow).toBe(false);
      for (const image of await page.locator("img").all()) {
        await image.scrollIntoViewIfNeeded();
        await expect
          .poll(() =>
            image.evaluate(
              (e) =>
                (e as HTMLImageElement).complete &&
                (e as HTMLImageElement).naturalWidth > 0,
            ),
          )
          .toBe(true);
      }
      await page.evaluate(() => scrollTo(0, 0));
      await mkdir("docs/screenshots/resume", { recursive: true });
      await page.screenshot({
        path: `docs/screenshots/resume/${route || "home"}-${width}.png`,
        fullPage: true,
      });
      await page.locator("header .brand-logo").click();
      await expect(page).toHaveURL(/\/$/);
    }
    expect(errors).toEqual([]);
  });
}
test("resume: actual portfolio counts, origin filters, Persian search and pagination remain synchronized", async ({
  page,
}) => {
  await page.goto("/portfolio");
  const group = page.getByRole("group", { name: "فیلتر دسته‌بندی" });
  await expect(
    group.getByRole("button", { name: /^همه پروژه‌ها و سوابق/ }),
  ).toContainText("۳۴");
  await expect(
    group.getByRole("button", { name: /^پروژه‌های بارمانا/ }),
  ).toContainText("۱۳");
  await expect(
    group.getByRole("button", { name: /^سوابق اعضای تیم/ }),
  ).toContainText("۲۱");
  await expect(page.locator(".project-listing-card")).toHaveCount(8);
  await page.getByRole("button", { name: "صفحه بعد", exact: true }).click();
  await expect(page).toHaveURL(/page=2/);
  await group.getByRole("button", { name: /^پروژه‌های بارمانا/ }).click();
  await expect(page).not.toHaveURL(/page=/);
  await expect(page.getByRole("status")).toContainText("۱۳ پروژه و سابقه");
  await page.getByRole("button", { name: "صفحه بعد", exact: true }).click();
  await expect(page.locator(".project-listing-card")).toHaveCount(5);
  await expect(
    page.getByRole("button", { name: "صفحه بعد", exact: true }),
  ).toBeDisabled();
  await group.getByRole("button", { name: /^سوابق اعضای تیم/ }).click();
  await expect(page.getByRole("status")).toContainText("۲۱ پروژه و سابقه");
  await expect(page.locator(".project-provenance")).toHaveCount(8);
  await expect(page.locator(".project-provenance").first()).toContainText(
    "سابقه اجرایی عضو تیم",
  );
  await group.getByRole("button", { name: /^همه پروژه‌ها و سوابق/ }).click();
  await page.getByRole("searchbox").fill("عدل‌يار");
  await expect(page.locator(".project-listing-card")).toHaveCount(2);
  await page.getByRole("searchbox").fill("Flysos");
  await expect(page.locator(".project-listing-card")).toHaveCount(1);
  await expect(page.locator(".project-listing-card")).toContainText("فلای‌سوس");
  await page.reload();
  await expect(page.getByRole("searchbox")).toHaveValue("Flysos");
  await page.getByRole("searchbox").fill("مورد کاملاً ناموجود");
  await expect(page.locator(".empty-state")).toBeVisible();
  await page.getByRole("button", { name: "پاک کردن فیلترها" }).click();
  await expect(page.locator(".project-listing-card")).toHaveCount(8);
});
test("resume: every approved project and every service has a substantive accessible local detail route", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await mkdir("docs/screenshots/resume", { recursive: true });
  for (const project of portfolio) {
    const response = await page.request.get(`/portfolio/${project.id}`);
    expect(response.status(), project.id).toBe(200);
    const source = await response.text();
    expect(source).toContain(project.title);
    expect(source).toContain(
      project.sourceNote ?? "منبع: رزومه رسمی گروه بارمانا",
    );
    if (project.contribution === "team")
      expect(source).toContain("قرارداد مستقیم بارمانا");
    const ownActions =
      source.match(/<div class="article-actions">([\s\S]*?)<\/div>/)?.[1] ?? "";
    if (project.publicUrl && project.websiteVerification?.available) {
      expect(ownActions).toContain(`href="${project.publicUrl}"`);
      expect(ownActions).toContain('rel="noopener noreferrer"');
    } else expect(ownActions).not.toContain('target="_blank"');
  }
  for (const service of services) {
    const response = await page.request.get(`/services/${service.id}`);
    expect(response.status(), service.id).toBe(200);
    expect(await response.text()).toContain(service.title);
  }
  for (const [id, width] of [
    ["gomrok", 1440],
    ["flysos", 375],
    ["silent-breach-erp-pwa", 375],
  ] as const) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto(`/portfolio/${id}`);
    await expect(page.locator("h1")).toHaveCount(1);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
    ).toBe(false);
    const audit = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(audit.violations).toEqual([]);
    await page.screenshot({
      path: `docs/screenshots/resume/detail-${id}-${width}.png`,
      fullPage: true,
    });
  }
});
test("resume: official favicon, manifest and share image load; old service URLs redirect without advertising unsupported services", async ({
  page,
}) => {
  const manifestResponse = await page.request.get("/manifest.webmanifest");
  expect(manifestResponse.status()).toBe(200);
  const manifest = await manifestResponse.json();
  expect(manifest.lang).toBe("fa");
  expect(manifest.dir).toBe("rtl");
  for (const icon of manifest.icons)
    expect((await page.request.get(icon.src)).status()).toBe(200);
  for (const file of [
    brandAssets.source,
    brandAssets.icon,
    brandAssets.apple,
    brandAssets.openGraph,
    "/favicon.ico",
    "/brand/barmana-mark.svg",
  ])
    expect((await page.request.get(file)).status(), file).toBe(200);
  for (const [slug, destination] of [
    ["seo", "/services"],
    ["ecommerce", "/services"],
    ["redesign", "/services/backend"],
  ]) {
    const response = await page.request.get(`/services/${slug}`, {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(308);
    expect(response.headers().location).toBe(destination);
  }
  expect(
    (
      await page.request.get(
        "/assets/sources/Barmana-Company-Profile-EN-With-Contacts.pdf",
      )
    ).status(),
  ).toBe(404);
  await page.goto("/contact");
  await page.locator(".contact-info-grid").scrollIntoViewIfNeeded();
  await expect(page.locator(".contact-info-grid")).toContainText(
    companyContact.email,
  );
  await page
    .locator("header")
    .getByRole("button", { name: "شروع همکاری", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.locator(`a[href="${companyContact.phoneHref}"]`),
  ).toBeVisible();
  await expect(
    dialog.locator(`a[href="mailto:${companyContact.email}"]`),
  ).toBeVisible();
});
