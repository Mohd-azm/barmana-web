import { database } from "@/server/cms/database";
import { runNewsPoll } from "@/server/news/ingestion";
import {
  mailIsConfigured,
  sendContactEmail,
} from "@/server/contact/mail-transport";
import { leadKinds } from "@/lib/content-automation/types";
import { articlePath } from "@/lib/cms/slug";
import { getArticle } from "@/server/cms/articles";
import {
  claimJob,
  failJob,
  finishJob,
  publishTopic,
  renewJob,
  type ClaimedJob,
} from "./jobs";
import {
  AutomationError,
  createContentProvider,
  type ContentProvider,
} from "./provider";
import { produceTopic, verifyTopicFiles } from "./pipeline";
import { campaigns, enqueue, reconcileMissed } from "./store";
import { getLead } from "./leads";
import { inspectArticle, searchConsoleState } from "./search-console";
import type { SourceEvidence } from "@/lib/content-automation/types";
export interface WorkerDependencies {
  provider?: (topicId: string) => ContentProvider;
  verifySource?: (url: string) => Promise<SourceEvidence>;
  notify?: typeof sendContactEmail;
  mailConfigured?: () => boolean;
  now?: () => number;
}
export function heartbeat(
  id: string,
  error: string | null = null,
  now = Date.now(),
  success = false,
) {
  database()
    .prepare(
      "INSERT INTO content_heartbeat(id,last_tick,last_success,error) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET last_tick=excluded.last_tick,last_success=CASE WHEN excluded.last_success IS NULL THEN content_heartbeat.last_success ELSE excluded.last_success END,error=excluded.error",
    )
    .run(id, now, success ? now : null, error);
}
async function notifyLead(job: ClaimedJob, deps: WorkerDependencies) {
  const lead = getLead(job.leadId!);
  if (!lead) {
    finishJob(job);
    return;
  }
  if (!(deps.mailConfigured || mailIsConfigured)()) {
    database()
      .prepare(
        "UPDATE article_leads SET email_status='not_connected' WHERE id=?",
      )
      .run(lead.id);
    throw new AutomationError(
      "mail_unavailable",
      "سرویس ایمیل متصل نیست؛ درخواست در پنل ذخیره شده است.",
    );
  }
  try {
    await (deps.notify || sendContactEmail)({
      values: {
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        service: lead.kind,
        message: lead.message,
      },
      kind: lead.kind === "consultation" ? "consultation" : "project",
      sourcePath: articlePath(
        lead.articleSlug,
        getArticle(lead.articleId)?.kind,
      ),
      requestId: lead.id,
      extraRows: [
        ["عنوان مقاله", lead.articleTitle],
        ["زبان مقاله", lead.language],
        ["نام مجموعه", lead.company || "وارد نشده"],
        ["نوع درخواست مقاله", leadKinds[lead.kind]],
        [
          "روش ارتباط ترجیحی",
          lead.preferredContact === "email" ? "ایمیل" : "تلفن",
        ],
        ["رضایت برای رسیدگی به همین درخواست", "ثبت شده"],
      ],
    });
    database()
      .prepare("UPDATE article_leads SET email_status='sent' WHERE id=?")
      .run(lead.id);
    finishJob(job);
  } catch (error) {
    if (error instanceof AutomationError) throw error;
    database()
      .prepare("UPDATE article_leads SET email_status='uncertain' WHERE id=?")
      .run(lead.id);
    throw new AutomationError(
      "mail_uncertain",
      "نتیجه ارسال ایمیل قطعی نیست؛ پیش از تلاش مجدد صندوق مقصد را بررسی کنید.",
    );
  }
}
export async function runWorkerTick(
  role: "scheduler" | "generator" | "maintenance" | "news",
  deps: WorkerDependencies = {},
) {
  const now = deps.now?.() ?? Date.now();
  let job: ClaimedJob | null = null;
  try {
    if (role === "news") {
      const result = await runNewsPoll({ now });
      heartbeat(
        "news",
        result.handled && result.errorCount
          ? "برخی منابع خبر در دسترس نبودند."
          : null,
        now,
        result.handled && result.errorCount === 0,
      );
      return { ...result, ok: !result.handled || result.errorCount === 0 };
    }
    if (role === "scheduler") reconcileMissed(now);
    if (
      role === "maintenance" &&
      searchConsoleState().configured &&
      searchConsoleState().enabled
    ) {
      const rows = database()
        .prepare(
          "SELECT a.id FROM articles a LEFT JOIN content_indexing i ON i.article_id=a.id WHERE a.status='published' AND a.deleted_at IS NULL AND (i.checked_at IS NULL OR i.checked_at<?) LIMIT 20",
        )
        .all(now - 86400000);
      for (const row of rows)
        enqueue(
          "index",
          `index:${row.id}:${new Date(now).toISOString().slice(0, 10)}`,
          null,
          null,
          now,
          now,
        );
    }
    job = claimJob(
      role === "scheduler"
        ? ["publish"]
        : role === "generator"
          ? ["prepare"]
          : ["lead_email", "index"],
      now,
    );
    heartbeat(role === "scheduler" ? "scheduler" : role, null, now);
    if (!job) {
      heartbeat(role === "scheduler" ? "scheduler" : role, null, now, true);
      return { handled: false };
    }
    const timer = setInterval(() => renewJob(job!), 15000);
    timer.unref();
    try {
      if (job.kind === "prepare")
        await produceTopic(
          job,
          (deps.provider || createContentProvider)(job.topicId!),
          deps.verifySource,
        );
      else if (job.kind === "publish") {
        await verifyTopicFiles(job.topicId!);
        publishTopic(job.topicId!, deps.now?.() ?? Date.now(), false, job);
      } else if (job.kind === "lead_email") await notifyLead(job, deps);
      else if (job.kind === "index") {
        const articleId = database()
          .prepare("SELECT dedupe_key FROM content_jobs WHERE id=?")
          .get(job.id)?.dedupe_key;
        await inspectArticle(String(articleId).split(":")[1]);
        finishJob(job, now);
      }
      heartbeat(
        role === "scheduler" ? "scheduler" : role,
        null,
        deps.now?.() ?? Date.now(),
        true,
      );
      return { handled: true, ok: true, id: job.id };
    } finally {
      clearInterval(timer);
    }
  } catch (error) {
    if (job) failJob(job, error, now);
    const message =
      error instanceof AutomationError
        ? error.message
        : "خطای داخلی Worker؛ داده حساس در گزارش ثبت نشده است.";
    heartbeat(role === "scheduler" ? "scheduler" : role, message, now);
    return { handled: Boolean(job), ok: false, error: message, id: job?.id };
  }
}
export async function runWorkers(signal: AbortSignal) {
  const loop = async (
    role: "scheduler" | "generator" | "maintenance" | "news",
    delay: number,
  ) => {
    while (!signal.aborted) {
      await runWorkerTick(role, {
        provider: (id) => createContentProvider(id, signal),
      });
      if (signal.aborted) break;
      await new Promise<void>((resolve) => {
        const done = () => {
          clearTimeout(timer);
          signal.removeEventListener("abort", done);
          resolve();
        };
        const timer = setTimeout(done, delay);
        signal.addEventListener("abort", done, { once: true });
      });
    }
  };
  await Promise.all([
    loop("scheduler", 1000),
    loop("generator", 5000),
    loop("maintenance", 10000),
    loop("news", 15000),
  ]);
}
export function workerHealth(now = Date.now()) {
  const rows = database()
    .prepare(
      "SELECT id,last_tick,last_success,error FROM content_heartbeat ORDER BY id",
    )
    .all()
    .map((r) => ({
      id: String(r.id),
      lastTick: Number(r.last_tick),
      lastSuccess: r.last_success === null ? null : Number(r.last_success),
      error: r.error === null ? null : String(r.error),
      healthy: now - Number(r.last_tick) < 120000,
    }));
  return { rows, activeCampaigns: campaigns().filter((c) => c.active).length };
}
