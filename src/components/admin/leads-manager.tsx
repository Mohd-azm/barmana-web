"use client";
import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { adminRequest } from "@/lib/cms/client";
import { useHydrated } from "@/components/ui/use-hydrated";
import {
  leadKinds,
  leadStatuses,
  type ArticleLead,
} from "@/lib/content-automation/types";
type History = {
  id: string;
  event: string;
  note: string;
  created_at: number;
  actor: string | null;
};
interface LeadListing {
  leads: ArticleLead[];
  count: number;
  page: number;
  pages: number;
  newCount: number;
  exportTruncated: boolean;
}
export function LeadsManager({
  initial,
  authors,
  csrf,
}: {
  initial: LeadListing;
  authors: { id: string; name: string }[];
  csrf: string;
}) {
  const [listing, setListing] = useState(initial),
    [selected, setSelected] = useState<ArticleLead | null>(null),
    [history, setHistory] = useState<History[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [filters, setFilters] = useState({ q: "", status: "", kind: "" });
  const lock = useRef(false);
  const hydrated = useHydrated();
  const query = (page = 1) =>
    new URLSearchParams({ ...filters, page: String(page) });
  async function load(page = 1) {
    setListing(await adminRequest<LeadListing>(`leads?${query(page)}`, csrf));
  }
  async function filter(event: FormEvent) {
    event.preventDefault();
    if (lock.current) return;
    setBusy(true);
    lock.current = true;
    setError("");
    try {
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  async function open(id: string) {
    setBusy(true);
    setError("");
    try {
      const result = await adminRequest<{
        lead: ArticleLead;
        history: History[];
      }>(`leads?id=${encodeURIComponent(id)}`, csrf);
      setSelected(result.lead);
      setHistory(result.history);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function update(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || lock.current) return;
    const form = event.currentTarget,
      values = new FormData(form);
    setBusy(true);
    lock.current = true;
    setError("");
    try {
      const result = await adminRequest<{
        lead: ArticleLead;
        history: History[];
      }>("leads", csrf, "POST", {
        id: selected.id,
        version: selected.version,
        status: values.get("status"),
        assigneeId: values.get("assigneeId") || null,
        note: values.get("note"),
      });
      setSelected(result.lead);
      setHistory(result.history);
      const note = form.elements.namedItem("note") as HTMLTextAreaElement;
      note.value = "";
      setNotice("پیگیری ذخیره شد.");
      await load(listing.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  async function retryEmail() {
    if (!selected || lock.current) return;
    const uncertain = selected.emailStatus === "uncertain";
    if (
      uncertain &&
      !window.confirm(
        "صندوق مقصد را بررسی کرده‌اید و احتمال اعلان تکراری را برای این تلاش دوباره می‌پذیرید؟",
      )
    )
      return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await adminRequest<{
        lead: ArticleLead;
        history: History[];
      }>("leads", csrf, "POST", {
        action: "retry_email",
        id: selected.id,
        confirmedUncertain: uncertain,
      });
      setSelected(result.lead);
      setHistory(result.history);
      setNotice("اعلان دوباره در صف قرار گرفت؛ ارسال هنوز تأیید نشده است.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const date = (at: number) =>
    new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Tehran",
    }).format(at);
  return (
    <>
      <div className="cms-section-top">
        <div>
          <span className="eyebrow">پیگیری فرصت‌های واقعی</span>
          <h1>درخواست‌های مشاوره و همکاری</h1>
          <p>
            {new Intl.NumberFormat("fa-IR").format(listing.newCount)} درخواست
            جدید · اطلاعات فقط برای مدیران مجاز نمایش داده می‌شود.
          </p>
        </div>
        <a
          download="barmana-article-leads.csv"
          className="button button--outline"
          href={`/api/admin/leads?${query()}&format=csv`}
        >
          خروجی CSV برای اکسل
        </a>
      </div>
      {error && (
        <p className="cms-error" role="alert">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      <form className="cms-panel leads-filters" onSubmit={filter}>
        <label>
          جست‌وجوی درخواست
          <input
            type="search"
            maxLength={150}
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
        </label>
        <label>
          وضعیت پیگیری
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          >
            <option value="">همه وضعیت‌ها</option>
            {Object.entries(leadStatuses).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          نوع درخواست
          <select
            value={filters.kind}
            onChange={(e) => setFilters({ ...filters, kind: e.target.value })}
          >
            <option value="">همه درخواست‌ها</option>
            {Object.entries(leadKinds).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" loading={busy}>
          جست‌وجو و به‌روزرسانی
        </Button>
      </form>
      <div className="leads-layout">
        <section aria-label="فهرست درخواست‌ها">
          {listing.leads.length ? (
            listing.leads.map((lead) => (
              <article className="cms-panel lead-list-card" key={lead.id}>
                <div className="cms-section-top">
                  <h2>{lead.name}</h2>
                  <span>{leadStatuses[lead.status]}</span>
                </div>
                <p>
                  {leadKinds[lead.kind]} · {date(lead.createdAt)}
                </p>
                <p>
                  مقاله مبدأ: <bdi>{lead.articleTitle}</bdi> ·{" "}
                  {lead.language === "fa" ? "فارسی" : "انگلیسی"}
                </p>
                <p>
                  <bdi>{lead.email}</bdi>
                </p>
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => open(lead.id)}
                >
                  مشاهده و پیگیری
                </Button>
              </article>
            ))
          ) : (
            <p className="cms-panel cms-empty">
              درخواستی برای این فیلتر وجود ندارد.
            </p>
          )}
          {listing.pages > 1 && (
            <nav className="cms-actions" aria-label="صفحه‌بندی درخواست‌ها">
              <Button
                variant="outline"
                disabled={busy || listing.page <= 1}
                onClick={() => {
                  setBusy(true);
                  load(listing.page - 1)
                    .catch((e) => setError(e.message))
                    .finally(() => setBusy(false));
                }}
              >
                قبلی
              </Button>
              <span>
                {listing.page} از {listing.pages}
              </span>
              <Button
                variant="outline"
                disabled={busy || listing.page >= listing.pages}
                onClick={() => {
                  setBusy(true);
                  load(listing.page + 1)
                    .catch((e) => setError(e.message))
                    .finally(() => setBusy(false));
                }}
              >
                بعدی
              </Button>
            </nav>
          )}
        </section>
        <section aria-label="جزئیات و تاریخچه درخواست">
          {selected ? (
            <div className="cms-panel lead-detail">
              <h2>بررسی درخواست {selected.name}</h2>
              <dl className="automation-service-status">
                {[
                  ["نام", selected.name],
                  ["شرکت یا مجموعه", selected.company || "وارد نشده"],
                  ["تلفن", selected.phone],
                  ["ایمیل", selected.email],
                  ["نوع درخواست", leadKinds[selected.kind]],
                  ["مقاله مبدأ", selected.articleTitle],
                  [
                    "زبان مقاله",
                    selected.language === "fa" ? "فارسی" : "انگلیسی",
                  ],
                  ["آدرس مقاله در زمان درخواست", selected.articleSlug],
                  ["ثبت درخواست", date(selected.createdAt)],
                  [
                    "روش ترجیحی",
                    selected.preferredContact === "email"
                      ? "ایمیل"
                      : "تماس تلفنی",
                  ],
                  ["رضایت پردازش همین درخواست", "ثبت شده"],
                  [
                    "اعلان ایمیل",
                    (
                      {
                        pending: "در صف",
                        sent: "پذیرفته‌شده توسط SMTP",
                        not_connected:
                          "سرویس متصل نیست؛ درخواست ذخیره شده است.",
                        uncertain:
                          "نتیجه نامشخص؛ صندوق مقصد پیش از تکرار بررسی شود.",
                      } as Record<string, string>
                    )[selected.emailStatus] || selected.emailStatus,
                  ],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>
                      <bdi>{value}</bdi>
                    </dd>
                  </div>
                ))}
              </dl>
              <h3>توضیحات متقاضی</h3>
              {["not_connected", "uncertain"].includes(
                selected.emailStatus,
              ) && (
                <Button variant="outline" disabled={busy} onClick={retryEmail}>
                  تلاش مجدد اعلان ایمیل
                </Button>
              )}
              <p className="lead-message">{selected.message}</p>
              <div className="cms-actions">
                <a
                  className="button button--outline"
                  href={`mailto:${selected.email}`}
                >
                  پاسخ ایمیلی
                </a>
                <a
                  className="button button--ghost"
                  href={`tel:${selected.phone}`}
                >
                  تماس تلفنی
                </a>
              </div>
              <form onSubmit={update} key={selected.id}>
                <fieldset disabled={!hydrated || busy}>
                  <label>
                    وضعیت درخواست
                    <select name="status" defaultValue={selected.status}>
                      {Object.entries(leadStatuses).map(([key, title]) => (
                        <option key={key} value={key}>
                          {title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    مسئول پیگیری
                    <select
                      name="assigneeId"
                      defaultValue={selected.assigneeId || ""}
                    >
                      <option value="">بدون مسئول</option>
                      {authors.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    یادداشت داخلی
                    <textarea name="note" rows={4} maxLength={4000} />
                  </label>
                  <Button type="submit" loading={busy}>
                    ذخیره پیگیری
                  </Button>
                </fieldset>
              </form>
              <h3>تاریخچه پیگیری</h3>
              <ol>
                {history.map((item) => (
                  <li key={item.id}>
                    {date(item.created_at)} · {item.actor || "ثبت خودکار"}
                    <p>{item.note}</p>
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <p className="cms-panel">
              برای مشاهده اطلاعات و ثبت پیگیری، یک درخواست را انتخاب کنید.
            </p>
          )}
        </section>
      </div>
    </>
  );
}
