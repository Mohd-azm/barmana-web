import { PageHero } from "@/components/layout/page-hero";
import { BlogCatalog } from "@/components/blog/blog-catalog";
import { Newsletter } from "@/components/blog/newsletter";
import { pageContent } from "@/content/pages";
import { approvedArticles, articleCategories } from "@/content/publications";
import { readCatalogState } from "@/lib/catalog-state";
import { pageMetadata } from "@/lib/metadata";
import { validViewCount } from "@/lib/articles";
import { allPublicArticles, asBlogPost } from "@/server/cms/public";
import { taxonomy } from "@/server/cms/articles";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata(
  "وبلاگ",
  "دانش طراحی سایت، توسعه وب، سئو و فناوری؛ یادداشت‌ها و تجربه‌های قابل انتشار بارمانا.",
  "/blog",
);
export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const published = [
    ...approvedArticles,
    ...allPublicArticles().map(asBlogPost),
  ];
  const categories = [
    ...articleCategories,
    ...taxonomy()
      .filter(
        (t) =>
          t.kind === "category" &&
          published.some((a) => a.categoryId === t.id) &&
          !articleCategories.some((c) => c.id === t.id),
      )
      .map((t) => ({ id: t.id, title: t.name })),
  ];
  const query = new URLSearchParams(
    Object.entries(params).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  );
  const allowPopular =
    published.length > 0 &&
    published.every((a) => validViewCount(a.verifiedViews));
  return (
    <main id="main-content" className="inner-page">
      <PageHero content={pageContent.blog} />
      <BlogCatalog
        articles={published}
        categories={categories}
        initial={readCatalogState(
          query,
          categories.map((c) => c.id),
          allowPopular,
        )}
      />
      <Newsletter />
    </main>
  );
}
