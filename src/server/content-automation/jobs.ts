import { randomUUID } from "node:crypto";
import { database, transaction } from "@/server/cms/database";
import { getArticle, saveArticle } from "@/server/cms/articles";
import { AutomationError } from "./provider";
import { artifactFor, campaign, event, topicRecord } from "./store";
import { qualityGate } from "./quality";
import { localDate } from "@/lib/content-automation/time";
import type {
  GenerationStage,
  ProductionArtifact,
} from "@/lib/content-automation/types";
export interface ClaimedJob {
  id: string;
  kind: string;
  topicId: string | null;
  leadId: string | null;
  token: string;
  attempts: number;
}
const lease = 90000;
export function claimJob(kinds: string[], now = Date.now()): ClaimedJob | null {
  return transaction(() => {
    const db = database();
    db.prepare(
      "UPDATE article_leads SET email_status='uncertain' WHERE id IN (SELECT lead_id FROM content_jobs WHERE kind='lead_email' AND state='running' AND lease_until<?)",
    ).run(now);
    db.prepare(
      "UPDATE content_jobs SET state='blocked',error='ارسال ایمیل هنگام توقف اجرا نتیجه نامشخص داشت؛ پیش از تکرار صندوق مقصد بررسی شود.',lease_token=NULL,lease_until=NULL,updated_at=? WHERE kind='lead_email' AND state='running' AND lease_until<?",
    ).run(now, now);
    db.prepare(
      "UPDATE content_jobs SET state=CASE WHEN attempts>=4 THEN 'failed' ELSE 'retry' END,lease_token=NULL,lease_until=NULL,available_at=?,error=?,updated_at=? WHERE state='running' AND lease_until<?",
    ).run(
      now,
      "اجرای قبلی متوقف شد؛ صف پایدار برای ادامه بازیابی شد.",
      now,
      now,
    );
    db.prepare(
      "UPDATE content_topics SET status='failed',error='تعداد تلاش‌ها پس از توقف اجرا به سقف رسید.' WHERE status='producing' AND id IN (SELECT topic_id FROM content_jobs WHERE kind='prepare' AND state='failed')",
    ).run();
    const placeholders = kinds.map(() => "?").join(",");
    const row = db
      .prepare(
        `SELECT j.* FROM content_jobs j LEFT JOIN content_topics t ON t.id=j.topic_id LEFT JOIN content_campaigns c ON c.language=t.language WHERE j.kind IN (${placeholders}) AND j.state IN ('queued','retry') AND j.available_at<=? AND j.attempts<4 AND (j.topic_id IS NULL OR (c.active=1 AND t.status NOT IN ('published','removed'))) ORDER BY j.available_at,j.created_at LIMIT 1`,
      )
      .get(...kinds, now);
    if (!row) return null;
    const token = randomUUID();
    const changed = db
      .prepare(
        "UPDATE content_jobs SET state='running',lease_token=?,lease_until=?,attempts=attempts+1,started_at=COALESCE(started_at,?),updated_at=? WHERE id=? AND state IN ('queued','retry')",
      )
      .run(token, now + lease, now, now, String(row.id));
    if (!changed.changes) return null;
    return {
      id: String(row.id),
      kind: String(row.kind),
      topicId: row.topic_id as string | null,
      leadId: row.lead_id as string | null,
      token,
      attempts: Number(row.attempts) + 1,
    };
  });
}
export function ownsJob(job: ClaimedJob) {
  const row = database()
    .prepare("SELECT state,lease_token FROM content_jobs WHERE id=?")
    .get(job.id);
  return row?.state === "running" && row.lease_token === job.token;
}
export function guardJob(job: ClaimedJob, requireActive = true) {
  if (!ownsJob(job))
    throw new AutomationError("lease_lost", "این اجرا دیگر مالک Job نیست.");
  if (job.topicId) {
    const row = topicRecord(job.topicId);
    if (!row || row.status === "removed")
      throw new AutomationError("removed", "موضوع از صف خارج شده است.");
    if (requireActive && !campaign(row.language as "fa" | "en").active)
      throw new AutomationError("paused", "کمپین متوقف است.");
    if (requireActive && job.kind === "prepare" && !row.scheduled_at)
      throw new AutomationError(
        "no_slot",
        "نوبت مجاز برای تولید این موضوع موجود نیست.",
      );
  }
}
export function renewJob(job: ClaimedJob, now = Date.now()) {
  database()
    .prepare(
      "UPDATE content_jobs SET lease_until=?,updated_at=? WHERE id=? AND state='running' AND lease_token=?",
    )
    .run(now + lease, now, job.id, job.token);
}
export function checkpoint(
  job: ClaimedJob,
  stage: GenerationStage,
  artifact: ProductionArtifact,
  now = Date.now(),
) {
  transaction(() => {
    guardJob(job, false);
    database()
      .prepare(
        "UPDATE content_topics SET artifact=?,stage=?,status='producing',error=NULL,updated_at=? WHERE id=?",
      )
      .run(JSON.stringify(artifact), stage, now, job.topicId!);
    database()
      .prepare(
        "UPDATE content_jobs SET stage=?,updated_at=? WHERE id=? AND lease_token=?",
      )
      .run(stage, now, job.id, job.token);
    event(job.topicId, job.id, `stage_${stage}`, "مرحله ذخیره شد.", now);
  });
}
export function finishJob(job: ClaimedJob, now = Date.now()) {
  database()
    .prepare(
      "UPDATE content_jobs SET state='completed',lease_token=NULL,lease_until=NULL,finished_at=?,updated_at=?,error=NULL WHERE id=? AND lease_token=?",
    )
    .run(now, now, job.id, job.token);
}
export function failJob(job: ClaimedJob, error: unknown, now = Date.now()) {
  if (!ownsJob(job)) return;
  const expected = error instanceof AutomationError,
    temporary = expected && error.retryable && job.attempts < 4;
  const detail = expected
    ? error.message
    : "خروجی یا وضعیت داخلی معتبر نیست؛ جزئیات را بدون داده حساس بررسی کنید.";
  const state = temporary ? "retry" : job.attempts >= 4 ? "failed" : "blocked";
  const delay = [60000, 300000, 900000, 1800000][Math.min(job.attempts - 1, 3)];
  transaction(() => {
    database()
      .prepare(
        "UPDATE content_jobs SET state=?,available_at=?,error=?,lease_token=NULL,lease_until=NULL,updated_at=? WHERE id=? AND lease_token=?",
      )
      .run(state, now + delay, detail.slice(0, 1000), now, job.id, job.token);
    if (job.topicId && job.kind === "prepare")
      database()
        .prepare(
          "UPDATE content_topics SET status=?,error=?,updated_at=? WHERE id=? AND status NOT IN ('published','removed')",
        )
        .run(
          state === "failed" ? "failed" : "blocked",
          detail.slice(0, 1000),
          now,
          job.topicId,
        );
    event(
      job.topicId,
      job.id,
      expected ? error.code : "internal_error",
      detail,
      now,
    );
  });
}
export function publishTopic(
  id: string,
  now = Date.now(),
  manual = false,
  job?: ClaimedJob,
) {
  return transaction(() => {
    if (job) guardJob(job);
    const row = topicRecord(id);
    if (!row) throw new AutomationError("topic_missing", "موضوع پیدا نشد.");
    const existing = database()
      .prepare("SELECT article_id FROM content_publications WHERE topic_id=?")
      .get(id);
    if (existing) {
      database()
        .prepare("UPDATE content_topics SET status='published' WHERE id=?")
        .run(id);
      if (job) finishJob(job, now);
      return { articleId: String(existing.article_id), alreadyPublished: true };
    }
    const c = campaign(row.language as "fa" | "en");
    if (!manual && !c.active)
      throw new AutomationError("paused", "کمپین متوقف است.");
    if (!row.scheduled_at || (!manual && Number(row.scheduled_at) > now))
      throw new AutomationError("not_due", "زمان انتشار نرسیده است.", true);
    if (!manual && now - Number(row.scheduled_at) > 3600000)
      throw new AutomationError(
        "missed_slot",
        "نوبت انتشار گذشته است و باید به آینده منتقل شود.",
      );
    const today = localDate(now, c.timezone);
    if (c.endDate && today > c.endDate)
      throw new AutomationError(
        "campaign_end",
        "کمپین به تاریخ پایان رسیده است.",
      );
    if (
      database()
        .prepare(
          "SELECT topic_id FROM content_publications WHERE language=? AND local_day=?",
        )
        .get(c.language, today)
    )
      throw new AutomationError(
        "daily_limit",
        "یک مقاله این زبان در روز محلی جاری منتشر شده است.",
      );
    const artifact = artifactFor(row),
      article = row.article_id ? getArticle(String(row.article_id)) : null;
    const gate = qualityGate(
      { title: String(row.title), language: c.language },
      artifact,
      article,
      now,
    );
    if (
      row.status !== "ready" ||
      !article ||
      row.article_version !== article.version ||
      !gate.passed ||
      gate.fingerprint !== row.quality_fingerprint
    )
      throw new AutomationError(
        "quality_failed",
        "نسخه آماده یا کنترل کیفیت معتبر نیست؛ مقاله ناقص منتشر نمی‌شود.",
      );
    if (
      !c.authorId ||
      !database()
        .prepare("SELECT id FROM users WHERE id=? AND must_change_password=0")
        .get(c.authorId)
    )
      throw new AutomationError(
        "author_unavailable",
        "نویسنده مجاز برای انتشار موجود نیست.",
      );
    const published = saveArticle(
      {
        ...article,
        tagIds: article.tags.map((t) => t.id),
        intent: "publish",
        version: article.version,
      },
      c.authorId,
      article.id,
    );
    database()
      .prepare(
        "INSERT INTO content_publications(topic_id,article_id,language,local_day,scheduled_at,published_at,delay_ms,mode) VALUES(?,?,?,?,?,?,?,?)",
      )
      .run(
        id,
        published.id,
        c.language,
        today,
        Number(row.scheduled_at),
        now,
        Math.max(
          0,
          now - Number(row.original_scheduled_at || row.scheduled_at),
        ),
        manual ? "manual" : "scheduled",
      );
    database()
      .prepare(
        "UPDATE content_topics SET status='published',published_at=?,updated_at=?,error=NULL WHERE id=?",
      )
      .run(now, now, id);
    database()
      .prepare(
        "UPDATE content_jobs SET state='completed',finished_at=?,updated_at=?,lease_token=NULL,lease_until=NULL WHERE topic_id=? AND kind='publish'",
      )
      .run(now, now, id);
    event(
      id,
      job?.id || null,
      "published",
      `انتشار ${manual ? "دستی" : "زمان‌بندی‌شده"}؛ تأخیر ${Math.max(0, now - Number(row.original_scheduled_at || row.scheduled_at))} میلی‌ثانیه`,
      now,
    );
    if (
      !database()
        .prepare(
          "SELECT id FROM content_topics WHERE language=? AND status NOT IN ('published','removed') LIMIT 1",
        )
        .get(c.language)
    ) {
      database()
        .prepare(
          "UPDATE content_campaigns SET active=0,version=version+1,updated_at=? WHERE language=?",
        )
        .run(now, c.language);
      event(
        id,
        job?.id || null,
        "topic_list_completed",
        "فهرست تمام شد؛ کمپین متوقف شد و عنوان تازه ساخته نشد.",
        now,
      );
    }
    return { articleId: published.id, alreadyPublished: false };
  });
}
