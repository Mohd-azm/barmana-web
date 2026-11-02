"use client";
import { SiteLink as Link } from "@/components/ui/site-link";
import type { PortfolioProject } from "@/content/site";
import { projectCategories } from "@/content/publications";
import { PortfolioCard } from "@/components/home/portfolio-card";
import { SearchField, FilterTabs } from "@/components/ui/catalog-controls";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { matchesSearch, paginate, persianNumber } from "@/lib/catalog";
import { useCatalogState, type CatalogState } from "./use-catalog-state";
import { projectMatchesCategory } from "@/lib/portfolio";
const categoryIds = projectCategories.map((item) => item.id);
export function PortfolioCatalog({
  projects,
  initial,
}: {
  projects: readonly PortfolioProject[];
  initial: CatalogState;
}) {
  const [state, update] = useCatalogState(initial, categoryIds);
  const approved = projects.filter((project) => project.publicationApproved);
  const results = projects.filter(
    (item) =>
      item.publicationApproved &&
      projectMatchesCategory(item, state.category) &&
      matchesSearch(
        state.query,
        item.title,
        item.description,
        item.details,
        item.organization ?? "",
        item.originalTitle ?? "",
      ),
  );
  const pagination = paginate(results, state.page, 8);
  const filtered = Boolean(state.query || state.category !== "all");
  return (
    <section className="catalog-section container" aria-label="فهرست پروژه‌ها">
      <div className="portfolio-toolbar">
        <FilterTabs
          categories={projectCategories}
          counts={Object.fromEntries(
            projectCategories.map((category) => [
              category.id,
              approved.filter((project) =>
                projectMatchesCategory(project, category.id),
              ).length,
            ]),
          )}
          active={state.category}
          onChange={(category) => update({ category })}
        />
        <SearchField
          value={state.query}
          onChange={(query) => update({ query })}
          label="جست‌وجو در پروژه‌ها"
        />
      </div>
      <p className="result-count" role="status">
        {persianNumber(pagination.total)} پروژه و سابقه
        {filtered ? " در این جست‌وجو" : " آماده نمایش"}
      </p>
      {pagination.items.length ? (
        <div className="project-listing-grid">
          {pagination.items.map((project) => (
            <PortfolioCard
              key={project.id}
              project={project}
              variant="listing"
            />
          ))}
        </div>
      ) : (
        <EmptyState
          headingLevel={2}
          icon={filtered ? "messages" : "folder"}
          title={
            filtered
              ? "پروژه‌ای با این مشخصات پیدا نشد"
              : "روایت پروژه‌ها، پس از تأیید انتشار"
          }
          description={
            filtered
              ? "عبارت دیگری را امتحان کنید یا فیلترها را پاک کنید."
              : "اطلاعات و تصاویر پروژه‌ها پس از بررسی و دریافت اجازه انتشار در این بخش قرار می‌گیرند. برای آشنایی با زمینه‌های کاری ما، خدمات بارمانا را ببینید."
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
              آشنایی با خدمات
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
            .querySelector(".portfolio-toolbar")
            ?.scrollIntoView({ block: "start" });
        }}
      />
    </section>
  );
}
