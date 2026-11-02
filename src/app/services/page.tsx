import { PageHero } from "@/components/layout/page-hero";
import { SectionHeading } from "@/components/ui/section-heading";
import { ServiceCard } from "@/components/home/service-card";
import { ProcessStep } from "@/components/home/process-step";
import { CallToAction } from "@/components/home/call-to-action";
import { services, processSteps } from "@/content/site";
import { pageContent } from "@/content/pages";
import { pageMetadata } from "@/lib/metadata";
import { SalesEntryPoints } from "@/components/sales/sales-entry-points";
export const metadata = pageMetadata(
  "خدمات نرم‌افزاری",
  "توسعه نرم‌افزار اختصاصی، هوش مصنوعی، سامانه‌های سازمانی، یکپارچه‌سازی، پردازش اسناد، پرو مجازی، زیرساخت، آزمون و پشتیبانی بارمانا.",
  "/services",
);
export default function ServicesPage() {
  return (
    <main id="main-content" className="inner-page services-page">
      <PageHero content={pageContent.services} />
      <section
        className="page-section container centered-heading"
        aria-labelledby="services-page-title"
      >
        <SectionHeading
          eyebrow="خدمات ما"
          title="راهکارهای جامع دیجیتال، از ایده تا اجرا"
          description="زمینه‌های همکاری بارمانا، بر اساس خدمات و دامنه مشارکت‌های ثبت‌شده در رزومه شرکت."
          id="services-page-title"
        />
        <div className="services-grid">
          {services.map((service) => (
            <ServiceCard expanded key={service.id} service={service} />
          ))}
        </div>
      </section>
      <SalesEntryPoints />
      <section
        className="service-process-band centered-heading"
        aria-labelledby="service-process-title"
      >
        <div className="container">
          <SectionHeading
            eyebrow="فرآیند ارائه خدمات"
            title="چگونه با شما همکاری می‌کنیم؟"
            description="با یک فرآیند شفاف و حرفه‌ای، از شناخت نیاز تا تحویل در کنار شما هستیم."
            id="service-process-title"
          />
          <ol className="process-grid process-grid--circles">
            {processSteps.map((step) => (
              <ProcessStep key={step.number} step={step} />
            ))}
          </ol>
        </div>
      </section>
      <CallToAction />
    </main>
  );
}
