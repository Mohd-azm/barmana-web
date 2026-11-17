import { configuredSiteUrl } from "@/lib/metadata";
import { xmlEscape } from "@/lib/news/xml";
import { publishedArticles } from "@/server/cms/articles";
import { articlePath } from "@/lib/cms/slug";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function GET(request: Request) {
  const en = new URL(request.url).searchParams.get("lang") === "en",
    language = en ? "en" : "fa",
    origin = configuredSiteUrl()!.href,
    link = new URL(en ? "/news?lang=en" : "/news", origin).href;
  const articles = publishedArticles("news")
    .filter((a) => a.language === language && !a.seo.noindex)
    .slice(0, 50);
  const title = en ? "Barmana news" : "اخبار بارمانا",
    description = en
      ? "Source-verified reports on AI, business, fintech and technology."
      : "گزارش‌های مستند درباره هوش مصنوعی، کسب‌وکار، فین‌تک و فناوری.";
  const xml =
    '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel>' +
    `<title>${xmlEscape(title)}</title><link>${xmlEscape(link)}</link><description>${xmlEscape(description)}</description><language>${language}</language>` +
    articles
      .map((a) => {
        const url = new URL(articlePath(a.slug, a.kind), origin).href;
        return `<item><title>${xmlEscape(a.title)}</title><link>${xmlEscape(url)}</link><guid isPermaLink="true">${xmlEscape(url)}</guid><pubDate>${new Date(a.publishedAt!).toUTCString()}</pubDate><description>${xmlEscape(a.excerpt)}</description></item>`;
      })
      .join("") +
    "</channel></rss>";
  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=60",
    },
  });
}
