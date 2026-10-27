import { ArrowLeft } from "lucide-react";
import { OptimizedImage as Image } from "@/components/ui/optimized-image";
import { ServiceDetailsButton } from "@/components/home/service-details-button";
import { interfacePreviews } from "@/content/site";

export function CapabilityPreviews() {
  return (
    <div className="portfolio-grid">
      {interfacePreviews.map((preview) => (
        <ServiceDetailsButton
          key={preview.id}
          serviceId={preview.serviceId}
          className="portfolio-card portfolio-card--concept"
        >
          <Image
            src={`/images/capability-${preview.id}.webp`}
            alt={`تصویرسازی مفهومی ${preview.category}`}
            fill
            width={820}
            height={530}
            sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw"
          />
          <span className="concept-label">پیش‌نمایش مفهومی</span>
          <span className="portfolio-card__content">
            <span className="portfolio-card__tag">{preview.category}</span>
            <strong>{preview.title}</strong>
            <span>{preview.description}</span>
          </span>
          <span className="portfolio-card__arrow">
            <ArrowLeft size={20} aria-hidden="true" />
          </span>
        </ServiceDetailsButton>
      ))}
    </div>
  );
}
