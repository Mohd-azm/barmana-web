export const newsTopics = ["ai", "business", "fintech", "technology"] as const;
export type NewsTopic = (typeof newsTopics)[number];
export const newsTopicLabels: Record<NewsTopic, { fa: string; en: string }> = {
  ai: { fa: "هوش مصنوعی", en: "Artificial intelligence" },
  business: { fa: "کسب‌وکار", en: "Business" },
  fintech: { fa: "فین‌تک", en: "Fintech" },
  technology: { fa: "فناوری", en: "Technology" },
};
export interface NewsReference {
  title: string;
  url: string;
  publisher: string;
  publishedAt: string | null;
}
export interface NewsMetadata {
  eventId: string | null;
  topic: NewsTopic;
  sourcePublishedAt: string;
  verifiedAt: string;
  sources: NewsReference[];
  imageIsIllustration: boolean;
  featuredAlt: string;
}
export interface NewsSource {
  id: string;
  name: string;
  url: string;
  topic: NewsTopic;
  enabled: boolean;
  etag: string | null;
  lastModified: string | null;
  lastCheckedAt: number | null;
  lastSuccessAt: number | null;
  lastError: string | null;
}
export type NewsEventStatus =
  | "queued"
  | "working"
  | "ready"
  | "published"
  | "error"
  | "dismissed"
  | "duplicate";
export interface NewsEvent {
  id: string;
  sourceId: string;
  sourceName: string;
  sourceUrl: string;
  title: string;
  summary: string;
  topic: NewsTopic;
  sourcePublishedAt: string;
  discoveredAt: number;
  status: NewsEventStatus;
  leaseUntil: number | null;
  attempts: number;
  error: string | null;
  articleFaId: string | null;
  articleEnId: string | null;
  duplicateOf: string | null;
  publishedAt: string | null;
}
