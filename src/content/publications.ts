import { portfolio, type PortfolioProject } from "@/content/site";
import { portfolioDomains } from "@/content/portfolio";

export interface Category {
  id: string;
  title: string;
}
export const projectCategories: readonly Category[] = [
  { id: "all", title: "همه پروژه‌ها و سوابق" },
  { id: "company", title: "پروژه‌های بارمانا" },
  { id: "team", title: "سوابق اعضای تیم" },
  ...portfolioDomains.filter((domain) =>
    portfolio.some((project) => project.categoryId === domain.id),
  ),
];
export const articleCategories: readonly Category[] = [
  { id: "all", title: "همه مقالات" },
  { id: "website", title: "طراحی سایت" },
  { id: "web", title: "توسعه وب" },
  { id: "seo", title: "سئو و دیجیتال مارکتینگ" },
  { id: "business", title: "مدیریت کسب‌وکار" },
  { id: "technology", title: "فناوری و هوش مصنوعی" },
  { id: "guide", title: "راهنما و آموزش" },
  { id: "news", title: "اخبار و اطلاعیه‌ها" },
];
export type ArticleBlock =
  | { type: "paragraph" | "heading"; text: string }
  | { type: "list"; items: readonly string[] }
  | { type: "image"; src: string; alt: string; width: number; height: number };
export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  categoryId: string;
  publishedAt: string;
  author: string;
  image: string;
  imageAlt: string;
  blocks: readonly ArticleBlock[];
  verifiedViews?: number;
  publicationApproved: true;
}
// No records are published until their content, assets and publication permission are verified.
export const articles: readonly BlogPost[] = [];
export const approvedProjects: readonly PortfolioProject[] = portfolio.filter(
  (item) => item.publicationApproved,
);
export const approvedArticles = articles.filter(
  (item) => item.publicationApproved,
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
