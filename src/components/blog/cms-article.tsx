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
    isNews = article.kind === "news",
    indexHref = isNews ? (en ? "/news?lang=en" : "/news") : "/blog",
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
      ...(isNews
        ? {
            timeStyle: "short" as const,
            timeZone: en ? "Europe/London" : "Asia/Tehran",
          }
        : {}),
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
              "@type": isNews ? "NewsArticle" : "BlogPosting",
              headline: article.title,
              description: article.seo.description || description,
              inLanguage: article.language,
              datePublished: article.publishedAt,
              dateModified: article.updatedAt,
              keywords: article.tags.map((t) => t.name).join(", "),
              articleSection: article.categoryName,
              ...(isNews && article.news
                ? {
                    isAccessibleForFree: true,
                    citation: article.news.sources.map((s) => ({
                      "@type": "CreativeWork",
                      name: s.title,
                      url: s.url,
                      publisher: { "@type": "Organization", name: s.publisher },
                    })),
                  }
                : {}),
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
                  name: isNews ? (en ? "News" : "اخبار") : "مقالات",
                  item: new URL(indexHref, origin).href,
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
          <SiteLink
            href={`/admin/${article.kind === "news" ? "news" : "articles"}/${article.id}`}
          >
            بازگشت به ویرایشگر
          </SiteLink>
        </div>
      )}
      <header className="detail-hero">
        <div className="container">
          <nav aria-label={en ? "Breadcrumb" : "مسیر راهنما"}>
            <SiteLink href={indexHref}>
              {isNews ? (en ? "News" : "اخبار") : en ? "Articles" : "مقالات"}
            </SiteLink>{" "}
            / {article.categoryName}
          </nav>
          <h1>{article.title}</h1>
          <p>
            {article.authorName} ·{" "}
            {article.publishedAt ? (
              <time dateTime={article.publishedAt}>
                {isNews &&
                  (en ? "Published by Barmana: " : "انتشار در بارمانا: ")}
                {date(article.publishedAt)}
                {isNews && (en ? " (London)" : " (تهران)")}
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
            alt={article.news?.featuredAlt || featured.alt}
            priority
          />
        )}
        {isNews && article.news?.imageIsIllustration && (
          <p className="news-image-caption">
            {en
              ? "Conceptual illustration created for this report; not a documentary photograph of the event."
              : "تصویر مفهومی برای این گزارش؛ عکس مستند از رویداد نیست."}
          </p>
        )}
        <p className="cms-article-lead">{article.excerpt}</p>
        {isNews && article.news && (
          <aside
            className="news-source-panel"
            aria-label={
              en ? "Sources and verification" : "منابع و راستی‌آزمایی"
            }
          >
            <strong>
              {en ? "Sources and reporting" : "منابع و گزارش خبر"}
            </strong>
            <p>
              {en ? "Original source publication: " : "تاریخ انتشار در منبع: "}
              <time dateTime={article.news.sourcePublishedAt}>
                {date(article.news.sourcePublishedAt)}
              </time>
            </p>
            <ul>
              {article.news.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer">
                    {s.title}
                  </a>
                  <span> — {s.publisher}</span>
                </li>
              ))}
            </ul>
            <small>
              {en
                ? "An independently written report with source attribution. Product claims are attributed to their publishers."
                : "گزارشی مستقل با ارجاع به منابع؛ ادعاهای محصول به ناشر آن‌ها نسبت داده می‌شوند."}
            </small>
          </aside>
        )}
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
          <SiteLink href={indexHref} className="text-link">
            {isNews
              ? en
                ? "Back to news"
                : "بازگشت به اخبار"
              : en
                ? "Back to articles"
                : "بازگشت به مقالات"}
          </SiteLink>
        </div>
      </article>
      {!preview && (
        <ArticleLeadForm articleId={article.id} language={article.language} />
      )}
      {!!related.length && (
        <section className="container page-section">
          <h2>
            {isNews
              ? en
                ? "Related news"
                : "اخبار مرتبط"
              : en
                ? "Related articles"
                : "مقالات مرتبط"}
          </h2>
          <div className="blog-grid">
            {related.map((a) => (
              <BlogCard
                key={a.id}
                article={asBlogPost(a)}
                headingLevel={3}
                newsTopic={a.news?.topic}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
