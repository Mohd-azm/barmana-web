import type { ArticleLanguage, ContentKind } from "./types";
export const reservedSlugs = new Set([
  "admin",
  "api",
  "blog",
  "news",
  "services",
  "portfolio",
  "about",
  "contact",
  "pricing-calculator",
  "login",
  "logout",
  "media",
  "sitemap.xml",
  "robots.txt",
  "manifest.webmanifest",
  "favicon.ico",
  "_next",
  "images",
  "fonts",
  "brand",
]);
export function normalizeSlug(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/ي|ى/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u064B-\u065F\u0670\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "")
    .replace(/[\s\u200c\u200d_]+/g, "-")
    .replace(/[^\p{L}\p{N}-]/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 160)
    .replace(/-$/, "");
}
export function validSlug(slug: string, language: ArticleLanguage): boolean {
  return (
    slug.length > 0 &&
    slug.length <= 160 &&
    !reservedSlugs.has(slug) &&
    slug === normalizeSlug(slug) &&
    (language === "fa"
      ? /[\u0600-\u06ff]/.test(slug)
      : /^[a-z0-9-]+$/.test(slug))
  );
}
export const articlePath = (slug: string, kind: ContentKind = "article") =>
  `${kind === "news" ? "/news" : ""}/${encodeURIComponent(slug)}`;
export function isCmsArticlePath(pathname: string): boolean {
  if (!/^\/[^/]+$/.test(pathname)) return false;
  try {
    const slug = decodeURIComponent(pathname.slice(1));
    return validSlug(slug, "fa") || validSlug(slug, "en");
  } catch {
    return false;
  }
}
