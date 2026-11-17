import { randomUUID, randomBytes, timingSafeEqual } from "node:crypto";
import type { SQLOutputValue } from "node:sqlite";
import { database, transaction, securityEvent } from "@/server/cms/database";
import {
  getArticle,
  saveArticle,
  validId,
  mediaRecord,
} from "@/server/cms/articles";
import { CmsValidationError } from "@/lib/cms/document";
import { validateNewsPublication } from "@/lib/news/quality";
import {
  canonicalNewsSource,
  validateNewsMetadata,
} from "@/lib/news/validation";
import { newsTopics, type NewsSource, type NewsEvent } from "@/lib/news/types";
import { defaultNewsSources } from "@/content/news-sources";
type Row = Record<string, SQLOutputValue>;
const value = (r: Row, k: string) => (r[k] === null ? null : String(r[k]));
export function newsSettings() {
  const r = database().prepare("SELECT * FROM news_settings WHERE id=1").get()!;
  return {
    enabled: r.enabled === 1,
    intervalMinutes: 10,
    lastPollAt: r.last_poll_at === null ? null : Number(r.last_poll_at),
    lastSuccessAt:
      r.last_success_at === null ? null : Number(r.last_success_at),
    leaseUntil: r.poll_lease_until === null ? null : Number(r.poll_lease_until),
    lastError: r.last_error === null ? null : String(r.last_error),
    version: Number(r.version),
  };
}
export function updateNewsSettings(
  input: Record<string, unknown>,
  actor: string,
) {
  if (typeof input.enabled !== "boolean" || !Number.isInteger(input.version))
    throw new CmsValidationError("تنظیمات پایش خبر معتبر نیست.");
  const r = database()
    .prepare(
      "UPDATE news_settings SET enabled=?,version=version+1 WHERE id=1 AND version=?",
    )
    .run(input.enabled ? 1 : 0, Number(input.version));
  if (!r.changes)
    throw new CmsValidationError("تنظیمات در نشست دیگری تغییر کرده است.", 409);
  securityEvent(
    input.enabled ? "news_monitor_enabled" : "news_monitor_paused",
    actor,
  );
  return newsSettings();
}
export function requestNewsPoll(force = false, now = Date.now()) {
  const s = newsSettings();
  if (!s.enabled) return { queued: false, reason: "paused" };
  if (s.leaseUntil && s.leaseUntil > now)
    return { queued: false, reason: "running" };
  if (!force && s.lastPollAt !== null && now - s.lastPollAt < 600000)
    return { queued: false, reason: "not-due" };
  database()
    .prepare("UPDATE news_settings SET last_poll_at=NULL WHERE id=1")
    .run();
  return { queued: true };
}
export function newsSources(): NewsSource[] {
  for (const s of defaultNewsSources)
    database()
      .prepare(
        "INSERT OR IGNORE INTO news_sources(id,name,url,topic) VALUES(?,?,?,?)",
      )
      .run(s.id, s.name, s.url, s.topic);
  return database()
    .prepare("SELECT * FROM news_sources ORDER BY name")
    .all()
    .map((r) => ({
      id: String(r.id),
      name: String(r.name),
      url: String(r.url),
      topic: r.topic as NewsSource["topic"],
      enabled: r.enabled === 1,
      etag: value(r, "etag"),
      lastModified: value(r, "last_modified"),
      lastCheckedAt:
        r.last_checked_at === null ? null : Number(r.last_checked_at),
      lastSuccessAt:
        r.last_success_at === null ? null : Number(r.last_success_at),
      lastError: value(r, "last_error"),
    }));
}
export function saveNewsSource(input: Record<string, unknown>, actor: string) {
  const id = typeof input.id === "string" ? input.id : randomUUID(),
    name = typeof input.name === "string" ? input.name.trim() : "";
  if (
    !/^[a-z0-9-]{1,64}$/.test(id) ||
    !name ||
    name.length > 150 ||
    !newsTopics.includes(input.topic as never) ||
    typeof input.enabled !== "boolean" ||
    typeof input.url !== "string"
  )
    throw new CmsValidationError("اطلاعات منبع خبر کامل نیست.");
  const url = canonicalNewsSource(input.url),
    old = database().prepare("SELECT url FROM news_sources WHERE id=?").get(id);
  if (
    old &&
    old.url !== url &&
    database()
      .prepare("SELECT id FROM news_events WHERE source_id=? LIMIT 1")
      .get(id)
  )
    throw new CmsValidationError(
      "منبع دارای سابقه را با نشانی جدید جایگزین نکنید؛ منبع تازه بسازید.",
    );
  if (
    database()
      .prepare("SELECT id FROM news_sources WHERE url=? AND id!=?")
      .get(url, id)
  )
    throw new CmsValidationError("این خوراک قبلاً ثبت شده است.", 409);
  database()
    .prepare(
      "INSERT INTO news_sources(id,name,url,topic,enabled) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,url=excluded.url,topic=excluded.topic,enabled=excluded.enabled",
    )
    .run(id, name, url, String(input.topic), input.enabled ? 1 : 0);
  securityEvent("news_source_saved", actor);
  return newsSources().find((s) => s.id === id)!;
}
function event(r: Row): NewsEvent {
  return {
    id: String(r.id),
    sourceId: String(r.source_id),
    sourceName: String(r.source_name),
    sourceUrl: String(r.source_url),
    title: String(r.title),
    summary: String(r.summary),
    topic: r.topic as NewsEvent["topic"],
    sourcePublishedAt: String(r.source_published_at),
    discoveredAt: Number(r.discovered_at),
    status: r.status as NewsEvent["status"],
    leaseUntil: r.lease_until === null ? null : Number(r.lease_until),
    attempts: Number(r.attempts),
    error: value(r, "error"),
    articleFaId: value(r, "article_fa_id"),
    articleEnId: value(r, "article_en_id"),
    duplicateOf: value(r, "duplicate_of"),
    publishedAt: value(r, "published_at"),
  };
}
const eventSelect =
  "SELECT e.*,s.name AS source_name FROM news_events e JOIN news_sources s ON s.id=e.source_id";
export function getNewsEvent(id: string) {
  const r = database()
    .prepare(eventSelect + " WHERE e.id=?")
    .get(id);
  return r ? event(r) : null;
}
export function listNewsEvents(query: URLSearchParams) {
  const clauses: string[] = [],
    params: (string | number)[] = [];
  const status = query.get("status") || "all",
    topic = query.get("topic") || "all",
    search = (query.get("q") || "").trim().slice(0, 160),
    page = Math.max(1, Math.min(100000, Number(query.get("page")) || 1));
  if (!Number.isInteger(page))
    throw new CmsValidationError("شماره صفحه معتبر نیست.");
  if (status !== "all") {
    if (
      ![
        "queued",
        "working",
        "ready",
        "published",
        "error",
        "dismissed",
        "duplicate",
      ].includes(status)
    )
      throw new CmsValidationError("وضعیت خبر معتبر نیست.");
    clauses.push("e.status=?");
    params.push(status);
  }
  if (topic !== "all") {
    if (!newsTopics.includes(topic as never))
      throw new CmsValidationError("حوزه خبر معتبر نیست.");
    clauses.push("e.topic=?");
    params.push(topic);
  }
  if (search) {
    clauses.push("LOWER(e.title) LIKE ? ESCAPE '\\'");
    params.push("%" + search.toLowerCase().replace(/[\\%_]/g, "\\$&") + "%");
  }
  const where = clauses.length ? " WHERE " + clauses.join(" AND ") : "",
    total = Number(
      database()
        .prepare("SELECT COUNT(*) AS n FROM news_events e" + where)
        .get(...params)!.n,
    ),
    pages = Math.max(1, Math.ceil(total / 25)),
    selected = Math.min(page, pages);
  const rows = database()
    .prepare(
      eventSelect +
        where +
        " ORDER BY e.source_published_at DESC,e.id LIMIT 25 OFFSET ?",
    )
    .all(...params, (selected - 1) * 25);
  return {
    items: rows.map(event),
    total,
    page: selected,
    pages,
    status,
    topic,
    query: search,
  };
}
export function nextNewsEvent(now = Date.now()) {
  if (!newsSettings().enabled) return null;
  const row = database()
    .prepare(
      eventSelect +
        " WHERE s.enabled=1 AND (e.status IN ('queued','ready') OR (e.status='error' AND e.attempts<6) OR (e.status='working' AND e.lease_until<?)) AND e.next_attempt_at<=? AND (e.lease_until IS NULL OR e.lease_until<=?) ORDER BY CASE e.status WHEN 'ready' THEN 0 ELSE 1 END,e.source_published_at DESC,e.id LIMIT 1",
    )
    .get(now, now, now);
  return row ? event(row) : null;
}
export function claimNewsEvent(id: string, actor: string, now = Date.now()) {
  return transaction(() => {
    if (!validId(id) || !newsSettings().enabled)
      throw new CmsValidationError(
        "پایش خبر غیرفعال است یا شناسه معتبر نیست.",
        409,
      );
    const e = getNewsEvent(id);
    if (!e) throw new CmsValidationError("خبر پیدا نشد.", 404);
    if (
      database()
        .prepare("SELECT enabled FROM news_sources WHERE id=?")
        .get(e.sourceId)?.enabled !== 1
    )
      throw new CmsValidationError("منبع این خبر غیرفعال است.", 409);
    if (
      ["published", "dismissed", "duplicate"].includes(e.status) ||
      (e.leaseUntil !== null && e.leaseUntil > now)
    )
      throw new CmsValidationError(
        "این خبر قبلاً پردازش شده یا در اختیار اجرای دیگری است.",
        409,
      );
    const token = randomBytes(32).toString("base64url");
    database()
      .prepare(
        "UPDATE news_events SET status=?,lease_token=?,lease_until=?,attempts=attempts+1,error=NULL WHERE id=?",
      )
      .run(
        e.status === "ready" ? "ready" : "working",
        token,
        now + 30 * 60000,
        id,
      );
    securityEvent("news_claimed", actor);
    return { event: getNewsEvent(id)!, token };
  });
}
function lease(id: string, token: unknown, now = Date.now()) {
  const row = database()
      .prepare("SELECT * FROM news_events WHERE id=?")
      .get(id),
    expected = row?.lease_token;
  if (
    !row ||
    typeof token !== "string" ||
    typeof expected !== "string" ||
    Buffer.byteLength(token) !== Buffer.byteLength(expected) ||
    !timingSafeEqual(Buffer.from(token), Buffer.from(expected)) ||
    Number(row.lease_until) <= now
  )
    throw new CmsValidationError(
      "اجاره اجرای خبر منقضی یا نامعتبر است؛ اجرای قدیمی حق انتشار ندارد.",
      409,
    );
  return row;
}
export function renewNewsLease(id: string, token: unknown) {
  return transaction(() => {
    lease(id, token);
    if (!newsSettings().enabled)
      throw new CmsValidationError("انتشار اخبار متوقف است.", 409);
    database()
      .prepare("UPDATE news_events SET lease_until=? WHERE id=?")
      .run(Date.now() + 30 * 60000, id);
    return getNewsEvent(id)!;
  });
}
function articleQuality(
  id: string,
  eventId: string,
  sourceUrl: string,
  language: "fa" | "en",
) {
  const a = getArticle(id);
  if (
    !a ||
    a.kind !== "news" ||
    a.language !== language ||
    a.deletedAt ||
    a.status !== "draft" ||
    a.translationGroup !== eventId ||
    a.news?.eventId !== eventId
  )
    throw new CmsValidationError(
      "دو پیش‌نویس معتبر و مرتبط با همین خبر لازم است.",
    );
  const meta = validateNewsMetadata(a.news, true)!;
  if (!meta.sources.some((s) => s.url === sourceUrl))
    throw new CmsValidationError("منبع اصلی رویداد در گزارش ثبت نشده است.");
  validateNewsPublication(
    a,
    a.featuredMediaId ? mediaRecord(a.featuredMediaId) : null,
  );
  return a;
}
export function attachNewsDrafts(
  id: string,
  input: Record<string, unknown>,
  actor: string,
) {
  return transaction(() => {
    lease(id, input.token);
    const e = getNewsEvent(id)!;
    if (
      typeof input.fa !== "string" ||
      typeof input.en !== "string" ||
      !validId(input.fa) ||
      !validId(input.en) ||
      input.fa === input.en
    )
      throw new CmsValidationError("شناسه دو نسخه زبانی معتبر نیست.");
    const fa = articleQuality(input.fa, id, e.sourceUrl, "fa"),
      en = articleQuality(input.en, id, e.sourceUrl, "en");
    if (fa.news?.topic !== e.topic || en.news?.topic !== e.topic)
      throw new CmsValidationError(
        "حوزه هر دو نسخه باید با حوزه خبر در صف یکسان باشد.",
      );
    database()
      .prepare(
        "UPDATE news_events SET article_fa_id=?,article_en_id=?,article_fa_version=?,article_en_version=?,status='ready',quality_report=?,lease_until=? WHERE id=?",
      )
      .run(
        fa.id,
        en.id,
        fa.version,
        en.version,
        JSON.stringify({
          checkedAt: new Date().toISOString(),
          fa: true,
          en: true,
          images: true,
          seo: true,
        }),
        Date.now() + 30 * 60000,
        id,
      );
    securityEvent("news_pair_reviewed", actor);
    return getNewsEvent(id)!;
  });
}
export function publishNewsEvent(
  id: string,
  input: Record<string, unknown>,
  actor: string,
) {
  return transaction(() => {
    const e = getNewsEvent(id);
    if (!e) throw new CmsValidationError("خبر پیدا نشد.", 404);
    if (e.status === "published") return { event: e, alreadyPublished: true };
    if (!newsSettings().enabled)
      throw new CmsValidationError("انتشار اخبار متوقف است.", 409);
    if (
      database()
        .prepare("SELECT enabled FROM news_sources WHERE id=?")
        .get(e.sourceId)?.enabled !== 1
    )
      throw new CmsValidationError("منبع این خبر غیرفعال است.", 409);
    const row = lease(id, input.token);
    if (e.status !== "ready" || !e.articleFaId || !e.articleEnId)
      throw new CmsValidationError("هر دو نسخه خبر هنوز آماده نیستند.");
    const fa = articleQuality(e.articleFaId, id, e.sourceUrl, "fa"),
      en = articleQuality(e.articleEnId, id, e.sourceUrl, "en");
    if (
      fa.version !== row.article_fa_version ||
      en.version !== row.article_en_version
    )
      throw new CmsValidationError(
        "یکی از نسخه‌ها پس از بازبینی ویرایش شده است؛ بازبینی دوباره لازم است.",
        409,
      );
    for (const a of [fa, en])
      saveArticle(
        {
          ...a,
          tagIds: a.tags.map((t) => t.id),
          intent: "publish",
          version: a.version,
        },
        actor,
        a.id,
        { newsQueue: true },
      );
    database()
      .prepare(
        "UPDATE news_events SET status='published',published_at=?,lease_token=NULL,lease_until=NULL,error=NULL WHERE id=?",
      )
      .run(new Date().toISOString(), id);
    securityEvent("news_pair_published", actor);
    return { event: getNewsEvent(id)!, alreadyPublished: false };
  });
}
export function finishNewsEvent(
  id: string,
  input: Record<string, unknown>,
  actor: string,
) {
  return transaction(() => {
    lease(id, input.token);
    const action = input.action,
      reason =
        typeof input.reason === "string"
          ? input.reason.trim().slice(0, 1000)
          : "";
    if (
      !["error", "dismissed", "duplicate"].includes(String(action)) ||
      !reason
    )
      throw new CmsValidationError("وضعیت و دلیل پایان پردازش را ثبت کنید.");
    const target = input.duplicateOf;
    if (
      action === "duplicate" &&
      (typeof target !== "string" ||
        target === id ||
        !validId(target) ||
        !getNewsEvent(target) ||
        getNewsEvent(target)!.duplicateOf)
    )
      throw new CmsValidationError("خبر اصلی برای رفع تکرار معتبر نیست.");
    const e = getNewsEvent(id)!;
    database()
      .prepare(
        "UPDATE news_events SET status=?,error=?,duplicate_of=?,next_attempt_at=?,lease_until=NULL,lease_token=NULL WHERE id=?",
      )
      .run(
        String(action),
        reason,
        action === "duplicate" ? String(target) : null,
        action === "error"
          ? Date.now() + Math.min(60, 2 ** e.attempts) * 60000
          : 0,
        id,
      );
    securityEvent("news_event_finished", actor);
    return getNewsEvent(id)!;
  });
}
export function retryNewsEvent(id: string, actor: string) {
  const e = getNewsEvent(id);
  if (!e || e.status !== "error")
    throw new CmsValidationError("فقط خبر دارای خطا قابل تلاش دوباره است.");
  database()
    .prepare(
      "UPDATE news_events SET status=?,attempts=0,next_attempt_at=0,error=NULL,lease_token=NULL,lease_until=NULL WHERE id=?",
    )
    .run(e.articleFaId && e.articleEnId ? "ready" : "queued", id);
  securityEvent("news_retry_requested", actor);
  return getNewsEvent(id)!;
}
export function dismissNewsEvent(id: string, actor: string) {
  const changed = database()
    .prepare(
      "UPDATE news_events SET status='dismissed',error='با تصمیم مدیر از صف انتشار خارج شد.' WHERE id=? AND status IN ('queued','error') AND (lease_until IS NULL OR lease_until<=?)",
    )
    .run(id, Date.now());
  if (!changed.changes)
    throw new CmsValidationError(
      "خبر در حال پردازش یا خارج از وضعیت قابل حذف از صف است.",
      409,
    );
  securityEvent("news_dismissed_by_owner", actor);
  return getNewsEvent(id)!;
}
export function newsDashboard(query = new URLSearchParams()) {
  return {
    now: Date.now(),
    settings: newsSettings(),
    sources: newsSources(),
    events: listNewsEvents(query),
    next: nextNewsEvent(),
    counts: database()
      .prepare(
        "SELECT status,COUNT(*) AS count FROM news_events GROUP BY status",
      )
      .all()
      .map((r) => ({ status: String(r.status), count: Number(r.count) })),
    runs: database()
      .prepare(
        "SELECT id,kind,started_at AS startedAt,finished_at AS finishedAt,source_count AS sourceCount,new_count AS newCount,error_count AS errorCount,message FROM news_runs ORDER BY started_at DESC LIMIT 30",
      )
      .all()
      .map((row) => ({ ...row })),
  };
}
