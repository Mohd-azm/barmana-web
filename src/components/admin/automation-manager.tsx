"use client";
import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { SiteLink } from "@/components/ui/site-link";
import { adminRequest } from "@/lib/cms/client";
import {
  stageLabels,
  topicStatusLabels,
  zones,
  type ContentTopic,
} from "@/lib/content-automation/types";
import type { AutomationDashboard } from "@/server/content-automation/dashboard";
import { CampaignSettings } from "./campaign-settings";
const jobLabels: Record<string, string> = {
  prepare: "آماده‌سازی",
  publish: "انتشار",
  lead_email: "اعلان درخواست",
  index: "بررسی ایندکس",
  queued: "در صف",
  running: "در حال اجرا",
  retry: "تلاش مجدد",
  blocked: "نیازمند رسیدگی",
  failed: "ناموفق",
  completed: "تمام‌شده",
  cancelled: "متوقف",
};
export function AutomationManager({
  initial,
  authors,
  csrf,
}: {
  initial: AutomationDashboard;
  authors: { id: string; name: string }[];
  csrf: string;
}) {
  const [data, setData] = useState(initial),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [language, setLanguage] = useState("all"),
    [status, setStatus] = useState("all"),
    [page, setPage] = useState(1);
  const file = useRef<HTMLInputElement>(null);
  async function reload() {
    setData(await adminRequest<AutomationDashboard>("automation", csrf));
  }
  async function refresh() {
    setBusy(true);
    setError("");
    try {
      await reload();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function upload() {
    const selected = file.current?.files?.[0];
    if (!selected) {
      setError("فایل موضوعات را انتخاب کنید.");
      return;
    }
    if (selected.size > 256000) {
      setError("حد فایل ۲۵۶ کیلوبایت است.");
      return;
    }
    const format = selected.name.split(".").pop()?.toLowerCase();
    if (!["txt", "json", "csv"].includes(format || "")) {
      setError("فایل متنی، JSON یا CSV انتخاب کنید.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await adminRequest<{ added: number; duplicates: number }>(
        "automation",
        csrf,
        "POST",
        { action: "import", format, text: await selected.text() },
      );
      setNotice(
        `${result.added} عنوان ثبت شد؛ ${result.duplicates} عنوان قبلاً موجود بود.`,
      );
      await reload();
      if (file.current) file.current.value = "";
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function action(topic: ContentTopic, operation: string) {
    if (
      ["remove", "publish"].includes(operation) &&
      !window.confirm(
        operation === "remove"
          ? "موضوع از صف خارج شود؟ رکورد حذف نخواهد شد."
          : "همین نسخه آماده با کنترل کیفیت و سقف روزانه، اکنون منتشر شود؟",
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      await adminRequest(
        "automation",
        csrf,
        "POST",
        operation === "publish"
          ? { action: "publish", id: topic.id }
          : operation === "inspect"
            ? { action: "inspect", articleId: topic.articleId }
            : { action: "topic", id: topic.id, operation },
      );
      setNotice("عملیات ثبت شد.");
      await reload();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const date = (at: number | null, zone = "Asia/Tehran") =>
    at
      ? new Intl.DateTimeFormat("fa-IR", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: zone,
        }).format(at)
      : "تنظیم نشده";
  const filtered = data.topics.filter(
    (t) =>
      (language === "all" || t.language === language) &&
      (status === "all" || t.status === status),
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / 10)),
    currentPage = Math.min(page, pageCount);
  return (
    <>
      <div className="cms-section-top">
        <div>
          <span className="eyebrow">موتور بازاریابی محتوایی</span>
          <h1>مدیریت انتشار خودکار مقالات</h1>
          <p>
            موضوع‌های مالک، تولید مرحله‌ای و انتشار مستقل فارسی و انگلیسی؛ شروع
            فقط با فعال‌سازی مدیر.
          </p>
        </div>
        <div className="cms-actions">
          <Button variant="outline" onClick={refresh} loading={busy}>
            به‌روزرسانی وضعیت
          </Button>
          <a
            download="barmana-content-campaign.csv"
            className="button button--ghost"
            href="/api/admin/automation?format=csv"
          >
            دریافت گزارش CSV
          </a>
        </div>
      </div>
      {error && (
        <p role="alert" className="cms-error">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      <section className="cms-stats" aria-label="آمار چرخه محتوا">
        {[
          ["کل موضوعات", data.topics.length],
          ["فارسی", data.topics.filter((t) => t.language === "fa").length],
          ["انگلیسی", data.topics.filter((t) => t.language === "en").length],
          [
            "در حال تولید",
            data.topics.filter((t) => t.status === "producing").length,
          ],
          ["آماده", data.topics.filter((t) => t.status === "ready").length],
          [
            "منتشرشده",
            data.topics.filter((t) => t.status === "published").length,
          ],
          [
            "نیازمند رسیدگی",
            data.topics.filter((t) => ["blocked", "failed"].includes(t.status))
              .length,
          ],
        ].map(([label, n]) => (
          <div className="cms-panel" key={String(label)}>
            <span>{label}</span>
            <strong>{new Intl.NumberFormat("fa-IR").format(Number(n))}</strong>
          </div>
        ))}
      </section>
      <section className="cms-panel">
        <h2>وضعیت سرویس‌ها و زمان‌بند</h2>
        <dl className="automation-service-status">
          <div>
            <dt>تولید متن، تحقیق و تصویر</dt>
            <dd>
              {data.provider.ready
                ? "پیکربندی شده؛ موفقیت فراخوانی فقط با اجرای واقعی تأیید می‌شود."
                : data.provider.reason}
            </dd>
          </div>
          <div>
            <dt>مدل‌های انتخاب‌شده</dt>
            <dd>
              <bdi>{data.provider.textModel}</bdi> ·{" "}
              <bdi>{data.provider.imageModel}</bdi>
            </dd>
          </div>
          <div>
            <dt>زمان‌بند مستقل سرور</dt>
            <dd>
              {data.worker.rows.find((r) => r.id === "scheduler")?.healthy
                ? "Heartbeat تازه دریافت شده است."
                : "Heartbeat تازه دریافت نشده؛ وضعیت سرویس سرور را بررسی کنید."}
            </dd>
          </div>
          <div>
            <dt>Search Console</dt>
            <dd>
              {data.searchConsole.configured && data.searchConsole.enabled
                ? "تنظیم شده؛ نتیجه ایندکس فقط از پاسخ واقعی گوگل گزارش می‌شود."
                : "متصل نیست؛ حضور در Sitemap به معنی ایندکس‌شدن نیست."}
            </dd>
          </div>
          <div>
            <dt>بازدید و نرخ تبدیل</dt>
            <dd>
              منبع معتبر بازدید متصل نیست؛ نرخ تبدیل تخمینی نمایش داده نمی‌شود.
            </dd>
          </div>
        </dl>
        <p className="small-text">
          هر زبان حداکثر یک انتشار در روز محلی دارد. محتوای ناقص منتشر نمی‌شود؛
          نوبت بیش از یک ساعت گذشته به آینده منتقل می‌شود. رزرو هزینه در نتیجه
          نامشخص شبکه بازگردانده نمی‌شود تا سقف مصرف دور زده نشود.
        </p>
      </section>
      <div className="automation-campaign-grid">
        {data.campaigns.map((c) => (
          <CampaignSettings
            key={`${c.language}-${c.version}`}
            initial={c}
            authors={authors}
            csrf={csrf}
            providerReady={data.provider.ready}
            onSaved={reload}
          />
        ))}
      </div>
      <section className="cms-panel">
        <h2>دریافت موضوعات مالک</h2>
        <p>
          عنوان‌ها جایگزین یا خودکار اضافه نمی‌شوند. فایل متنی با «فارسی:» و
          «English:»، یا JSON/CSV با ستون‌های title، language و order پذیرفته
          می‌شود. دریافت دوباره عنوان یکسان، مقاله تکراری نمی‌سازد.
        </p>
        <label>
          فایل موضوعات
          <input ref={file} type="file" accept=".txt,.csv,.json" />
        </label>
        <Button variant="outline" onClick={upload} loading={busy}>
          ثبت موضوعات
        </Button>
      </section>
      <section aria-labelledby="automation-queue-title">
        <div className="cms-section-top">
          <h2 id="automation-queue-title">صف موضوعات</h2>
          <div className="cms-actions">
            <label>
              زبان موضوع
              <select
                value={language}
                onChange={(e) => {
                  setLanguage(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">همه زبان‌ها</option>
                <option value="fa">فارسی</option>
                <option value="en">انگلیسی</option>
              </select>
            </label>
            <label>
              وضعیت موضوع
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">همه وضعیت‌ها</option>
                {Object.entries(topicStatusLabels).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        {!filtered.length && (
          <p className="cms-panel cms-empty">
            موضوعی برای این انتخاب وجود ندارد. بدون عنوان مالک، مقاله‌ای ساخته
            نمی‌شود.
          </p>
        )}
        <div className="automation-topics">
          {filtered.slice((currentPage - 1) * 10, currentPage * 10).map((t) => (
            <article
              className="cms-panel automation-topic"
              key={t.id}
              data-topic-id={t.id}
            >
              <div className="cms-section-top">
                <span className="eyebrow">
                  {t.language === "fa" ? "فارسی" : "انگلیسی"} · نوبت{" "}
                  {new Intl.NumberFormat("fa-IR").format(t.order)}
                </span>
                <span>
                  {topicStatusLabels[t.status]} · {stageLabels[t.stage]}
                </span>
              </div>
              <h3 dir={t.language === "en" ? "ltr" : "rtl"}>{t.title}</h3>
              <dl className="automation-topic-dates">
                <div>
                  <dt>نوبت فعلی</dt>
                  <dd>{date(t.scheduledAt, zones[t.language])}</dd>
                </div>
                <div>
                  <dt>انتشار واقعی</dt>
                  <dd>{date(t.publishedAt, zones[t.language])}</dd>
                </div>
                <div>
                  <dt>درخواست از این مقاله</dt>
                  <dd>{new Intl.NumberFormat("fa-IR").format(t.leads)}</dd>
                </div>
              </dl>
              {t.originalScheduledAt !== t.scheduledAt &&
                t.originalScheduledAt && (
                  <p className="small-text">
                    نوبت اولیه: {date(t.originalScheduledAt, zones[t.language])}
                  </p>
                )}
              {t.error && <p className="cms-error">{t.error}</p>}
              <p className="small-text">
                انتشار: {t.status === "published" ? "انجام شده" : "انجام نشده"}{" "}
                · Sitemap: {t.sitemapIncluded ? "موجود" : "موجود نیست"} · ایندکس
                گوگل:{" "}
                {t.indexed === null
                  ? "بررسی تأییدشده موجود نیست"
                  : t.indexed
                    ? "تأیید شده در آخرین بررسی"
                    : "در آخرین بررسی تأیید نشد"}
              </p>
              {t.indexCheckedAt && (
                <p className="small-text">
                  بررسی گوگل: {date(t.indexCheckedAt)} · کلیک:{" "}
                  {t.clicks === null ? "داده ندارد" : t.clicks} · نمایش:{" "}
                  {t.impressions === null ? "داده ندارد" : t.impressions}
                </p>
              )}
              {t.quality && (
                <details>
                  <summary>
                    گزارش کنترل کیفیت:{" "}
                    {t.quality.passed ? "PASS" : "نیازمند اصلاح"}
                  </summary>
                  <ul>
                    {t.quality.checks.map((check) => (
                      <li key={check.id}>
                        {check.passed ? "✓" : "!"} {check.label}{" "}
                        {check.required ? "(ضروری)" : "(پیشنهاد)"}{" "}
                        {check.detail || ""}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              <div className="cms-actions">
                {t.articleId && (
                  <>
                    <SiteLink
                      className="button button--outline"
                      href={`/admin/preview/${t.articleId}`}
                    >
                      پیش‌نمایش
                    </SiteLink>
                    <SiteLink
                      className="button button--ghost"
                      href={`/admin/articles/${t.articleId}`}
                    >
                      ویرایش در CMS
                    </SiteLink>
                  </>
                )}
                {t.status === "ready" && (
                  <Button disabled={busy} onClick={() => action(t, "publish")}>
                    انتشار دستی
                  </Button>
                )}
                {!["published", "removed"].includes(t.status) && (
                  <>
                    <Button
                      variant="ghost"
                      disabled={busy}
                      onClick={() => action(t, "up")}
                    >
                      بالاتر
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={busy}
                      onClick={() => action(t, "down")}
                    >
                      پایین‌تر
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={busy}
                      onClick={() => action(t, "defer")}
                    >
                      یک روز تأخیر
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={busy}
                      onClick={() => action(t, "remove")}
                    >
                      خروج از صف
                    </Button>
                  </>
                )}
                {["blocked", "failed", "removed"].includes(t.status) && (
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() => action(t, "retry")}
                  >
                    تلاش مجدد یا بازگردانی
                  </Button>
                )}
                {t.status === "published" && (
                  <Button
                    variant="ghost"
                    disabled={
                      busy ||
                      !data.searchConsole.configured ||
                      !data.searchConsole.enabled
                    }
                    onClick={() => action(t, "inspect")}
                  >
                    بررسی ایندکس در گوگل
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
        {pageCount > 1 && (
          <nav className="cms-actions" aria-label="صفحه‌بندی موضوعات">
            <Button
              variant="outline"
              disabled={currentPage <= 1}
              onClick={() => setPage(currentPage - 1)}
            >
              موضوعات قبلی
            </Button>
            <span>
              {currentPage} از {pageCount}
            </span>
            <Button
              variant="outline"
              disabled={currentPage >= pageCount}
              onClick={() => setPage(currentPage + 1)}
            >
              موضوعات بعدی
            </Button>
          </nav>
        )}
      </section>
      <section className="cms-panel">
        <h2>آخرین Jobها</h2>
        {!data.jobs.length && (
          <p>هنوز Jobی ساخته نشده است؛ نصب باعث شروع خودکار کمپین نمی‌شود.</p>
        )}
        {data.jobs.map((job) => (
          <div className="automation-job" key={String(job.id)}>
            <strong>{jobLabels[String(job.kind)] || String(job.kind)}</strong>
            <span>
              {jobLabels[String(job.state)] || String(job.state)} · تلاش{" "}
              {String(job.attempts)}
            </span>
            <small>{date(Number(job.available_at))}</small>
            {job.topic_id && (
              <span>
                موضوع:{" "}
                <bdi>
                  {data.topics.find((t) => t.id === job.topic_id)?.title ||
                    String(job.topic_id)}
                </bdi>
              </span>
            )}
            {job.error && <p className="cms-error">{String(job.error)}</p>}
          </div>
        ))}
      </section>
      <section className="cms-panel">
        <h2>رویدادهای عملیاتی</h2>
        {data.events.length ? (
          <ol>
            {data.events.slice(0, 30).map((e) => (
              <li key={String(e.id)}>
                {date(Number(e.created_at))} — {String(e.detail)}
              </li>
            ))}
          </ol>
        ) : (
          <p>رویدادی ثبت نشده است.</p>
        )}
      </section>
    </>
  );
}
