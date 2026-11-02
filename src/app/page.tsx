import { ArrowLeft } from "lucide-react";
import { ContactButton } from "@/components/providers/site-interactions";
import { SectionHeading } from "@/components/ui/section-heading";
import { HeroDevices } from "@/components/home/hero-devices";
import { CompanyStats } from "@/components/home/stat-card";
import { ServiceCard } from "@/components/home/service-card";
import { PortfolioCard } from "@/components/home/portfolio-card";
import { ProcessStep } from "@/components/home/process-step";
import { TestimonialSlider } from "@/components/home/testimonial-slider";
import { CallToAction } from "@/components/home/call-to-action";
import {
  portfolio,
  processSteps,
  services,
  site,
  testimonials,
} from "@/content/site";
import { companyProfile, companyStatistics } from "@/content/company-profile";
import { SalesEntryPoints } from "@/components/sales/sales-entry-points";
import { featuredProjectIds } from "@/content/portfolio";
import { SiteLink } from "@/components/ui/site-link";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata(
  "نرم‌افزار، هوش مصنوعی و راهکارهای سازمانی",
  companyProfile.shortDescription,
  "/",
);

export default function HomePage() {
  const approvedProjects = featuredProjectIds.flatMap((id) => {
    const project = portfolio.find((item) => item.id === id);
    return project?.publicationApproved ? [project] : [];
  });
  return (
    <>
      <main id="main-content">
        <section className="hero" id="home" aria-labelledby="hero-title">
          <div className="hero__grid-lines" aria-hidden="true" />
          <div className="container hero__inner">
            <div className="hero__copy">
              <span className="hero__eyebrow">
                <i aria-hidden="true" />
                {companyProfile.tagline}
              </span>
              <h1 id="hero-title">
                <span>توسعه نرم‌افزار هوشمند</span>
                <span>
                  برای <em>رشد واقعی</em> کسب‌وکار شما
                </span>
              </h1>
              <p>{site.description}</p>
              <div className="hero__actions">
                <ContactButton />
                <ContactButton
                  mode="consultation"
                  variant="secondary"
                  withIcon
                />
              </div>
            </div>
            <HeroDevices />
          </div>
        </section>
        <CompanyStats />
        <section
          className="section services-section container"
          id="services"
          aria-labelledby="services-title"
        >
          <SectionHeading
            eyebrow="خدمات ما"
            title="راهکارهای جامع دیجیتال، از ایده تا اجرا"
            id="services-title"
            description="از نرم‌افزار اختصاصی و سامانه سازمانی تا دستیار هوشمند و پردازش اسناد؛ بر اساس گردش کار کسب‌وکار شما."
          />
          <div className="services-grid">
            {services
              .filter((service) => service.featured)
              .map((service) => (
                <ServiceCard key={service.id} service={service} />
              ))}
          </div>
          <SiteLink className="text-link section-more" href="/services">
            مشاهده همه خدمات بارمانا
          </SiteLink>
        </section>
        <SalesEntryPoints />
        <section
          className="section portfolio-section container"
          id="portfolio"
          aria-labelledby="portfolio-title"
        >
          <SectionHeading
            eyebrow="نمونه‌کارها"
            title="پروژه‌ها و راهکارهای بارمانا"
            id="portfolio-title"
            description={`نمایش ${new Intl.NumberFormat("fa-IR").format(approvedProjects.length)} پروژه منتخب از ${new Intl.NumberFormat("fa-IR").format(companyStatistics.directProjects)} پروژه مستقیم بارمانا؛ وضعیت و دامنه مشارکت هر مورد در جزئیات مشخص است.`}
          >
            <SiteLink className="text-link" href="/portfolio">
              مشاهده همه پروژه‌ها
              <ArrowLeft size={17} aria-hidden="true" />
            </SiteLink>
          </SectionHeading>
          <div className="portfolio-grid" id="project-gallery">
            {approvedProjects.map((project) => (
              <PortfolioCard key={project.id} project={project} />
            ))}
          </div>
        </section>
        <section
          className="section process-section container"
          id="process"
          aria-labelledby="process-title"
        >
          <SectionHeading
            eyebrow="فرآیند همکاری"
            title="از ایده تا نتیجه، در کنار شما"
            id="process-title"
            description="با یک فرآیند شفاف و حرفه‌ای، پروژه شما را به بهترین شکل اجرا می‌کنیم."
          />
          <ol className="process-grid">
            {processSteps.map((step) => (
              <ProcessStep key={step.number} step={step} />
            ))}
          </ol>
        </section>
        <section
          className="testimonials-section container"
          aria-labelledby="testimonials-title"
        >
          <SectionHeading
            eyebrow="نظر مشتریان"
            title="اعتماد شما، بزرگ‌ترین سرمایه ما"
            id="testimonials-title"
          />
          <TestimonialSlider items={testimonials} />
        </section>
        <CallToAction />
      </main>
    </>
  );
}
