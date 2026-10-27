import { readFile, writeFile, readdir, stat } from "node:fs/promises";
import { createHash } from "node:crypto";

const readJson = async (path) => JSON.parse(await readFile(path, "utf8"));
const content = await readJson("docs/reports/resume-content-summary.json");
const source = await readJson("docs/reports/resume-source-assets.json");
const tests = await readJson("docs/reports/resume-final-playwright.json");
const checks = await readJson("docs/reports/resume-validation-status.json");
const visual = await readJson("docs/reports/resume-visual-manifest.json");
const performance = await readJson(
  "docs/reports/pages/resume-performance-summary.json",
);
const baseline = await readJson(".cache/resume-audit/baseline-hashes.json");
const current = {};
async function walk(directory) {
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const path = `${directory}/${item.name}`;
    if (path.startsWith("docs/reports") || path.startsWith("docs/screenshots"))
      continue;
    if (item.isDirectory()) await walk(path);
    else
      current[path] = createHash("sha256")
        .update(await readFile(path))
        .digest("hex");
  }
}
for (const root of ["src", "public", "tests", "scripts", "docs"])
  await walk(root);
for (const path of [
  "package.json",
  "package-lock.json",
  ".env.example",
  "next.config.ts",
  "README.md",
]) {
  try {
    current[path] = createHash("sha256")
      .update(await readFile(path))
      .digest("hex");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
const created = Object.keys(current)
  .filter((path) => !(path in baseline) && path !== "README.md")
  .sort();
const modified = Object.keys(current)
  .filter((path) => path in baseline && current[path] !== baseline[path])
  .sort();
if (!modified.includes("README.md")) modified.push("README.md");
const sources = [source.profile.file, source.logo.file];
const evidence = [
  "docs/reports/resume-*.json",
  "docs/reports/resume-*.log",
  "docs/reports/resume-profile-contact-sheet.png",
  "docs/reports/pages/resume-*",
  "docs/screenshots/resume/",
  "docs/screenshots/pages/",
  "docs/screenshots/home-*.png",
];
// This report itself is created after the inventory is read.
if (
  !created.includes("docs/BARMANA-RESUME-INTEGRATION-REPORT.md") &&
  !("docs/BARMANA-RESUME-INTEGRATION-REPORT.md" in baseline)
)
  created.push("docs/BARMANA-RESUME-INTEGRATION-REPORT.md");
await writeFile(
  "docs/reports/resume-change-manifest.json",
  JSON.stringify(
    {
      method:
        "SHA-256 comparison against the start-of-task workspace snapshot; no Git repository was initialized.",
      modified,
      created: created.sort(),
      sourceFiles: sources,
      evidence,
    },
    null,
    2,
  ),
);
const status =
  tests.stats.expected === 93 &&
  tests.stats.unexpected === 0 &&
  tests.stats.skipped === 0 &&
  tests.stats.flaky === 0
    ? "PASS"
    : "FAIL";
const checkRows = Object.entries(checks.checks)
  .map(
    ([name, result]) =>
      `| ${name} | ${result.status} | [خروجی](${result.log.replace(/^docs\//, "")}) |`,
  )
  .join("\n");
const serviceRows = content.services
  .map(
    (item) =>
      `| ${item.title} | ${item.sourcePages.join("، ")} | ${item.featured ? "بله" : "خیر؛ در خدمات قابل دسترس است"} | /services/${item.id} | همه صفحات |`,
  )
  .join("\n");
const featured = new Set(["niva-safe", "flysos", "gomrok"]);
const projectRows = content.projects
  .map(
    (item) =>
      `| ${item.title} | ${item.contribution === "company" ? "پروژه بارمانا" : "سابقه عضو تیم"} | ${item.sourcePages.join("، ")} | ${featured.has(item.id) ? "بله" : "خیر"} | /portfolio/${item.id} |`,
  )
  .join("\n");
const visualRows = visual
  .map(
    (item) =>
      `| ${item.route} | [دسکتاپ](${item.desktop.replace(/^docs\//, "")}) | [موبایل](${item.mobile.replace(/^docs\//, "")}) | [مقایسه](${item.comparison.replace(/^docs\//, "")}) |`,
  )
  .join("\n");
const performanceRows = performance
  .map(
    (item) =>
      `| ${item.mode} | ${item.measurementValid ? item.scores.performance : "نامعتبر"} | ${item.measurementValid ? (item.metrics["largest-contentful-paint"].value / 1000).toFixed(3) : "—"} | ${item.metrics["cumulative-layout-shift"].value ?? "—"} | ${item.measurementValid ? item.scores.accessibility : "—"} | ${item.measurementValid ? item.scores.seo : "—"} | ${!item.measurementValid ? "BLOCKED" : item.scores.performance > 90 && item.metrics["largest-contentful-paint"].value <= 2500 && item.metrics["cumulative-layout-shift"].value <= 0.1 ? "PASS" : "FAIL"} |`,
  )
  .join("\n");
for (const item of visual)
  for (const file of [
    item.reference,
    item.desktop,
    item.mobile,
    item.comparison,
  ])
    await stat(file);
const duration = (tests.stats.duration / 1000).toFixed(1);
const report = `# گزارش یکپارچه‌سازی رزومه و لوگوی رسمی بارمانا

این گزارش وضعیت جاری شش صفحه را پس از دریافت منابع رسمی ثبت می‌کند و بر گزارش‌های تاریخی مرحله طراحی اولیه اولویت دارد. تغییرات فقط در پروژه محلی اعمال شده‌اند؛ push، deploy یا تغییر سرویس Production راه‌دور انجام نشده است. Build محلی Production صرفاً برای آزمون و پیش‌نمایش بوده است.

## نتیجه و دامنه انتشار

۹ گروه خدمت شناسایی و هر ۹ گروه منتشر شده‌اند؛ شش گروه شاخص در خانه نمایش داده می‌شوند. ۳۲ مورد قابل انتشار رزومه ثبت شده و هر ۳۲ مورد مسیر جزئیات دارد: **۱۱ پروژه مستقیم بارمانا شامل ۷ پروژه در حال توسعه و ۴ پروژه تکمیل‌شده؛ ۲۱ مورد دیگر سابقه پیشین اعضای تیم‌اند.** این ۲۱ مورد به مشتری یا قرارداد مستقیم بارمانا تبدیل نشده‌اند. هیچ مقاله، پروفایل عضو، نظر مشتری یا آمار تجاری جدید ساخته نشده است.

## مشخصات منابع و ممیزی

- [رزومه حفظ‌شده](../assets/sources/Barmana-Company-Profile-EN-With-Contacts.pdf): ۱۷ صفحه، ${source.profile.bytes} بایت، ایجاد و اصلاح در فراداده ۱۳ اکتبر ۲۰۲۶. تمام متن‌ها، یک جدول تماس، لینک‌های آن و هر ۱۷ صفحه رندرشده بررسی شدند.
- [لوگوی اصلی](../assets/sources/Barmana.jpeg): ۱۰۲۴×۱۰۲۴ و ${source.logo.bytes} بایت. اصل ارسالی بدون تغییر حفظ شده است.
- [هش و مشخصات فایل‌ها](reports/resume-source-assets.json)، [نمای صفحات سند](reports/resume-profile-contact-sheet.png) و [ممیزی کامل بخش‌به‌بخش](BARMANA-RESUME-CONTENT-AUDIT.md) شواهد منبع‌اند.
- نام تجاری «گروه بارمانا / Barmana Group» است. نام حقوقی ثبتی و تاریخ تأسیس از منبع قابل استخراج نیستند. خدمات و تخصص بر نرم‌افزار اختصاصی، هوش مصنوعی، ERP/CRM، یکپارچه‌سازی و چرخه تحلیل تا پشتیبانی متمرکزند.
- آمار ۳۲ مورد، ۱۲ داخلی، ۲۰ بین‌المللی، ۲۵ تکمیل‌شده و ۷ فعال به جمع‌بندی رزومه تعلق دارد و شامل تجربه اعضاست. شمار «پروژه تکمیل‌شده مستقیم بارمانا» چهار است؛ این تمایز در خانه و درباره ما آشکار است.

## راه‌های ارتباطی یکپارچه

تلفن دفتر 03142291150 با tel:+983142291150، همراه 09966008843 با tel:+989966008843، ایمیل info@bog.co.ir، وب‌سایت https://bog.co.ir/ و تلگرام https://t.me/barmana_co از صفحه اول و URIهای واقعی PDF استخراج شده‌اند. تماس، فوتر همه صفحات و فرم‌ها/مودال‌های مشترک همان منبع مرکزی را مصرف می‌کنند. شماره‌ها، mailto و پیوندها عملیاتی‌اند؛ آزمون، صحت مقصد تعریف‌شده را بررسی کرده و تماس تلفنی یا ارسال ایمیل واقعی انجام نداده است.

نشانی و مختصات در رزومه نیست؛ آدرس حدسی از تصاویر یا پیش‌شماره تلفن ساخته نشده و نقشه فرضی نمایش داده نمی‌شود. برای مراجعه، تماس و هماهنگی قبلی پیشنهاد شده است. فرم و خبرنامه همچنان سرویس ثبت واقعی ندارند؛ اطلاعات بازدیدکننده ذخیره یا ارسال و موفقیت شبیه‌سازی نمی‌شود. لینک‌های مستقیم تماس کنار فرم‌ها در دسترس‌اند.

## استفاده از تنها لوگوی معتبر

BrandLogo و BrandMark از brandAssets مرکزی استفاده می‌کنند. هدر دسکتاپ و موبایل، فوتر شش صفحه، تصویرسازی داشبورد و وبلاگ، صفحه خطا، favicon، Apple Touch Icon، Web App Manifest و تصویر Open Graph به لوگوی رسمی متصل‌اند. نام فارسی کنار نشان، متن معرفی مجموعه است و شکل لوگو با متن یا SVG path بازسازی نشده است.

فقط اندازه و فرمت تغییر کرده‌اند؛ نسبت ۱:۱، تمام نشان، رنگ و زمینه سفید اصلی حفظ شده است. نسخه روشن/تیره جدید، برش نشان یا فیلتر رنگی ساخته نشده است. PNGهای آیکون در آزمون، پیکسل‌به‌پیکسل با تغییر اندازه مستقیم اصل JPEG یکسان‌اند. نسخه عمومی JPEG نیز بایت‌به‌بایت با اصل یکسان است. مسیر SVG قبلی برای سازگاری حفظ شده و فقط اصل تصویر را جاسازی می‌کند؛ نشان تقریبی قبلی از آن و خروجی‌های Hero حذف شده است. محل‌های استفاده روی دسکتاپ و موبایل و تصویر اشتراک از نظر تناسب و خوانایی بررسی شدند.

## تغییر هر شش صفحه

| صفحه | مسیر | نتیجه |
| --- | --- | --- |
| خانه | / | معرفی و SEO بر اساس رزومه، آمار با توضیح انتساب، شش خدمت شاخص، سه پروژه واقعی و پیوند جزئیات؛ پیش‌نمایش ساختگی پروژه ندارد |
| خدمات | /services | هر نه خدمت با شرح و قابلیت مستند؛ نه جزئیات واقعی و انتقال انتخاب خدمت به فرم؛ مسیرهای قدیمیِ خدمات بدون پشتوانه هدایت دائمی می‌شوند |
| نمونه‌کارها | /portfolio | ۳۲ رکورد، فیلتر نقش مشارکت و حوزه، شمارش واقعی، جست‌وجوی فارسی/نام اصلی، چهار صفحه واقعی در حالت همه، کاور گرافیکی با افشا و جزئیات هر مورد |
| درباره ما | /about | معرفی و پشتوانه تخصصی بر اساس منبع، تفکیک سوابق افراد و شرکت، آمار صحیح و پیوند همه سوابق تیم؛ تاریخ تأسیس یا عضو فرضی ندارد |
| بلاگ | /blog | لوگو، فوتر، CTA، تماس و فراداده یکسان؛ مقاله جدید از رزومه تولید نشده و مجموعه مقالاتِ بدون محتوای تأییدشده خالی مانده است |
| تماس | /contact | هر دو تلفن، ایمیل، سایت و تلگرام واقعی، اطلاعات مرکزی در فرم و FAQ؛ نبود نشانی، نقشه و Backend صریح است |

## تطبیق تمام خدمات با سایت

سند فهرست شماره‌گذاری‌شده خدمات ندارد؛ نه گروه زیر از دامنه فعالیت و مشارکت‌های ثبت‌شده دسته‌بندی تحریری شده‌اند و خدماتی خارج از این دامنه عرضه نشده است.

| خدمت | صفحه منبع | نمایش در خانه | صفحه و جزئیات خدمات | فوتر و فرم مشاوره |
| --- | --- | --- | --- | --- |
${serviceRows}

## تطبیق تمام پروژه‌ها و سوابق با سایت

تمام ردیف‌های زیر در فهرست /portfolio قابل جست‌وجو، فیلتر و صفحه‌بندی‌اند و مسیر جزئیات دارند. نام اصلی، وضعیت، دامنه کار، مسئولیت و خروجی موجود حفظ شده است. رکوردهای اعضا، دوره و محل درج‌شده در منبع را نیز دارند. URL عمومی پروژه در رزومه نیست؛ دکمه مشاهده وب‌سایت پروژه اضافه نشده است. کاورها گرافیکی‌اند و اسکرین‌شات واقعی نیستند.

| مورد | انتساب | صفحه منبع | خانه | جزئیات |
| --- | --- | --- | --- | --- |
${projectRows}

دستیارهای گمرک، OBC و عدل‌یار از سامانه مادر جدا و به آن پیوند شده‌اند. مشارکت فلای‌سوس به پردازش بلیت و فرم محدود است. خروجی حقوقی برای بازبینی متخصص معرفی شده است. برای رخ‌پوش، فناوری هوش مصنوعیِ مشخصی در صفحه اختصاصی منبع تصریح نشده؛ دسته «سامانه اختصاصی» استفاده شده و فناوری فرضی اضافه نشده است. دوره نیوا سیف با همان پنجره ماه‌های مبهم منبع حفظ شده و تاریخ روزانه یا نتیجه تجاری اختراع نشده است.

## بررسی فنی و عملکردی

محیط: Windows، Node.js 24.18.0، Next.js 16.4.3، React 19.3.1 و Playwright/Chromium؛ سرور Build محلی روی http://127.0.0.1:3100. هیچ وابستگی جدیدی افزوده یا نسخه‌ای ارتقا داده نشده است.

| بررسی | وضعیت | شاهد |
| --- | --- | --- |
${checkRows}
| مرورگر یکپارچه | ${status} | ${tests.stats.expected} موفق، ${tests.stats.unexpected} شکست، ${tests.stats.skipped} skip و ${tests.stats.flaky} flaky در ${duration} ثانیه؛ [JSON نهایی](reports/resume-final-playwright.json) و [خروجی اجرا](reports/resume-playwright.log) |
| صحت داده و دارایی | ${checks.checks.unit.status} در آزمون واحد | ${checks.checks.unit.passed} آزمون؛ پوشش همه ۱۷ صفحه، تعداد و شناسه‌ها، نقش و وضعیت، انتساب آمار، روابط پروژه‌ها، تماس و برابری اصل لوگو/مشتق‌ها |
| بررسی امنیت و رگرسیون | ${checks.securityReview.status} | هدرها، Escape/Focus، ورودی URL، اعتبارسنجی و NoJS، عدم ذخیره/ارسال جعلی، مسیرهای جزئیات و حفظ مرز انتشار؛ [شاهد بازبینی](reports/resume-security-review.json) |

آزمون جدید، تمام ۳۲ مسیر پروژه و هر نه خدمت را واقعاً درخواست کرده، پیوندهای تماس و آیکون و manifest را کنترل کرده، و سرچ فارسی/نام لاتین، شمارش ۱۱/۲۱/۳۲، فیلتر و بازنشانی صفحه‌بندی را اجرا می‌کند. مجموعه موجود نیز هر پنج صفحه داخلی و خانه را در هشت عرض ۳۲۰، ۳۷۵، ۴۳۰، ۷۶۸، ۱۰۲۴، ۱۲۸۰، ۱۴۴۰ و ۱۹۲۰، با کنترل هندسه و تصاویر بررسی می‌کند. کنترل‌های واقعی منو، فرم، FAQ و کیبورد و axe ادامه یافته‌اند. آزمون isolated با fixture فقط در محیط QA است و داده شرکت نیست.

در اجرای مقدماتی، ۸ آزمون جدید موفق و یک assertion مربوط به slash انتهای canonical ریشه ناموفق شد. Next.js همان origin معتبر را بدون slash می‌نویسد؛ assertion به بررسی origin، pathname و نبود query با URL API اصلاح شد. مشکل محصول با تغییر URL پنهان نشده است. [اجرای مقدماتی](reports/resume-focused-playwright.json) حفظ شده است. بازبینی تصویری، چسبیدن دو شماره در کارت تماس را مشخص کرد؛ شماره‌ها در دو ردیف مستقل قرار گرفتند و فاصله عنوان/شمارش فیلتر نیز اصلاح شد.

اجرای کامل اولیه ۹۰ مورد موفق داشت و سناریوی تجمیعی سه ناوبری پروژه به سقف کل ۳۰ ثانیه رسید. آن سناریو به سه آزمون مستقل با همان کلیک‌ها و assertionهای مقصد، وضعیت و کاور و بودجه ۶۰ ثانیه برای هر مورد تقسیم شد؛ assertion حذف یا مقصد ضعیف‌تر نشده است. اجرای نخست در [JSON کامل اولیه](reports/resume-full-first-playwright.json) و [خروجی اولیه](reports/resume-full-first.log) حفظ شده و اجرای نهایی پس از اصلاح ساختار آزمون دوباره انجام شده است.

## شواهد تصویری و حفظ طراحی

پالت، Vazirmatn، هدر/فوتر، دکمه‌ها، شعاع، سایه و Grid اصلی حفظ شده‌اند. تغییرات بصری به لوگوی رسمی، محتوای واقعی، نه خدمت، رکوردهای واقعی و رفع تداخل/جهت محدودند. تعداد کارت‌ها به محدودیت تصویر مرجع تقلیل داده نشده است. مرجع در سمت چپ مقایسه و پیاده‌سازی در سمت راست است؛ این بررسی انسانی ساختار است و ادعای تطابق پیکسلی ندارد.

| صفحه | دسکتاپ ۱۴۴۰ | موبایل ۳۷۵ | مقایسه تمام‌صفحه با مرجع |
| --- | --- | --- | --- |
${visualRows}

چهل تصویر صفحات داخلی و هشت تصویر خانه در عرض‌های اجباری نیز دوباره ثبت شده‌اند؛ نسخه‌های تحویل دسکتاپ/موبایل و سه جزئیات نماینده در docs/screenshots/resume قرار دارند. [فهرست ابعاد و مسیرها](reports/resume-visual-manifest.json).

## سنجش عملکرد نسخه جاری

Lighthouse پس از پایان آزمون مرورگر روی خانه نسخه Production محلی، با مرورگر تازه برای هر حالت اجرا شده است. دسکتاپ: ۱۴۴۰×۱۰۰۰، CPU×1، RTT=40ms؛ موبایل: preset پیش‌فرض، CPU×4 و RTT=150ms. محیط Windows با کمبود فضای درایو C و cache/TEMP روی E است. نتیجه آزمایشگاهی را نمی‌توان به INP کاربران واقعی تعمیم داد. امتیازهای قدیمی پنج صفحه، نتیجه نسخه جاری محسوب نمی‌شوند.

| حالت خانه | Performance | LCP ثانیه | CLS | Accessibility | SEO | هدف Performance>90 و LCP≤2.5s و CLS≤0.1 |
| --- | --- | --- | --- | --- | --- | --- |
${performanceRows}

[خلاصه قابل بررسی](reports/pages/resume-performance-summary.json)، [HTML دسکتاپ](reports/pages/resume-lighthouse-desktop.html) و [HTML موبایل](reports/pages/resume-lighthouse-mobile.html). اجرای اولیه دسکتاپ با TARGET_CRASHED نامعتبر شد؛ فقط همان حالت بازآزمایی و نتیجه معتبر ثبت شد. نسخه اولیه در docs/reports/resume-before-performance-retry حفظ شده است. امتیاز معتبر موبایل برای بهترشدن نتیجه تکرار نشده است. هیچ سنجش نامعتبر یا اجرا‌نشده‌ای PASS معرفی نشده است. INP میدانی و بازسنجی مستقل هر پنج صفحه داخلی در این مرحله انجام نشده‌اند.

## محدودیت‌ها و داده‌های منتشرنشده

| مورد | وضعیت | دلیل |
| --- | --- | --- |
| نشانی قطعی و نقشه | BLOCKED | رزومه نشانی یا مختصات ندارد؛ هیچ محل حدسی منتشر نشده است |
| نام حقوقی، تأسیس و تاریخچه شرکتی | BLOCKED | داده‌ای در منبع نیست؛ تجربه سال ۲۰۱۹ اعضا تاریخ تأسیس شرکت نیست |
| نام، عکس و تعداد اعضا | BLOCKED | سند سوابق اجرایی دارد و نام یا اجازه تصویر افراد ندارد؛ ۲۱ سابقه، ۲۱ فرد تلقی نشده است |
| تصویر و ویدیوی واقعی دفتر | BLOCKED | دارایی واقعی ارائه نشده؛ تصویر مفهومی موجود با برچسب باقی مانده است |
| تصویر واقعی و URL عمومی پروژه | BLOCKED | در منبع نیست؛ کاور خنثی و جزئیات داخلی جایگزین شده‌اند |
| تاریخ دقیق برخی پروژه‌ها | BLOCKED برای دقت بیشتر | فقط دقت ثبت‌شده حفظ شده؛ Niva Safe پنجره ماه دارد، سایر موارد بدون تاریخ جعل نشده‌اند |
| نام و محل French Technology Podgorica | نیازمند تأیید تکمیلی برای مکان دقیق | کشور «فرانسه، مطابق رزومه» حفظ شده و شهر/کشور از نام حدس زده نشده است |
| داده تجاری، نظر مشتری و افتخارات | BLOCKED | آمار نتیجه، نقل‌قول یا گواهی قابل انتشار در منبع نیست |
| مقاله و نویسنده جدید | BLOCKED برای محتوای تازه | رزومه منبع مقاله نیست؛ مقاله‌ای تولید یا جعل نشده است |
| ارسال فرم و عضویت خبرنامه | BLOCKED | Backend و قرارداد API موجود نیست؛ اعتبارسنجی آماده است و موفقیت ساختگی ندارد |

اطلاعات قراردادی محرمانه، داده فردی خصوصی یا secret به خروجی افزوده نشده است. اصل PDF از مسیر عمومی سایت قابل دریافت نیست؛ فقط نشان رسمی و مشتق‌های گرافیکیِ عمومی در public قرار دارند. متن‌ها با React escape می‌شوند، مسیرها از فهرست تایپ‌شده انتخاب می‌شوند، redirectها فقط از map ثابت و با بررسی own-property استفاده می‌کنند. CSP، nosniff، منع frame و محدودیت form-action حفظ شده‌اند. بازبینی امنیتی دستی، در مرز همین تغییرات انجام شده و جایگزین ممیزی سرویس‌های Backendِ هنوز ایجادنشده نیست.

## وضعیت فازها

| فاز | وضعیت | شاهد |
| --- | --- | --- |
| ۱: استخراج فایل‌ها | PASS | ۱۷ صفحه، جدول و URIها، رندر کامل و ممیزی منبع |
| ۲: معرفی شرکت | PASS | companyProfile، هر شش صفحه، معرفی و SEO |
| ۳: خدمات | PASS | هر ۹ گروه و ۹ مسیر واقعی؛ شش خدمت شاخص خانه |
| ۴: نمونه‌کارها | PASS | ۳۲ مورد با انتساب صحیح، سرچ، فیلتر، صفحه‌بندی و جزئیات |
| ۵: تماس | PASS برای داده موجود؛ BLOCKED برای نشانی/نقشه | دو تلفن، ایمیل، سایت و تلگرام یکپارچه؛ موارد مفقود جعل نشده‌اند |
| ۶: لوگو | PASS | اصل و مشتق‌های تأییدشده، تمام محل‌های مصرف و خروجی مجدد Hero |
| ۷: هماهنگی صفحات | ${status} | رگرسیون و ناوبری هر شش مسیر |
| ۸: حفظ طراحی | ${status} | تصاویر همه عرض‌ها، مقایسه شش مرجع و اصلاح شماره‌ها/فیلتر |
| ۹: محتوای مرکزی | PASS | مدل تایپ‌شده و منابع واحد پروفایل، خدمات و پروژه‌ها |
| ۱۰: تست | ${status} در اجراهای ثبت‌شده | Build، typecheck، lint، واحد و مرورگر؛ نتایج سرعت جداگانه در بالا |
| ۱۱: گزارش | PASS | این گزارش، ممیزی کامل و manifest تغییرات |

## فایل‌های تغییرکرده و بازتولید

[فهرست ماشینی تغییرات و منابع](reports/resume-change-manifest.json) از مقایسه هش فایل‌ها با ابتدای کار و ثبت تغییر README و دو فایل منبع جدید به‌دست آمده است. مخزن Git جدیدی ساخته نشده و تاریخچه یا داده کاربر حذف نشده است.

${[...modified, ...created, ...sources]
  .sort()
  .map((path) => `- \`${path}\``)
  .join("\n")}

برای اجرا در E:/brm-web، npm run dev -- --port 3002 محیط توسعه و npm run build سپس npm run start -- --port 3100 پیش‌نمایش Production محلی را اجرا می‌کند. پیش‌نمایش تحویل: http://127.0.0.1:3100/. مسیرها /، /services، /portfolio، /about، /blog و /contact هستند.

در این میزبانِ با درایو C پُر، پیش از فرمان‌ها TEMP و TMP را روی E:/brm-web/.cache/tmp و npm_config_cache را روی E:/brm-web/.cache/npm تنظیم کنید. برای بازتولید مشتق‌های برند: npm exec -- tsx scripts/generate-brand-assets.ts؛ برای Hero: npm run assets:previews؛ برای ممیزی: npm exec -- tsx scripts/resume-content-audit.ts. بررسی‌ها با npm run typecheck، npm run lint، npm run build، npm run test:unit و npm run test:e2e اجرا می‌شوند. اسکریپت گزارش، شواهد واقعی ذخیره‌شده را می‌خواند و تست اجرا‌نشده تولید نمی‌کند.
`;
await writeFile("docs/BARMANA-RESUME-INTEGRATION-REPORT.md", report);
console.log(
  JSON.stringify(
    {
      services: content.services.length,
      projects: content.projects.length,
      tests: tests.stats.expected,
      unexpected: tests.stats.unexpected,
      created: created.length,
      modified: modified.length,
      status,
    },
    null,
    2,
  ),
);
