import { database } from "@/server/cms/database";
import { readPublishedSnapshot } from "@/server/cms/articles";
import { normalizePersian } from "@/lib/catalog";
import { newsTopics } from "@/lib/news/types";
import { articlePath } from "@/lib/cms/slug";
import type { CmsArticle } from "@/lib/cms/types";
const available =
  "kind='news' AND status='published' AND deleted_at IS NULL AND published_snapshot IS NOT NULL AND published_at<=?";
export function relatedNews(article: CmsArticle) {
  return database()
    .prepare(
      "SELECT published_snapshot FROM articles WHERE " +
        available +
        " AND id!=? AND language=? AND json_extract(published_snapshot,'$.news.topic')=? ORDER BY published_at DESC LIMIT 3",
    )
    .all(
      new Date().toISOString(),
      article.id,
      article.language,
      article.news?.topic || "ai",
    )
    .map((r) => readPublishedSnapshot(r.published_snapshot));
}
export function publishedNewsCatalog(query: URLSearchParams) {
  const language: "en" | "fa" = query.get("lang") === "en" ? "en" : "fa",
    topic = newsTopics.includes(query.get("topic") as never)
      ? query.get("topic")!
      : "all",
    search = (query.get("q") || "").trim().slice(0, 160),
    rawPage = Number(query.get("page")),
    requested =
      Number.isSafeInteger(rawPage) && rawPage > 0
        ? Math.min(rawPage, 100000)
        : 1;
  const where = [available, "language=?"],
    params: (string | number)[] = [new Date().toISOString(), language];
  if (topic !== "all") {
    where.push("json_extract(published_snapshot,'$.news.topic')=?");
    params.push(topic);
  }
  for (const term of normalizePersian(search)
    .split(" ")
    .filter(Boolean)
    .slice(0, 12)) {
    where.push("news_search LIKE ? ESCAPE '\\'");
    params.push("%" + term.replace(/[\\%_]/g, "\\$&") + "%");
  }
  const clause = " WHERE " + where.join(" AND "),
    total = Number(
      database()
        .prepare("SELECT COUNT(*) AS n FROM articles" + clause)
        .get(...params)!.n,
    ),
    pages = Math.max(1, Math.ceil(total / 12)),
    page = Math.min(requested, pages);
  const articles = database()
    .prepare(
      "SELECT published_snapshot FROM articles" +
        clause +
        " ORDER BY json_extract(published_snapshot,'$.news.sourcePublishedAt') DESC,published_at DESC,id LIMIT 12 OFFSET ?",
    )
    .all(...params, (page - 1) * 12)
    .map((r) => readPublishedSnapshot(r.published_snapshot));
  const counts = database()
    .prepare(
      "SELECT json_extract(published_snapshot,'$.news.topic') AS topic,COUNT(*) AS count FROM articles WHERE " +
        available +
        " AND language=? GROUP BY topic",
    )
    .all(new Date().toISOString(), language)
    .map((r) => ({ topic: String(r.topic), count: Number(r.count) }));
  return {
    articles,
    total,
    pages,
    page,
    language,
    topic,
    query: search,
    counts,
  };
}
export function newsSitemapCount(recent = false) {
  return Number(
    database()
      .prepare(
        "SELECT COUNT(*) AS n FROM articles WHERE " +
          available +
          " AND json_extract(published_snapshot,'$.seo.noindex')!=1" +
          (recent ? " AND published_at>=?" : ""),
      )
      .get(
        new Date().toISOString(),
        ...(recent ? [new Date(Date.now() - 48 * 3600000).toISOString()] : []),
      )!.n,
  );
}
export function newsSitemapPage(page: number, recent = false) {
  if (!Number.isSafeInteger(page) || page < 0) return [];
  return database()
    .prepare(
      "SELECT published_snapshot FROM articles WHERE " +
        available +
        " AND json_extract(published_snapshot,'$.seo.noindex')!=1" +
        (recent ? " AND published_at>=?" : "") +
        " ORDER BY published_at,id LIMIT 1000 OFFSET ?",
    )
    .all(
      new Date().toISOString(),
      ...(recent ? [new Date(Date.now() - 48 * 3600000).toISOString()] : []),
      page * 1000,
    )
    .map((r) => readPublishedSnapshot(r.published_snapshot))
    .filter(
      (a) =>
        !a.seo.canonical ||
        new URL(a.seo.canonical).pathname === articlePath(a.slug, a.kind),
    );
}
