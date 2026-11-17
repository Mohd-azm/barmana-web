# دارایی‌های مقاله نمونه Codex

مقاله «تحول دیجیتال کسب‌وکار چیست و از کجا باید شروع کرد؟» در ۱۷ نوامبر ۲۰۲۶ به درخواست صریح مالک برای بررسی کیفیت منتشر شد. متن ۲۱۹۹ کلمه، پنج H2 محتوایی، چهار منبع اولیه، جدول مقایسه، نقشه راه پیشنهادی و پیوندهای داخلی واقعی دارد.

تمام هفت تصویر با ابزار **داخلی imagegen** در همین گفتگو ساخته شدند؛ از CLI، کلید API یا سرویس پولی جدید استفاده نشد. تصاویر مفهومی هستند و در Caption و متن مقاله به‌عنوان عکس مستند مشتری، تیم یا پروژه واقعی معرفی نشده‌اند. هر فایل جداگانه تولید و خروجی آن بصری بررسی شد. هیچ تصویر Placeholder منتشر نشده است.

## مسیرهای نهایی

اصل خروجی‌ها در `C:/Users/Administrator/.codex/generated_images/01a17c47-1fa3-79d2-9c64-f85144f1f187/` حفظ شده است. نسخه‌های انتخاب‌شده، داخل پروژه در مسیر زیر کپی شده‌اند:

`E:/brm-web/.local/editorial/2026-11-17/fa/images/`

فایل‌ها: `cover.png`، `banner.png`، `section-1.png`، `section-2.png`، `section-3.png`، `section-4.png` و `section-5.png`.

بسته متن، منابع، Alt و Caption در `E:/brm-web/.local/editorial/2026-11-17/fa/article.json` نگهداری می‌شود. این پوشه عمداً در Git نیست؛ فایل‌های منتشرشده و نسخه ساختاریافته متن در CMS واقعی قرار دارند. مسیرها، ابعاد واقعی و ۲۱ نسخه Responsive در [گزارش دارایی‌های زنده](reports/codex-scheduled-20261117/live-audit.json) ثبت شده‌اند.

## مشخصات نهایی دستورهای تصویرسازی

جدول زیر خلاصه قابل خواندن Brief نهایی هر تصویر است؛ متن خام فراخوانی‌های اصلی در تاریخچه ابزار همین گفتگو قرار دارد. این Brief برای بازتولید جهت هنری است و ادعای بازتولید پیکسلی همان خروجی را ندارد.

مشخصات مشترک: realistic editorial photography for an Iranian small business technology guide; natural human proportions, practical equipment, believable daylight, restrained navy and turquoise accents; no readable invented text, logos, watermarks, neon brains, robotic hands or science-fiction interfaces. Fictional illustrative scenes, never documentary photographs of a named company or client.

| فایل            | دستور اختصاصی انگلیسی و ترکیب‌بندی                                                                                                                                                                                                      |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cover.png`     | Two small-business owners reviewing paper orders and a laptop at a wooden desk in a working distribution stockroom. Candid collaboration, realistic shelves and parcels, natural window light, editorial 16:9 composition.              |
| `banner.png`    | Wide establishing photograph of an organized distribution workspace. Laptop on a foreground desk, employee preparing parcels farther back, subtle blue details, realistic depth and daylight; wide composition distinct from the cover. |
| `section-1.png` | Close practical desk scene with a paper form, scanner, phone and laptop, comparing paper capture with a digital workflow. Abstract interface shapes without readable text; realistic material texture and natural light.                |
| `section-2.png` | Three coworkers mapping an order workflow on paper with simple sticky notes around a shared desk. Candid over-table viewpoint, believable hands, restrained colors and no readable invented writing.                                    |
| `section-3.png` | Employee testing a small parcel-handling pilot using a barcode scanner and tablet in a small stockroom. Practical action, realistic equipment, natural window light, no legible fabricated software labels.                             |
| `section-4.png` | Overhead planning desk with blank calendar grid, three groups of navy and turquoise cards, notebook and coffee. Tactile materials and believable hands; clean real-world project-planning photograph.                                   |
| `section-5.png` | Two colleagues reviewing a simple anonymous business dashboard beside a notebook and backup drive in a daylight office. Natural discussion and realistic screens, no readable invented business metrics.                                |

نسخه اصلی بزرگ‌نمایی نشد. helper با Sharp نسخه WebP تا عرض ۱۶۰۰ تولید کرد و CMS نسخه‌های ۴۸۰، ۹۶۰ و ۱۶۰۰ را با حفظ تناسب ساخت. همه ۲۱ فایل از مسیر عمومی دریافت و دوباره Decode شدند. کاور در قالب موجود اولویت بارگذاری دارد و تصاویر بدنه Lazy Load هستند.
