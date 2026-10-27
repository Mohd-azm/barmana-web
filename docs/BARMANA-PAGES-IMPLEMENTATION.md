# پیاده‌سازی پنج صفحه بارمانا

> این گزارش، سابقه مرحله پیش از دریافت رزومه و لوگوی رسمی است. وضعیت جاری داده‌ها، برند، تصاویر و آزمون‌ها در [گزارش یکپارچه‌سازی رزومه](BARMANA-RESUME-INTEGRATION-REPORT.md) ثبت می‌شود؛ محدودیت‌های قدیمیِ لوگو، تماس و نمونه‌کارها برای نسخه جدید ملاک نیستند.

## دامنه و وضعیت

پنج صفحه داخلی به پروژه Next.js 16.4.3 / React 19.3.1 / TypeScript / Tailwind 4 موجود افزوده شده‌اند. معماری صفحه اصلی، فونت، لوگوی مشترک، توکن‌ها و تصاویر آن حفظ شده‌اند. هیچ استقرار، push، تغییر تاریخچه یا حذف اطلاعات موجود انجام نشده است.

| مسیر                                                        | پیاده‌سازی                                                        | وابستگی به داده رسمی                         |
| ----------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------- |
| `/services`                                                 | Hero، شش خدمت، فرآیند چهارمرحله‌ای، CTA                           | محتوای خدمات موجود است                       |
| `/portfolio`                                                | Hero، جست‌وجو، فیلتر، شمارش، صفحه‌بندی محاسبه‌شده، حالت خالی، CTA | پروژه و تصویر مجاز: BLOCKED                  |
| `/about`                                                    | Hero، رویکردها، معرفی، چهار ارزش، اجزای تیم و Timeline، CTA       | آمار، اعضا و تاریخچه رسمی: BLOCKED           |
| `/blog`                                                     | Hero، Grid مقاله، sidebar، جست‌وجو، دسته، مرتب‌سازی، URL، خبرنامه | مقاله و سرویس خبرنامه: BLOCKED               |
| `/contact`                                                  | Hero، چهار کارت تماس، فرم، تصویر مفهومی، وضعیت نقشه، FAQ، CTA     | تماس، مختصات و Backend: BLOCKED              |
| `/services/{website,backend,ecommerce,portal,seo,redesign}` | شش صفحه واقعی جزئیات با امکانات موجود و مشاوره مرتبط              | شرایط نهایی هر پروژه در قرارداد تعیین می‌شود |
| `/portfolio/[slug]` و `/blog/[slug]`                        | قالب مشترک، محافظ انتشار و 404 برای شناسه ناموجود                 | فقط پس از افزودن رکورد معتبر قابل دسترسی‌اند |

## معماری

- Root layout مالک واحد Header، Footer، فونت و provider تعاملات است.
- صفحات و محتوای ثابت Server Component هستند؛ فیلترها، فرم، Carousel و Dialog به بخش‌های نیازمند state محدود شده‌اند.
- خدمات، شرکت، انتشارات و متن صفحات در داده‌های تایپ‌شده‌اند. داده عملیاتی ساختگی در برنامه قرار ندارد.
- ContactModal و صفحه تماس از یک ContactForm و یک validator استفاده می‌کنند. CTA خدمت، انتخاب همان خدمت را به فرم می‌رساند.
- جست‌وجو و صفحه‌بندی در `src/lib/catalog.ts` و وضعیت URL در `src/lib/catalog-state.ts` و hook مشترک قرار دارند.
- مقاله با بلوک‌های متن، تیتر، فهرست و تصویر رندر می‌شود؛ HTML خام مقاله پذیرفته نمی‌شود. JSON-LD فقط با دامنه معتبر و با escape نویسه `<` ساخته می‌شود.
- Metadata اختصاصی هر مسیر، Open Graph، Breadcrumb معنایی و routeهای robots/Sitemap آماده‌اند. canonical و Sitemap مطلق به تنظیم `SITE_URL` نیاز دارند.

## اجزای مشترک افزوده یا توسعه‌یافته

PageHero، Breadcrumb، WorkspaceImage، EditorialScene، EmptyState، SearchField، FilterTabs، Pagination، PortfolioCatalog، BlogCatalog، BlogCard، Newsletter، ShareButton، TeamCarousel، TeamMemberCard، Timeline، Accordion، ContactForm و ContactInfoCards افزوده شدند. SiteHeader، SiteFooter، BrandLogo، ServiceCard، PortfolioCard و ContactButton توسعه یافتند.

## دارایی‌ها

اصل تصویر تولیدشده در `assets/sources/workspace-concept.png` و پرامپت دقیق در `assets/sources/workspace-concept.prompt.txt` نگهداری می‌شوند. فهرست مسیرهای تغییرکرده و افزوده در [manifest تغییرات](reports/pages-change-manifest.json) ثبت شده است.

هر شش مرجع در `Barmana-UIUX-References/` حفظ شده‌اند. تصویر دفتر با ابزار داخلی ImageGen تولید شده و **مفهومی** است؛ هیچ فرد یا مکان واقعی شرکت را معرفی نمی‌کند. نسخه‌های WebP با عرض‌های ۴۸۰، ۹۶۰ و ۱۶۰۰ در `public/images/workspace-concept-*.webp` هستند. تصاویر دستگاه‌ها و کارت‌های مفهومی موجود دوباره استفاده شده‌اند. Hero بلاگ از HTML/CSS و دارایی‌های مشترک، یک لپ‌تاپ مقاله‌محور می‌سازد.

پرامپت تولید دفتر: «A wide cinematic architectural concept illustration for a Persian software company's website, landscape 16:9. Modern quiet technology office, glass partitions and reception desk, evening blue daylight, subtle turquoise accent lighting, plants, warm wood and deep navy surfaces. Reception and glass workspaces on left and center. No people, lettering, logos or watermark. Conceptual environment, not an actual company location. Navy #061B30, turquoise #44E0D6, natural soft lighting, premium minimal architecture.» ابزار: built-in ImageGen. تبدیل و اندازه‌بندی: Sharp، کیفیت WebP برابر ۸۳.

## اجرای محلی

```powershell
npm ci
npm run dev -- --port 3002
```

مشاهده: `http://127.0.0.1:3002/` و پنج مسیر بالا. برای نسخه تولیدی محلی:

```powershell
npm run build
npm run start -- --port 3100
```

آزمون‌ها: `npm run test:unit`، `npm run test:e2e`، `npm run typecheck`، `npm run lint`، `npm run format:check` و `npm run test:performance`.

در محیط فعلی درایو C فضای آزاد ندارد؛ برای اجرای ابزارها، cache و temp همان process به E هدایت شده‌اند:

```powershell
$env:npm_config_cache='E:\brm-web\.cache\npm'
$env:TEMP='E:\brm-web\.cache\tmp'
$env:TMP=$env:TEMP
```

دامنه در `.env.example` توضیح داده شده است. هیچ کلید، نشانی، تلفن یا حساب اجتماعی فرضی اضافه نشده است.

## موارد نیازمند تأیید شرکت

BLOCKED: فایل مستقل لوگوی رسمی؛ آمار؛ پروژه‌ها و مجوز تصاویر؛ مقاله، نویسنده و تاریخ انتشار؛ آمار بازدید؛ مشخصات و تصاویر اعضا؛ تاریخچه؛ تلفن، ایمیل، نشانی و شبکه‌های اجتماعی؛ مختصات؛ ویدیو یا عکس واقعی دفتر؛ سرویس ثبت درخواست و خبرنامه؛ دامنه نهایی. نبود این اطلاعات مانع پیاده‌سازی و آزمون اجزای مستقل نشده است.

نتایج واقعی در [گزارش آزمون](BARMANA-TEST-REPORT.md)، بررسی ظاهر در [گزارش تصویری](BARMANA-VISUAL-QA.md) و قرارداد اجزا در [سیستم طراحی](BARMANA-DESIGN-SYSTEM.md) ثبت می‌شود.
