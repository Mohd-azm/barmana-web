import { Calculator, QrCode } from "lucide-react";
import { SiteLink } from "@/components/ui/site-link";
import { formatToman, startingPriceFor } from "@/lib/pricing";
export function SalesEntryPoints() {
  const starting = startingPriceFor("digital-menu");
  return (
    <section
      className="sales-entry-points container page-section"
      aria-label="راه‌های شروع همکاری"
    >
      <article>
        <span className="sales-icon">
          <Calculator size={26} aria-hidden="true" />
        </span>
        <div>
          <h2>پروژه شما از کجا شروع می‌شود؟</h2>
          <p>
            نوع پروژه و امکانات مورد نیاز را مشخص کنید و برای بررسی دقیق‌تر
            آماده شوید.
          </p>
          <SiteLink className="text-link" href="/pricing-calculator">
            محاسبه آنلاین هزینه پروژه
          </SiteLink>
        </div>
      </article>
      <article>
        <span className="sales-icon">
          <QrCode size={26} aria-hidden="true" />
        </span>
        <div>
          <h2>منوی دیجیتال برای کافه و رستوران</h2>
          <p>
            {starting === null
              ? "هزینه سرویس پایه نیازمند استعلام است"
              : `شروع سرویس پایه از ${formatToman(starting)}`}
            ؛ امکانات نهایی پس از نیازسنجی.
          </p>
          <SiteLink className="text-link" href="/services/digital-menu">
            آشنایی با منوی دیجیتال
          </SiteLink>
        </div>
      </article>
    </section>
  );
}
