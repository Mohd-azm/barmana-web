import { portfolio, type PortfolioProject } from "@/content/site";
import { portfolioDomains } from "@/content/portfolio";
import { isArticlePublished } from "@/lib/articles";

export interface Category {
  id: string;
  title: string;
}
export const projectCategories: readonly Category[] = [
  { id: "all", title: "همه پروژه‌ها و سوابق" },
  { id: "company", title: "پروژه‌های بارمانا" },
  { id: "team", title: "سوابق اعضای تیم" },
  { id: "completed", title: "تکمیل‌شده‌ها" },
  { id: "in-development", title: "در حال توسعه" },
  ...portfolioDomains.filter((domain) =>
    portfolio.some((project) => project.categoryId === domain.id),
  ),
];
export const articleCategories: readonly Category[] = [
  { id: "all", title: "همه مقالات" },
  { id: "website", title: "طراحی سایت" },
  { id: "web", title: "توسعه وب" },
  { id: "software", title: "نرم‌افزار اختصاصی" },
  { id: "ecommerce", title: "فروشگاه اینترنتی" },
  { id: "seo", title: "سئو و دیجیتال مارکتینگ" },
  { id: "business", title: "مدیریت کسب‌وکار" },
  { id: "technology", title: "فناوری و هوش مصنوعی" },
  { id: "guide", title: "راهنما و آموزش" },
  { id: "news", title: "اخبار و اطلاعیه‌ها" },
];
export type ArticleBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string; level?: 2 | 3 }
  | { type: "list"; items: readonly string[] }
  | { type: "image"; src: string; alt: string; width: number; height: number };
export interface BlogPost {
  href?: string;
  language?: "fa" | "en";
  categoryTitle?: string;
  tags?: readonly string[];
  slug: string;
  title: string;
  excerpt: string;
  categoryId: string;
  publishedAt: string;
  author?: string;
  updatedAt?: string;
  featured?: boolean;
  publicationStatus?: "draft" | "published";
  relatedServiceIds?: readonly string[];
  image: string;
  imageAlt: string;
  blocks: readonly ArticleBlock[];
  verifiedViews?: number;
  publicationApproved: boolean;
}
// No records are published until their content, assets and publication permission are verified.
export const articles: readonly BlogPost[] = [];
export const approvedProjects: readonly PortfolioProject[] = portfolio.filter(
  (item) => item.publicationApproved,
);
export const approvedArticles = articles.filter((item) =>
  isArticlePublished(item),
);

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  image: string;
  imageAlt: string;
  biography?: string;
  professionalUrl?: string;
  publicationApproved: true;
}
export interface CompanyMilestone {
  id: string;
  year: string;
  title: string;
  description: string;
  publicationApproved: true;
}
export const teamMembers: readonly TeamMember[] = [];
export const companyMilestones: readonly CompanyMilestone[] = [];
