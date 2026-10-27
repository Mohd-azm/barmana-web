"use client";
import { SiteLink as Link } from "@/components/ui/site-link";
import { articleCategories, type BlogPost } from "@/content/publications";
import { FilterTabs, SearchField } from "@/components/ui/catalog-controls";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { BlogCard } from "./blog-card";
import { matchesSearch, paginate, persianNumber } from "@/lib/catalog";
import {
  useCatalogState,
  type CatalogState,
} from "@/components/catalog/use-catalog-state";
const categoryIds = articleCategories.map((item) => item.id);
export function BlogCatalog({
  articles,
  initial,
}: {
  articles: readonly BlogPost[];
  initial: CatalogState;
}) {
  const approved = articles.filter((article) => article.publicationApproved);
  const allowPopular =
    approved.length > 0 &&
    approved.every((article) => typeof article.verifiedViews === "number");
  const [state, update] = useCatalogState(initial, categoryIds, allowPopular);
  const counts = Object.fromEntries(
    articleCategories.map((c) => [
      c.id,
      approved.filter((a) => c.id === "all" || a.categoryId === c.id).length,
    ]),
  );
  const results = approved
    .filter(
      (article) =>
        (state.category === "all" || article.categoryId === state.category) &&
        matchesSearch(
          state.query,
          article.title,
          article.excerpt,
          ...article.blocks.flatMap((b) =>
            "text" in b ? [b.text] : b.type === "list" ? [...b.items] : [],
          ),
        ),
    )
    .sort((a, b) =>
      state.sort === "popular" && allowPopular
        ? b.verifiedViews! - a.verifiedViews!
        : Date.parse(b.publishedAt) - Date.parse(a.publishedAt),
    );
  const pagination = paginate(results, state.page, 9);
  const popular = allowPopular
    ? [...approved]
        .sort((a, b) => b.verifiedViews! - a.verifiedViews!)
        .slice(0, 3)
    : [];
  const filtered = Boolean(state.query || state.category !== "all");
  return (
    <div className="blog-layout container">
      <section className="blog-results" aria-label="فهرست مقالات">
        <div className="blog-toolbar">
          <div
            className="sort-controls"
            role="group"
            aria-label="مرتب‌سازی مقالات"
          >
            <button
              type="button"
              aria-pressed={state.sort === "newest"}
              onClick={() => update({ sort: "newest" })}
            >
              جدیدترین
            </button>
            {allowPopular && (
              <button
                type="button"
                aria-pressed={state.sort === "popular"}
                onClick={() => update({ sort: "popular" })}
              >
                پربازدیدترین
              </button>
            )}
          </div>
          <p className="result-count" role="status">
            {persianNumber(pagination.total)} مقاله
            {filtered ? " در این جست‌وجو" : " منتشرشده"}
          </p>
        </div>
        {pagination.items.length ? (
          <div className="blog-grid">
            {pagination.items.map((article) => (
              <BlogCard key={article.slug} article={article} />
            ))}
          </div>
        ) : (
          <EmptyState
            headingLevel={2}
            icon="file"
            title={filtered ? "مقاله‌ای پیدا نشد" : "جای دانش و تجربه، اینجاست"}
            description={
              filtered
                ? "جست‌وجو یا دسته‌بندی را تغییر دهید تا نتایج دیگری ببینید."
                : "مقاله‌های بارمانا پس از آماده‌سازی و بازبینی منتشر می‌شوند. تا آن زمان، می‌توانید با رویکرد ما در طراحی و توسعه آشنا شوید."
            }
          >
            {filtered ? (
              <button
                className="button button--outline"
                type="button"
                onClick={() => update({ query: "", category: "all" })}
              >
                پاک کردن فیلترها
              </button>
            ) : (
              <Link className="button button--outline" href="/services">
                راهکارهای بارمانا
              </Link>
            )}
          </EmptyState>
        )}
        <Pagination
          page={pagination.page}
          pages={pagination.pages}
          onChange={(page) => {
            update({ page });
            document
              .querySelector(".blog-toolbar")
              ?.scrollIntoView({ block: "start" });
          }}
        />
      </section>
      <aside className="blog-sidebar" aria-label="ابزارهای وبلاگ">
        <div className="sidebar-panel">
          <SearchField
            value={state.query}
            onChange={(query) => update({ query })}
            label="جست‌وجو در مقالات"
          />
        </div>
        <div className="sidebar-panel">
          <h2>دسته‌بندی‌ها</h2>
          <FilterTabs
            vertical
            categories={articleCategories}
            active={state.category}
            onChange={(category) => update({ category })}
            counts={counts}
          />
        </div>
        <div className="sidebar-panel">
          <h2>مقالات پربازدید</h2>
          {popular.length ? (
            popular.map((a) => (
              <Link
                className="popular-article"
                key={a.slug}
                href={`/blog/${a.slug}`}
              >
                {a.title}
              </Link>
            ))
          ) : (
            <p>
              پس از انتشار مقالات و ثبت آمار معتبر بازدید، این بخش به‌روز
              می‌شود.
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}
