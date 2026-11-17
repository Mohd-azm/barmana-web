import { SiteLink as Link } from "@/components/ui/site-link";
import { HeroDevices } from "@/components/home/hero-devices";
import { OptimizedImage } from "@/components/ui/optimized-image";
import { EditorialScene } from "@/components/blog/editorial-scene";
import type { pageContent } from "@/content/pages";

export function Breadcrumb({
  current,
  parent,
  language = "fa",
}: {
  current: string;
  parent?: { title: string; href: string };
  language?: "fa" | "en";
}) {
  return (
    <nav
      className="breadcrumb"
      aria-label={language === "en" ? "Breadcrumb" : "مسیر راهنما"}
    >
      <ol>
        <li>
          <Link href="/">{language === "en" ? "Home" : "خانه"}</Link>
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
type HeroContent = {
  breadcrumb: string;
  title: string;
  subtitle: string;
  description: string;
  visual: (typeof pageContent)[keyof typeof pageContent]["visual"];
};
export function PageHero({
  content,
  language = "fa",
}: {
  content: HeroContent;
  language?: "fa" | "en";
}) {
  return (
    <section
      className={`page-hero page-hero--${content.visual}`}
      aria-labelledby="page-title"
    >
      <div className="container page-hero__inner">
        <div className="page-hero__copy">
          <Breadcrumb current={content.breadcrumb} language={language} />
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
