import type { MetadataRoute } from "next";
import { configuredSiteUrl } from "@/lib/metadata";
import { services } from "@/content/site";
import { approvedProjects, approvedArticles } from "@/content/publications";
import { allPublicArticles } from "@/server/cms/public";
import { articlePath } from "@/lib/cms/slug";
export const dynamic = "force-dynamic";
export default function sitemap(): MetadataRoute.Sitemap {
  const base = configuredSiteUrl();
  if (!base) return [];
  return [
    "/",
    "/services",
    "/portfolio",
    "/about",
    "/blog",
    "/news",
    "/news?lang=en",
    "/contact",
    "/pricing-calculator",
    ...services.map((s) => `/services/${s.id}`),
    ...approvedProjects.map((p) => `/portfolio/${encodeURIComponent(p.id)}`),
    ...approvedArticles.map((a) => `/blog/${encodeURIComponent(a.slug)}`),
  ]
    .map((path) => ({ url: new URL(path, base).href }))
    .concat(
      allPublicArticles()
        .filter(
          (a) =>
            !a.seo.noindex &&
            (!a.seo.canonical ||
              a.seo.canonical === new URL(articlePath(a.slug), base).href),
        )
        .map((a) => ({
          url: new URL(articlePath(a.slug), base).href,
          lastModified: a.updatedAt,
        })),
    );
}
