import type { MetadataRoute } from "next";
import { configuredSiteUrl } from "@/lib/metadata";
export default function robots(): MetadataRoute.Robots {
  const base = configuredSiteUrl();
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin/"] },
    ...(base
      ? {
          sitemap: [
            new URL("/sitemap.xml", base).href,
            new URL("/news/sitemap.xml", base).href,
          ],
        }
      : {}),
  };
}
