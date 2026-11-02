import { PageHero } from "@/components/layout/page-hero";
import { BlogCatalog } from "@/components/blog/blog-catalog";
import { Newsletter } from "@/components/blog/newsletter";
import { pageContent } from "@/content/pages";
import { approvedArticles, articleCategories } from "@/content/publications";
import { readCatalogState } from "@/lib/catalog-state";
import { pageMetadata } from "@/lib/metadata";
import { validViewCount } from "@/lib/articles";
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
  const query = new URLSearchParams(
    Object.entries(params).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  );
  const allowPopular =
    approvedArticles.length > 0 &&
    approvedArticles.every((a) => validViewCount(a.verifiedViews));
  return (
    <main id="main-content" className="inner-page">
      <PageHero content={pageContent.blog} />
      <BlogCatalog
        articles={approvedArticles}
        initial={readCatalogState(
          query,
          articleCategories.map((c) => c.id),
          allowPopular,
        )}
      />
      <Newsletter />
    </main>
  );
}
