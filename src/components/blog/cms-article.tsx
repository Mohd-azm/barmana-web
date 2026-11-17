import { SiteLink } from "@/components/ui/site-link";
import { OptimizedImage } from "@/components/ui/optimized-image";
import { StructuredData } from "@/components/seo/structured-data";
import { BlogCard } from "./blog-card";
import { ShareButton } from "./share-button";
import { CmsDocument } from "./cms-document";
import { documentHeadings, documentText } from "@/lib/cms/document";
import { articleCanonical, seoDefaults } from "@/lib/cms/seo";
import { articleMedia, asBlogPost } from "@/server/cms/public";
import type { CmsArticle } from "@/lib/cms/types";
import { configuredSiteUrl } from "@/lib/metadata";
import { companyProfile } from "@/content/company-profile";
import { ArticleLeadForm } from "./article-lead-form";
export function CmsArticleView({
  article,
  related = [],
  preview = false,
}: {
  article: CmsArticle;
  related?: CmsArticle[];
  preview?: boolean;
}) {
  const media = articleMedia(article),
    featured = article.featuredMediaId ? media[article.featuredMediaId] : null;
  const en = article.language === "en",
    origin = configuredSiteUrl()!.href,
    canonical = articleCanonical(article, origin),
    description = seoDefaults(article).description;
  const headings = documentHeadings(article.document),
    minutes = Math.max(
      1,
      Math.ceil(documentText(article.document).split(/\s+/).length / 200),
    );
  const date = (value: string) =>
    new Intl.DateTimeFormat(en ? "en-US" : "fa-IR", {
      dateStyle: "long",
    }).format(new Date(value));
  return (
    <main
      id="main-content"
      className="inner-page article-page"
      lang={article.language}
      dir={en ? "ltr" : "rtl"}
    >
      {!preview && (
        <>
          <StructuredData
            value={{
              "@context": "https://schema.org",
              "@type": "BlogPosting",
              headline: article.title,
              description: article.seo.description || description,
              inLanguage: article.language,
              datePublished: article.publishedAt,
              dateModified: article.updatedAt,
              author: {
                "@type":
                  article.authorName === companyProfile.name
                    ? "Organization"
                    : "Person",
                name: article.authorName,
              },
              publisher: {
                "@type": "Organization",
                name: companyProfile.name,
                legalName: companyProfile.legalName,
              },
              mainEntityOfPage: canonical,
              ...(featured
                ? { image: new URL(`/media/${featured.id}/1600`, origin).href }
                : {}),
            }}
          />
          <StructuredData
            value={{
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                {
                  "@type": "ListItem",
                  position: 1,
                  name: "بارمانا",
                  item: origin,
                },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: "مقالات",
                  item: new URL("/blog", origin).href,
                },
                {
                  "@type": "ListItem",
                  position: 3,
                  name: article.title,
                  item: canonical,
                },
              ],
            }}
          />
        </>
      )}
      {preview && (
        <div className="cms-preview-notice" dir="rtl">
          پیش‌نمایش خصوصی؛ این نسخه منتشر نشده است.{" "}
          <SiteLink href={`/admin/articles/${article.id}`}>
            بازگشت به ویرایشگر
          </SiteLink>
        </div>
      )}
      <header className="detail-hero">
        <div className="container">
          <nav aria-label={en ? "Breadcrumb" : "مسیر راهنما"}>
            <SiteLink href="/blog">{en ? "Articles" : "مقالات"}</SiteLink> /{" "}
            {article.categoryName}
          </nav>
          <h1>{article.title}</h1>
          <p>
            {article.authorName} ·{" "}
            {article.publishedAt ? (
              <time dateTime={article.publishedAt}>
                {date(article.publishedAt)}
              </time>
            ) : en ? (
              "Draft"
            ) : (
              "پیش‌نویس"
            )}{" "}
            · {new Intl.NumberFormat(en ? "en-US" : "fa-IR").format(minutes)}{" "}
            {en ? "min read" : "دقیقه مطالعه"}
          </p>
        </div>
      </header>
      <article className="article-body container">
        {featured && (
          <OptimizedImage
            src={`/media/${featured.id}/1600`}
            srcSet={[480, 960, 1600]
              .map(
                (w) =>
                  `/media/${featured.id}/${w} ${Math.min(w, featured.width)}w`,
              )
              .filter(
                (v, i, a) =>
                  a.findIndex((x) => x.split(" ")[1] === v.split(" ")[1]) === i,
              )
              .join(", ")}
            sizes="(max-width: 767px) 100vw, 860px"
            width={featured.width}
            height={featured.height}
            alt={featured.alt}
            priority
          />
        )}
        <p className="cms-article-lead">{article.excerpt}</p>
        {headings.length >= 3 && (
          <nav
            className="article-toc"
            aria-label={en ? "Contents" : "فهرست مطالب"}
          >
            <h2>{en ? "In this article" : "در این مقاله می‌خوانید"}</h2>
            <ol>
              {headings.map((h) => (
                <li key={h.id}>
                  <a href={`#${h.id}`}>{h.title}</a>
                </li>
              ))}
            </ol>
          </nav>
        )}
        <CmsDocument document={article.document} media={media} />
        {!!article.tags.length && (
          <ul className="cms-tags" aria-label={en ? "Tags" : "برچسب‌ها"}>
            {article.tags.map((t) => (
              <li key={t.id}>{t.name}</li>
            ))}
          </ul>
        )}
        <div className="article-actions">
          <ShareButton title={article.title} language={article.language} />
          <SiteLink href="/blog" className="text-link">
            {en ? "Back to articles" : "بازگشت به مقالات"}
          </SiteLink>
        </div>
      </article>
      {!preview && (
        <ArticleLeadForm articleId={article.id} language={article.language} />
      )}
      {!!related.length && (
        <section className="container page-section">
          <h2>{en ? "Related articles" : "مقالات مرتبط"}</h2>
          <div className="blog-grid">
            {related.map((a) => (
              <BlogCard key={a.id} article={asBlogPost(a)} headingLevel={3} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
