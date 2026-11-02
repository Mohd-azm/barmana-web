import type { MetadataRoute } from "next";
import { configuredSiteUrl } from "@/lib/metadata";
import { services } from "@/content/site";
import { approvedProjects, approvedArticles } from "@/content/publications";
export default function sitemap(): MetadataRoute.Sitemap {
  const base = configuredSiteUrl();
  if (!base) return [];
  return [
    "/",
    "/services",
    "/portfolio",
    "/about",
    "/blog",
    "/contact",
    "/pricing-calculator",
    ...services.map((s) => `/services/${s.id}`),
    ...approvedProjects.map((p) => `/portfolio/${encodeURIComponent(p.id)}`),
    ...approvedArticles.map((a) => `/blog/${encodeURIComponent(a.slug)}`),
  ].map((path) => ({ url: new URL(path, base).href }));
}
