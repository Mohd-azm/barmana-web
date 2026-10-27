import { SiteLink as Link } from "@/components/ui/site-link";
import { HeroDevices } from "@/components/home/hero-devices";
import { OptimizedImage } from "@/components/ui/optimized-image";
import { EditorialScene } from "@/components/blog/editorial-scene";
import type { pageContent } from "@/content/pages";

export function Breadcrumb({
  current,
  parent,
}: {
  current: string;
  parent?: { title: string; href: string };
}) {
  return (
    <nav className="breadcrumb" aria-label="مسیر راهنما">
      <ol>
        <li>
          <Link href="/">خانه</Link>
        </li>
        {parent && (
          <li>
            <Link href={parent.href}>{parent.title}</Link>
          </li>
        )}
        <li aria-current="page">{current}</li>
      </ol>
    </nav>
  );
}
export function WorkspaceImage({
  priority = false,
  className = "",
}: {
  priority?: boolean;
  className?: string;
}) {
  return (
    <figure className={`workspace-image ${className}`}>
      <OptimizedImage
        src="/images/workspace-concept-960.webp"
        srcSet="/images/workspace-concept-480.webp 480w, /images/workspace-concept-960.webp 960w, /images/workspace-concept-1600.webp 1600w"
        sizes="(max-width: 767px) 100vw, 50vw"
        width={1600}
        height={900}
        alt="تصویر مفهومی محیط کاری مدرن با اتاق‌های شیشه‌ای، گیاهان و نور ملایم آبی"
        fill
        priority={priority}
      />
      <figcaption>تصویر مفهومی؛ نمای واقعی دفتر شرکت نیست.</figcaption>
    </figure>
  );
}
type HeroContent = (typeof pageContent)[keyof typeof pageContent];
export function PageHero({ content }: { content: HeroContent }) {
  return (
    <section
      className={`page-hero page-hero--${content.visual}`}
      aria-labelledby="page-title"
    >
      <div className="container page-hero__inner">
        <div className="page-hero__copy">
          <Breadcrumb current={content.breadcrumb} />
          <h1 id="page-title">{content.title}</h1>
          <p className="page-hero__subtitle">{content.subtitle}</p>
          <p>{content.description}</p>
        </div>
        <div className="page-hero__visual">
          {content.visual === "editorial" ? (
            <EditorialScene />
          ) : content.visual === "workspace" ? (
            <WorkspaceImage priority />
          ) : (
            <HeroDevices />
          )}
        </div>
      </div>
    </section>
  );
}
