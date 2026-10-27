import { Icon, MoreArrow } from "@/components/ui/icon";
import { ServiceDetailsButton } from "@/components/home/service-details-button";
import type { Service } from "@/content/site";
import { SiteLink as Link } from "@/components/ui/site-link";

export function ServiceCard({
  service,
  expanded = false,
}: {
  service: Service;
  expanded?: boolean;
}) {
  return (
    <article
      className={`service-card ${expanded ? "service-card--expanded" : ""}`}
    >
      <span className="service-card__icon">
        <Icon name={service.icon} size={29} />
      </span>
      <div className="service-card__content">
        <h3>{service.title}</h3>
        <p>{service.description}</p>
        {expanded ? (
          <Link
            className="text-link"
            href={`/services/${service.id}`}
            aria-label={`اطلاعات بیشتر درباره ${service.title}`}
          >
            اطلاعات بیشتر
            <span className="sr-only"> درباره {service.title}</span>
            <MoreArrow />
          </Link>
        ) : (
          <ServiceDetailsButton
            serviceId={service.id}
            className="text-link"
            aria-label={`اطلاعات بیشتر درباره ${service.title}`}
          >
            اطلاعات بیشتر
            <MoreArrow />
          </ServiceDetailsButton>
        )}
      </div>
    </article>
  );
}
