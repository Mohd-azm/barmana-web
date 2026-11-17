import { configuredSiteUrl } from "@/lib/metadata";
import { newsSitemapCount, newsSitemapPage } from "@/server/news/public";
import { xmlEscape } from "@/lib/news/xml";
import { articlePath } from "@/lib/cms/slug";
import { companyProfile } from "@/content/company-profile";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ kind: string; chunk: string }> },
) {
  const { kind, chunk } = await params;
  if (!["all", "recent"].includes(kind) || !/^\d{1,6}\.xml$/.test(chunk))
    return new Response(null, { status: 404 });
  const page = Number(chunk.slice(0, -4)),
    recent = kind === "recent",
    count = newsSitemapCount(recent);
  if (page >= Math.max(1, Math.ceil(count / 1000)))
    return new Response(null, { status: 404 });
  const origin = configuredSiteUrl()!.href,
    items = newsSitemapPage(page, recent);
  const xml =
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' +
    items
      .map((a) => {
        const news = recent
          ? `<news:news><news:publication><news:name>${xmlEscape(companyProfile.name)}</news:name><news:language>${a.language}</news:language></news:publication><news:publication_date>${xmlEscape(a.publishedAt!)}</news:publication_date><news:title>${xmlEscape(a.title)}</news:title></news:news>`
          : "";
        const image = a.featuredMediaId
          ? `<image:image><image:loc>${xmlEscape(new URL(`/media/${a.featuredMediaId}/1600`, origin).href)}</image:loc></image:image>`
          : "";
        return `<url><loc>${xmlEscape(new URL(articlePath(a.slug, a.kind), origin).href)}</loc><lastmod>${xmlEscape(a.updatedAt)}</lastmod>${news}${image}</url>`;
      })
      .join("") +
    "</urlset>";
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=60",
    },
  });
}
