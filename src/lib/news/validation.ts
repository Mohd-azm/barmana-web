import { CmsValidationError } from "@/lib/cms/document";
import { safePublicHttpsUrl } from "@/lib/project-website";
import { newsTopics, type NewsMetadata } from "./types";
import { validDate } from "@/lib/content-automation/time";

export function canonicalNewsSource(value: string) {
  const safe = safePublicHttpsUrl(value);
  if (!safe)
    throw new CmsValidationError("نشانی منبع باید HTTPS عمومی و معتبر باشد.");
  const u = new URL(safe);
  u.hash = "";
  for (const key of [...u.searchParams.keys()])
    if (/^utm_|^(?:fbclid|gclid|ref_src)$/i.test(key))
      u.searchParams.delete(key);
  u.searchParams.sort();
  return u.href;
}
function text(v: unknown, max: number) {
  if (typeof v !== "string" || v.length > max)
    throw new CmsValidationError("اطلاعات منبع خبر معتبر نیست.");
  return v.trim();
}
function date(v: unknown, required: boolean, now: number) {
  if (!v && !required) return "";
  if (
    typeof v !== "string" ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(
      v,
    ) ||
    !validDate(v.slice(0, 10)) ||
    !Number.isFinite(Date.parse(v)) ||
    Date.parse(v) > now + 300000
  )
    throw new CmsValidationError("تاریخ خبر یا راستی‌آزمایی معتبر نیست.");
  return new Date(v).toISOString();
}
export function validateNewsMetadata(
  value: unknown,
  publishing = false,
  now = Date.now(),
): NewsMetadata | null {
  if (value === null || value === undefined) {
    if (publishing)
      throw new CmsValidationError(
        "منابع خبر و زمان راستی‌آزمایی را تکمیل کنید.",
      );
    return null;
  }
  if (typeof value !== "object" || Array.isArray(value))
    throw new CmsValidationError("اطلاعات خبر معتبر نیست.");
  const raw = value as Record<string, unknown>;
  if (
    !newsTopics.includes(raw.topic as never) ||
    !Array.isArray(raw.sources) ||
    raw.sources.length > 8 ||
    typeof raw.imageIsIllustration !== "boolean"
  )
    throw new CmsValidationError("دسته یا منابع خبر معتبر نیست.");
  const sources = raw.sources.map((s: unknown) => {
    if (!s || typeof s !== "object" || Array.isArray(s))
      throw new CmsValidationError("منبع خبر معتبر نیست.");
    const r = s as Record<string, unknown>,
      url = text(r.url ?? "", 2000),
      publisher = text(r.publisher ?? "", 150),
      title = text(r.title ?? "", 300);
    if (publishing && (!url || !publisher || !title))
      throw new CmsValidationError("عنوان، ناشر و نشانی منبع الزامی است.");
    return {
      url: url ? canonicalNewsSource(url) : "",
      publisher,
      title,
      publishedAt: r.publishedAt ? date(r.publishedAt, true, now) : null,
    };
  });
  if (publishing && !sources.length)
    throw new CmsValidationError("انتشار خبر بدون منبع معتبر مجاز نیست.");
  if (
    new Set(sources.filter((s) => s.url).map((s) => s.url)).size !==
    sources.filter((s) => s.url).length
  )
    throw new CmsValidationError("منبع تکراری را حذف کنید.");
  const eventId =
    raw.eventId === null || raw.eventId === undefined
      ? null
      : text(raw.eventId, 36);
  if (eventId && !/^[a-f0-9-]{36}$/.test(eventId))
    throw new CmsValidationError("شناسه رویداد خبر معتبر نیست.");
  const verifiedAt = date(raw.verifiedAt, publishing, now);
  if (publishing && Date.parse(verifiedAt) < now - 7 * 86400000)
    throw new CmsValidationError(
      "بازبینی خبر قدیمی است؛ منابع را دوباره بررسی کنید.",
    );
  const featuredAlt = text(raw.featuredAlt ?? "", 500);
  if (publishing && featuredAlt.length < 8)
    throw new CmsValidationError(
      "توضیح تصویر شاخص را به زبان همین خبر تکمیل کنید.",
    );
  return {
    eventId,
    topic: raw.topic as NewsMetadata["topic"],
    sources,
    sourcePublishedAt: date(raw.sourcePublishedAt, publishing, now),
    verifiedAt,
    imageIsIllustration: raw.imageIsIllustration,
    featuredAlt,
  };
}
