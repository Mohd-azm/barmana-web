"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { SiteLink } from "@/components/ui/site-link";
import { Button } from "@/components/ui/button";
import { adminRequest } from "@/lib/cms/client";
import { matchesSearch, paginate } from "@/lib/catalog";
import { Pagination } from "@/components/ui/pagination";
import {
  articleStatusLabels,
  type CmsArticle,
  type Taxonomy,
} from "@/lib/cms/types";
export type ArticleSummary = Pick<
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
>;
export function ArticleManager({
  articles,
  csrf,
  contentKind = "article",
}: {
  articles: ArticleSummary[];
  csrf: string;
  contentKind?: "article" | "news";
}) {
  const news = contentKind === "news",
    basePath = news ? "/admin/news" : "/admin/articles";
  const [query, setQuery] = useState(""),
    [status, setStatus] = useState("all"),
    [page, setPage] = useState(1),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    router = useRouter();
  const filtered = articles.filter(
    (a) =>
      matchesSearch(query, a.title, a.authorName) &&
      (status === "trash"
        ? a.deletedAt
        : !a.deletedAt && (status === "all" || a.status === status)),
  );
  const pages = paginate(filtered, page, 12);
  return (
    <>
      <div className="cms-section-top">
        <div>
          <span className="eyebrow">محتوای وب‌سایت</span>
          <h1>{news ? "مدیریت اخبار" : "مدیریت مقالات"}</h1>
          <p>
            پیش‌نویس‌ها تا انتخاب «انتشار» برای بازدیدکنندگان نمایش داده
            نمی‌شوند.
          </p>
        </div>
        <SiteLink className="button button--primary" href={`${basePath}/new`}>
          {news ? "خبر جدید" : "مقاله جدید"}
        </SiteLink>
      </div>
      <section className="cms-panel">
        <div className="cms-two-fields">
          <label>
            جست‌وجوی مقالات
            <input
              type="search"
              value={query}
              maxLength={200}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <label>
            فیلتر وضعیت
            <select
              aria-label="فیلتر وضعیت"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">همه مقالات فعال</option>
              {Object.entries(articleStatusLabels).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
              <option value="trash">حذف‌شده‌ها</option>
            </select>
          </label>
        </div>
        {error && (
          <p role="alert" className="cms-error">
            {error}
          </p>
        )}
        <p role="status">
          {new Intl.NumberFormat("fa-IR").format(pages.total)} مقاله
        </p>
        <div className="cms-article-list">
          {pages.items.length ? (
            pages.items.map((a) => (
              <article key={a.id} className="cms-article-row">
                <div>
                  <h2 dir="auto">
                    <SiteLink href={`${basePath}/${a.id}`}>{a.title}</SiteLink>
                  </h2>
                  <p>
                    {a.deletedAt ? "حذف‌شده" : articleStatusLabels[a.status]} ·{" "}
                    {a.language === "fa" ? "فارسی" : "انگلیسی"} · {a.authorName}
                  </p>
                  <time dateTime={a.updatedAt}>
                    {new Intl.DateTimeFormat("fa-IR", {
                      dateStyle: "medium",
                    }).format(new Date(a.updatedAt))}
                  </time>
                </div>
                <div className="cms-actions">
                  {a.deletedAt ? (
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await adminRequest(
                            `articles/${a.id}/restore`,
                            csrf,
                            "POST",
                          );
                          router.refresh();
                        } catch (e) {
                          setError((e as Error).message);
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      بازگردانی به پیش‌نویس
                    </Button>
                  ) : (
                    <>
                      <SiteLink
                        className="button button--outline"
                        href={`${basePath}/${a.id}`}
                      >
                        ویرایش
                      </SiteLink>
                      <SiteLink
                        className="button button--ghost"
                        href={`/admin/preview/${a.id}`}
                      >
                        پیش‌نمایش
                      </SiteLink>
                      <Button
                        variant="ghost"
                        disabled={busy}
                        onClick={async () => {
                          if (
                            !window.confirm(
                              `«${a.title}» به حذف‌شده‌ها منتقل شود؟ امکان بازگردانی وجود دارد.`,
                            )
                          )
                            return;
                          setBusy(true);
                          try {
                            await adminRequest(
                              `articles/${a.id}`,
                              csrf,
                              "DELETE",
                              { version: a.version },
                            );
                            router.refresh();
                          } catch (e) {
                            setError((e as Error).message);
                          } finally {
                            setBusy(false);
                          }
                        }}
                      >
                        حذف
                      </Button>
                    </>
                  )}
                </div>
              </article>
            ))
          ) : (
            <p className="cms-empty">مقاله‌ای با این شرایط پیدا نشد.</p>
          )}
        </div>
        <Pagination page={pages.page} pages={pages.pages} onChange={setPage} />
      </section>
    </>
  );
}
export function TaxonomyManager({
  initial,
  csrf,
}: {
  initial: Taxonomy[];
  csrf: string;
}) {
  const [items, setItems] = useState(initial),
    [editing, setEditing] = useState<Taxonomy | null>(null),
    [name, setName] = useState(""),
    [kind, setKind] = useState<"category" | "tag">("category"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function reload() {
    setItems(await adminRequest<Taxonomy[]>("taxonomy", csrf));
  }
  return (
    <>
      <h1>دسته‌بندی‌ها و برچسب‌ها</h1>
      <section className="cms-panel">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              await adminRequest(
                editing ? `taxonomy/${editing.id}` : "taxonomy",
                csrf,
                editing ? "PUT" : "POST",
                { name, kind },
              );
              setName("");
              setEditing(null);
              await reload();
            } catch (ex) {
              setError((ex as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="cms-two-fields">
            <label>
              عنوان
              <input
                value={name}
                maxLength={100}
                required
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              نوع
              <select
                aria-label="نوع"
                value={kind}
                disabled={!!editing}
                onChange={(e) => setKind(e.target.value as typeof kind)}
              >
                <option value="category">دسته‌بندی</option>
                <option value="tag">برچسب</option>
              </select>
            </label>
          </div>
          <div className="cms-actions">
            <Button type="submit" loading={busy}>
              {editing ? "ذخیره تغییرات" : "افزودن"}
            </Button>
            {editing && (
              <Button
                variant="ghost"
                onClick={() => {
                  setEditing(null);
                  setName("");
                }}
              >
                انصراف
              </Button>
            )}
          </div>
        </form>
        {error && (
          <p role="alert" className="cms-error">
            {error}
          </p>
        )}
        <ul className="cms-taxonomy-list">
          {items.map((t) => (
            <li key={t.id}>
              <strong>{t.name}</strong>
              <span>{t.kind === "category" ? "دسته‌بندی" : "برچسب"}</span>
              <Button
                variant="ghost"
                onClick={() => {
                  setEditing(t);
                  setName(t.name);
                  setKind(t.kind);
                }}
              >
                ویرایش
              </Button>
              <Button
                variant="ghost"
                disabled={busy}
                onClick={async () => {
                  if (
                    !window.confirm(
                      "این مورد حذف شود؟ موارد استفاده‌شده قابل حذف نیستند.",
                    )
                  )
                    return;
                  try {
                    await adminRequest(`taxonomy/${t.id}`, csrf, "DELETE");
                    await reload();
                  } catch (e) {
                    setError((e as Error).message);
                  }
                }}
              >
                حذف
              </Button>
            </li>
          ))}
        </ul>
        {!items.length && (
          <p className="cms-empty">دسته‌بندی یا برچسبی ثبت نشده است.</p>
        )}
      </section>
    </>
  );
}
