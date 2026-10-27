import { OptimizedImage as Image } from "@/components/ui/optimized-image";
import { site } from "@/content/site";
import { brandAssets } from "@/content/company-profile";

export function BrandMark({
  className = "",
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      className={`brand-mark ${className}`}
      src={brandAssets.mark}
      srcSet={`${brandAssets.mark} 128w, ${brandAssets.mark2x} 256w`}
      sizes="48px"
      width={48}
      height={48}
      alt=""
      priority={priority}
    />
  );
}

export function BrandLogo({
  compact = false,
  priority = false,
  href = "/",
}: {
  compact?: boolean;
  priority?: boolean;
  href?: string;
}) {
  return (
    <a
      className={`brand-logo ${compact ? "brand-logo--compact" : ""}`}
      href={href}
      aria-label={`${site.name}، صفحه اصلی`}
    >
      <BrandMark priority={priority} />
      <span>{site.name}</span>
    </a>
  );
}
