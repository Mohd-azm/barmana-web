import { SiteLink as Link } from "@/components/ui/site-link";
import { PageHero, WorkspaceImage } from "@/components/layout/page-hero";
import { CompanyStats } from "@/components/home/stat-card";
import { SectionHeading } from "@/components/ui/section-heading";
import { Icon } from "@/components/ui/icon";
import { TeamCarousel } from "@/components/about/team-carousel";
import { Timeline } from "@/components/about/timeline";
import { CallToAction } from "@/components/home/call-to-action";
import { pageContent } from "@/content/pages";
import { companyProfile } from "@/content/company-profile";
import { teamMembers, companyMilestones } from "@/content/publications";
import { pageMetadata } from "@/lib/metadata";
import { services, processSteps } from "@/content/site";
import { approvedProjects } from "@/content/publications";
import { ProcessStep } from "@/components/home/process-step";
import { PortfolioCard } from "@/components/home/portfolio-card";
export const metadata = pageMetadata(
  "درباره ما",
  companyProfile.shortDescription,
  "/about",
);
export default function AboutPage() {
  return (
    <main id="main-content" className="inner-page about-page">
      <PageHero content={pageContent.about} />
      <CompanyStats />
      <section
        className="story-section container page-section"
        aria-labelledby="story-title"
      >
        <div>
          <SectionHeading
            eyebrow="شناخت بارمانا"
            title="تخصص بارمانا، تجربه تیم ما"
            id="story-title"
          />
          <div className="prose">
            <p className="company-legal-name">
              بارمانا، برند تجاری شرکت{" "}
              <strong>{companyProfile.legalName}</strong> است.
            </p>
            {companyProfile.story.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <Link className="button button--outline" href="/services">
            آشنایی با راهکارهای ما
          </Link>
        </div>
        <div className="story-visual">
          <WorkspaceImage />
          <div className="story-visual__note">
            <Icon name="code" size={26} />
            <strong>
              از شناخت مسئله
              <br />
              تا ساختن راهکار
            </strong>
            <span>تصویرسازی مفهومی محیط کار</span>
          </div>
        </div>
      </section>
      <section
        className="container page-section about-mission"
        aria-label="مأموریت و نگاه بارمانا"
      >
        <article>
          <SectionHeading
            eyebrow="مأموریت ما"
            title="از مسئله واقعی تا راهکار قابل استفاده"
          />
          <p>{companyProfile.mission}</p>
        </article>
        <article>
          <SectionHeading
            eyebrow="نگاه ما به آینده"
            title="فناوری در خدمت فرآیند کسب‌وکار"
          />
          <p>{companyProfile.outlook}</p>
        </article>
      </section>
      <section
        className="container page-section"
        aria-labelledby="about-specialties-title"
      >
        <SectionHeading
          eyebrow="تخصص‌های اصلی"
          title="همراه شما در طراحی، توسعه و یکپارچه‌سازی"
          id="about-specialties-title"
        />
        <div className="about-specialties">
          {services
            .filter((service) =>
              ["website", "backend", "portal", "ai"].includes(service.id),
            )
            .map((service) => (
              <article key={service.id}>
                <span className="sales-icon">
                  <Icon name={service.icon} size={27} />
                </span>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <Link className="text-link" href={`/services/${service.id}`}>
                  آشنایی با این راهکار
                </Link>
              </article>
            ))}
        </div>
      </section>
      <section
        className="values-section page-section container centered-heading"
        aria-labelledby="values-title"
      >
        <SectionHeading
          eyebrow="زمینه‌های تمایز"
          title="تجربه‌ای متناسب با مسئله کسب‌وکار شما"
          description="برگرفته از خدمات و دامنه مشارکت‌های ثبت‌شده در رزومه."
          id="values-title"
        />
        <div className="values-grid">
          {companyProfile.advantages.map((value) => (
            <article className="value-card" key={value.title}>
              <span>
                <Icon name={value.icon} size={29} />
              </span>
              <h3>{value.title}</h3>
              <p>{value.description}</p>
            </article>
          ))}
        </div>
      </section>
      <section
        className="page-section container centered-heading"
        aria-labelledby="experience-title"
      >
        <SectionHeading
          eyebrow="پشتوانه اجرایی تیم"
          title="سوابق تخصصی، با نقش و مسئولیت روشن"
          description="تجربه اعضای تیم در سامانه‌های بانکی و بیمه، راهکارهای سازمانی، امنیت و زیرساخت؛ این موارد قرارداد مستقیم بارمانا با مجموعه‌ها نیستند."
          id="experience-title"
        />
        <Link
          className="button button--outline section-more"
          href="/portfolio?category=team"
        >
          مرور همه سوابق اعضای تیم
        </Link>
      </section>
      {teamMembers.length > 0 && (
        <section
          className="page-section container centered-heading"
          aria-labelledby="team-title"
        >
          <SectionHeading
            eyebrow="تیم بارمانا"
            title="تخصص‌های همراه، برای یک نتیجه مشترک"
            description="معرفی اعضا با اطلاعات و تصاویر مجاز."
            id="team-title"
          />
          <TeamCarousel members={teamMembers} />
        </section>
      )}
      {companyMilestones.length > 0 && (
        <section
          className="page-section container centered-heading"
          aria-labelledby="timeline-title"
        >
          <SectionHeading
            eyebrow="مسیر رشد بارمانا"
            title="مهم‌ترین مرحله‌های مسیر ما"
            id="timeline-title"
          />
          <Timeline milestones={companyMilestones} />
        </section>
      )}
      <section
        className="container page-section"
        aria-labelledby="about-projects-title"
      >
        <SectionHeading
          eyebrow="از نزدیک ببینید"
          title="پروژه‌های تکمیل‌شده، با معرفی روشن"
          id="about-projects-title"
          description="نمونه‌هایی از پروژه‌های مستقیم شرکت؛ مستقل از سوابق پیشین اعضای تیم."
        />
        <div className="related-projects-grid">
          {approvedProjects
            .filter(
              (project) =>
                project.contribution === "company" &&
                project.status === "completed",
            )
            .slice(0, 3)
            .map((project) => (
              <PortfolioCard
                key={project.id}
                project={project}
                variant="listing"
              />
            ))}
        </div>
        <Link
          className="text-link section-more"
          href="/portfolio?category=company"
        >
          مشاهده تمام پروژه‌های بارمانا
        </Link>
      </section>
      <section
        className="container page-section"
        aria-labelledby="about-process-title"
      >
        <SectionHeading
          eyebrow="روش همکاری"
          title="محدوده روشن، اجرای مرحله‌ای، تحویل قابل بررسی"
          id="about-process-title"
        />
        <ol className="process-grid">
          {processSteps.map((step) => (
            <ProcessStep key={step.number} step={step} />
          ))}
        </ol>
      </section>
      <CallToAction />
    </main>
  );
}
