"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { OptimizedImage } from "@/components/ui/optimized-image";
import { adminRequest } from "@/lib/cms/client";
import type { CmsMedia } from "@/lib/cms/types";
export function MediaLibrary({
  csrf,
  onSelect,
}: {
  csrf: string;
  onSelect?: (media: CmsMedia) => void;
}) {
  const [media, setMedia] = useState<CmsMedia[]>([]),
    [selected, setSelected] = useState<CmsMedia | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true),
    [notice, setNotice] = useState("");
  useEffect(() => {
    let live = true;
    adminRequest<CmsMedia[]>("media", csrf)
      .then((data) => {
        if (live) setMedia(data);
      })
      .catch((e) => {
        if (live) setError(e.message);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [csrf]);
  async function reload() {
    setMedia(await adminRequest<CmsMedia[]>("media", csrf));
  }
  return (
    <section className="cms-media">
      <div className="cms-section-top">
        <div>
          <h2>کتابخانه رسانه</h2>
          <p>تصاویر ثابت تا ۱۰ مگابایت؛ تبدیل امن به WebP در سه اندازه.</p>
        </div>
        <label className="button button--outline cms-upload">
          {busy ? "در حال پردازش…" : "بارگذاری تصویر"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            disabled={busy}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setBusy(true);
              setError("");
              try {
                const form = new FormData();
                form.set("file", file);
                const item = await adminRequest<CmsMedia>(
                  "media",
                  csrf,
                  "POST",
                  form,
                );
                await reload();
                setSelected(item);
                setNotice("تصویر بارگذاری شد؛ متن جایگزین آن را تکمیل کنید.");
              } catch (ex) {
                setError((ex as Error).message);
              } finally {
                setBusy(false);
                e.target.value = "";
              }
            }}
          />
        </label>
      </div>
      {error && (
        <p role="alert" className="cms-error">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="cms-notice">
          {notice}
        </p>
      )}
      {loading ? (
        <p role="status">در حال دریافت تصاویر…</p>
      ) : !media.length ? (
        <p className="cms-empty">هنوز تصویری بارگذاری نشده است.</p>
      ) : (
        <div className="cms-media-grid">
          {media.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`cms-media-item ${selected?.id === m.id ? "is-active" : ""}`}
              aria-pressed={selected?.id === m.id}
              onClick={() => setSelected(m)}
            >
              <OptimizedImage
                src={`/media/${m.id}/480`}
                width={m.width}
                height={m.height}
                alt={m.alt || "تصویر بارگذاری‌شده؛ متن جایگزین تکمیل نشده"}
              />
              <span>{m.title || "تصویر بدون عنوان"}</span>
              <small>
                {m.width} × {m.height}
              </small>
            </button>
          ))}
        </div>
      )}
      {selected && (
        <div className="cms-panel cms-media-details">
          <h3>مشخصات تصویر</h3>
          <label>
            متن جایگزین
            <input
              value={selected.alt}
              maxLength={500}
              onChange={(e) =>
                setSelected({ ...selected, alt: e.target.value })
              }
            />
          </label>
          <label>
            عنوان تصویر
            <input
              value={selected.title}
              maxLength={500}
              onChange={(e) =>
                setSelected({ ...selected, title: e.target.value })
              }
            />
          </label>
          <label>
            توضیح زیر تصویر
            <textarea
              value={selected.caption}
              maxLength={1000}
              onChange={(e) =>
                setSelected({ ...selected, caption: e.target.value })
              }
            />
          </label>
          <p>
            محل استفاده:{" "}
            {selected.usedBy?.length
              ? selected.usedBy.map((a) => a.title).join("، ")
              : "در مقاله‌ای استفاده نشده است"}
          </p>
          <div className="cms-actions">
            <Button
              loading={busy}
              onClick={async () => {
                setBusy(true);
                setError("");
                try {
                  const result = await adminRequest<CmsMedia>(
                    `media/${selected.id}`,
                    csrf,
                    "PUT",
                    {
                      alt: selected.alt,
                      title: selected.title,
                      caption: selected.caption,
                    },
                  );
                  setSelected({ ...result, usedBy: selected.usedBy });
                  await reload();
                  setNotice("مشخصات تصویر ذخیره شد.");
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              ذخیره مشخصات
            </Button>
            {onSelect && (
              <Button
                variant="outline"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setError("");
                  try {
                    const saved = await adminRequest<CmsMedia>(
                      `media/${selected.id}`,
                      csrf,
                      "PUT",
                      {
                        alt: selected.alt,
                        title: selected.title,
                        caption: selected.caption,
                      },
                    );
                    onSelect(saved);
                  } catch (e) {
                    setError((e as Error).message);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                انتخاب این تصویر
              </Button>
            )}
            <Button
              variant="ghost"
              disabled={busy}
              onClick={async () => {
                if (
                  !window.confirm(
                    "این تصویر حذف شود؟ تصاویر مورد استفاده قابل حذف نیستند.",
                  )
                )
                  return;
                setBusy(true);
                setError("");
                try {
                  await adminRequest(`media/${selected.id}`, csrf, "DELETE");
                  setSelected(null);
                  await reload();
                  setNotice("تصویر حذف شد.");
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              حذف تصویر
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
