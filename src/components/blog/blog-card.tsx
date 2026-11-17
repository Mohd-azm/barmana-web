import { SiteLink as Link } from "@/components/ui/site-link";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { OptimizedImage } from "@/components/ui/optimized-image";
import { articleCategories, type BlogPost } from "@/content/publications";
import { formatDate } from "@/lib/catalog";
import { articleReadingMinutes, isArticlePublished } from "@/lib/articles";
export function BlogCard({
  article,
  headingLevel = 2,
  dateTime,
  dateLabel,
}: {
  article: BlogPost;
  headingLevel?: 2 | 3;
  dateTime?: string;
  dateLabel?: string;
}) {
  if (!isArticlePublished(article)) return null;
  const Heading = headingLevel === 3 ? "h3" : "h2";
  const en = article.language === "en";
  return (
    <article
      className="blog-card"
      lang={article.language}
      dir={article.language === "en" ? "ltr" : "rtl"}
    >
      <Link href={article.href || `/blog/${encodeURIComponent(article.slug)}`}>
        <div className="blog-card__image">
          <OptimizedImage
            src={article.image}
            alt={article.imageAlt}
            width={820}
            height={530}
          />
          <span>
            {article.categoryTitle ||
              articleCategories.find((c) => c.id === article.categoryId)?.title}
          </span>
        </div>
        <div className="blog-card__body">
          <Heading>{article.title}</Heading>
          <p>{article.excerpt}</p>
          {article.author && (
            <p className="cms-card-author">{article.author}</p>
          )}
          {!!article.tags?.length && (
            <div className="cms-tags">
              {article.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
          )}
          <div className="article-date">
            <CalendarDays size={15} aria-hidden="true" />
            {dateLabel && <span>{dateLabel}</span>}
            <time dateTime={dateTime || article.publishedAt}>
              {en
                ? new Intl.DateTimeFormat("en-GB", {
                    dateStyle: "medium",
                  }).format(new Date(dateTime || article.publishedAt))
                : formatDate(dateTime || article.publishedAt)}
            </time>
            <span>
              {en ? "" : "حدود "}
              {new Intl.NumberFormat(en ? "en-GB" : "fa-IR").format(
                articleReadingMinutes(article),
              )}{" "}
              {en ? "min read" : "دقیقه مطالعه"}
            </span>
          </div>
          <span className="text-link">
            {en ? "Read more" : "مطالعه بیشتر"}
            <ArrowLeft size={16} aria-hidden="true" />
          </span>
        </div>
      </Link>
    </article>
  );
}
