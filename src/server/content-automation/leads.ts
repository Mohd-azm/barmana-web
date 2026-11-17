import { createHash, randomUUID } from "node:crypto";
import { database, transaction } from "@/server/cms/database";
import { CmsValidationError } from "@/lib/cms/document";
import { validateArticleLead, csvCell } from "@/lib/content-automation/leads";
import {
  leadKinds,
  leadStatuses,
  type ArticleLead,
} from "@/lib/content-automation/types";
import { enqueue } from "./store";
export function allowLeadAttempt(clientKey: string, now = Date.now()) {
  transaction(() => {
    const db = database();
    db.prepare("DELETE FROM article_lead_limits WHERE expires_at<?").run(now);
    for (const [key, limit] of [
      [`attempt:${clientKey}`, 20],
      ["attempt:global", 500],
    ] as const) {
      const count = Number(
        db
          .prepare("SELECT attempts FROM article_lead_limits WHERE key=?")
          .get(key)?.attempts || 0,
      );
      if (count >= limit)
        throw new CmsValidationError(
          "درخواست‌های بیش از حد مجاز؛ کمی بعد تلاش کنید.",
          429,
        );
      db.prepare(
        "INSERT INTO article_lead_limits VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=attempts+1",
      ).run(key, now + 600000);
    }
  });
}
export function saveArticleLead(
  input: Record<string, unknown>,
  clientKey: string,
  now = Date.now(),
) {
  const allowed = [
    "requestId",
    "articleId",
    "name",
    "phone",
    "email",
    "company",
    "kind",
    "message",
    "preferredContact",
    "consent",
    "website",
    "startedAt",
  ];
  if (Object.keys(input).some((k) => !allowed.includes(k)))
    throw new CmsValidationError(
      "فیلد پشتیبانی‌نشده در درخواست وجود دارد.",
      400,
    );
  const article =
    typeof input.articleId === "string"
      ? database()
          .prepare(
            "SELECT published_snapshot FROM articles WHERE id=? AND status='published' AND deleted_at IS NULL",
          )
          .get(input.articleId)
      : null;
  if (!article?.published_snapshot)
    throw new CmsValidationError("مقاله عمومی پیدا نشد.", 404);
  const snapshot = JSON.parse(String(article.published_snapshot)),
    language = snapshot.language as "fa" | "en";
  const validated = validateArticleLead(input, language);
  if (Object.keys(validated.errors).length)
    return { status: 422, errors: validated.errors, language };
  if (
    typeof input.requestId !== "string" ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
      input.requestId,
    )
  )
    throw new CmsValidationError(
      language === "en"
        ? "Invalid request identifier."
        : "شناسه درخواست معتبر نیست.",
      400,
    );
  if (
    input.website !== "" ||
    typeof input.startedAt !== "number" ||
    now - input.startedAt < 2000 ||
    now - input.startedAt > 86400000
  )
    throw new CmsValidationError(
      language === "en"
        ? "Please review the form and try again."
        : "فرم را بررسی و دوباره تلاش کنید.",
    );
  const values = validated.values,
    fingerprint = createHash("sha256")
      .update(JSON.stringify({ ...values, articleId: input.articleId }))
      .digest("hex");
  return transaction(() => {
    const db = database(),
      existing = db
        .prepare("SELECT id,fingerprint FROM article_leads WHERE request_id=?")
        .get(input.requestId as string);
    if (existing) {
      if (existing.fingerprint !== fingerprint)
        throw new CmsValidationError(
          "شناسه قبلاً برای درخواست دیگری استفاده شده است.",
          409,
        );
      return {
        status: 200,
        id: String(existing.id),
        language,
        duplicate: true,
      };
    }
    db.prepare("DELETE FROM article_lead_limits WHERE expires_at<?").run(now);
    for (const [key, limit] of [
      [`client:${clientKey}`, 5],
      ["global", 100],
    ] as const) {
      const old = db
        .prepare("SELECT attempts FROM article_lead_limits WHERE key=?")
        .get(key);
      if (Number(old?.attempts || 0) >= limit)
        throw new CmsValidationError(
          language === "en"
            ? "Too many requests. Please try again later."
            : "تعداد درخواست‌ها بیش از حد مجاز است؛ کمی بعد تلاش کنید.",
          429,
        );
      db.prepare(
        "INSERT INTO article_lead_limits VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=attempts+1",
      ).run(key, now + 600000);
    }
    const duplicate = db
      .prepare(
        "SELECT id FROM article_leads WHERE fingerprint=? AND created_at>?",
      )
      .get(fingerprint, now - 600000);
    if (duplicate)
      return {
        status: 200,
        id: String(duplicate.id),
        language,
        duplicate: true,
      };
    const id = randomUUID();
    db.prepare(
      "INSERT INTO article_leads(id,request_id,fingerprint,article_id,article_title,article_slug,language,name,phone,email,company,kind,message,preferred_contact,consent_at,consent_version,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
    ).run(
      id,
      input.requestId as string,
      fingerprint,
      input.articleId as string,
      snapshot.title,
      snapshot.slug,
      language,
      values.name,
      values.phone,
      values.email,
      values.company,
      values.kind,
      values.message,
      values.preferredContact,
      now,
      "article-contact-v1",
      now,
    );
    db.prepare(
      "INSERT INTO article_lead_history VALUES(?, ?, NULL, 'created', ?, ?)",
    ).run(
      randomUUID(),
      id,
      "رضایت برای رسیدگی و ارتباط درباره همین درخواست ثبت شد.",
      now,
    );
    enqueue("lead_email", `lead_email:${id}`, null, id, now, now);
    return { status: 201, id, language, duplicate: false };
  });
}
function lead(row: Record<string, unknown>): ArticleLead {
  return {
    id: String(row.id),
    requestId: String(row.request_id),
    articleId: String(row.article_id),
    articleTitle: String(row.article_title),
    articleSlug: String(row.article_slug),
    language: row.language as "fa" | "en",
    name: String(row.name),
    phone: String(row.phone),
    email: String(row.email),
    company: String(row.company),
    kind: row.kind as ArticleLead["kind"],
    message: String(row.message),
    preferredContact: row.preferred_contact as ArticleLead["preferredContact"],
    consent: true,
    createdAt: Number(row.created_at),
    status: row.status as ArticleLead["status"],
    assigneeId: row.assignee_id as string | null,
    version: Number(row.version),
    emailStatus: String(row.email_status),
  };
}
export function getLead(id: string) {
  const row = database()
    .prepare("SELECT * FROM article_leads WHERE id=?")
    .get(id);
  return row ? lead(row) : null;
}
export function listLeads(query: URLSearchParams, exporting = false) {
  const status = query.get("status") || "",
    kind = query.get("kind") || "",
    q = (query.get("q") || "").trim();
  if (
    q.length > 150 ||
    (status && !Object.hasOwn(leadStatuses, status)) ||
    (kind && !Object.hasOwn(leadKinds, kind))
  )
    throw new CmsValidationError("فیلتر درخواست‌ها معتبر نیست.");
  const page = Math.max(1, Math.min(10000, Number(query.get("page")) || 1)),
    clauses: string[] = [],
    values: string[] = [];
  if (status) {
    clauses.push("status=?");
    values.push(status);
  }
  if (kind) {
    clauses.push("kind=?");
    values.push(kind);
  }
  if (q) {
    clauses.push(
      "(name LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\' OR phone LIKE ? ESCAPE '\\' OR company LIKE ? ESCAPE '\\' OR article_title LIKE ? ESCAPE '\\')",
    );
    const term = "%" + q.replace(/[\\%_]/g, "\\$&") + "%";
    values.push(term, term, term, term, term);
  }
  const where = clauses.length ? "WHERE " + clauses.join(" AND ") : "";
  const count = Number(
      database()
        .prepare(`SELECT COUNT(*) AS n FROM article_leads ${where}`)
        .get(...values)!.n,
    ),
    size = exporting ? 5000 : 25;
  const leads = database()
    .prepare(
      `SELECT * FROM article_leads ${where} ORDER BY created_at DESC,id LIMIT ? OFFSET ?`,
    )
    .all(...values, size, exporting ? 0 : (Math.floor(page) - 1) * size)
    .map(lead);
  const newCount = Number(
    database()
      .prepare("SELECT COUNT(*) AS n FROM article_leads WHERE status='new'")
      .get()!.n,
  );
  return {
    leads,
    count,
    page: Math.floor(page),
    pages: Math.ceil(count / 25),
    newCount,
    exportTruncated: exporting && count > 5000,
  };
}
export function updateLead(
  id: string,
  input: Record<string, unknown>,
  actor: string,
  now = Date.now(),
) {
  return transaction(() => {
    const current = getLead(id);
    if (!current) throw new CmsValidationError("درخواست پیدا نشد.", 404);
    if (input.version !== current.version)
      throw new CmsValidationError(
        "درخواست در پنجره دیگری تغییر کرده است.",
        409,
      );
    const status =
        input.status === undefined ? current.status : String(input.status),
      note = typeof input.note === "string" ? input.note.trim() : "";
    const assignee =
      input.assigneeId === null
        ? null
        : typeof input.assigneeId === "string"
          ? input.assigneeId
          : current.assigneeId;
    if (
      !Object.hasOwn(leadStatuses, status) ||
      note.length > 4000 ||
      /[\u0000-\u0008]/.test(note) ||
      (assignee &&
        !database().prepare("SELECT id FROM users WHERE id=?").get(assignee))
    )
      throw new CmsValidationError("وضعیت، مسئول یا یادداشت معتبر نیست.");
    database()
      .prepare(
        "UPDATE article_leads SET status=?,assignee_id=?,version=version+1 WHERE id=?",
      )
      .run(status, assignee, id);
    database()
      .prepare("INSERT INTO article_lead_history VALUES(?,?,?,?,?,?)")
      .run(
        randomUUID(),
        id,
        actor,
        status !== current.status ? "status_changed" : "note_added",
        note || leadStatuses[status as keyof typeof leadStatuses],
        now,
      );
    return { lead: getLead(id), history: leadHistory(id) };
  });
}
export function leadHistory(id: string) {
  return database()
    .prepare(
      "SELECT h.id,h.event,h.note,h.created_at,u.display_name AS actor FROM article_lead_history h LEFT JOIN users u ON u.id=h.actor_id WHERE h.lead_id=? ORDER BY h.created_at DESC,h.id LIMIT 200",
    )
    .all(id)
    .map((r) => ({ ...r }));
}
export function retryLeadEmail(
  id: string,
  actor: string,
  confirmedUncertain: boolean,
  now = Date.now(),
) {
  return transaction(() => {
    const current = getLead(id);
    if (!current) throw new CmsValidationError("درخواست پیدا نشد.", 404);
    if (current.emailStatus === "uncertain" && !confirmedUncertain)
      throw new CmsValidationError(
        "ابتدا صندوق مقصد و احتمال ارسال قبلی را بررسی و تأیید کنید.",
        409,
      );
    if (!["not_connected", "uncertain"].includes(current.emailStatus))
      throw new CmsValidationError(
        "این اعلان ارسال شده یا در صف رسیدگی است.",
        409,
      );
    const changed = database()
      .prepare(
        "UPDATE content_jobs SET state='queued',attempts=0,available_at=?,error=NULL,lease_token=NULL,lease_until=NULL,updated_at=? WHERE lead_id=? AND kind='lead_email' AND state IN ('blocked','failed')",
      )
      .run(now, now, id);
    if (!changed.changes)
      throw new CmsValidationError(
        "اعلان قابل تلاش مجدد نیست؛ وضعیت صف را به‌روزرسانی کنید.",
        409,
      );
    database()
      .prepare(
        "UPDATE article_leads SET email_status='pending',version=version+1 WHERE id=?",
      )
      .run(id);
    database()
      .prepare("INSERT INTO article_lead_history VALUES(?,?,?,?,?,?)")
      .run(
        randomUUID(),
        id,
        actor,
        "email_retry",
        current.emailStatus === "uncertain"
          ? "مدیر پس از بررسی صندوق مقصد، تلاش دوباره اعلان با نتیجه نامشخص را تأیید کرد."
          : "اعلان ایمیل با درخواست مدیر دوباره در صف قرار گرفت.",
        now,
      );
    return { lead: getLead(id), history: leadHistory(id) };
  });
}
export function leadsCsv(query: URLSearchParams) {
  const data = listLeads(query, true);
  return (
    "\uFEFF" +
    [
      [
        "شناسه",
        "نام",
        "تلفن",
        "ایمیل",
        "مجموعه",
        "نوع درخواست",
        "متن",
        "روش ارتباط",
        "وضعیت",
        "عنوان مقاله",
        "زبان",
        "تاریخ ثبت",
      ],
      ...data.leads.map((l) => [
        l.id,
        l.name,
        l.phone,
        l.email,
        l.company,
        leadKinds[l.kind],
        l.message,
        l.preferredContact,
        leadStatuses[l.status],
        l.articleTitle,
        l.language,
        new Date(l.createdAt).toISOString(),
      ]),
    ]
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n")
  );
}
