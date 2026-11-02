import { BlogCard } from "./blog-card";
import { ShareButton } from "./share-button";
import { SiteLink } from "@/components/ui/site-link";
import { OptimizedImage } from "@/components/ui/optimized-image";
import { Breadcrumb } from "@/components/layout/page-hero";
import { StructuredData } from "@/components/seo/structured-data";
import { type BlogPost, articleCategories } from "@/content/publications";
import { services } from "@/content/site";
import { companyProfile } from "@/content/company-profile";
import {
  articleHeadings,
  articleReadingMinutes,
  isArticlePublished,
  verifiedUpdatedAt,
} from "@/lib/articles";
import { configuredSiteUrl } from "@/lib/metadata";
import { formatDate, persianNumber } from "@/lib/catalog";
export function ArticleTemplate({
  article,
  related = [],
}: {
  article: BlogPost;
  related?: readonly BlogPost[];
}) {
  if (!isArticlePublished(article)) return null;
  const base = configuredSiteUrl()!;
  const updatedAt = verifiedUpdatedAt(article);
  const headings = articleHeadings(article);
  const relatedServices = services.filter((service) =>
    article.relatedServiceIds?.includes(service.id),
  );
  return (
    <main id="main-content" className="inner-page article-page">
      <StructuredData
        value={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: article.title,
          description: article.excerpt,
          datePublished: article.publishedAt,
          ...(updatedAt ? { dateModified: updatedAt } : {}),
          ...(article.author?.trim()
            ? { author: { "@type": "Person", name: article.author } }
            : {}),
          publisher: {
            "@type": "Organization",
            name: companyProfile.name,
            legalName: companyProfile.legalName,
          },
          image: new URL(article.image, base).href,
          mainEntityOfPage: new URL(
            `/blog/${encodeURIComponent(article.slug)}`,
            base,
          ).href,
        }}
      />
      <header className="detail-hero">
        <div className="container">
          <Breadcrumb
            current={article.title}
            parent={{ title: "بلاگ", href: "/blog" }}
          />
          <h1>{article.title}</h1>
          <p>
            {articleCategories.find((c) => c.id === article.categoryId)?.title}{" "}
            ·{" "}
            <time dateTime={article.publishedAt}>
              {formatDate(article.publishedAt)}
            </time>
            {article.author?.trim() ? ` · ${article.author}` : ""} · حدود{" "}
            {persianNumber(articleReadingMinutes(article))} دقیقه مطالعه
          </p>
          {updatedAt && (
            <p>
              به‌روزرسانی:{" "}
              <time dateTime={updatedAt}>{formatDate(updatedAt)}</time>
            </p>
          )}
        </div>
      </header>
      <article className="article-body container">
        <OptimizedImage
          src={article.image}
          alt={article.imageAlt}
          width={1280}
          height={828}
          priority
        />
        {headings.length >= 3 && (
          <nav className="article-toc" aria-label="فهرست مطالب">
            <h2>در این مقاله می‌خوانید</h2>
            <ol>
              {headings.map((heading) => (
                <li
                  key={heading.id}
                  className={
                    heading.level === 3 ? "article-toc__subsection" : ""
                  }
                >
                  <a href={`#${heading.id}`}>{heading.title}</a>
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div className="prose article-prose">
          {article.blocks.map((block, index) => {
            if (block.type === "paragraph")
              return <p key={index}>{block.text}</p>;
            if (block.type === "list")
              return (
                <ul key={index}>
                  {block.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              );
            if (block.type === "image")
              return (
                <OptimizedImage
                  key={index}
                  src={block.src}
                  alt={block.alt}
                  width={block.width}
                  height={block.height}
                />
              );
            const heading = headings.find(
              (item) => item.id === `article-section-${index + 1}`,
            )!;
            return heading.level === 3 ? (
              <h3 key={index} id={heading.id}>
                {block.text}
              </h3>
            ) : (
              <h2 key={index} id={heading.id}>
                {block.text}
              </h2>
            );
          })}
        </div>
        {relatedServices.length > 0 && (
          <section
            className="article-related-services"
            aria-label="خدمات مرتبط با مقاله"
          >
            <h2>این موضوع به پروژه شما مربوط است؟</h2>
            {relatedServices.map((service) => (
              <SiteLink
                className="text-link"
                key={service.id}
                href={`/services/${service.id}`}
              >
                {service.title}
              </SiteLink>
            ))}
          </section>
        )}
        <div className="article-actions">
          <ShareButton title={article.title} />
          <SiteLink className="text-link" href="/blog">
            بازگشت به وبلاگ
          </SiteLink>
        </div>
      </article>
      {related.some((item) => isArticlePublished(item)) && (
        <section
          className="container page-section"
          aria-labelledby="related-title"
        >
          <h2 id="related-title">مقاله‌های مرتبط</h2>
          <div className="blog-grid">
            {related
              .filter((item) => isArticlePublished(item))
              .slice(0, 3)
              .map((item) => (
                <BlogCard key={item.slug} article={item} headingLevel={3} />
              ))}
          </div>
        </section>
      )}
    </main>
  );
}
