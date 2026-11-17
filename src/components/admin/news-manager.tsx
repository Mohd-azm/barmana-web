"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SiteLink } from "@/components/ui/site-link";
import { adminRequest } from "@/lib/cms/client";
import { newsTopics, newsTopicLabels, type NewsTopic } from "@/lib/news/types";
import type { newsDashboard } from "@/server/news/store";
import { Pagination } from "@/components/ui/pagination";
type Dashboard = ReturnType<typeof newsDashboard>;
const statuses: Record<string, string> = {
  queued: "در صف",
  working: "در حال آماده‌سازی",
  ready: "آماده انتشار",
  published: "منتشرشده",
  error: "نیازمند بررسی",
  dismissed: "خارج‌شده از صف",
  duplicate: "تکراری",
};
const date = (n: number | string | null) =>
  n === null
    ? "هنوز ثبت نشده"
    : new Intl.DateTimeFormat("fa-IR", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Tehran",
      }).format(new Date(n));
export function NewsManager({
  initial,
  csrf,
}: {
  initial: Dashboard;
  csrf: string;
}) {
  const [data, setData] = useState(initial),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [status, setStatus] = useState("all"),
    [topic, setTopic] = useState("all"),
    [query, setQuery] = useState(""),
    [newSource, setNewSource] = useState({
      name: "",
      url: "",
      topic: "ai" as NewsTopic,
      enabled: true,
    });
  async function reload(page = 1) {
    const q = new URLSearchParams({
      status,
      topic,
      q: query,
      page: String(page),
    });
    setData(await adminRequest<Dashboard>("news?" + q, csrf));
  }
  async function publishPair(id: string, fa: string, en: string) {
    if (
      !window.confirm(
        "منابع، متن و تصاویر هر دو نسخه را بررسی کرده‌اید و انتشار هم‌زمان آن‌ها را تأیید می‌کنید؟",
      )
    )
      return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const claim = await adminRequest<{ token: string }>(
        "news",
        csrf,
        "POST",
        { action: "claim", id },
      );
      await adminRequest("news", csrf, "POST", {
        action: "attach",
        id,
        token: claim.token,
        fa,
        en,
      });
      await adminRequest("news", csrf, "POST", {
        action: "publish",
        id,
        token: claim.token,
      });
      setMessage("هر دو نسخه خبر منتشر شدند.");
      await reload(data.events.page);
    } catch (e) {
      setError(e instanceof Error ? e.message : "انتشار خبر انجام نشد.");
    } finally {
      setBusy(false);
    }
  }
  async function action(body: Record<string, unknown>, success: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await adminRequest("news", csrf, "POST", body);
      await reload(data.events.page);
      setMessage(success);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const counts = Object.fromEntries(
    data.counts.map((c) => [c.status, c.count]),
  );
  return (
    <>
      <header className="cms-section-top">
        <div>
          <span className="eyebrow">اتاق خبر دو‌زبانه</span>
          <h1>پایش و انتشار اخبار</h1>
          <p>
            منابع هر ۱۰ دقیقه بررسی می‌شوند. سقف روزانه انتشار تعیین نشده است؛
            خبرها پس از بررسی منابع، متن، تصویر و سئو منتشر می‌شوند.
          </p>
        </div>
        <SiteLink className="button button--outline" href="/news">
          مشاهده بخش عمومی
        </SiteLink>
      </header>
      {error && (
        <p className="cms-error" role="alert">
          {error}
        </p>
      )}
      {message && <p role="status">{message}</p>}
      <div className="cms-stats">
        {["queued", "working", "ready", "published", "error"].map((s) => (
          <div className="cms-panel" key={s}>
            <span>{statuses[s]}</span>
            <strong>
              {new Intl.NumberFormat("fa-IR").format(counts[s] || 0)}
            </strong>
          </div>
        ))}
      </div>
      <section className="cms-panel">
        <h2>وضعیت پایش</h2>
        <p>
          پایش و انتشار:{" "}
          <strong>{data.settings.enabled ? "فعال" : "متوقف"}</strong>
        </p>
        <dl className="automation-service-status">
          <div>
            <dt>آخرین آغاز بررسی منابع</dt>
            <dd>{date(data.settings.lastPollAt)}</dd>
          </div>
          <div>
            <dt>آخرین بررسی موفق</dt>
            <dd>{date(data.settings.lastSuccessAt)}</dd>
          </div>
          <div>
            <dt>وضعیت جاری</dt>
            <dd>
              {data.settings.leaseUntil && data.settings.leaseUntil > data.now
                ? "در حال دریافت خوراک‌ها"
                : "آماده بررسی بعدی"}
            </dd>
          </div>
        </dl>
        {data.settings.lastError && (
          <p className="cms-error">{data.settings.lastError}</p>
        )}
        <p>
          دریافت منابع روی سرور انجام می‌شود. نگارش و تصویرسازی Scheduled به
          روشن و بیدار بودن رایانه و باز بودن Codex وابسته است؛ خبرهای
          پردازش‌نشده در صف باقی می‌مانند.
        </p>
        <div className="cms-actions">
          <Button
            loading={busy}
            onClick={() =>
              void action(
                {
                  action: "settings",
                  version: data.settings.version,
                  enabled: !data.settings.enabled,
                },
                data.settings.enabled
                  ? "انتشار خودکار اخبار متوقف شد."
                  : "پایش اخبار فعال شد.",
              )
            }
          >
            {data.settings.enabled
              ? "توقف پایش و انتشار"
              : "فعال‌سازی پایش اخبار"}
          </Button>
          <Button
            variant="outline"
            disabled={busy || !data.settings.enabled}
            onClick={() =>
              void action(
                { action: "poll", force: true },
                "درخواست بررسی منابع ثبت شد؛ نتیجه پس از اجرای دریافت‌کننده نمایش داده می‌شود.",
              )
            }
          >
            بررسی اکنون
          </Button>
          <Button
            variant="ghost"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await reload();
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            تازه‌سازی وضعیت
          </Button>
        </div>
      </section>
      <section className="cms-panel">
        <h2>صف خبرها</h2>
        <form
          className="leads-filters"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await reload();
            } catch (err) {
              setError((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            جست‌وجوی عنوان
            <input
              type="search"
              maxLength={160}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label>
            وضعیت
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">همه وضعیت‌ها</option>
              {Object.entries(statuses).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            حوزه خبر
            <select value={topic} onChange={(e) => setTopic(e.target.value)}>
              <option value="all">همه حوزه‌ها</option>
              {newsTopics.map((t) => (
                <option key={t} value={t}>
                  {newsTopicLabels[t].fa}
                </option>
              ))}
            </select>
          </label>
          <Button loading={busy} type="submit">
            اعمال فیلتر
          </Button>
        </form>
        <p role="status">
          {new Intl.NumberFormat("fa-IR").format(data.events.total)} رویداد
        </p>
        <div className="automation-topics">
          {data.events.items.map((e) => (
            <article className="automation-topic" key={e.id}>
              <h3 dir="auto">{e.title}</h3>
              <p>
                {statuses[e.status]} · {e.sourceName} ·{" "}
                {newsTopicLabels[e.topic].fa}
              </p>
              <p>{e.summary}</p>
              <dl className="automation-topic-dates">
                <div>
                  <dt>انتشار در منبع</dt>
                  <dd>{date(e.sourcePublishedAt)}</dd>
                </div>
                <div>
                  <dt>دریافت خبر</dt>
                  <dd>{date(e.discoveredAt)}</dd>
                </div>
                <div>
                  <dt>انتشار دو نسخه در بارمانا</dt>
                  <dd>{date(e.publishedAt)}</dd>
                </div>
              </dl>
              {e.error && <p className="cms-error">{e.error}</p>}
              <div className="cms-actions">
                <a
                  className="button button--ghost"
                  href={e.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  منبع اصلی
                </a>
                {e.articleFaId && (
                  <SiteLink
                    className="button button--outline"
                    href={`/admin/news/${e.articleFaId}`}
                  >
                    ویرایش فارسی
                  </SiteLink>
                )}
                {e.articleEnId && (
                  <SiteLink
                    className="button button--outline"
                    href={`/admin/news/${e.articleEnId}`}
                  >
                    ویرایش انگلیسی
                  </SiteLink>
                )}
                {e.status === "ready" && e.articleFaId && e.articleEnId && (
                  <Button
                    disabled={
                      busy || Boolean(e.leaseUntil && e.leaseUntil > data.now)
                    }
                    onClick={() =>
                      void publishPair(e.id, e.articleFaId!, e.articleEnId!)
                    }
                  >
                    بررسی و انتشار دو نسخه
                  </Button>
                )}
                {e.status === "error" && (
                  <Button
                    disabled={busy}
                    variant="outline"
                    onClick={() =>
                      void action(
                        { action: "retry", id: e.id },
                        "خبر برای تلاش دوباره در صف قرار گرفت.",
                      )
                    }
                  >
                    تلاش دوباره
                  </Button>
                )}
                {["queued", "error"].includes(e.status) && (
                  <Button
                    variant="ghost"
                    disabled={busy}
                    onClick={() => {
                      if (
                        window.confirm("این خبر از صف انتشار خودکار خارج شود؟")
                      )
                        void action(
                          { action: "dismiss", id: e.id },
                          "خبر با تصمیم شما از صف انتشار خارج شد.",
                        );
                    }}
                  >
                    خروج از صف
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
        {!data.events.items.length && (
          <p className="cms-empty">خبری با این شرایط در صف وجود ندارد.</p>
        )}
        <Pagination
          page={data.events.page}
          pages={data.events.pages}
          onChange={(p) => {
            void reload(p).catch((e) => setError((e as Error).message));
          }}
        />
      </section>
      <section className="cms-panel">
        <h2>منابع خبری</h2>
        <p>
          خوراک عمومی RSS یا Atom، با پیوند منبع و تاریخ واقعی. غیرفعال کردن
          منبع، دریافت و انتشار خودکار خبرهای صف آن را متوقف می‌کند.
        </p>
        <div className="news-admin-sources">
          {data.sources.map((s) => (
            <article key={s.id}>
              <div>
                <h3>{s.name}</h3>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  dir="ltr"
                >
                  {new URL(s.url).hostname}
                </a>
                <p>
                  {newsTopicLabels[s.topic].fa} ·{" "}
                  {s.enabled ? "فعال" : "غیرفعال"}
                </p>
                <small>آخرین دریافت موفق: {date(s.lastSuccessAt)}</small>
                {s.lastError && <p className="cms-error">{s.lastError}</p>}
              </div>
              <Button
                disabled={busy}
                variant="outline"
                onClick={() =>
                  void action(
                    {
                      action: "source",
                      id: s.id,
                      name: s.name,
                      url: s.url,
                      topic: s.topic,
                      enabled: !s.enabled,
                    },
                    "وضعیت منبع ذخیره شد.",
                  )
                }
              >
                {s.enabled ? "توقف منبع" : "فعال‌سازی منبع"}
              </Button>
            </article>
          ))}
        </div>
        <details>
          <summary>افزودن منبع جدید</summary>
          <form
            className="cms-two-fields"
            onSubmit={(e) => {
              e.preventDefault();
              void action(
                { action: "source", ...newSource },
                "منبع جدید ثبت شد.",
              );
            }}
          >
            <label>
              نام ناشر
              <input
                required
                maxLength={150}
                value={newSource.name}
                onChange={(e) =>
                  setNewSource((s) => ({ ...s, name: e.target.value }))
                }
              />
            </label>
            <label>
              نشانی خوراک
              <input
                required
                type="url"
                dir="ltr"
                maxLength={2000}
                value={newSource.url}
                onChange={(e) =>
                  setNewSource((s) => ({ ...s, url: e.target.value }))
                }
              />
            </label>
            <label>
              حوزه خبر
              <select
                value={newSource.topic}
                onChange={(e) =>
                  setNewSource((s) => ({
                    ...s,
                    topic: e.target.value as NewsTopic,
                  }))
                }
              >
                {newsTopics.map((t) => (
                  <option key={t} value={t}>
                    {newsTopicLabels[t].fa}
                  </option>
                ))}
              </select>
            </label>
            <Button type="submit" loading={busy}>
              ثبت منبع
            </Button>
          </form>
        </details>
      </section>
      <section className="cms-panel">
        <h2>آخرین اجراهای دریافت منابع</h2>
        {data.runs.map((r) => (
          <div className="automation-job" key={String(r.id)}>
            <strong>{date(Number(r.startedAt))}</strong>
            <span>
              {Number(r.sourceCount)} منبع، {Number(r.newCount)} خبر تازه،{" "}
              {Number(r.errorCount)} خطا
            </span>
            {r.message && <p>{String(r.message)}</p>}
          </div>
        ))}
        {!data.runs.length && <p>هنوز اجرایی ثبت نشده است.</p>}
      </section>
    </>
  );
}
