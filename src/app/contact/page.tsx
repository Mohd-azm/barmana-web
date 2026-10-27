import { MapPin } from "lucide-react";
import { PageHero, WorkspaceImage } from "@/components/layout/page-hero";
import { SectionHeading } from "@/components/ui/section-heading";
import { ContactForm } from "@/components/contact/contact-form";
import { ContactInfoCards } from "@/components/contact/contact-info";
import { Accordion } from "@/components/ui/accordion";
import { CallToAction } from "@/components/home/call-to-action";
import {
  pageContent,
  frequentlyAskedQuestions,
  contactTopics,
} from "@/content/pages";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "تماس با ما",
  "راه‌های ارتباط با بارمانا، فرم ارسال درخواست همکاری و پاسخ به پرسش‌های رایج درباره پروژه‌های نرم‌افزاری.",
  "/contact",
);
export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const topic = (await searchParams).topic;
  const initialTopic =
    typeof topic === "string" && contactTopics.some((t) => t.id === topic)
      ? topic
      : "";
  return (
    <main id="main-content" className="inner-page contact-page">
      <PageHero content={pageContent.contact} />
      <ContactInfoCards />
      <div className="contact-layout container">
        <section
          className="contact-form-panel"
          aria-labelledby="contact-form-title"
        >
          <SectionHeading
            eyebrow="فرم تماس"
            title="پیام خود را برای ما ارسال کنید"
            description="موضوع و جزئیات درخواست را بنویسید تا از طریق ایمیل برای تیم بارمانا ارسال شود."
            id="contact-form-title"
          />
          <ContactForm
            key={initialTopic}
            showTopics
            initialTopic={initialTopic}
          />
        </section>
        <aside className="office-panel" aria-label="محیط کاری و موقعیت دفتر">
          <WorkspaceImage />
          <div className="office-panel__caption">
            <h2>فضایی برای ایده‌ها و همکاری</h2>
            <p>
              تصویری مفهومی از یک محیط کار فناوری‌محور؛ تصویر و ویدیوی واقعی
              دفتر هنوز در دسترس نیست.
            </p>
          </div>
          <div className="map-unavailable">
            <span>
              <MapPin size={32} aria-hidden="true" />
            </span>
            <h2>موقعیت دفتر</h2>
            <p>نقشه پس از تأیید نشانی و مختصات رسمی دفتر نمایش داده می‌شود.</p>
            <small>
              در حال حاضر، موقعیت قطعی برای مراجعه حضوری منتشر نشده است.
            </small>
          </div>
        </aside>
      </div>
      <section
        className="container page-section centered-heading"
        aria-labelledby="faq-title"
      >
        <SectionHeading
          eyebrow="سؤالات متداول"
          title="پاسخ سریع به سؤالات شما"
          description="چند نکته درباره شروع همکاری و مسیر اجرای پروژه."
          id="faq-title"
        />
        <Accordion items={frequentlyAskedQuestions} />
      </section>
      <CallToAction />
    </main>
  );
}
