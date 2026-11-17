import { CmsValidationError } from "@/lib/cms/document";
import type { GeneratedCopy } from "@/lib/content-automation/types";
export function object(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new CmsValidationError("ساختار خروجی معتبر نیست.");
  return input as Record<string, unknown>;
}
export function stringList(
  input: unknown,
  min = 0,
  max = 20,
  length = 4000,
): string[] {
  if (
    !Array.isArray(input) ||
    input.length < min ||
    input.length > max ||
    input.some((s) => typeof s !== "string" || !s.trim() || s.length > length)
  )
    throw new CmsValidationError("فهرست خروجی معتبر نیست.");
  return input.map((s) => String(s).trim());
}
const str = { type: "string" },
  list = { type: "array", items: str };
const obj = (properties: Record<string, unknown>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
export const copySchema = obj({
  title: str,
  slug: str,
  excerpt: str,
  introduction: list,
  sections: {
    type: "array",
    items: obj({
      heading: str,
      paragraphs: list,
      subheadings: {
        type: "array",
        items: obj({ heading: str, paragraphs: list }),
      },
      imagePrompt: str,
      imageAlt: str,
      bullets: list,
      sourceUrls: list,
      table: {
        anyOf: [
          obj({ headers: list, rows: { type: "array", items: list } }),
          { type: "null" },
        ],
      },
    }),
  },
  conclusion: list,
  focusKeyword: str,
  secondaryKeywords: list,
  intent: str,
  category: str,
  tags: list,
  seoTitle: str,
  metaDescription: str,
  coverPrompt: str,
  coverAlt: str,
  bannerPrompt: str,
  bannerAlt: str,
  references: list,
  internalLinks: { type: "array", items: obj({ path: str, anchor: str }) },
});
export function parseCopy(input: unknown): GeneratedCopy {
  const r = object(input),
    text = (key: string, max = 1000) => {
      if (
        typeof r[key] !== "string" ||
        !(r[key] as string).trim() ||
        (r[key] as string).length > max
      )
        throw new CmsValidationError(`فیلد ${key} در خروجی معتبر نیست.`);
      return (r[key] as string).trim();
    };
  if (
    !Array.isArray(r.sections) ||
    r.sections.length < 3 ||
    r.sections.length > 10
  )
    throw new CmsValidationError("مقاله باید بین ۳ تا ۱۰ بخش اصلی داشته باشد.");
  const sections = r.sections.map((raw) => {
    const s = object(raw);
    if (
      typeof s.heading !== "string" ||
      s.heading.length < 3 ||
      s.heading.length > 180 ||
      typeof s.imagePrompt !== "string" ||
      s.imagePrompt.length < 30 ||
      s.imagePrompt.length > 3000 ||
      typeof s.imageAlt !== "string" ||
      s.imageAlt.length < 8 ||
      s.imageAlt.length > 400
    )
      throw new CmsValidationError("عنوان یا تصویر بخش کامل نیست.");
    if (!Array.isArray(s.subheadings) || s.subheadings.length > 10)
      throw new CmsValidationError("زیربخش معتبر نیست.");
    const subheadings = s.subheadings.map((raw) => {
      const h = object(raw);
      if (typeof h.heading !== "string" || !h.heading || h.heading.length > 180)
        throw new CmsValidationError("عنوان زیربخش معتبر نیست.");
      return {
        heading: h.heading,
        paragraphs: stringList(h.paragraphs, 1, 15),
      };
    });
    let table = null;
    if (s.table !== null && s.table !== undefined) {
      const t = object(s.table),
        headers = stringList(t.headers, 1, 8, 150);
      if (!Array.isArray(t.rows) || !t.rows.length || t.rows.length > 20)
        throw new CmsValidationError("ردیف جدول معتبر نیست.");
      table = {
        headers,
        rows: t.rows.map((row) => {
          const cells = stringList(row, headers.length, headers.length, 1000);
          return cells;
        }),
      };
    }
    return {
      heading: s.heading,
      paragraphs: stringList(s.paragraphs, 1, 25),
      subheadings,
      imagePrompt: s.imagePrompt,
      imageAlt: s.imageAlt,
      bullets: stringList(s.bullets || [], 0, 20),
      sourceUrls: stringList(s.sourceUrls || [], 0, 8, 1500),
      table,
    };
  });
  if (!Array.isArray(r.internalLinks) || r.internalLinks.length > 8)
    throw new CmsValidationError("پیوند داخلی معتبر نیست.");
  return {
    title: text("title", 250),
    slug: text("slug", 160),
    excerpt: text("excerpt", 1000),
    introduction: stringList(r.introduction, 1, 8),
    sections,
    conclusion: stringList(r.conclusion, 1, 8),
    focusKeyword: text("focusKeyword", 150),
    secondaryKeywords: stringList(r.secondaryKeywords, 1, 12, 150),
    intent: text("intent", 500),
    category: text("category", 100),
    tags: stringList(r.tags, 1, 8, 100),
    seoTitle: text("seoTitle", 150),
    metaDescription: text("metaDescription", 300),
    coverPrompt: text("coverPrompt", 3000),
    coverAlt: text("coverAlt", 400),
    bannerPrompt: text("bannerPrompt", 3000),
    bannerAlt: text("bannerAlt", 400),
    references: stringList(r.references, 2, 10, 1500),
    internalLinks: r.internalLinks.map((raw) => {
      const l = object(raw);
      if (
        typeof l.path !== "string" ||
        typeof l.anchor !== "string" ||
        l.path.length > 300 ||
        l.anchor.length < 3 ||
        l.anchor.length > 120
      )
        throw new CmsValidationError("پیوند داخلی معتبر نیست.");
      return { path: l.path, anchor: l.anchor };
    }),
  };
}
