import { configuredSiteUrl } from "@/lib/metadata";
import { newsSitemapCount } from "@/server/news/public";
import { xmlEscape } from "@/lib/news/xml";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function GET() {
  const origin = configuredSiteUrl()!.href,
    urls: string[] = [];
  for (const kind of ["all", "recent"] as const) {
    const count = newsSitemapCount(kind === "recent"),
      pages = Math.ceil(count / 1000);
    for (let i = 0; i < Math.max(kind === "all" ? 1 : 0, pages); i++)
      urls.push(new URL(`/news/sitemaps/${kind}/${i}.xml`, origin).href);
  }
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      urls
        .map((url) => `<sitemap><loc>${xmlEscape(url)}</loc></sitemap>`)
        .join("") +
      "</sitemapindex>",
    {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=60",
      },
    },
  );
}
