import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  Clock3,
  CodeXml,
  Cpu,
  Landmark,
  LayoutTemplate,
  Newspaper,
  PanelsTopLeft,
  Search,
  ShoppingCart,
  type LucideIcon,
} from "lucide-react";
import { useId } from "react";
import { BrandMark } from "@/components/layout/brand-logo";
import { SiteLink } from "@/components/ui/site-link";
import { companyProfile } from "@/content/company-profile";
import { articleCategories, type BlogPost } from "@/content/publications";
import { articleReadingMinutes, isArticlePublished } from "@/lib/articles";
import { formatDate, persianNumber } from "@/lib/catalog";
import type { NewsTopic } from "@/lib/news/types";
import { BlogCardCover } from "./blog-card-cover";

const articleCategoryIcons: Readonly<Partial<Record<string, LucideIcon>>> = {
  website: LayoutTemplate,
  web: CodeXml,
  software: PanelsTopLeft,
  ecommerce: ShoppingCart,
  seo: Search,
  business: BriefcaseBusiness,
  technology: Cpu,
  guide: BookOpen,
  news: Newspaper,
};

const newsTopicIcons: Record<NewsTopic, LucideIcon> = {
  ai: Cpu,
  business: BriefcaseBusiness,
  fintech: Landmark,
  technology: PanelsTopLeft,
};

const englishDate = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "Europe/London",
});

export function BlogCard({
  article,
  headingLevel = 2,
  dateTime,
  dateLabel,
  newsTopic,
  priority = false,
}: {
  article: BlogPost;
  headingLevel?: 2 | 3;
  dateTime?: string;
  dateLabel?: string;
  newsTopic?: NewsTopic;
  priority?: boolean;
}) {
  const titleId = useId();
  if (!isArticlePublished(article)) return null;

  const Heading = headingLevel === 3 ? "h3" : "h2";
  const en = article.language === "en";
  const Arrow = en ? ArrowRight : ArrowLeft;
  const categoryTitle = article.categoryTitle?.trim();
  const category =
    categoryTitle ||
    articleCategories.find((c) => c.id === article.categoryId)?.title;
  const CategoryIcon = newsTopic
    ? newsTopicIcons[newsTopic]
    : Object.hasOwn(articleCategoryIcons, article.categoryId)
      ? articleCategoryIcons[article.categoryId]
      : undefined;
  const cover = article.image?.trim() ?? "";
  const author = article.author?.trim();
  const brandAuthorLanguage =
    author === companyProfile.name
      ? "fa"
      : /^barmana$/i.test(author ?? "")
        ? "en"
        : undefined;
  const tags = article.tags?.filter((tag) => tag.trim()).slice(0, 3);
  const sourceDate =
    dateTime && Number.isFinite(Date.parse(dateTime)) ? dateTime : undefined;
  const date = sourceDate ?? article.publishedAt;
  const minutes = article.blocks.length ? articleReadingMinutes(article) : null;
  const ctaId = `${titleId}-cta`;

  return (
    <article
      className="blog-card"
      lang={en ? "en" : "fa"}
      dir={en ? "ltr" : "rtl"}
    >
      <div className="blog-card__image">
        <BlogCardCover
          key={cover}
          src={cover}
          alt={article.imageAlt || ""}
          priority={priority}
        />
        {category && (
          <span
            className="blog-card__category"
            lang={en && !categoryTitle ? "fa" : undefined}
          >
            <bdi>{category}</bdi>
            {CategoryIcon && <CategoryIcon size={16} aria-hidden="true" />}
          </span>
        )}
      </div>
      <div className="blog-card__body">
        <Heading className="blog-card__title" id={titleId}>
          <span>{article.title}</span>
        </Heading>
        {article.excerpt?.trim() && (
          <p className="blog-card__excerpt">{article.excerpt}</p>
        )}
        {author && (
          <p className="blog-card__author">
            {brandAuthorLanguage && (
              <BrandMark className="blog-card__author-mark" />
            )}
            <bdi lang={brandAuthorLanguage}>{author}</bdi>
          </p>
        )}
        {!!tags?.length && (
          <ul
            className="blog-card__tags"
            role="list"
            aria-label={en ? "Tags" : "برچسب‌ها"}
          >
            {tags.map((tag) => (
              <li key={tag} dir="auto">
                {tag}
              </li>
            ))}
          </ul>
        )}
        <footer className="blog-card__footer">
          <div className="blog-card__meta">
            <span>
              <CalendarDays size={16} aria-hidden="true" />
              <span>
                {sourceDate && dateLabel && `${dateLabel} `}
                <time dateTime={date}>
                  {en ? englishDate.format(new Date(date)) : formatDate(date)}
                </time>
              </span>
            </span>
            {minutes !== null && (
              <span>
                <Clock3 size={16} aria-hidden="true" />
                {en
                  ? `${minutes} min read`
                  : `حدود ${persianNumber(minutes)} دقیقه مطالعه`}
              </span>
            )}
          </div>
          <SiteLink
            className="button blog-card__cta"
            href={article.href || `/blog/${encodeURIComponent(article.slug)}`}
            aria-labelledby={`${ctaId} ${titleId}`}
          >
            <span id={ctaId}>{en ? "Read more" : "مطالعه بیشتر"}</span>
            <Arrow size={18} aria-hidden="true" />
          </SiteLink>
        </footer>
      </div>
    </article>
  );
}
