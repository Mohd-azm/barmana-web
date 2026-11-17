import { randomUUID } from "node:crypto";
import { database, transaction, securityEvent } from "./database";
import {
  CmsValidationError,
  validateDocument,
  documentMediaIds,
  documentText,
} from "@/lib/cms/document";
import { normalizeSlug, validSlug, articlePath } from "@/lib/cms/slug";
import { configuredSiteUrl } from "@/lib/metadata";
import {
  emptySeo,
  type CmsArticle,
  type ArticleStatus,
  type Taxonomy,
  type CmsMedia,
  type ContentKind,
} from "@/lib/cms/types";
import { validateNewsMetadata } from "@/lib/news/validation";
import { validateNewsPublication } from "@/lib/news/quality";
import { normalizePersian } from "@/lib/catalog";
import type { SQLOutputValue } from "node:sqlite";
type Row = Record<string, SQLOutputValue>;
const string = (v: unknown, max: number, label: string) => {
  if (typeof v !== "string" || v.length > max)
    throw new CmsValidationError(`${label} معتبر نیست یا بیش از حد مجاز است.`);
  return v.trim();
};
export const validId = (id: string) => /^[a-f0-9-]{36}$/.test(id);
export function taxonomy(): Taxonomy[] {
  return database()
    .prepare("SELECT id,name,kind FROM taxonomy ORDER BY kind,name")
    .all()
    .map((row) => ({ ...row })) as unknown as Taxonomy[];
}
export function authors() {
  return database()
    .prepare("SELECT id,display_name AS name FROM users ORDER BY display_name")
    .all()
    .map((row) => ({ ...row })) as unknown as { id: string; name: string }[];
}
export function saveTaxonomy(
  input: Record<string, unknown>,
  id?: string,
): Taxonomy {
  const name = string(input.name, 100, "نام"),
    kind = input.kind;
  if (!name || !["category", "tag"].includes(String(kind)))
    throw new CmsValidationError("نام و نوع دسته‌بندی را مشخص کنید.");
  if (id && !database().prepare("SELECT id FROM taxonomy WHERE id=?").get(id))
    throw new CmsValidationError("دسته‌بندی پیدا نشد.", 404);
  if (
    id &&
    database().prepare("SELECT kind FROM taxonomy WHERE id=?").get(id)?.kind !==
      kind
  )
    throw new CmsValidationError(
      "نوع دسته‌بندی یا برچسب پس از ساخت قابل تغییر نیست.",
    );
  const duplicate = database()
    .prepare("SELECT id FROM taxonomy WHERE name=? AND kind=?")
    .get(name, String(kind));
  if (duplicate && duplicate.id !== id)
    throw new CmsValidationError("این عنوان قبلاً ثبت شده است.", 409);
  const record = {
    id: id || randomUUID(),
    name,
    kind: kind as Taxonomy["kind"],
  };
  if (id)
    database()
      .prepare("UPDATE taxonomy SET name=?,kind=? WHERE id=?")
      .run(name, String(kind), id);
  else
    database()
      .prepare("INSERT INTO taxonomy VALUES(?,?,?)")
      .run(record.id, name, String(kind));
  return record;
}
export function deleteTaxonomy(id: string) {
  if (
    database()
      .prepare(
        "SELECT id FROM article_revisions WHERE json_extract(snapshot,'$.categoryId')=? OR EXISTS (SELECT 1 FROM json_each(snapshot,'$.tags') WHERE json_extract(value,'$.id')=?) LIMIT 1",
      )
      .get(id, id)
  )
    throw new CmsValidationError(
      "این مورد در نسخه‌های قابل بازیابی مقاله استفاده شده است.",
      409,
    );
  if (
    database()
      .prepare(
        "SELECT id FROM articles WHERE category_id=? UNION SELECT article_id AS id FROM article_tags WHERE tag_id=? LIMIT 1",
      )
      .get(id, id)
  )
    throw new CmsValidationError(
      "این دسته یا برچسب در مقاله استفاده شده است.",
      409,
    );
  database().prepare("DELETE FROM taxonomy WHERE id=?").run(id);
}
function fromRow(row: Row, providedTags?: CmsArticle["tags"]): CmsArticle {
  return {
    kind: row.kind === "news" ? "news" : "article",
    news: row.news_metadata ? JSON.parse(String(row.news_metadata)) : null,
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    language: row.language as CmsArticle["language"],
    excerpt: String(row.excerpt),
    document: JSON.parse(String(row.document)),
    status: row.status as ArticleStatus,
    authorId: String(row.author_id),
    authorName: String(row.author_name || ""),
    categoryId: row.category_id as string | null,
    categoryName: String(row.category_name || ""),
    tags:
      providedTags ??
      (database()
        .prepare(
          "SELECT t.id,t.name FROM article_tags a JOIN taxonomy t ON t.id=a.tag_id WHERE a.article_id=? ORDER BY t.name",
        )
        .all(String(row.id))
        .map((tag) => ({ ...tag })) as unknown as CmsArticle["tags"]),
    featuredMediaId: row.featured_media_id as string | null,
    seo: JSON.parse(String(row.seo)),
    translationGroup: row.translation_group as string | null,
    publishedAt: row.published_at as string | null,
    updatedAt: String(row.updated_at),
    createdAt: String(row.created_at),
    deletedAt: row.deleted_at as string | null,
    version: Number(row.version),
  };
}
const selectArticle =
  "SELECT a.*,u.display_name AS author_name,t.name AS category_name FROM articles a JOIN users u ON u.id=a.author_id LEFT JOIN taxonomy t ON t.id=a.category_id";
export function getArticle(id: string): CmsArticle | null {
  const row = database().prepare(`${selectArticle} WHERE a.id=?`).get(id);
  return row ? fromRow(row) : null;
}
export function listArticles(
  includeDeleted = false,
  kind: ContentKind = "article",
): CmsArticle[] {
  const rows = database()
    .prepare(
      `${selectArticle} WHERE a.kind=? ${includeDeleted ? "" : "AND a.deleted_at IS NULL"} ORDER BY a.updated_at DESC LIMIT 500`,
    )
    .all(kind);
  if (!rows.length) return [];
  const tags = database()
    .prepare(
      `SELECT a.article_id,t.id,t.name FROM article_tags a JOIN taxonomy t ON t.id=a.tag_id WHERE a.article_id IN (${rows.map(() => "?").join(",")}) ORDER BY t.name`,
    )
    .all(...rows.map((r) => String(r.id)));
  const grouped = new Map<string, CmsArticle["tags"]>();
  for (const tag of tags) {
    const key = String(tag.article_id),
      list = grouped.get(key) || [];
    list.push({ id: String(tag.id), name: String(tag.name) });
    grouped.set(key, list);
  }
  return rows.map((row) => fromRow(row, grouped.get(String(row.id)) || []));
}
export function articleSummaries(
  kind: ContentKind = "article",
): Pick<
  CmsArticle,
  | "id"
  | "title"
  | "slug"
  | "language"
  | "status"
  | "updatedAt"
  | "deletedAt"
  | "version"
  | "authorName"
>[] {
  return database()
    .prepare(
      "SELECT a.id,a.title,a.slug,a.language,a.status,a.updated_at AS updatedAt,a.deleted_at AS deletedAt,a.version,u.display_name AS authorName FROM articles a JOIN users u ON u.id=a.author_id WHERE a.kind=? ORDER BY a.updated_at DESC LIMIT 1000",
    )
    .all(kind)
    .map((row) => ({ ...row })) as unknown as Pick<
    CmsArticle,
    | "id"
    | "title"
    | "slug"
    | "language"
    | "status"
    | "updatedAt"
    | "deletedAt"
    | "version"
    | "authorName"
  >[];
}
export function readPublishedSnapshot(value: unknown): CmsArticle {
  const a = JSON.parse(String(value)) as CmsArticle;
  return {
    ...a,
    kind: a.kind === "news" ? "news" : "article",
    news: a.news ?? null,
  };
}
export function publishedArticles(kind: ContentKind = "article"): CmsArticle[] {
  return database()
    .prepare(
      "SELECT published_snapshot FROM articles WHERE kind=? AND status='published' AND deleted_at IS NULL AND published_at<=? AND published_snapshot IS NOT NULL ORDER BY published_at DESC LIMIT 1000",
    )
    .all(kind, new Date().toISOString())
    .map((row) => readPublishedSnapshot(row.published_snapshot));
}
export function publishedTranslations(group: string): CmsArticle[] {
  return database()
    .prepare(
      "SELECT published_snapshot FROM articles WHERE translation_group=? AND status='published' AND deleted_at IS NULL AND published_at<=? AND published_snapshot IS NOT NULL ORDER BY language",
    )
    .all(group, new Date().toISOString())
    .map((r) => readPublishedSnapshot(r.published_snapshot));
}
export function publicResolution(slug: string): {
  article: CmsArticle | null;
  redirect?: string;
  gone?: boolean;
} {
  const row = database()
    .prepare(
      "SELECT a.status,a.deleted_at,a.public_slug,a.published_snapshot,c.was_published FROM slug_claims c JOIN articles a ON a.id=c.article_id WHERE c.slug=?",
    )
    .get(slug);
  if (!row || !row.was_published) return { article: null };
  if (row.deleted_at || row.status === "archived")
    return { article: null, gone: true };
  if (row.status !== "published" || !row.published_snapshot)
    return { article: null };
  const article = readPublishedSnapshot(row.published_snapshot);
  return {
    article,
    ...(row.public_slug !== slug ? { redirect: String(row.public_slug) } : {}),
  };
}
export function saveArticle(
  input: Record<string, unknown>,
  editorId: string,
  id?: string,
  options: { newsQueue?: boolean } = {},
): CmsArticle {
  return transaction(() => {
    const db = database(),
      current = id ? getArticle(id) : null;
    if (id && (!current || current.deletedAt))
      throw new CmsValidationError("مقاله پیدا نشد.", 404);
    if (current && input.version !== current.version)
      throw new CmsValidationError(
        "این مقاله در پنجره دیگری تغییر کرده است؛ پیش از ادامه، صفحه را تازه کنید.",
        409,
      );
    const kind = current?.kind ?? input.kind ?? "article";
    if (
      !["article", "news"].includes(String(kind)) ||
      (current && input.kind !== undefined && input.kind !== current.kind)
    )
      throw new CmsValidationError(
        "نوع محتوا معتبر نیست یا پس از ساخت قابل تغییر نیست.",
      );
    const news =
      kind === "news"
        ? validateNewsMetadata(
            input.news ?? current?.news,
            input.intent === "publish",
          )
        : null;
    const title = string(input.title, 250, "عنوان"),
      language = input.language;
    if (!["fa", "en"].includes(String(language)))
      throw new CmsValidationError("زبان مقاله معتبر نیست.");
    const slug = normalizeSlug(string(input.slug || title, 160, "نامک"));
    if (!validSlug(slug, language as CmsArticle["language"]))
      throw new CmsValidationError(
        "نامک باید متناسب با زبان مقاله و متفاوت از مسیرهای رزروشده باشد.",
      );
    const claimed = db
      .prepare("SELECT article_id FROM slug_claims WHERE slug=?")
      .get(slug);
    if (claimed && claimed.article_id !== id)
      throw new CmsValidationError(
        "این نامک یا آدرس قدیمی آن قبلاً استفاده شده است.",
        409,
      );
    const document = validateDocument(input.document),
      excerpt = string(input.excerpt ?? "", 1000, "خلاصه");
    const authorId =
      typeof input.authorId === "string" ? input.authorId : editorId;
    if (!db.prepare("SELECT id FROM users WHERE id=?").get(authorId))
      throw new CmsValidationError("نویسنده معتبر نیست.");
    const categoryId = input.categoryId || null;
    if (
      categoryId &&
      (typeof categoryId !== "string" ||
        !db
          .prepare("SELECT id FROM taxonomy WHERE id=? AND kind='category'")
          .get(categoryId))
    )
      throw new CmsValidationError("دسته‌بندی معتبر نیست.");
    const tagIds = input.tagIds ?? [];
    if (
      !Array.isArray(tagIds) ||
      tagIds.length > 30 ||
      tagIds.some(
        (t) =>
          typeof t !== "string" ||
          !db
            .prepare("SELECT id FROM taxonomy WHERE id=? AND kind='tag'")
            .get(t),
      )
    )
      throw new CmsValidationError("برچسب‌ها معتبر نیستند.");
    const rawSeo = (
      input.seo && typeof input.seo === "object" ? input.seo : {}
    ) as Record<string, unknown>;
    const seo = {
      ...emptySeo,
      title: string(rawSeo.title ?? "", 100, "عنوان سئو"),
      description: string(rawSeo.description ?? "", 300, "توضیحات متا"),
      canonical: string(rawSeo.canonical ?? "", 500, "نشانی canonical"),
      ogTitle: string(rawSeo.ogTitle ?? "", 150, "عنوان شبکه اجتماعی"),
      ogDescription: string(
        rawSeo.ogDescription ?? "",
        300,
        "توضیح شبکه اجتماعی",
      ),
      ogImageId: typeof rawSeo.ogImageId === "string" ? rawSeo.ogImageId : null,
      noindex: rawSeo.noindex === true,
    };
    if (seo.canonical) {
      let url: URL;
      try {
        url = new URL(seo.canonical);
      } catch {
        throw new CmsValidationError("نشانی canonical معتبر نیست.");
      }
      if (
        url.origin !== configuredSiteUrl()!.origin ||
        url.search ||
        url.hash ||
        url.username ||
        url.password ||
        url.pathname === "/"
      )
        throw new CmsValidationError(
          "canonical باید یک آدرس مقاله در دامنه رسمی باشد.",
        );
      let canonicalSlug: string;
      try {
        canonicalSlug = decodeURIComponent(
          url.pathname.slice(url.pathname.startsWith("/news/") ? 6 : 1),
        );
      } catch {
        throw new CmsValidationError("نشانی canonical معتبر نیست.");
      }
      const claim = db
        .prepare("SELECT article_id FROM slug_claims WHERE slug=?")
        .get(canonicalSlug);
      if (canonicalSlug === slug || (id && claim?.article_id === id))
        seo.canonical = new URL(
          articlePath(slug, kind as ContentKind),
          configuredSiteUrl(),
        ).href;
      else {
        const target = publicResolution(canonicalSlug);
        if (!target.article)
          throw new CmsValidationError(
            "مقصد canonical باید همین مقاله یا یک مقاله منتشرشده باشد.",
          );
        seo.canonical = new URL(
          articlePath(
            target.redirect || target.article.slug,
            target.article.kind,
          ),
          configuredSiteUrl(),
        ).href;
      }
    }
    const featuredMediaId =
      typeof input.featuredMediaId === "string" ? input.featuredMediaId : null;
    const mediaIds = [
      ...new Set([
        ...documentMediaIds(document),
        ...(featuredMediaId ? [featuredMediaId] : []),
        ...(seo.ogImageId ? [seo.ogImageId] : []),
      ]),
    ];
    if (
      mediaIds.some(
        (m) => !db.prepare("SELECT id FROM media WHERE id=?").get(m),
      )
    )
      throw new CmsValidationError("یکی از تصاویر در کتابخانه وجود ندارد.");
    const group = input.translationGroup || null;
    if (
      kind === "news" &&
      current?.news?.eventId &&
      news?.eventId !== current.news.eventId
    )
      throw new CmsValidationError(
        "ارتباط خبر با رویداد اصلی قابل حذف یا جایگزینی نیست.",
      );
    if (kind === "news" && news?.eventId) {
      const event = db
        .prepare(
          "SELECT source_url,source_published_at FROM news_events WHERE id=?",
        )
        .get(news.eventId);
      if (
        !event ||
        group !== news.eventId ||
        !news.sources.some((s) => s.url === event.source_url) ||
        Date.parse(news.sourcePublishedAt) !==
          Date.parse(String(event.source_published_at))
      )
        throw new CmsValidationError(
          "خبر باید با منبع، تاریخ و گروه ترجمه رویداد اصلی هماهنگ باشد.",
        );
    }
    if (group && (typeof group !== "string" || !validId(group)))
      throw new CmsValidationError("شناسه گروه ترجمه معتبر نیست.");
    if (
      group &&
      db
        .prepare(
          "SELECT id FROM articles WHERE translation_group=? AND language=? AND deleted_at IS NULL AND id!=?",
        )
        .get(String(group), String(language), id || "")
    )
      throw new CmsValidationError(
        "این گروه قبلاً مقاله‌ای با همین زبان دارد.",
        409,
      );
    const publishing = input.intent === "publish";
    if (
      publishing &&
      news?.eventId &&
      !current?.publishedAt &&
      !options.newsQueue
    )
      throw new CmsValidationError(
        "انتشار اولیه این خبر باید همراه نسخه زبان دیگر از جریان پایش خبر انجام شود.",
      );
    let status = current?.status ?? "draft";
    if (publishing) status = "published";
    else if (input.intent === "status") {
      if (!["draft", "disabled", "archived"].includes(String(input.status)))
        throw new CmsValidationError("وضعیت معتبر نیست.");
      status = input.status as ArticleStatus;
    }
    if (
      publishing &&
      (title.length < 4 ||
        excerpt.length < 20 ||
        documentText(document).length < 40 ||
        !featuredMediaId ||
        !categoryId)
    )
      throw new CmsValidationError(
        "برای انتشار، عنوان، خلاصه، متن، دسته‌بندی و تصویر شاخص را تکمیل کنید.",
      );
    if (
      publishing &&
      !String(
        db.prepare("SELECT alt FROM media WHERE id=?").get(featuredMediaId!)
          ?.alt || "",
      ).trim()
    )
      throw new CmsValidationError(
        "متن جایگزین تصویر شاخص را در کتابخانه تکمیل کنید.",
      );
    const now = new Date().toISOString(),
      recordId = id || randomUUID();
    const publishedAt = current?.publishedAt || (publishing ? now : null),
      version = (current?.version ?? 0) + 1;
    if (current)
      db.prepare("INSERT INTO article_revisions VALUES(?,?,?,?,?)").run(
        randomUUID(),
        recordId,
        JSON.stringify(current),
        editorId,
        now,
      );
    if (current)
      db.prepare(
        "UPDATE articles SET title=?,slug=?,language=?,excerpt=?,document=?,status=?,author_id=?,category_id=?,featured_media_id=?,seo=?,translation_group=?,published_at=?,updated_at=?,version=?,news_metadata=? WHERE id=?",
      ).run(
        title,
        slug,
        String(language),
        excerpt,
        JSON.stringify(document),
        status,
        authorId,
        categoryId as string | null,
        featuredMediaId,
        JSON.stringify(seo),
        group as string | null,
        publishedAt,
        now,
        version,
        news ? JSON.stringify(news) : null,
        recordId,
      );
    else
      db.prepare(
        "INSERT INTO articles(id,title,slug,language,excerpt,document,status,author_id,category_id,featured_media_id,seo,translation_group,published_at,updated_at,created_at,version,kind,news_metadata) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
      ).run(
        recordId,
        title,
        slug,
        String(language),
        excerpt,
        JSON.stringify(document),
        status,
        authorId,
        categoryId as string | null,
        featuredMediaId,
        JSON.stringify(seo),
        group as string | null,
        publishedAt,
        now,
        now,
        version,
        String(kind),
        news ? JSON.stringify(news) : null,
      );
    db.prepare(
      "INSERT OR IGNORE INTO slug_claims(slug,article_id) VALUES(?,?)",
    ).run(slug, recordId);
    db.prepare("DELETE FROM article_tags WHERE article_id=?").run(recordId);
    for (const tag of new Set(tagIds as string[]))
      db.prepare("INSERT INTO article_tags VALUES(?,?)").run(recordId, tag);
    // Retain media referenced by the last public snapshot while a new draft is being edited.
    const publicRow = db
      .prepare("SELECT published_snapshot FROM articles WHERE id=?")
      .get(recordId);
    const publicArticle = publicRow?.published_snapshot
      ? (JSON.parse(String(publicRow.published_snapshot)) as CmsArticle)
      : null;
    db.prepare("DELETE FROM article_media WHERE article_id=?").run(recordId);
    const oldPublicMedia =
      !publishing && publicArticle
        ? ([
            ...documentMediaIds(publicArticle.document),
            publicArticle.featuredMediaId,
            publicArticle.seo.ogImageId,
          ].filter(Boolean) as string[])
        : [];
    for (const media of new Set([...mediaIds, ...oldPublicMedia]))
      db.prepare("INSERT INTO article_media VALUES(?,?)").run(recordId, media);
    const article = getArticle(recordId)!;
    if (publishing) {
      if (article.kind === "news")
        validateNewsPublication(
          article,
          article.featuredMediaId ? mediaRecord(article.featuredMediaId) : null,
        );
      db.prepare(
        "UPDATE articles SET public_slug=?,published_snapshot=?,news_search=? WHERE id=?",
      ).run(
        slug,
        JSON.stringify(article),
        article.kind === "news"
          ? normalizePersian(article.title + " " + article.excerpt)
          : "",
        recordId,
      );
      db.prepare("UPDATE slug_claims SET was_published=1 WHERE slug=?").run(
        slug,
      );
    }
    db.prepare(
      "DELETE FROM article_revisions WHERE article_id=? AND id NOT IN (SELECT id FROM article_revisions WHERE article_id=? ORDER BY created_at DESC,rowid DESC LIMIT 50)",
    ).run(recordId, recordId);
    if (input.intent !== "save")
      securityEvent(
        publishing ? "article_published" : "article_status_changed",
        editorId,
      );
    return article;
  });
}
export function softDeleteArticle(
  id: string,
  editorId: string,
  version: number,
) {
  transaction(() => {
    const current = getArticle(id);
    if (!current || current.deletedAt)
      throw new CmsValidationError("مقاله پیدا نشد.", 404);
    if (current.version !== version)
      throw new CmsValidationError("نسخه مقاله تغییر کرده است.", 409);
    const now = new Date().toISOString();
    database()
      .prepare("INSERT INTO article_revisions VALUES(?,?,?,?,?)")
      .run(randomUUID(), id, JSON.stringify(current), editorId, now);
    database()
      .prepare("UPDATE articles SET deleted_at=?,version=version+1 WHERE id=?")
      .run(now, id);
    securityEvent("article_soft_deleted", editorId);
  });
}
export function restoreDeletedArticle(id: string) {
  const article = getArticle(id);
  if (!article || !article.deletedAt)
    throw new CmsValidationError("مقاله حذف‌شده پیدا نشد.", 404);
  if (
    article.translationGroup &&
    database()
      .prepare(
        "SELECT id FROM articles WHERE translation_group=? AND language=? AND deleted_at IS NULL",
      )
      .get(article.translationGroup, article.language)
  )
    throw new CmsValidationError(
      "ابتدا تداخل گروه ترجمه این مقاله را برطرف کنید.",
      409,
    );
  database()
    .prepare(
      "UPDATE articles SET deleted_at=NULL,status='draft',version=version+1 WHERE id=? AND deleted_at IS NOT NULL",
    )
    .run(id);
}
export function revisions(id: string) {
  return database()
    .prepare(
      "SELECT r.id,r.created_at AS createdAt,u.display_name AS editorName FROM article_revisions r JOIN users u ON u.id=r.editor_id WHERE r.article_id=? ORDER BY r.created_at DESC,r.rowid DESC LIMIT 50",
    )
    .all(id);
}
export function restoreRevision(
  id: string,
  revisionId: string,
  editorId: string,
  version: number,
) {
  const row = database()
    .prepare(
      "SELECT snapshot FROM article_revisions WHERE id=? AND article_id=?",
    )
    .get(revisionId, id);
  if (!row) throw new CmsValidationError("نسخه موردنظر پیدا نشد.", 404);
  const article = JSON.parse(String(row.snapshot)) as CmsArticle;
  return saveArticle(
    {
      ...article,
      tagIds: article.tags.map((t) => t.id),
      version,
      intent: "status",
      status: "draft",
    },
    editorId,
    id,
  );
}
export function mediaRecord(id: string): CmsMedia | null {
  const row = database()
    .prepare(
      "SELECT id,alt,title,caption,width,height,bytes,created_at AS createdAt FROM media WHERE id=?",
    )
    .get(id);
  return row ? (row as unknown as CmsMedia) : null;
}
