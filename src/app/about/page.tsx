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
      <CallToAction />
    </main>
  );
}
