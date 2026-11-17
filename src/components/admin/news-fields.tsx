"use client";
import type { NewsMetadata, NewsTopic } from "@/lib/news/types";
import { newsTopics, newsTopicLabels } from "@/lib/news/types";
import { Button } from "@/components/ui/button";
import { newsTimeInput, newsInputTime } from "@/lib/news/time";
const empty: NewsMetadata = {
  eventId: null,
  topic: "ai",
  sourcePublishedAt: "",
  verifiedAt: "",
  sources: [],
  imageIsIllustration: true,
  featuredAlt: "",
};
export function NewsFields({
  value,
  onChange,
}: {
  value: NewsMetadata | null;
  onChange: (v: NewsMetadata) => void;
}) {
  const n = value || empty;
  function edit(p: Partial<NewsMetadata>) {
    onChange({ ...n, ...p, ...("verifiedAt" in p ? {} : { verifiedAt: "" }) });
  }
  return (
    <section className="cms-panel">
      <h2>منابع و صحت خبر</h2>
      <label>
        حوزه خبر
        <select
          value={n.topic}
          onChange={(e) => edit({ topic: e.target.value as NewsTopic })}
        >
          {newsTopics.map((t) => (
            <option key={t} value={t}>
              {newsTopicLabels[t].fa}
            </option>
          ))}
        </select>
      </label>
      <label>
        تاریخ و ساعت انتشار منبع به وقت تهران
        <input
          type="datetime-local"
          value={newsTimeInput(n.sourcePublishedAt)}
          onChange={(e) =>
            edit({
              sourcePublishedAt: newsInputTime(e.target.value),
            })
          }
        />
      </label>
      <small>
        ساعت واردشده به وقت تهران است؛ تاریخ منبع را جایگزین تاریخ انتشار
        بارمانا نمی‌کنیم.
      </small>
      {n.sources.map((s, i) => (
        <fieldset key={i}>
          <legend>منبع {new Intl.NumberFormat("fa-IR").format(i + 1)}</legend>
          {(
            [
              ["title", "عنوان منبع"],
              ["publisher", "نام ناشر"],
              ["url", "نشانی منبع"],
            ] as const
          ).map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                value={s[key]}
                maxLength={key === "url" ? 2000 : 300}
                dir={key === "url" ? "ltr" : "auto"}
                type={key === "url" ? "url" : "text"}
                onChange={(e) =>
                  edit({
                    sources: n.sources.map((v, j) =>
                      j === i ? { ...v, [key]: e.target.value } : v,
                    ),
                  })
                }
              />
            </label>
          ))}
          <Button
            variant="ghost"
            onClick={() =>
              edit({ sources: n.sources.filter((_, j) => j !== i) })
            }
          >
            حذف این منبع
          </Button>
        </fieldset>
      ))}
      {n.sources.length < 8 && (
        <Button
          variant="outline"
          onClick={() =>
            edit({
              sources: [
                ...n.sources,
                { title: "", publisher: "", url: "", publishedAt: null },
              ],
            })
          }
        >
          افزودن منبع
        </Button>
      )}
      <label>
        توضیح تصویر شاخص به زبان همین خبر
        <input
          value={n.featuredAlt}
          maxLength={500}
          dir="auto"
          onChange={(e) => edit({ featuredAlt: e.target.value })}
        />
      </label>
      <label className="cms-check">
        <input
          type="checkbox"
          checked={n.imageIsIllustration}
          onChange={(e) => edit({ imageIsIllustration: e.target.checked })}
        />
        تصویر مفهومی یا تولیدشده است و عکس مستند رویداد نیست.
      </label>
      <label className="cms-check">
        <input
          type="checkbox"
          checked={Boolean(n.verifiedAt)}
          onChange={(e) =>
            edit({
              verifiedAt: e.target.checked ? new Date().toISOString() : "",
            })
          }
        />
        منابع را خوانده‌ام؛ متن، تاریخ‌ها و ترجمه را بررسی کرده‌ام.
      </label>
      {n.verifiedAt && (
        <p>
          آخرین بازبینی:{" "}
          {new Intl.DateTimeFormat("fa-IR", {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "Asia/Tehran",
          }).format(new Date(n.verifiedAt))}
        </p>
      )}
    </section>
  );
}
