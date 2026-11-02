// Browser-only QA fixture. This file is never imported by app routes or shipped in the production build.
import { createRoot } from "react-dom/client";
import { PortfolioCatalog } from "../../src/components/catalog/portfolio-catalog";
import { BlogCatalog } from "../../src/components/blog/blog-catalog";
import { TeamCarousel } from "../../src/components/about/team-carousel";
import { ArticleTemplate } from "../../src/components/blog/article-template";
import { SiteInteractions } from "../../src/components/providers/site-interactions";
import { initialCatalogState } from "../../src/lib/catalog-state";
import type { PortfolioProject } from "../../src/content/site";
import type { BlogPost, TeamMember } from "../../src/content/publications";

declare global {
  interface Window {
    __BARMANA_TEST_KIND__: "portfolio" | "blog" | "team" | "article";
  }
}
const projects: PortfolioProject[] = Array.from({ length: 19 }, (_, i) => ({
  id: `test-${i}`,
  title: `پروژه آزمایشی ${i + 1}`,
  category: i % 2 ? "سامانه‌های سازمانی" : "وب‌سایت و معرفی خدمات",
  categoryId: i % 2 ? "enterprise" : "website",
  description: i === 0 ? "تجربه کاربری نرم‌افزار" : "داده اختصاصی آزمون",
  image: "/images/capability-analytics.webp",
  imageAlt: "تصویر آزمایشی",
  details: "محتوای صرفاً آزمایشی، خارج از داده تولید",
  publicationApproved: true,
}));
const articles: BlogPost[] = Array.from({ length: 20 }, (_, i) => ({
  slug: `test-${i}`,
  title: `یادداشت آزمایشی ${i + 1}`,
  excerpt: "داده اختصاصی آزمون؛ خارج از محتوای منتشرشده",
  categoryId: i % 2 ? "web" : "website",
  publishedAt: new Date(Date.UTC(2025, 0, i + 1)).toISOString(),
  author: "نویسنده آزمایشی",
  image: "/images/capability-booking.webp",
  imageAlt: "تصویر آزمایشی",
  blocks: [
    {
      type: "paragraph",
      text: i === 0 ? "تجربه کاربری نرم‌افزار" : "متن آزمایشی مقاله",
    },
  ],
  verifiedViews: i,
  publicationApproved: true,
}));
const members: TeamMember[] = Array.from({ length: 5 }, (_, i) => ({
  id: `test-${i}`,
  name: `عضو آزمایشی ${i + 1}`,
  role: "نقش آزمایشی",
  image: "/images/capability-analytics.webp",
  imageAlt: "تصویر آزمایشی، بدون هویت فرد واقعی",
  publicationApproved: true,
}));
const kind = window.__BARMANA_TEST_KIND__;
const readingArticle: BlogPost = {
  ...articles[0],
  author: undefined,
  updatedAt: "2025-02-01",
  relatedServiceIds: ["website"],
  blocks: [
    { type: "heading", text: "شناخت مسئله" },
    {
      type: "paragraph",
      text: "این محتوای صرفاً آزمایشی برای ارزیابی تجربه مطالعه است.",
    },
    { type: "heading", text: "بررسی نیازها", level: 3 },
    { type: "paragraph", text: "داده آزمایشی در سایت منتشر نمی‌شود." },
    { type: "heading", text: "انتخاب راهکار" },
  ],
};
createRoot(document.getElementById("qa-root")!).render(
  <SiteInteractions>
    {kind === "portfolio" ? (
      <PortfolioCatalog projects={projects} initial={initialCatalogState} />
    ) : kind === "blog" ? (
      <BlogCatalog articles={articles} initial={initialCatalogState} />
    ) : kind === "article" ? (
      <ArticleTemplate
        article={readingArticle}
        related={articles.slice(1, 3)}
      />
    ) : (
      <TeamCarousel members={members} />
    )}
  </SiteInteractions>,
);
