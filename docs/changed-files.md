# فایل‌های ایجادشده

پوشه پروژه در شروع خالی بود و مخزن Git نداشت؛ همه فایل‌های زیر در همین پروژه ایجاد شدند. هیچ فایل قبلی کاربر حذف نشد و هیچ Commit، Push یا Deploy انجام نشد.

## پیکربندی و اجرا

- `package.json` و `package-lock.json`
- `tsconfig.json` و `next-env.d.ts`
- `next.config.ts`
- `eslint.config.mjs`
- `postcss.config.mjs`
- `playwright.config.ts`
- `.gitignore` و `.prettierignore`
- `AGENTS.md` — راهنمای خودکار نسخه Next.js و قواعد حفظ سیستم طراحی پروژه
- `README.md`

## صفحه و سیستم طراحی

- `src/app/page.tsx`
- `src/app/layout.tsx`
- `src/app/not-found.tsx` — وضعیت خطای فارسی با بازگشت به خانه
- `src/app/globals.css`
- `src/styles/tokens.css`
- `src/styles/interface-previews.css` — منبع سبک تصویرسازی‌ها برای تولید دارایی، خارج از CSS بارگذاری اولیه سایت
- `src/styles/hero-illustration.css`
- `src/content/site.ts`
- `src/lib/contact.ts`

## اجزای مشترک

- `src/components/ui/button.tsx`
- `src/components/ui/dialog.tsx`
- `src/components/ui/icon.tsx`
- `src/components/ui/optimized-image.tsx`
- `src/components/ui/section-heading.tsx`
- `src/components/layout/brand-logo.tsx`
- `src/components/layout/site-header.tsx`
- `src/components/layout/site-footer.tsx`
- `src/components/layout/footer-service-link.tsx`
- `src/components/providers/site-interactions.tsx`
- `src/components/contact/contact-modal.tsx`

## اجزای صفحه اصلی

- `src/components/home/hero-devices.tsx`
- `src/components/home/hero-illustration.tsx`
- `src/components/home/stat-card.tsx`
- `src/components/home/service-card.tsx`
- `src/components/home/service-details-button.tsx`
- `src/components/home/capability-previews.tsx`
- `src/components/home/interface-preview.tsx`
- `src/components/home/portfolio-card.tsx`
- `src/components/home/process-step.tsx`
- `src/components/home/testimonial-slider.tsx`
- `src/components/home/call-to-action.tsx`

## دارایی‌ها

- `public/brand/barmana-mark.svg`
- `public/fonts/vazirmatn-arabic-wght-normal.woff2`
- `public/fonts/vazirmatn-latin-wght-normal.woff2`
- `public/fonts/OFL.txt`
- `public/images/mountain-horizon.webp`
- `public/images/capability-{commerce,analytics,booking}.webp`
- `public/images/hero-devices.webp`
- `public/images/hero-devices-{350,700,1050,1400}.webp`

## آزمون و مستندات

- `tests/e2e/home.spec.ts`
- `scripts/performance.mjs`
- `scripts/generate-previews.tsx`
- `docs/design-system.md`
- `docs/assets.md`
- `docs/visual-comparison.md`
- `docs/validation.md`
- `docs/changed-files.md`
- `docs/screenshots/reference.png`
- `docs/screenshots/home-{320,375,430,768,1024,1280,1440,1920}.png`
- `docs/reports/playwright-results.json`
- `docs/reports/build.log`
- `docs/reports/npm-audit.json`
- `docs/reports/lighthouse-{desktop,mobile}.{html,json}`
- `docs/reports/performance-summary.json`
- `docs/reports/performance-initial.json` — ثبت سنجش اول، برای حفظ شواهد قبل از بهینه‌سازی

پوشه‌های `node_modules/`، `.next/`، `.cache/`، `test-results/` و `playwright-report/` خروجی محلی ابزارها هستند و در Git ignore شده‌اند.
