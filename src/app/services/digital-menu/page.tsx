import { Check, QrCode, RefreshCw, Smartphone } from "lucide-react";
import { Breadcrumb } from "@/components/layout/page-hero";
import { DigitalMenuPreview } from "@/components/sales/digital-menu-preview";
import { ContactButton } from "@/components/providers/site-interactions";
import { SiteLink } from "@/components/ui/site-link";
import { SectionHeading } from "@/components/ui/section-heading";
import { Accordion } from "@/components/ui/accordion";
import { ProcessStep } from "@/components/home/process-step";
import { StructuredData } from "@/components/seo/structured-data";
import { processSteps } from "@/content/site";
import { companyProfile } from "@/content/company-profile";
import { formatToman, startingPriceFor } from "@/lib/pricing";
import { pageMetadata, configuredSiteUrl } from "@/lib/metadata";
const starting = startingPriceFor("digital-menu");
const startingLabel =
  starting === null ? "نیازمند استعلام" : formatToman(starting);
export const metadata = pageMetadata(
  "طراحی منوی دیجیتال کافه و رستوران",
  `منوی آنلاین با دسترسی از طریق کد کیوآر؛ ${starting === null ? "هزینه سرویس پایه نیازمند استعلام است" : `شروع سرویس پایه از ${startingLabel}`} و امکانات نهایی پس از نیازسنجی.`,
  "/services/digital-menu",
);
const baseFeatures = [
  "دسته‌بندی محصولات و آیتم‌های منو",
  "نمایش نام و قیمت محصولات",
  "تصویر و توضیح هر آیتم",
  "دسترسی از طریق کد کیوآر",
  "نمایش مناسب روی موبایل",
  "مدیریت آیتم‌ها، قیمت و موجودی",
];
const addons = [
  "منوی چندزبانه",
  "ثبت سفارش و پرداخت آنلاین",
  "رزرو میز",
  "باشگاه مشتریان",
  "دامنه اختصاصی",
  "اتصال به دستیار هوشمند",
];
const questions = [
  {
    question: "قیمت شروع شامل چه امکاناتی است؟",
    answer: `قیمت شروع سرویس پایه ${startingLabel} است. ترکیب امکانات، تعداد آیتم‌ها، شیوه مدیریت و هزینه نهایی پس از نیازسنجی تأیید می‌شود؛ همه امکانات این صفحه در قیمت شروع وعده داده نمی‌شوند.`,
  },
  {
    question: "آیا امکان تغییر قیمت و موجودی وجود دارد؟",
    answer:
      "شیوه مدیریت آیتم‌ها و دسترسی لازم برای ویرایش قیمت و موجودی در نیازسنجی مشخص و در دامنه توافق‌شده قرار می‌گیرد.",
  },
  {
    question: "آیا ثبت سفارش و پرداخت آنلاین هم ارائه می‌شود؟",
    answer:
      "این موارد امکانات افزوده‌اند. گردش سفارش، دسترسی درگاه و هزینه آن‌ها جداگانه بررسی می‌شود و در قیمت شروع محسوب نمی‌شوند.",
  },
  {
    question: "هزینه دامنه و میزبانی چگونه محاسبه می‌شود؟",
    answer:
      "دامنه، میزبانی و نگهداری می‌توانند هزینه دوره‌ای داشته باشند. مبلغ و دوره آن‌ها پیش از همکاری و بر اساس نیاز مجموعه مشخص می‌شود.",
  },
  {
    question: "برای آماده‌سازی منو چه اطلاعاتی نیاز است؟",
    answer:
      "نام مجموعه، دسته‌بندی‌ها، آیتم‌ها، قیمت‌ها و تصاویر مجاز، اطلاعات اصلی‌اند. زبان‌های مورد نیاز و شیوه به‌روزرسانی را هم مشخص کنید.",
  },
  {
    question: "راه‌اندازی چقدر زمان می‌برد؟",
    answer:
      "زمان به آماده‌بودن محتوا و دامنه امکانات بستگی دارد. برنامه اجرا پس از بررسی نیازها و توافق بر محدوده کار اعلام می‌شود.",
  },
];
export default function DigitalMenuPage() {
  const base = configuredSiteUrl()!;
  return (
    <main id="main-content" className="inner-page digital-menu-page">
      <StructuredData
        value={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: "طراحی منوی دیجیتال کافه و رستوران",
          url: new URL("/services/digital-menu", base).href,
          description:
            "منوی آنلاین با دسترسی از طریق کد کیوآر؛ دامنه امکانات پس از نیازسنجی مشخص می‌شود.",
          provider: {
            "@type": "Organization",
            name: companyProfile.name,
            legalName: companyProfile.legalName,
            url: base.href,
          },
          offers:
            starting === null
              ? undefined
              : {
                  "@type": "Offer",
                  url: new URL("/pricing-calculator?project=digital-menu", base)
                    .href,
                  description: "قیمت شروع سرویس پایه؛ هزینه تمام امکانات نیست.",
                  priceSpecification: {
                    "@type": "PriceSpecification",
                    minPrice: starting * 10,
                    priceCurrency: "IRR",
                  },
                },
        }}
      />
      <section className="digital-menu-hero">
        <div className="container digital-menu-hero__inner">
          <div>
            <Breadcrumb
              current="منوی دیجیتال"
              parent={{ title: "خدمات", href: "/services" }}
            />
            <span className="hero__eyebrow">برای کافه‌ها و رستوران‌ها</span>
            <h1>منوی دیجیتال حرفه‌ای برای کافه و رستوران شما</h1>
            <p className="digital-menu-subtitle">
              منوی آنلاین زیبا، سریع و قابل‌مدیریت با دسترسی از طریق کد کیوآر
            </p>
            <p>
              منو را در دسترس مشتری قرار دهید و شیوه نمایش و مدیریت آن را متناسب
              با نیاز مجموعه‌تان انتخاب کنید.
            </p>
            <div className="menu-starting-price">
              <span>
                {starting === null ? "هزینه سرویس پایه" : "شروع سرویس پایه از"}
              </span>
              <strong>{startingLabel}</strong>
              <small>
                قیمت نهایی و امکانات بسته پس از نیازسنجی مشخص می‌شوند.
              </small>
            </div>
            <div className="hero__actions">
              <ContactButton serviceId="digital-menu">
                درخواست طراحی منوی دیجیتال
              </ContactButton>
              <SiteLink
                className="button button--secondary"
                href="/pricing-calculator?project=digital-menu"
              >
                برآورد منوی دیجیتال
              </SiteLink>
            </div>
          </div>
          <DigitalMenuPreview />
        </div>
      </section>
      <section
        className="container page-section"
        aria-labelledby="menu-benefits-title"
      >
        <SectionHeading
          eyebrow="تجربه‌ای ساده‌تر"
          title="منویی که همراه کسب‌وکار شما تغییر می‌کند"
          id="menu-benefits-title"
          description="تغییر قیمت و آیتم در نسخه چاپی، به چاپ دوباره نیاز دارد. منوی آنلاین، دسترسی و به‌روزرسانی اطلاعات را در یک مسیر دیجیتال قرار می‌دهد."
        />
        <div className="sales-benefit-grid">
          {[
            {
              icon: Smartphone,
              title: "در دسترس روی موبایل",
              text: "مشتری منو را از طریق نشانی یا کد کیوآر می‌بیند.",
            },
            {
              icon: RefreshCw,
              title: "اطلاعات قابل به‌روزرسانی",
              text: "شیوه ویرایش محتوا و دسترسی مدیر با شما توافق می‌شود.",
            },
            {
              icon: QrCode,
              title: "ارائه یکپارچه منو",
              text: "یک نشانی برای دسترسی مشتری به منوی به‌روز مجموعه.",
            },
          ].map(({ icon: Icon, title, text }) => (
            <article key={title}>
              <span className="sales-icon">
                <Icon aria-hidden="true" />
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
      <section
        className="container page-section menu-feature-columns"
        aria-label="امکانات منوی دیجیتال"
      >
        <article>
          <SectionHeading
            eyebrow="ساختار سرویس"
            title="امکاناتی که در نیازسنجی بررسی می‌کنیم"
          />
          <ul className="detail-features">
            {baseFeatures.map((feature) => (
              <li key={feature}>
                <Check size={18} aria-hidden="true" />
                {feature}
              </li>
            ))}
          </ul>
          <p className="form-hint">
            این فهرست، دامنه قابل انتخاب است؛ ترکیب قطعی بسته پایه و قیمت نهایی
            باید در پیشنهاد همکاری مشخص شود.
          </p>
        </article>
        <article>
          <SectionHeading
            eyebrow="متناسب با رشد شما"
            title="امکانات افزوده و سفارشی"
          />
          <ul className="detail-features">
            {addons.map((feature) => (
              <li key={feature}>
                <Check size={18} aria-hidden="true" />
                {feature}
              </li>
            ))}
          </ul>
          <p className="form-hint">
            این امکانات در قیمت شروع لحاظ نشده‌اند و بررسی فنی و برآورد جداگانه
            دارند.
          </p>
        </article>
      </section>
      <section
        className="container page-section"
        aria-labelledby="menu-process-title"
      >
        <SectionHeading
          eyebrow="مسیر سفارش"
          title="از شناخت منو تا راه‌اندازی"
          id="menu-process-title"
        />
        <ol className="process-grid">
          {processSteps.map((step) => (
            <ProcessStep key={step.number} step={step} />
          ))}
        </ol>
      </section>
      <section
        className="container page-section"
        aria-labelledby="menu-faq-title"
      >
        <SectionHeading
          eyebrow="پرسش‌های متداول"
          title="پیش از شروع، شفاف تصمیم بگیرید"
          id="menu-faq-title"
        />
        <Accordion items={questions} />
      </section>
      <section className="container page-section sales-closing">
        <h2>منوی آنلاین مجموعه شما، با دامنه‌ای روشن</h2>
        <p>
          نوع مجموعه، تعداد آیتم‌ها و امکانات مورد نیاز را مشخص کنید تا پیشنهاد
          متناسب آماده شود.
        </p>
        <div className="calculator-cta">
          <ContactButton serviceId="digital-menu">
            ثبت درخواست طراحی منو
          </ContactButton>
          <ContactButton mode="consultation" variant="outline" withIcon />
        </div>
      </section>
    </main>
  );
}
