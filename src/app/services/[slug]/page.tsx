import { notFound, permanentRedirect } from "next/navigation";
import { SiteLink as Link } from "@/components/ui/site-link";
import { Check } from "lucide-react";
import { services, processSteps, legacyServiceRedirects } from "@/content/site";
import { Breadcrumb } from "@/components/layout/page-hero";
import { Icon } from "@/components/ui/icon";
import { ContactButton } from "@/components/providers/site-interactions";
import { ProcessStep } from "@/components/home/process-step";
import { CallToAction } from "@/components/home/call-to-action";
import { pageMetadata } from "@/lib/metadata";
export const dynamicParams = false;
export function generateStaticParams() {
  return [
    ...services
      .filter((service) => service.id !== "digital-menu")
      .map((service) => ({ slug: service.id })),
    ...Object.keys(legacyServiceRedirects).map((slug) => ({ slug })),
  ];
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = services.find((item) => item.id === slug);
  return service
    ? pageMetadata(
        service.title,
        service.description,
        `/services/${service.id}`,
      )
    : {};
}
export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (Object.hasOwn(legacyServiceRedirects, slug))
    permanentRedirect(legacyServiceRedirects[slug]);
  const service = services.find((item) => item.id === slug);
  if (!service) notFound();
  return (
    <main id="main-content" className="inner-page">
      <section className="detail-hero">
        <div className="container">
          <Breadcrumb
            current={service.title}
            parent={{ title: "خدمات", href: "/services" }}
          />
          <span className="detail-icon">
            <Icon name={service.icon} size={40} />
          </span>
          <h1>{service.title}</h1>
          <p>{service.description}</p>
        </div>
      </section>
      <section className="detail-content container">
        <div className="prose">
          <h2>راهکاری متناسب با نیاز شما</h2>
          <p>{service.details}</p>
          <h2>زمینه‌های همکاری</h2>
          <ul className="detail-features">
            {service.features.map((feature) => (
              <li key={feature}>
                <Check size={18} aria-hidden="true" />
                {feature}
              </li>
            ))}
          </ul>
          <p>
            محدوده امکانات، زمان‌بندی، هزینه و شرایط پشتیبانی پس از بررسی
            نیازهای پروژه و در قرارداد مشخص می‌شوند.
          </p>
        </div>
        <aside className="detail-consultation">
          <h2>از نیاز شما شروع کنیم</h2>
          <p>برای بررسی زمینه همکاری، درباره این خدمت بیشتر گفت‌وگو کنیم.</p>
          <ContactButton serviceId={service.id}>
            درخواست بررسی این خدمت
          </ContactButton>
          <ContactButton mode="consultation" variant="outline" />
          <Link className="text-link" href="/services">
            بازگشت به همه خدمات
          </Link>
        </aside>
      </section>
      <section className="container page-section" aria-label="مراحل همکاری">
        <ol className="process-grid">
          {processSteps.map((step) => (
            <ProcessStep step={step} key={step.number} />
          ))}
        </ol>
      </section>
      <CallToAction />
    </main>
  );
}
