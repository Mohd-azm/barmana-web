# منشأ دارایی‌ها

برای پنج صفحه داخلی، هر شش مرجع کاربر در `Barmana-UIUX-References/` نگهداری می‌شوند. دارایی تازه `public/images/workspace-concept-{480,960,1600}.webp` با ابزار داخلی ImageGen تولید و با Sharp به WebP تبدیل شده است. این محیط **مفهومی** است و عکس واقعی دفتر شرکت نیست؛ در رابط نیز همین توضیح نمایش داده می‌شود. پرامپت، مسیرهای مصرف و محدودیت‌ها در [گزارش پیاده‌سازی صفحات](BARMANA-PAGES-IMPLEMENTATION.md) ثبت شده‌اند.

| دارایی                                            | منشأ و وضعیت                                                                                            |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `docs/screenshots/reference.png`                  | تصویر پیوست کاربر، صرفاً برای تطبیق بصری                                                                |
| `public/brand/barmana-mark.svg`                   | مسیر سازگار قبلی که اکنون اصل لوگوی رسمی ارسالی را بدون بازسازی نشان در SVG جاسازی می‌کند               |
| `public/fonts/vazirmatn-arabic-wght-normal.woff2` | بسته `@fontsource-variable/vazirmatn` نسخه ۵٫۳٫۰، با مجوز OFL در `public/fonts/OFL.txt`                 |
| `public/images/mountain-horizon.webp`             | تولید تازه با ابزار داخلی ImageGen، سپس تبدیل WebP و تغییر اندازه به ۱۶۰۰ × ۵۳۰؛ بدون منبع عکس شخص ثالث |
| تصویر Hero                                        | HTML/CSS/SVG اختصاصی، اعداد نمایشی با توضیح روشن                                                        |
| تصاویر پیش‌نمایش خدمات                            | HTML/CSS/SVG اختصاصی، دارای برچسب «پیش‌نمایش مفهومی»، پروژه واقعی شرکت نیستند                           |
| آیکون‌ها                                          | Lucide، یک مجموعه هماهنگ با ضخامت مشترک                                                                 |

زیرمجموعه لاتین همان فونت و مجوز نیز در `public/fonts/vazirmatn-latin-wght-normal.woff2` برای ورودی‌ها و داده‌های LTR موجود است.

تصویرسازی‌های مفهومی کارت‌ها در فایل‌های `public/images/capability-{commerce,analytics,booking}.webp` نگهداری می‌شوند. این تصاویر از کد اختصاصی `InterfacePreview`، فونت محلی و توکن‌های همین پروژه رندر شده‌اند؛ تصویر پروژه واقعی یا دارایی شخص ثالث نیستند. برای کاهش هزینه DOM در موبایل، نسخه تولیدی از تصاویر WebP تنبل‌بارگذاری‌شده استفاده می‌کند. منبع قابل ویرایش در `src/components/home/interface-preview.tsx` و `src/styles/interface-previews.css` حفظ شده و بازتولید با `npm run assets:previews` انجام می‌شود.

## خروجی تصویری Hero

Hero نیز از همان منبع اختصاصی HTML/CSS/SVG به `public/images/hero-devices.webp` با پس‌زمینه شفاف رندر شده است. منبع آن در `src/components/home/hero-illustration.tsx` و `src/styles/hero-illustration.css` باقی مانده است. `HeroDevices` در نسخه تولیدی تصویر واکنش‌گرا را با اولویت بارگذاری بالا نمایش می‌دهد. دستور `npm run assets:previews` تمام تصویرسازی‌ها را بازتولید می‌کند؛ این دارایی‌ها اسکرین‌شات یک پروژه مشتری نیستند.

نسخه‌های ۳۵۰، ۷۰۰، ۱۰۵۰ و ۱۴۰۰ پیکسلی Hero برای `srcSet` تولید می‌شوند. تصاویر از کامپوننت مشترک `OptimizedImage` استفاده می‌کنند؛ ابعاد ذاتی، بارگذاری تنبل تصاویر فرعی و `fetchPriority` تصویر اصلی در آن یکپارچه است. تولید تصویر در مرورگر بازدیدکننده انجام نمی‌شود.

## پرامپت بنر کوهستان

ابزار: `image_gen.imagegen` داخلی؛ مسیر CLI/API استفاده نشده است. خروجی انتخاب‌شده پس از تولید در مسیر پروژه بالا کپی و بهینه شد. تصویر اصلی تولیدشده در پوشه پیش‌فرض ابزار حفظ شده است.

```text
Use case: photorealistic-natural. Asset type: dark cinematic website call-to-action background, extremely wide panoramic landscape, 1536 x 512 composition. Primary request: Layered dramatic mountain ranges at blue hour, dark navy atmospheric haze, subtle cool turquoise light along mountain ridges, a tiny solitary person standing on a rocky peak at the far RIGHT side, calm confident inspiring mood. Composition: panoramic, rightmost third has the person and sharp mountain, middle and left are low detail atmospheric dark navy negative space for overlaid Persian website text. Color palette: #061B30, #052847, muted desaturated slate blue, very subtle pale cyan highlights. Realistic premium landscape photography, fine natural rock texture, soft subtle cinematic lighting. No words, no logo, no typography, no borders or watermark. This is a new original website image, not a screenshot.
```

## منابع رسمی دریافت‌شده

اصل رزومه ۱۷صفحه‌ای در `assets/sources/Barmana-Company-Profile-EN-With-Contacts.pdf` و لوگوی رسمی در `assets/sources/Barmana.jpeg` حفظ شده‌اند. اصل JPEG بدون تغییر بایت در `public/brand/barmana-official.jpeg` نیز موجود است. مشتق‌های WebP، favicon، PNG، manifest و تصویر Open Graph فقط از همین لوگو ساخته می‌شوند؛ رنگ، نسبت، تمام نشان و زمینه اصلی حفظ می‌شوند. اسکریپت بازتولید: `tsx scripts/generate-brand-assets.ts`. هش‌ها در [شواهد منبع](reports/resume-source-assets.json) ثبت‌اند.

کاورهای `portfolio-cover-{custom,ai,website,automation,enterprise,infrastructure,delivery}.webp` تصویرسازی گرافیکی خنثی از SVG اختصاصی و توکن‌های مشترک‌اند؛ هیچ‌کدام اسکرین‌شات مشتری نیست. کارت و جزئیات این موضوع را آشکارا بیان می‌کنند. Hero از کد اصلی دوباره با لوگوی رسمی خروجی گرفته شده است. [ممیزی و تطبیق رزومه](BARMANA-RESUME-CONTENT-AUDIT.md) مرجع محتوای جدید است.
