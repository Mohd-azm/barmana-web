import type { NewsMetadata } from "@/lib/news/types";
export type ArticleLanguage = "fa" | "en";
export type ContentKind = "article" | "news";
export type ArticleStatus = "draft" | "published" | "disabled" | "archived";
export interface ContentNode {
  type: string;
  text?: string;
  attrs?: Record<string, string | number | null>;
  marks?: { type: string; attrs?: Record<string, string> }[];
  content?: ContentNode[];
}
export interface ArticleSeo {
  title: string;
  description: string;
  canonical: string;
  ogTitle: string;
  ogDescription: string;
  ogImageId: string | null;
  noindex: boolean;
}
export interface CmsArticle {
  kind: ContentKind;
  news: NewsMetadata | null;
  id: string;
  title: string;
  slug: string;
  language: ArticleLanguage;
  excerpt: string;
  document: ContentNode;
  status: ArticleStatus;
  authorId: string;
  authorName: string;
  categoryId: string | null;
  categoryName: string;
  tags: { id: string; name: string }[];
  featuredMediaId: string | null;
  seo: ArticleSeo;
  translationGroup: string | null;
  publishedAt: string | null;
  updatedAt: string;
  createdAt: string;
  deletedAt: string | null;
  version: number;
}
export interface CmsMedia {
  id: string;
  alt: string;
  title: string;
  caption: string;
  width: number;
  height: number;
  bytes: number;
  createdAt: string;
  usedBy?: { id: string; title: string }[];
}
export interface CmsUser {
  id: string;
  username: string;
  displayName: string;
  mustChangePassword: boolean;
}
export interface Taxonomy {
  id: string;
  name: string;
  kind: "category" | "tag";
}
export const emptyDocument: ContentNode = {
  type: "doc",
  content: [{ type: "paragraph" }],
};
export const emptySeo: ArticleSeo = {
  title: "",
  description: "",
  canonical: "",
  ogTitle: "",
  ogDescription: "",
  ogImageId: null,
  noindex: false,
};
export const articleStatusLabels: Record<ArticleStatus, string> = {
  draft: "پیش‌نویس",
  published: "منتشرشده",
  disabled: "غیرفعال",
  archived: "بایگانی‌شده",
};
