import type { Metadata } from "next";
import { PageHero } from "@/components/layout/page-hero";
import { BlogCard } from "@/components/blog/blog-card";
import { SiteLink } from "@/components/ui/site-link";
import { EmptyState } from "@/components/ui/empty-state";
import { PaginationLinks } from "@/components/news/pagination-links";
import { publishedNewsCatalog } from "@/server/news/public";
import { asBlogPost } from "@/server/cms/public";
import { pageMetadata } from "@/lib/metadata";
import { newsTopics, newsTopicLabels } from "@/lib/news/types";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Params = Promise<Record<string, string | string[] | undefined>>;
function query(params: Record<string, string | string[] | undefined>) {
  return new URLSearchParams(
    Object.entries(params).filter(
      (e): e is [string, string] => typeof e[1] === "string",
    ),
  );
}
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Params;
}): Promise<Metadata> {
  const q = query(await searchParams),
    en = q.get("lang") === "en",
    meta = pageMetadata(
      en ? "Technology & business news" : "اخبار فناوری و کسب‌وکار",
      en
        ? "Source-verified reporting on artificial intelligence, business, fintech and technology, in English and Persian."
        : "تازه‌ترین گزارش‌های هوش مصنوعی، کسب‌وکار، فین‌تک و فناوری، با ارجاع به منابع معتبر و نسخه فارسی و انگلیسی.",
      en ? "/news?lang=en" : "/news",
    );
  return {
    ...meta,
    robots: {
      index: !["q", "topic", "page"].some((k) => q.has(k)),
      follow: true,
    },
    alternates: {
      canonical: en ? "/news?lang=en" : "/news",
      languages: { fa: "/news", en: "/news?lang=en" },
    },
    openGraph: { ...meta.openGraph, locale: en ? "en_GB" : "fa_IR" },
  };
}
export default async function NewsPage({
  searchParams,
}: {
  searchParams: Params;
}) {
  const data = publishedNewsCatalog(query(await searchParams)),
    en = data.language === "en",
    n = (v: number) => new Intl.NumberFormat(en ? "en-GB" : "fa-IR").format(v);
  function href(patch: Record<string, string | number> = {}) {
    const q = new URLSearchParams();
    if (en) q.set("lang", "en");
    if (data.query) q.set("q", data.query);
    if (data.topic !== "all") q.set("topic", data.topic);
    for (const [k, v] of Object.entries(patch)) {
      if (v === "" || v === "all" || v === 1) q.delete(k);
      else q.set(k, String(v));
    }
    return "/news" + (q.size ? "?" + q.toString() : "");
  }
  return (
    <main
      id="main-content"
      className="inner-page news-page"
      lang={data.language}
      dir={en ? "ltr" : "rtl"}
    >
      <PageHero
        language={data.language}
        content={{
          breadcrumb: en ? "News" : "اخبار",
          title: en
            ? "News that matters for your next decision"
            : "اخبار مؤثر بر تصمیم‌های فردای شما",
          subtitle: en
            ? "AI, business and the changing world of finance"
            : "هوش مصنوعی، کسب‌وکار و آینده خدمات مالی",
          description: en
            ? "Independent reporting and useful context, with transparent sources and clear publication dates."
            : "گزارش‌های مستقل از تازه‌های فناوری و اقتصاد دیجیتال؛ همراه با منابع روشن، تاریخ واقعی خبر و نگاهی کاربردی به موضوع.",
          visual: "editorial",
        }}
      />
      <section
        className="container news-catalog"
        aria-label={en ? "News reports" : "فهرست اخبار"}
      >
        <div className="news-catalog-heading">
          <div>
            <span className="eyebrow">
              {en ? "Barmana newsroom" : "اتاق خبر بارمانا"}
            </span>
            <h2>{en ? "Latest reports" : "تازه‌ترین گزارش‌ها"}</h2>
          </div>
          <nav
            className="news-language"
            aria-label={en ? "News language" : "زبان اخبار"}
          >
            <SiteLink
              href={href({ lang: "" })}
              lang="fa"
              aria-current={!en ? "page" : undefined}
            >
              فارسی
            </SiteLink>
            <SiteLink
              href={href({ lang: "en" })}
              lang="en"
              aria-current={en ? "page" : undefined}
            >
              English
            </SiteLink>
          </nav>
        </div>
        <form action="/news" method="get" className="news-search-form">
          {en && <input type="hidden" name="lang" value="en" />}
          <label>
            {en ? "Search news" : "جست‌وجو در اخبار"}
            <input
              type="search"
              name="q"
              defaultValue={data.query}
              maxLength={160}
              placeholder={
                en
                  ? "Search a topic or company…"
                  : "موضوع یا نام شرکت را جست‌وجو کنید…"
              }
            />
          </label>
          <label>
            {en ? "Topic" : "حوزه خبر"}
            <select name="topic" defaultValue={data.topic}>
              <option value="all">{en ? "All topics" : "همه حوزه‌ها"}</option>
              {newsTopics.map((t) => (
                <option key={t} value={t}>
                  {newsTopicLabels[t][data.language]}
                </option>
              ))}
            </select>
          </label>
          <button className="button button--primary" type="submit">
            {en ? "Search" : "جست‌وجو"}
          </button>
        </form>
        <nav
          className="filter-tabs news-topics"
          aria-label={en ? "News topics" : "حوزه‌های خبری"}
        >
          {["all", ...newsTopics].map((t) => (
            <SiteLink
              key={t}
              className={data.topic === t ? "is-active" : ""}
              aria-current={data.topic === t ? "page" : undefined}
              href={href({ topic: t })}
            >
              {t === "all"
                ? en
                  ? "All news"
                  : "همه اخبار"
                : newsTopicLabels[t as keyof typeof newsTopicLabels][
                    data.language
                  ]}
              <span>
                {n(
                  t === "all"
                    ? data.counts.reduce((v, c) => v + c.count, 0)
                    : data.counts.find((c) => c.topic === t)?.count || 0,
                )}
              </span>
            </SiteLink>
          ))}
        </nav>
        <div className="news-result-bar">
          <p role="status">
            {en ? `${n(data.total)} reports` : `${n(data.total)} خبر`}
          </p>
          {(data.query || data.topic !== "all") && (
            <SiteLink
              href={en ? "/news?lang=en" : "/news"}
              className="text-link"
            >
              {en ? "Clear filters" : "پاک کردن فیلترها"}
            </SiteLink>
          )}
          <SiteLink
            href={`/news/feed.xml?lang=${data.language}`}
            className="text-link"
          >
            {en ? "RSS feed" : "خوراک اخبار"}
          </SiteLink>
        </div>
        {data.articles.length ? (
          <div className="news-grid">
            {data.articles.map((a) => (
              <BlogCard
                key={a.id}
                article={{
                  ...asBlogPost(a),
                  categoryTitle: newsTopicLabels[a.news!.topic][data.language],
                }}
                dateTime={a.news?.sourcePublishedAt}
                dateLabel={en ? "Source:" : "منبع:"}
                newsTopic={a.news?.topic}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon="file"
            headingLevel={3}
            title={en ? "No reports to show yet" : "خبری برای نمایش پیدا نشد"}
            description={
              en
                ? "Try a different search or topic. Reports appear after sources, language and images have been reviewed."
                : "جست‌وجو یا حوزه خبر را تغییر دهید. خبرها پس از بررسی منابع، نگارش و تصاویر در این بخش نمایش داده می‌شوند."
            }
          />
        )}
        <PaginationLinks
          page={data.page}
          pages={data.pages}
          href={(page) => href({ page })}
          language={data.language}
        />
      </section>
    </main>
  );
}
