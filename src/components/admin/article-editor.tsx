"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SiteLink } from "@/components/ui/site-link";
import { Dialog } from "@/components/ui/dialog";
import { OptimizedImage } from "@/components/ui/optimized-image";
import { BlockEditor } from "./block-editor";
import { MediaLibrary } from "./media-library";
import { adminRequest } from "@/lib/cms/client";
import {
  articleStatusLabels,
  emptyDocument,
  emptySeo,
  type CmsArticle,
  type CmsUser,
  type Taxonomy,
} from "@/lib/cms/types";
import { normalizeSlug } from "@/lib/cms/slug";
import { seoChecklist, seoDefaults } from "@/lib/cms/seo";
import { NewsFields } from "./news-fields";
const payload = (a: CmsArticle) => ({
  kind: a.kind,
  news: a.news,
  title: a.title,
  slug: a.slug,
  language: a.language,
  excerpt: a.excerpt,
  document: a.document,
  authorId: a.authorId,
  categoryId: a.categoryId,
  tagIds: a.tags.map((t) => t.id),
  featuredMediaId: a.featuredMediaId,
  seo: a.seo,
  translationGroup: a.translationGroup,
});
export function ArticleEditor({
  initial,
  user,
  csrf,
  categories,
  authors,
  contentKind = "article",
}: {
  initial: CmsArticle | null;
  user: CmsUser;
  csrf: string;
  categories: Taxonomy[];
  authors: { id: string; name: string }[];
  contentKind?: "article" | "news";
}) {
  const router = useRouter();
  const [article, setArticle] = useState<CmsArticle>(
    initial || {
      kind: contentKind,
      news: null,
      id: "",
      title: "",
      slug: "",
      language: "fa",
      excerpt: "",
      document: emptyDocument,
      status: "draft",
      authorId: user.id,
      authorName: user.displayName,
      categoryId: null,
      categoryName: "",
      tags: [],
      featuredMediaId: null,
      seo: emptySeo,
      translationGroup: null,
      publishedAt: null,
      updatedAt: "",
      createdAt: "",
      deletedAt: null,
      version: 0,
    },
  );
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(
      initial
        ? "آخرین نسخه ذخیره‌شده آماده ویرایش است."
        : contentKind === "news"
          ? "برای شروع، عنوان خبر را بنویسید."
          : "برای شروع، عنوان مقاله را بنویسید.",
    ),
    [error, setError] = useState(""),
    [picker, setPicker] = useState<"featured" | "social" | null>(null),
    [desiredStatus, setDesiredStatus] = useState<
      "draft" | "disabled" | "archived"
    >("draft"),
    [history, setHistory] = useState<
      { id: string; createdAt: string; editorName: string }[]
    >([]),
    [editorKey, setEditorKey] = useState(0);
  const latest = useRef(article),
    version = useRef(article.version),
    id = useRef(article.id),
    locked = useRef(false),
    blocked = useRef(false),
    lastSaved = useRef(JSON.stringify(payload(article)));
  useEffect(() => {
    latest.current = article;
  }, [article]);
  const edit = (patch: Partial<CmsArticle>) => {
    blocked.current = false;
    setArticle((a) => ({
      ...a,
      ...patch,
      ...(a.kind === "news" &&
      a.news &&
      ["document", "title", "excerpt", "language"].some((k) => k in patch)
        ? { news: { ...a.news, verifiedAt: "" } }
        : {}),
    }));
    setMessage("تغییرات ذخیره‌نشده");
  };
  const save = useCallback(
    async (intent = "save", status?: string) => {
      if (locked.current) return null;
      locked.current = true;
      setBusy(true);
      setError("");
      setMessage("در حال ذخیره…");
      const current = latest.current,
        body = payload(current);
      try {
        const saved = await adminRequest<CmsArticle>(
          id.current ? `articles/${id.current}` : "articles",
          csrf,
          id.current ? "PUT" : "POST",
          { ...body, version: version.current, intent, status },
        );
        id.current = saved.id;
        version.current = saved.version;
        lastSaved.current = JSON.stringify(body);
        blocked.current = false;
        setArticle((a) => ({
          ...a,
          id: saved.id,
          version: saved.version,
          status: saved.status,
          publishedAt: saved.publishedAt,
          updatedAt: saved.updatedAt,
        }));
        if (!current.id)
          window.history.replaceState(
            null,
            "",
            `/admin/${current.kind === "news" ? "news" : "articles"}/${saved.id}`,
          );
        setMessage(
          intent === "publish"
            ? current.kind === "news"
              ? "خبر منتشر شد."
              : "مقاله منتشر شد."
            : "ذخیره شد؛ تغییرات متن تنها با «انتشار» عمومی می‌شوند.",
        );
        return saved;
      } catch (e) {
        blocked.current = true;
        setError((e as Error).message);
        setMessage("ذخیره انجام نشد؛ ورودی‌ها حفظ شده‌اند.");
        return null;
      } finally {
        locked.current = false;
        setBusy(false);
      }
    },
    [csrf],
  );
  const fingerprint = JSON.stringify(payload(article));
  useEffect(() => {
    if (
      busy ||
      blocked.current ||
      fingerprint === lastSaved.current ||
      !article.title.trim() ||
      !article.slug.trim()
    )
      return;
    const timer = setTimeout(() => void save(), 1800);
    return () => clearTimeout(timer);
  }, [fingerprint, article.title, article.slug, busy, save]);
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      if (JSON.stringify(payload(latest.current)) !== lastSaved.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
  const defaults = seoDefaults(article),
    checks = seoChecklist(article);
  return (
    <>
      <header className="cms-editor-heading">
        <div>
          <span className="eyebrow">استودیوی محتوا</span>
          <h1>
            {article.kind === "news"
              ? initial
                ? "ویرایش خبر"
                : "خبر جدید"
              : initial
                ? "ویرایش مقاله"
                : "مقاله جدید"}
          </h1>
          <p role="status" aria-live="polite">
            {message}
          </p>
        </div>
        <div className="cms-actions">
          <Button variant="outline" loading={busy} onClick={() => void save()}>
            ذخیره پیش‌نویس
          </Button>
          <Button
            variant="outline"
            disabled={busy}
            onClick={async () => {
              const saved = await save();
              if (saved) router.push(`/admin/preview/${saved.id}`);
            }}
          >
            پیش‌نمایش
          </Button>
          {article.kind === "news" &&
          article.news?.eventId &&
          !article.publishedAt ? (
            <SiteLink className="button button--primary" href="/admin/newsdesk">
              انتشار دو نسخه از پایش خبر
            </SiteLink>
          ) : (
            <Button loading={busy} onClick={() => void save("publish")}>
              {article.kind === "news" ? "انتشار خبر" : "انتشار مقاله"}
            </Button>
          )}
        </div>
      </header>
      {error && (
        <p role="alert" className="cms-error">
          {error}
        </p>
      )}
      <div className="cms-editor-layout">
        <section className="cms-editor-main cms-panel">
          <label>
            {article.kind === "news" ? "عنوان خبر" : "عنوان مقاله"}
            <input
              value={article.title}
              maxLength={250}
              dir="auto"
              onChange={(e) => {
                const title = e.target.value;
                edit({
                  title,
                  ...(!article.id ||
                  article.slug === normalizeSlug(article.title)
                    ? { slug: normalizeSlug(title) }
                    : {}),
                });
              }}
            />
          </label>
          <div className="cms-two-fields">
            <label>
              {article.kind === "news" ? "زبان خبر" : "زبان مقاله"}
              <select
                aria-label={article.kind === "news" ? "زبان خبر" : "زبان مقاله"}
                value={article.language}
                onChange={(e) =>
                  edit({ language: e.target.value as "fa" | "en" })
                }
              >
                <option value="fa">فارسی — راست‌چین</option>
                <option value="en">انگلیسی — چپ‌چین</option>
              </select>
            </label>
            <label>
              {article.kind === "news"
                ? "نامک و آدرس خبر"
                : "نامک و آدرس مقاله"}
              <input
                aria-label={
                  article.kind === "news"
                    ? "نامک و آدرس خبر"
                    : "نامک و آدرس مقاله"
                }
                aria-describedby="cms-slug-help"
                value={article.slug}
                dir="auto"
                maxLength={160}
                onChange={(e) => edit({ slug: normalizeSlug(e.target.value) })}
              />
              <small id="cms-slug-help">
                {article.kind === "news" ? "/news/" : "/"}
                {article.slug ||
                  (article.kind === "news" ? "نامک-خبر" : "نامک-مقاله")}
              </small>
            </label>
          </div>
          <label>
            {article.kind === "news" ? "خلاصه خبر" : "خلاصه مقاله"}
            <textarea
              value={article.excerpt}
              dir={article.language === "fa" ? "rtl" : "ltr"}
              maxLength={1000}
              onChange={(e) => edit({ excerpt: e.target.value })}
            />
          </label>
          <h2>{article.kind === "news" ? "محتوای خبر" : "محتوای مقاله"}</h2>
          <BlockEditor
            key={editorKey}
            document={article.document}
            language={article.language}
            csrf={csrf}
            onChange={(document) => edit({ document })}
          />
        </section>
        <aside className="cms-editor-sidebar">
          {article.kind === "news" && (
            <NewsFields
              value={article.news}
              onChange={(news) => edit({ news })}
            />
          )}
          <section className="cms-panel">
            <h2>تنظیمات انتشار</h2>
            <p>
              وضعیت فعلی: <strong>{articleStatusLabels[article.status]}</strong>
            </p>
            <label>
              نویسنده
              <select
                value={article.authorId}
                onChange={(e) => edit({ authorId: e.target.value })}
              >
                {authors.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              دسته‌بندی
              <select
                aria-label="دسته‌بندی"
                value={article.categoryId || ""}
                onChange={(e) => edit({ categoryId: e.target.value || null })}
              >
                <option value="">انتخاب دسته‌بندی</option>
                {categories
                  .filter((t) => t.kind === "category")
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
              </select>
            </label>
            <fieldset>
              <legend>برچسب‌ها</legend>
              {categories
                .filter((t) => t.kind === "tag")
                .map((t) => (
                  <label className="cms-check" key={t.id}>
                    <input
                      type="checkbox"
                      checked={article.tags.some((x) => x.id === t.id)}
                      onChange={(e) =>
                        edit({
                          tags: e.target.checked
                            ? [...article.tags, { id: t.id, name: t.name }]
                            : article.tags.filter((x) => x.id !== t.id),
                        })
                      }
                    />
                    {t.name}
                  </label>
                ))}
            </fieldset>
            <label>
              گروه ترجمه مشترک
              <input
                dir="ltr"
                value={article.translationGroup || ""}
                placeholder="شناسه مشترک دو نسخه زبانی"
                onChange={(e) =>
                  edit({ translationGroup: e.target.value || null })
                }
              />
            </label>
            <Button
              variant="ghost"
              onClick={() => edit({ translationGroup: crypto.randomUUID() })}
            >
              ساخت شناسه گروه ترجمه
            </Button>
            <small>این شناسه را در نسخه زبان دیگر نیز وارد کنید.</small>
            <label>
              تغییر وضعیت
              <select
                aria-label="تغییر وضعیت"
                value={desiredStatus}
                onChange={(e) =>
                  setDesiredStatus(e.target.value as typeof desiredStatus)
                }
              >
                <option value="draft">لغو انتشار / پیش‌نویس</option>
                <option value="disabled">غیرفعال</option>
                <option value="archived">بایگانی</option>
              </select>
            </label>
            <Button
              variant="outline"
              disabled={busy || !article.id}
              onClick={() => {
                if (window.confirm("وضعیت عمومی مقاله تغییر کند؟"))
                  void save("status", desiredStatus);
              }}
            >
              اعمال وضعیت
            </Button>
          </section>
          <section className="cms-panel">
            <h2>تصویر شاخص</h2>
            {article.featuredMediaId ? (
              <OptimizedImage
                src={`/media/${article.featuredMediaId}/480`}
                alt="تصویر شاخص انتخاب‌شده"
                width={480}
                height={320}
              />
            ) : (
              <p>هنوز تصویری انتخاب نشده است.</p>
            )}
            <div className="cms-actions">
              <Button variant="outline" onClick={() => setPicker("featured")}>
                انتخاب تصویر شاخص
              </Button>
              {article.featuredMediaId && (
                <Button
                  variant="ghost"
                  onClick={() => edit({ featuredMediaId: null })}
                >
                  برداشتن تصویر
                </Button>
              )}
            </div>
          </section>
          <section className="cms-panel">
            <h2>مدیریت سئو</h2>
            <p>فیلد خالی از عنوان و محتوای همین مقاله ساخته می‌شود.</p>
            {(
              [
                ["title", "عنوان سئو", defaults.title],
                ["description", "توضیحات متا", defaults.description],
                [
                  "canonical",
                  "نشانی canonical",
                  "خودکار؛ آدرس نهایی همین مقاله",
                ],
                ["ogTitle", "عنوان اشتراک‌گذاری", article.title],
                ["ogDescription", "توضیح اشتراک‌گذاری", defaults.description],
              ] as const
            ).map(([key, label, placeholder]) => (
              <label key={key}>
                {label}
                <input
                  value={article.seo[key]}
                  placeholder={placeholder}
                  dir={key === "canonical" ? "ltr" : "auto"}
                  maxLength={
                    key === "canonical" ? 500 : key === "title" ? 100 : 300
                  }
                  onChange={(e) =>
                    edit({ seo: { ...article.seo, [key]: e.target.value } })
                  }
                />
              </label>
            ))}
            <label className="cms-check">
              <input
                type="checkbox"
                checked={article.seo.noindex}
                onChange={(e) =>
                  edit({ seo: { ...article.seo, noindex: e.target.checked } })
                }
              />
              عدم ایندکس این مقاله
            </label>
            <Button variant="outline" onClick={() => setPicker("social")}>
              تصویر اشتراک‌گذاری اختصاصی
            </Button>
            {article.seo.ogImageId && (
              <Button
                variant="ghost"
                onClick={() =>
                  edit({ seo: { ...article.seo, ogImageId: null } })
                }
              >
                استفاده از تصویر شاخص
              </Button>
            )}
            <div className="cms-social-preview">
              <small>پیش‌نمایش اشتراک‌گذاری</small>
              <strong>
                {article.seo.ogTitle || article.seo.title || defaults.title}
              </strong>
              <p>
                {article.seo.ogDescription ||
                  article.seo.description ||
                  defaults.description}
              </p>
            </div>
            <h3>بررسی سئو</h3>
            <ul className="cms-seo-checks">
              {checks.map((c) => (
                <li key={c.id} className={c.ok ? "is-ok" : "is-warning"}>
                  {c.ok ? "✓" : "!"} {c.label}
                </li>
              ))}
            </ul>
            <small>این بررسی فنی، تضمین رتبه یا ایندکس‌شدن نیست.</small>
          </section>
        </aside>
      </div>
      {!!article.id && (
        <section className="cms-panel">
          <h2>تاریخچه و بازیابی</h2>
          <Button
            variant="outline"
            onClick={async () => {
              try {
                setHistory(
                  await adminRequest(`articles/${article.id}/revisions`, csrf),
                );
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            نمایش نسخه‌های قبلی
          </Button>
          <ul>
            {history.map((r) => (
              <li key={r.id}>
                {new Intl.DateTimeFormat("fa-IR", {
                  dateStyle: "medium",
                  timeStyle: "short",
                }).format(new Date(r.createdAt))}{" "}
                — {r.editorName}{" "}
                <Button
                  variant="ghost"
                  disabled={busy}
                  onClick={async () => {
                    if (
                      !window.confirm("این نسخه به‌عنوان پیش‌نویس بازیابی شود؟")
                    )
                      return;
                    try {
                      const result = await adminRequest<CmsArticle>(
                        `articles/${article.id}/revisions`,
                        csrf,
                        "POST",
                        { revisionId: r.id, version: version.current },
                      );
                      version.current = result.version;
                      lastSaved.current = JSON.stringify(payload(result));
                      setArticle(result);
                      setEditorKey((k) => k + 1);
                      setMessage("نسخه قبلی به‌عنوان پیش‌نویس بازیابی شد.");
                    } catch (e) {
                      setError((e as Error).message);
                    }
                  }}
                >
                  بازیابی
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {picker && (
        <Dialog
          title={
            picker === "featured" ? "انتخاب تصویر شاخص" : "تصویر اشتراک‌گذاری"
          }
          className="cms-media-dialog"
          onClose={() => setPicker(null)}
        >
          <MediaLibrary
            csrf={csrf}
            onSelect={(media) => {
              if (picker === "featured") edit({ featuredMediaId: media.id });
              else edit({ seo: { ...article.seo, ogImageId: media.id } });
              setPicker(null);
            }}
          />
        </Dialog>
      )}
    </>
  );
}
