import type { MetadataRoute } from "next";
import { configuredSiteUrl } from "@/lib/metadata";
export default function robots(): MetadataRoute.Robots {
  const base = configuredSiteUrl();
  return {
    rules: { userAgent: "*", allow: "/" },
    ...(base ? { sitemap: new URL("/sitemap.xml", base).href } : {}),
  };
}
