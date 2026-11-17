import type { Metadata } from "next";
import { cache } from "react";
import { articleCanonical, seoDefaults } from "@/lib/cms/seo";
import { articlePath } from "@/lib/cms/slug";
import { documentMediaIds, documentText } from "@/lib/cms/document";
import type { CmsArticle, CmsMedia } from "@/lib/cms/types";
import type { BlogPost } from "@/content/publications";
import {
  publicResolution,
  publishedArticles,
  mediaRecord,
  publishedTranslations,
} from "./articles";
import { configuredSiteUrl } from "@/lib/metadata";
import { brandAssets } from "@/content/company-profile";
// App Router may supply a percent-encoded dynamic segment. Decode once at the
// route boundary; persisted slugs never contain percent signs or path separators.
export const resolveArticle = cache((segment: string) => {
  try {
    return publicResolution(decodeURIComponent(segment));
  } catch (error) {
    if (error instanceof URIError) return { article: null };
    throw error;
  }
});
export const allPublicArticles = cache(publishedArticles);
export const allPublicNews = cache(() => publishedArticles("news"));
export function articleMedia(article: CmsArticle): Record<string, CmsMedia> {
  const ids = [
    ...documentMediaIds(article.document),
    article.featuredMediaId,
    article.seo.ogImageId,
  ].filter(Boolean) as string[];
  return Object.fromEntries(
    [...new Set(ids)].flatMap((id) => {
      const media = mediaRecord(id);
      return media ? [[id, media]] : [];
    }),
  );
}
export function asBlogPost(a: CmsArticle): BlogPost {
  return {
    slug: a.slug,
    title: a.title,
    excerpt: a.excerpt,
    categoryId: a.categoryId || "",
    categoryTitle: a.categoryName,
    publishedAt: a.publishedAt!,
    updatedAt: a.updatedAt,
    author: a.authorName,
    publicationStatus: "published",
    publicationApproved: true,
    image: a.featuredMediaId
      ? `/media/${a.featuredMediaId}/960`
      : brandAssets.openGraph,
    imageAlt: a.featuredMediaId
      ? a.news?.featuredAlt || mediaRecord(a.featuredMediaId)?.alt || ""
      : "بارمانا",
    blocks: [{ type: "paragraph", text: documentText(a.document) }],
    href: articlePath(a.slug, a.kind),
    language: a.language,
    tags: a.tags.map((t) => t.name),
  };
}
export function cmsArticleMetadata(article: CmsArticle): Metadata {
  const origin = configuredSiteUrl()!.href,
    defaults = seoDefaults(article),
    canonical = articleCanonical(article, origin);
  const title = article.seo.title || defaults.title,
    description = article.seo.description || defaults.description;
  const mediaId = article.seo.ogImageId || article.featuredMediaId;
  const image = new URL(
    mediaId ? `/media/${mediaId}/1600` : brandAssets.openGraph,
    origin,
  ).href;
  const translations = article.translationGroup
    ? publishedTranslations(article.translationGroup).filter(
        (a) =>
          a.translationGroup === article.translationGroup && !a.seo.noindex,
      )
    : [];
  return {
    metadataBase: new URL(origin),
    title,
    description,
    keywords: article.tags.map((t) => t.name),
    alternates: {
      canonical,
      ...(translations.length > 1
        ? {
            languages: Object.fromEntries(
              translations.map((a) => [
                a.language,
                new URL(articlePath(a.slug, a.kind), origin).href,
              ]),
            ),
          }
        : {}),
    },
    robots: { index: !article.seo.noindex, follow: true },
    openGraph: {
      type: "article",
      siteName: "بارمانا",
      locale: article.language === "fa" ? "fa_IR" : "en_US",
      url: canonical,
      title: article.seo.ogTitle || title,
      description: article.seo.ogDescription || description,
      images: [
        {
          url: image,
          alt: mediaId
            ? article.news?.featuredAlt || mediaRecord(mediaId)?.alt || ""
            : "بارمانا",
        },
      ],
      publishedTime: article.publishedAt!,
      modifiedTime: article.updatedAt,
      authors: [article.authorName],
      tags: article.tags.map((t) => t.name),
    },
    twitter: {
      card: "summary_large_image",
      title: article.seo.ogTitle || title,
      description: article.seo.ogDescription || description,
      images: [image],
    },
  };
}
