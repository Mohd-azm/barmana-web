# تأیید DNS دامنه در Google Search Console

به درخواست صریح مالک در ۱۷ نوامبر ۲۰۲۶، رکورد زیر در ریشه دامنه `bog.co.ir` اضافه شد:

```text
Type: TXT
Host: @
Value: google-site-verification=brqO54Hd0DcbiTVlRwNBzIL8STCdnRxjlb0u3sHA6DA
TTL: 3600
```

Nameserverهای دامنه `ns1.bog.co.ir` و `ns2.bog.co.ir` هر دو به `45.139.10.212` اشاره دارند. DNS معتبر روی همان سرور BIND است. فقط فایل `/etc/bind/zones/db.bog.co.ir` تغییر کرد: یک TXT افزوده و SOA Serial از `2026102610` به `2026111701` افزایش یافت.

پیش از اعمال، فایل در `/root/barmana-google-verification-20261117T152537Z/db.bog.co.ir.before` پشتیبان گرفته شد. `named-checkzone` نتیجه `OK` داشت. فایل با حفظ مالکیت و مجوز اتمی جایگزین و فقط `rndc reload bog.co.ir` اجرا شد؛ سرویس DNS Restart نشد. هش ۲۱ فایل دیگر DNS پیش و پس از تغییر برابر است. رکوردهای SPF، MX، A، NS، DKIM، DMARC، GitHub و زیردامنه‌ها حفظ شدند. هیچ تنظیم Nginx، SSL، دامنه دیگر یا فایل سورس سایت برای تأیید DNS تغییر نکرد.

رکورد با مقدار دقیق در DNS اصلی، Google Public DNS `8.8.8.8` و Cloudflare `1.1.1.1` مشاهده شد. در بررسی بعدی، `8.8.4.4` نیز رکورد تازه را برگرداند ولی یک پاسخ `8.8.8.8` هنوز Cache قبلی با حدود ۳۲۰۰ ثانیه TTL داشت؛ پاسخ لبه‌های مختلف هنوز همگرا نشده است. این وضعیت Cache به‌معنای شکست ثبت نیست. [شواهد سرور](reports/search-console-20261117/server-dns.json) و [بررسی Resolverها](reports/search-console-20261117/public-dns.json) نگهداری شده‌اند.

مالک می‌تواند در همان پنجره Search Console دکمه **VERIFY** را بزند. اگر Google هنوز پاسخ Cacheشده ببیند، پس از پایان TTL دوباره اقدام شود. دکمه Verify از طرف مالک کلیک نشده و تأیید حساب Search Console ادعا نشده است. رکورد باید پس از تأیید نیز حفظ شود. [راهنمای رسمی گوگل](https://support.google.com/webmasters/answer/9008080?hl=en) روش DNS را برای این نوع Property توضیح می‌دهد.
