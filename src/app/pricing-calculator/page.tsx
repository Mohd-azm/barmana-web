import { Breadcrumb } from "@/components/layout/page-hero";
import { PricingCalculator } from "@/components/pricing/pricing-calculator";
import { projectTypes } from "@/content/pricing";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "برآورد آنلاین هزینه پروژه",
  "نوع پروژه، روش توسعه و امکانات را انتخاب کنید؛ برآورد بر اساس تعرفه معتبر و پیشنهاد نهایی پس از نیازسنجی بارمانا ارائه می‌شود.",
  "/pricing-calculator",
);
export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const project = projectTypes.find((type) => type.id === params.project)?.id;
  return (
    <main id="main-content" className="inner-page pricing-page">
      <header className="detail-hero">
        <div className="container">
          <Breadcrumb current="برآورد هزینه پروژه" />
          <span className="hero__eyebrow">از نیازهای شما شروع می‌کنیم</span>
          <h1>برآورد آنلاین هزینه پروژه</h1>
          <p>
            پنج گام برای روشن‌شدن دامنه همکاری؛ بدون وعده قیمت قطعی و بدون نیاز
            به اطلاعات شخصی.
          </p>
        </div>
      </header>
      <div className="container page-section">
        <PricingCalculator initialProject={project} />
      </div>
    </main>
  );
}
