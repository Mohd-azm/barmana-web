import { Globe, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { SiteLink as Link } from "@/components/ui/site-link";
import { BrandLogo } from "@/components/layout/brand-logo";
import {
  ContactButton,
  InformationButton,
} from "@/components/providers/site-interactions";
import { services, site, navigation } from "@/content/site";
import { companyProfile } from "@/content/company-profile";

export function SiteFooter() {
  const hasContact = Boolean(
    site.contact.address || site.contact.phone || site.contact.email,
  );
  return (
    <footer className="site-footer" id="contact">
      <div className="container footer-grid">
        <div className="footer-company" id="about">
          <BrandLogo />
          <p>{companyProfile.shortDescription}</p>
          <small>نام حقوقی: {companyProfile.legalName}</small>
          <div className="footer-principle">
            <ShieldCheck size={18} aria-hidden="true" />
            <span>دقت در طراحی، کیفیت در اجرا</span>
          </div>
          {site.socialLinks.length > 0 && (
            <div className="footer-socials">
              {site.socialLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  aria-label={link.label}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Globe size={20} aria-hidden="true" />
                </a>
              ))}
            </div>
          )}
        </div>
        <nav aria-label="دسترسی سریع در پانوشت">
          <h2>دسترسی سریع</h2>
          {navigation.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
          <Link href="/pricing-calculator">برآورد هزینه پروژه</Link>
        </nav>
        <nav aria-label="خدمات در پانوشت">
          <h2>خدمات ما</h2>
          {services.map((service) => (
            <Link key={service.id} href={`/services/${service.id}`}>
              {service.title}
            </Link>
          ))}
        </nav>
        <div className="footer-contact">
          <h2>در ارتباط باشیم</h2>
          {hasContact ? (
            <address>
              {site.contact.address && (
                <p>
                  <MapPin size={17} aria-hidden="true" />
                  {site.contact.address}
                </p>
              )}
              {site.contact.phone && (
                <a href={site.contact.phoneHref}>
                  <Phone size={17} aria-hidden="true" />
                  <bdi>{site.contact.phone}</bdi>
                </a>
              )}
              <a href={site.contact.mobileHref}>
                <Phone size={17} aria-hidden="true" />
                <bdi>{site.contact.mobile}</bdi>
              </a>
              {site.contact.email && (
                <a href={`mailto:${site.contact.email}`}>
                  <Mail size={17} aria-hidden="true" />
                  <bdi>{site.contact.email}</bdi>
                </a>
              )}
              <a
                href={site.contact.website}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Globe size={17} aria-hidden="true" />
                <bdi>{new URL(site.contact.website).hostname}</bdi>
              </a>
            </address>
          ) : (
            <>
              <p>هر همکاری خوب، با یک گفت‌وگو شروع می‌شود.</p>
              <ContactButton mode="consultation" variant="secondary" withIcon>
                تماس برای مشاوره رایگان
              </ContactButton>
            </>
          )}
          <ContactButton mode="consultation" variant="secondary" withIcon>
            تماس برای مشاوره رایگان
          </ContactButton>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container">
          <p>تمامی حقوق این وب‌سایت متعلق به بارمانا است.</p>
          <div>
            <InformationButton kind="privacy">حریم خصوصی</InformationButton>
            <span aria-hidden="true" />
            <InformationButton kind="terms">شرایط استفاده</InformationButton>
          </div>
          <a className="back-to-top" href="#top">
            بازگشت به بالا<span aria-hidden="true">↑</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
