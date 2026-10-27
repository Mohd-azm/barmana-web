import { Globe, Mail, MapPin, Phone, Smartphone } from "lucide-react";
import { site } from "@/content/site";
export function ContactInfoCards() {
  return (
    <section
      className="contact-info-grid container"
      aria-label="راه‌های ارتباطی"
    >
      <article className="contact-info-card">
        <span>
          <Mail aria-hidden="true" />
        </span>
        <h2>ایمیل</h2>
        <p>برای گفت‌وگو درباره ایده‌ها و درخواست‌ها</p>
        {site.contact.email ? (
          <a
            className="text-link"
            dir="ltr"
            href={`mailto:${site.contact.email}`}
          >
            {site.contact.email}
          </a>
        ) : (
          <small>ایمیل تأییدشده هنوز منتشر نشده است.</small>
        )}
      </article>
      <article className="contact-info-card">
        <span>
          <Phone aria-hidden="true" />
        </span>
        <h2>تلفن تماس</h2>
        <p>هماهنگی و ارتباط مستقیم</p>
        {site.contact.phone ? (
          <a className="text-link" dir="ltr" href={site.contact.phoneHref}>
            {site.contact.phone}
          </a>
        ) : (
          <small>شماره تماس پس از تأیید منتشر می‌شود.</small>
        )}
        <a className="text-link" dir="ltr" href={site.contact.mobileHref}>
          {site.contact.mobile}
        </a>
      </article>
      <article className="contact-info-card">
        <span>
          <MapPin aria-hidden="true" />
        </span>
        <h2>نشانی دفتر</h2>
        <p>جلسه حضوری با هماهنگی قبلی</p>
        {site.contact.address ? (
          <address>{site.contact.address}</address>
        ) : (
          <small>نشانی رسمی هنوز تأیید نشده است.</small>
        )}
      </article>
      <article className="contact-info-card">
        <span>
          <Globe aria-hidden="true" />
        </span>
        <h2>شبکه‌های اجتماعی</h2>
        <p>راه‌های همراهی با بارمانا</p>
        {site.socialLinks.length ? (
          <div className="contact-social-links">
            {site.socialLinks.map((link) => (
              <a
                className="text-link"
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {link.label}
              </a>
            ))}
          </div>
        ) : (
          <small>حساب‌های رسمی پس از تأیید معرفی می‌شوند.</small>
        )}
        <a
          className="text-link"
          href={site.contact.website}
          target="_blank"
          rel="noopener noreferrer"
        >
          <bdi>{new URL(site.contact.website).hostname}</bdi>
        </a>
      </article>
    </section>
  );
}

export function CompanyContactLinks() {
  return (
    <div
      className="direct-contact-links"
      role="group"
      aria-label="ارتباط مستقیم با بارمانا"
    >
      <a href={site.contact.phoneHref}>
        <Phone size={16} aria-hidden="true" />
        <bdi>{site.contact.phone}</bdi>
        <span className="sr-only">تلفن دفتر</span>
      </a>
      <a href={site.contact.mobileHref}>
        <Smartphone size={16} aria-hidden="true" />
        <bdi>{site.contact.mobile}</bdi>
        <span className="sr-only">تلفن همراه</span>
      </a>
      <a href={`mailto:${site.contact.email}`}>
        <Mail size={16} aria-hidden="true" />
        <bdi>{site.contact.email}</bdi>
      </a>
    </div>
  );
}
