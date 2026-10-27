import { notFound } from "next/navigation";
import { SiteLink as Link } from "@/components/ui/site-link";
import { approvedArticles, articleCategories } from "@/content/publications";
import { Breadcrumb } from "@/components/layout/page-hero";
import { OptimizedImage } from "@/components/ui/optimized-image";
import { BlogCard } from "@/components/blog/blog-card";
import { ShareButton } from "@/components/blog/share-button";
import { formatDate } from "@/lib/catalog";
import { configuredSiteUrl, pageMetadata } from "@/lib/metadata";
export function generateStaticParams() {
  return approvedArticles.map((a) => ({ slug: a.slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = approvedArticles.find((a) => a.slug === slug);
  if (!article) return {};
  const metadata = pageMetadata(
    article.title,
    article.excerpt,
    `/blog/${encodeURIComponent(article.slug)}`,
  );
  return {
    ...metadata,
    openGraph: {
      ...metadata.openGraph,
      type: "article" as const,
      publishedTime: article.publishedAt,
      authors: [article.author],
    },
  };
}
export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = approvedArticles.find((a) => a.slug === slug);
  if (!article) notFound();
  const related = approvedArticles
    .filter((a) => a.slug !== slug && a.categoryId === article.categoryId)
    .slice(0, 3);
  const base = configuredSiteUrl();
  const structuredData = base
    ? {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: article.title,
        description: article.excerpt,
        datePublished: article.publishedAt,
        author: { "@type": "Person", name: article.author },
        image: new URL(article.image, base).href,
        mainEntityOfPage: new URL(
          `/blog/${encodeURIComponent(article.slug)}`,
          base,
        ).href,
      }
    : undefined;
  return (
    <main id="main-content" className="inner-page">
      {structuredData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
          }}
        />
      )}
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
            </time>{" "}
            · {article.author}
          </p>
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
        <div className="prose">
          {article.blocks.map((block, i) =>
            block.type === "paragraph" ? (
              <p key={i}>{block.text}</p>
            ) : block.type === "heading" ? (
              <h2 key={i}>{block.text}</h2>
            ) : block.type === "list" ? (
              <ul key={i}>
                {block.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : block.type === "image" ? (
              <OptimizedImage
                key={i}
                src={block.src}
                alt={block.alt}
                width={block.width}
                height={block.height}
              />
            ) : null,
          )}
        </div>
        <div className="article-actions">
          <ShareButton title={article.title} />
          <Link className="text-link" href="/blog">
            بازگشت به وبلاگ
          </Link>
        </div>
      </article>
      {related.length > 0 && (
        <section
          className="container page-section"
          aria-labelledby="related-title"
        >
          <h2 id="related-title">مقاله‌های مرتبط</h2>
          <div className="blog-grid">
            {related.map((a) => (
              <BlogCard key={a.slug} article={a} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
