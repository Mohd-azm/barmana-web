import { createHash, randomUUID } from "node:crypto";
import { database, transaction } from "@/server/cms/database";
import { CmsValidationError } from "@/lib/cms/document";
import {
  zones,
  type Campaign,
  type ContentTopic,
  type ProductionArtifact,
  type TopicInput,
} from "@/lib/content-automation/types";
import {
  addDays,
  localDate,
  nextSlot,
  validDate,
  zonedTime,
} from "@/lib/content-automation/time";
import { normalizeTopic } from "@/lib/content-automation/topics";
import type { ArticleLanguage } from "@/lib/cms/types";
type Row = Record<string, unknown>;
export function event(
  topicId: string | null,
  jobId: string | null,
  name: string,
  detail: string,
  now = Date.now(),
) {
  database()
    .prepare(
      "INSERT INTO content_events(topic_id,job_id,event,detail,created_at) VALUES(?,?,?,?,?)",
    )
    .run(topicId, jobId, name, detail.slice(0, 1000), now);
  database()
    .prepare(
      "DELETE FROM content_events WHERE id NOT IN (SELECT id FROM content_events ORDER BY id DESC LIMIT 5000)",
    )
    .run();
}
export function campaigns(): Campaign[] {
  return database()
    .prepare("SELECT * FROM content_campaigns ORDER BY language DESC")
    .all()
    .map((r) => ({
      language: r.language as ArticleLanguage,
      timezone: String(r.timezone),
      clock: String(r.clock),
      active: Boolean(r.active),
      startDate: r.start_date as string | null,
      endDate: r.end_date as string | null,
      authorId: r.author_id as string | null,
      dailyBudgetMicros: Number(r.daily_budget),
      monthlyBudgetMicros: Number(r.monthly_budget),
      articleBudgetMicros: Number(r.article_budget),
      version: Number(r.version),
    }));
}
export function campaign(language: ArticleLanguage) {
  return campaigns().find((c) => c.language === language)!;
}
export function topicRecord(id: string) {
  return database()
    .prepare("SELECT * FROM content_topics WHERE id=?")
    .get(id) as Row | undefined;
}
export function artifactFor(row: Row): ProductionArtifact {
  return JSON.parse(String(row.artifact));
}
export function enqueue(
  kind: string,
  key: string,
  topicId: string | null,
  leadId: string | null,
  at: number,
  now = Date.now(),
) {
  database()
    .prepare(
      "INSERT OR IGNORE INTO content_jobs(id,dedupe_key,kind,topic_id,lead_id,state,stage,available_at,created_at,updated_at) VALUES(?,?,?,?,?,'queued',?,?,?,?)",
    )
    .run(
      randomUUID(),
      key,
      kind,
      topicId,
      leadId,
      kind === "prepare" ? "research" : kind,
      at,
      now,
      now,
    );
}
export function importTopics(inputs: TopicInput[], now = Date.now()) {
  if (!inputs.length || inputs.length > 500)
    throw new CmsValidationError("تعداد موضوعات معتبر نیست.");
  return transaction(() => {
    let added = 0,
      duplicates = 0;
    const db = database();
    for (const input of [...inputs].sort(
      (a, b) => (a.order || 10000) - (b.order || 10000),
    )) {
      const key = createHash("sha256")
        .update(input.language + ":" + normalizeTopic(input.title))
        .digest("hex");
      if (
        db.prepare("SELECT id FROM content_topics WHERE topic_key=?").get(key)
      ) {
        duplicates++;
        continue;
      }
      const position = Number(
        db
          .prepare(
            "SELECT COALESCE(MAX(position),0)+1 AS n FROM content_topics WHERE language=?",
          )
          .get(input.language)!.n,
      );
      db.prepare(
        "INSERT INTO content_topics(id,title,language,topic_key,category_hint,position,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)",
      ).run(
        randomUUID(),
        input.title,
        input.language,
        key,
        input.category || "",
        position,
        now,
        now,
      );
      added++;
    }
    for (const c of campaigns()) if (c.active) planLanguage(c.language, now);
    event(
      null,
      null,
      "topics_imported",
      `افزوده: ${added}؛ موجود: ${duplicates}`,
      now,
    );
    return { added, duplicates };
  });
}
export function planLanguage(
  language: ArticleLanguage,
  now = Date.now(),
  startDay?: string,
) {
  const db = database(),
    c = campaign(language);
  const rows = db
    .prepare(
      "SELECT id,scheduled_at,status FROM content_topics WHERE language=? AND status NOT IN ('published','removed') ORDER BY position",
    )
    .all(language);
  let day = startDay || c.startDate || nextSlot(now, c.clock, c.timezone).day;
  if (zonedTime(day, c.clock, c.timezone) <= now)
    day = nextSlot(now, c.clock, c.timezone).day;
  for (const row of rows) {
    while (
      db
        .prepare(
          "SELECT topic_id FROM content_publications WHERE language=? AND local_day=?",
        )
        .get(language, day)
    )
      day = addDays(day);
    if (c.endDate && day > c.endDate) {
      db.prepare(
        "UPDATE content_topics SET status='blocked',error=?,scheduled_at=NULL,updated_at=? WHERE id=?",
      ).run("تاریخ پایان کمپین پیش از این نوبت است.", now, String(row.id));
      db.prepare(
        "UPDATE content_jobs SET state='blocked',error=?,updated_at=? WHERE topic_id=? AND state NOT IN ('completed','running','cancelled')",
      ).run("تاریخ پایان کمپین", now, String(row.id));
      continue;
    }
    const at = zonedTime(day, c.clock, c.timezone);
    db.prepare(
      "UPDATE content_topics SET status=CASE WHEN stage='ready' THEN 'ready' ELSE 'queued' END,error=NULL WHERE id=? AND error='تاریخ پایان کمپین پیش از این نوبت است.'",
    ).run(String(row.id));
    db.prepare(
      "UPDATE content_topics SET scheduled_at=?,original_scheduled_at=COALESCE(original_scheduled_at,?),updated_at=? WHERE id=?",
    ).run(at, at, now, String(row.id));
    enqueue(
      "prepare",
      `prepare:${row.id}`,
      String(row.id),
      null,
      Math.max(now, at - 86400000),
      now,
    );
    enqueue("publish", `publish:${row.id}`, String(row.id), null, at, now);
    db.prepare(
      "UPDATE content_jobs SET state='queued',attempts=0,error=NULL WHERE topic_id=? AND state='blocked' AND error='تاریخ پایان کمپین'",
    ).run(String(row.id));
    db.prepare(
      "UPDATE content_jobs SET available_at=?,updated_at=? WHERE topic_id=? AND kind='prepare' AND state IN ('queued','retry')",
    ).run(Math.max(now, at - 86400000), now, String(row.id));
    db.prepare(
      "UPDATE content_jobs SET available_at=?,updated_at=? WHERE topic_id=? AND kind='publish' AND state IN ('queued','retry')",
    ).run(at, now, String(row.id));
    day = addDays(day);
  }
}
export function updateCampaign(
  language: ArticleLanguage,
  input: Record<string, unknown>,
  actor: string,
  now = Date.now(),
) {
  return transaction(() => {
    const c = campaign(language);
    if (!c || input.version !== c.version)
      throw new CmsValidationError(
        "تنظیمات در پنجره دیگری تغییر کرده است.",
        409,
      );
    const clock = typeof input.clock === "string" ? input.clock : c.clock;
    const start =
      input.startDate === null
        ? null
        : typeof input.startDate === "string" && input.startDate
          ? input.startDate
          : c.startDate;
    const end =
      input.endDate === null
        ? null
        : typeof input.endDate === "string" && input.endDate
          ? input.endDate
          : c.endDate;
    if (
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(clock) ||
      (start && !validDate(start)) ||
      (end && !validDate(end)) ||
      (start && end && end < start)
    )
      throw new CmsValidationError("تاریخ و ساعت کمپین را بررسی کنید.");
    const amounts = [
      "dailyBudgetMicros",
      "monthlyBudgetMicros",
      "articleBudgetMicros",
    ].map((k) => (input[k] === undefined ? c[k as keyof Campaign] : input[k]));
    if (
      amounts.some(
        (n) =>
          typeof n !== "number" ||
          !Number.isSafeInteger(n) ||
          n < 0 ||
          n > 10000000000,
      )
    )
      throw new CmsValidationError("سقف هزینه معتبر نیست.");
    if (typeof input.active !== "boolean" && input.active !== undefined)
      throw new CmsValidationError("وضعیت کمپین معتبر نیست.");
    const active = input.active === undefined ? c.active : input.active;
    if (
      active &&
      !database()
        .prepare(
          "SELECT id FROM content_topics WHERE language=? AND status NOT IN ('published','removed') LIMIT 1",
        )
        .get(language)
    )
      throw new CmsValidationError(
        "موضوعی برای انتشار باقی نمانده است؛ عنوان تازه‌ای خودکار ایجاد نمی‌شود.",
      );
    const author =
      typeof input.authorId === "string" ? input.authorId : c.authorId || actor;
    if (
      !database()
        .prepare("SELECT id FROM users WHERE id=? AND must_change_password=0")
        .get(author)
    )
      throw new CmsValidationError(
        "نویسنده باید حساب مدیر فعال با رمز تغییرکرده داشته باشد.",
      );
    if (active && amounts.some((n) => Number(n) <= 0))
      throw new CmsValidationError(
        "برای فعال‌سازی، سقف هزینه مثبت روزانه، ماهانه و هر مقاله را ثبت کنید.",
      );
    const actualStart =
      start || (active ? addDays(localDate(now, c.timezone)) : null);
    if (active && end && actualStart && end < actualStart)
      throw new CmsValidationError("تاریخ پایان پیش از شروع است.");
    database()
      .prepare(
        "UPDATE content_campaigns SET clock=?,active=?,start_date=?,end_date=?,author_id=?,daily_budget=?,monthly_budget=?,article_budget=?,version=version+1,updated_at=? WHERE language=?",
      )
      .run(
        clock,
        active ? 1 : 0,
        actualStart,
        end,
        author,
        amounts[0] as number,
        amounts[1] as number,
        amounts[2] as number,
        now,
        language,
      );
    if (active) {
      planLanguage(language, now);
      if (!c.active)
        database()
          .prepare(
            "UPDATE content_jobs SET state='queued',error=NULL,available_at=MAX(available_at,?),updated_at=? WHERE topic_id IN (SELECT id FROM content_topics WHERE language=? AND status NOT IN ('published','removed')) AND state='blocked' AND error='کمپین متوقف است.'",
          )
          .run(now, now, language);
    }
    event(
      null,
      null,
      active ? "campaign_enabled" : "campaign_paused",
      `${language} · ${clock} · ${zones[language]}`,
      now,
    );
    return campaign(language);
  });
}
export function reconcileMissed(now = Date.now()) {
  // A human can still publish through the original CMS. Adopt that explicit
  // action rather than generating a second article or overwriting the editor.
  const manual = database()
    .prepare(
      "SELECT t.id,t.language,t.scheduled_at,t.original_scheduled_at,a.id AS article_id,a.published_snapshot FROM content_topics t JOIN articles a ON a.id=t.article_id WHERE t.status NOT IN ('published','removed') AND a.status='published' AND a.deleted_at IS NULL AND a.published_snapshot IS NOT NULL LIMIT 100",
    )
    .all();
  for (const row of manual) {
    const snapshot = JSON.parse(String(row.published_snapshot)),
      at = Date.parse(snapshot.publishedAt);
    if (!Number.isFinite(at)) continue;
    transaction(() => {
      const c = campaign(row.language as ArticleLanguage);
      database()
        .prepare(
          "INSERT OR IGNORE INTO content_publications VALUES(?,?,?,?,?,?,?,'cms_manual')",
        )
        .run(
          String(row.id),
          String(row.article_id),
          c.language,
          localDate(at, c.timezone),
          Number(row.scheduled_at || at),
          at,
          Math.max(
            0,
            at - Number(row.original_scheduled_at || row.scheduled_at || at),
          ),
        );
      database()
        .prepare(
          "UPDATE content_topics SET status='published',published_at=?,updated_at=?,error=NULL WHERE id=?",
        )
        .run(at, now, String(row.id));
      database()
        .prepare(
          "UPDATE content_jobs SET state='completed',finished_at=?,lease_token=NULL,lease_until=NULL WHERE topic_id=? AND kind IN ('prepare','publish')",
        )
        .run(now, String(row.id));
      event(
        String(row.id),
        null,
        "cms_manual_publication",
        "انتشار صریح مدیر در CMS شناسایی شد؛ انتشار دوباره انجام نمی‌شود.",
        now,
      );
      if (
        !database()
          .prepare(
            "SELECT id FROM content_topics WHERE language=? AND status NOT IN ('published','removed') LIMIT 1",
          )
          .get(c.language)
      )
        database()
          .prepare(
            "UPDATE content_campaigns SET active=0,version=version+1 WHERE language=?",
          )
          .run(c.language);
    });
  }
  for (const c of campaigns().filter((c) => c.active)) {
    if (c.endDate && localDate(now, c.timezone) > c.endDate) {
      transaction(() => {
        database()
          .prepare(
            "UPDATE content_campaigns SET active=0,version=version+1,updated_at=? WHERE language=?",
          )
          .run(now, c.language);
        event(
          null,
          null,
          "campaign_ended",
          `${c.language} · تاریخ پایان محلی کمپین گذشته است؛ صف حفظ و انتشار متوقف شد.`,
          now,
        );
      });
      continue;
    }
    const missed = database()
      .prepare(
        "SELECT id,scheduled_at FROM content_topics WHERE language=? AND status NOT IN ('published','removed') AND scheduled_at IS NOT NULL AND scheduled_at<? ORDER BY position LIMIT 1",
      )
      .get(c.language, now - 3600000);
    if (missed)
      transaction(() => {
        planLanguage(c.language, now, nextSlot(now, c.clock, c.timezone).day);
        event(
          String(missed.id),
          null,
          "missed_slot_deferred",
          "نوبت بیش از یک ساعت گذشته بود؛ صف به نوبت‌های آینده منتقل شد و انتشار انبوه انجام نشد.",
          now,
        );
      });
  }
}
export function changeTopic(id: string, action: string, now = Date.now()) {
  return transaction(() => {
    const row = topicRecord(id);
    if (!row) throw new CmsValidationError("موضوع پیدا نشد.", 404);
    if (row.status === "published")
      throw new CmsValidationError("موضوع منتشرشده از CMS مدیریت می‌شود.");
    const language = row.language as ArticleLanguage;
    if (action === "remove") {
      database()
        .prepare(
          "UPDATE content_topics SET status='removed',updated_at=? WHERE id=?",
        )
        .run(now, id);
      database()
        .prepare(
          "UPDATE content_jobs SET state='cancelled',lease_token=NULL,lease_until=NULL,updated_at=? WHERE topic_id=? AND state!='completed'",
        )
        .run(now, id);
    } else if (action === "retry") {
      if (
        !row.scheduled_at &&
        database()
          .prepare("SELECT id FROM content_jobs WHERE topic_id=? LIMIT 1")
          .get(id)
      )
        throw new CmsValidationError(
          "ابتدا تاریخ شروع یا پایان کمپین را اصلاح و نوبت معتبر تعیین کنید.",
        );
      database()
        .prepare(
          "UPDATE content_topics SET status=CASE WHEN stage='ready' THEN 'ready' ELSE 'queued' END,error=NULL,updated_at=? WHERE id=?",
        )
        .run(now, id);
      database()
        .prepare(
          "UPDATE content_jobs SET state='queued',attempts=0,error=NULL,available_at=CASE WHEN kind='publish' THEN (SELECT scheduled_at FROM content_topics WHERE id=?) ELSE ? END,updated_at=? WHERE topic_id=? AND state IN ('blocked','failed','retry','cancelled')",
        )
        .run(id, now, now, id);
    } else if (action === "up" || action === "down") {
      const other = database()
        .prepare(
          `SELECT id,position FROM content_topics WHERE language=? AND status NOT IN ('published','removed') AND position${action === "up" ? "<" : ">"}? ORDER BY position ${action === "up" ? "DESC" : "ASC"} LIMIT 1`,
        )
        .get(language, Number(row.position));
      if (other) {
        database()
          .prepare("UPDATE content_topics SET position=-1 WHERE id=?")
          .run(id);
        database()
          .prepare("UPDATE content_topics SET position=? WHERE id=?")
          .run(Number(row.position), String(other.id));
        database()
          .prepare("UPDATE content_topics SET position=? WHERE id=?")
          .run(Number(other.position), id);
      }
    } else if (action === "defer") {
      const c = campaign(language),
        start = row.scheduled_at
          ? addDays(localDate(Number(row.scheduled_at), c.timezone))
          : addDays(localDate(now, c.timezone), 2);
      const pending = database()
        .prepare(
          "SELECT id FROM content_topics WHERE language=? AND status NOT IN ('published','removed') AND position>=? ORDER BY position",
        )
        .all(language, Number(row.position));
      let day = start;
      for (const topic of pending) {
        if (c.endDate && day > c.endDate)
          throw new CmsValidationError("تأخیر از پایان کمپین عبور می‌کند.");
        const at = zonedTime(day, c.clock, c.timezone);
        database()
          .prepare(
            "UPDATE content_topics SET scheduled_at=?,updated_at=? WHERE id=?",
          )
          .run(at, now, String(topic.id));
        database()
          .prepare(
            "UPDATE content_jobs SET available_at=?,updated_at=? WHERE topic_id=? AND kind='publish' AND state IN ('queued','retry','blocked')",
          )
          .run(at, now, String(topic.id));
        day = addDays(day);
      }
    } else throw new CmsValidationError("عملیات پشتیبانی نمی‌شود.");
    if (
      (action === "up" || action === "down" || action === "remove") &&
      campaign(language).active
    )
      planLanguage(language, now);
    event(id, null, `topic_${action}`, "عملیات مدیر روی صف ثبت شد.", now);
  });
}
export function topics(): ContentTopic[] {
  return database()
    .prepare(
      "SELECT t.*,i.indexed,i.checked_at,i.clicks,i.impressions,a.status AS article_status,a.deleted_at AS article_deleted,a.published_snapshot AS article_snapshot,(SELECT COUNT(*) FROM article_leads l WHERE l.article_id=t.article_id) AS leads FROM content_topics t LEFT JOIN content_indexing i ON i.article_id=t.article_id LEFT JOIN articles a ON a.id=t.article_id ORDER BY t.language DESC,t.position LIMIT 1000",
    )
    .all()
    .map((r) => {
      const a = artifactFor(r);
      const snapshot = r.article_snapshot
        ? JSON.parse(String(r.article_snapshot))
        : null;
      return {
        id: String(r.id),
        title: String(r.title),
        language: r.language as ArticleLanguage,
        order: Number(r.position),
        status: r.status as ContentTopic["status"],
        stage: r.stage as ContentTopic["stage"],
        scheduledAt: r.scheduled_at as number | null,
        originalScheduledAt: r.original_scheduled_at as number | null,
        publishedAt: r.published_at as number | null,
        articleId: r.article_id as string | null,
        error: r.error as string | null,
        quality: a.quality || null,
        sitemapIncluded: Boolean(
          r.article_status === "published" &&
          !r.article_deleted &&
          snapshot &&
          !snapshot.seo.noindex,
        ),
        indexed: r.indexed === null ? null : Boolean(r.indexed),
        indexCheckedAt: r.checked_at as number | null,
        clicks: r.clicks as number | null,
        impressions: r.impressions as number | null,
        leads: Number(r.leads),
      };
    });
}
export function queueSnapshot() {
  const heartbeat = database()
    .prepare(
      "SELECT last_tick,last_success,error FROM content_heartbeat WHERE id='scheduler'",
    )
    .get();
  return {
    campaigns: campaigns(),
    topics: topics(),
    jobs: database()
      .prepare(
        "SELECT id,kind,topic_id,state,stage,available_at,attempts,started_at,finished_at,error FROM content_jobs ORDER BY updated_at DESC LIMIT 100",
      )
      .all()
      .map((r) => ({ ...r })),
    events: database()
      .prepare("SELECT * FROM content_events ORDER BY id DESC LIMIT 100")
      .all()
      .map((r) => ({ ...r })),
    heartbeat: heartbeat ? { ...heartbeat } : null,
  };
}
