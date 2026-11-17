import type { ArticleLanguage, ContentNode } from "@/lib/cms/types";
export const zones = { fa: "Asia/Tehran", en: "Europe/London" } as const;
export const stages = [
  "research",
  "outline",
  "writing",
  "factcheck",
  "seo",
  "images",
  "qa",
  "ready",
] as const;
export type GenerationStage = (typeof stages)[number];
export type TopicStatus =
  | "queued"
  | "producing"
  | "ready"
  | "blocked"
  | "failed"
  | "published"
  | "removed";
export interface TopicInput {
  title: string;
  language: ArticleLanguage;
  category?: string;
  order?: number;
}
export interface SourceEvidence {
  url: string;
  title: string;
  excerpt: string;
  checkedAt: string;
  digest: string;
}
export interface ArticleSection {
  heading: string;
  paragraphs: string[];
  subheadings: { heading: string; paragraphs: string[] }[];
  imagePrompt: string;
  imageAlt: string;
  bullets: string[];
  sourceUrls: string[];
  table: { headers: string[]; rows: string[][] } | null;
}
export interface GeneratedCopy {
  title: string;
  slug: string;
  excerpt: string;
  introduction: string[];
  sections: ArticleSection[];
  conclusion: string[];
  focusKeyword: string;
  secondaryKeywords: string[];
  intent: string;
  category: string;
  tags: string[];
  seoTitle: string;
  metaDescription: string;
  coverPrompt: string;
  coverAlt: string;
  bannerPrompt: string;
  bannerAlt: string;
  references: string[];
  internalLinks: { path: string; anchor: string }[];
}
export interface ImageEvidence {
  role: string;
  mediaId: string;
  digest: string;
  perceptualHash: string;
  prompt: string;
  reviewed: boolean;
  width: number;
  height: number;
}
export interface ProductionArtifact {
  research?: { notes: string; sources: SourceEvidence[] };
  outline?: string;
  copy?: GeneratedCopy;
  factcheck?: { passed: boolean; issues: string[]; checkedAt: string };
  images?: ImageEvidence[];
  document?: ContentNode;
  quality?: QualityReport;
}
export interface QualityCheck {
  id: string;
  label: string;
  required: boolean;
  passed: boolean;
  detail?: string;
}
export interface QualityReport {
  passed: boolean;
  checkedAt: string;
  checks: QualityCheck[];
  fingerprint: string;
}
export interface Campaign {
  language: ArticleLanguage;
  timezone: string;
  clock: string;
  active: boolean;
  startDate: string | null;
  endDate: string | null;
  authorId: string | null;
  dailyBudgetMicros: number;
  monthlyBudgetMicros: number;
  articleBudgetMicros: number;
  version: number;
}
export interface ContentTopic extends TopicInput {
  id: string;
  order: number;
  status: TopicStatus;
  stage: GenerationStage;
  scheduledAt: number | null;
  originalScheduledAt: number | null;
  publishedAt: number | null;
  articleId: string | null;
  error: string | null;
  quality: QualityReport | null;
  sitemapIncluded: boolean;
  indexed: boolean | null;
  indexCheckedAt: number | null;
  clicks: number | null;
  impressions: number | null;
  leads: number;
}
export const topicStatusLabels: Record<TopicStatus, string> = {
  queued: "در صف",
  producing: "در حال تولید",
  ready: "آماده انتشار",
  blocked: "نیازمند رسیدگی",
  failed: "ناموفق",
  published: "منتشرشده",
  removed: "خارج از صف",
};
export const stageLabels: Record<GenerationStage, string> = {
  research: "تحقیق",
  outline: "ساختار",
  writing: "نگارش",
  factcheck: "بررسی واقعیت‌ها",
  seo: "سئو",
  images: "تصاویر",
  qa: "کنترل کیفیت",
  ready: "آماده",
};
export const leadKinds = {
  consultation: "مشاوره رایگان",
  website: "طراحی وب‌سایت",
  software: "نرم‌افزار یا اپلیکیشن",
  ai: "پیاده‌سازی هوش مصنوعی",
  automation: "اتوماسیون کسب‌وکار",
  partnership: "همکاری",
  other: "سایر موارد",
} as const;
export const leadStatuses = {
  new: "جدید",
  reviewing: "در حال بررسی",
  contacted: "تماس گرفته شد",
  waiting: "در انتظار پاسخ",
  converted: "تبدیل به مشتری",
  closed: "بسته‌شده",
} as const;
export interface ArticleLeadInput {
  requestId: string;
  articleId: string;
  name: string;
  phone: string;
  email: string;
  company: string;
  kind: keyof typeof leadKinds;
  message: string;
  preferredContact: "email" | "phone";
  consent: boolean;
  website: string;
  startedAt: number;
}
export interface ArticleLead extends Omit<
  ArticleLeadInput,
  "website" | "startedAt"
> {
  id: string;
  articleTitle: string;
  articleSlug: string;
  language: ArticleLanguage;
  createdAt: number;
  status: keyof typeof leadStatuses;
  assigneeId: string | null;
  version: number;
  emailStatus: string;
}
