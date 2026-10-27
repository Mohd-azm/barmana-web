import { PageHero } from "@/components/layout/page-hero";
import { PortfolioCatalog } from "@/components/catalog/portfolio-catalog";
import { CallToAction } from "@/components/home/call-to-action";
import { pageContent } from "@/content/pages";
import { approvedProjects, projectCategories } from "@/content/publications";
import { readCatalogState } from "@/lib/catalog-state";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "نمونه‌کارها",
  "پروژه‌های مستقیم بارمانا و سوابق اعضای تیم در نرم‌افزار، هوش مصنوعی، سامانه سازمانی و زیرساخت؛ با وضعیت و دامنه مشارکت مستند در رزومه.",
  "/portfolio",
);
export default async function PortfolioPage({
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
  return (
    <main id="main-content" className="inner-page">
      <PageHero content={pageContent.portfolio} />
      <PortfolioCatalog
        projects={approvedProjects}
        initial={readCatalogState(
          query,
          projectCategories.map((c) => c.id),
          false,
        )}
      />
      <CallToAction />
    </main>
  );
}
