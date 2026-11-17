import type { CmsArticle, CmsMedia } from "@/lib/cms/types";
import { CmsValidationError, documentText } from "@/lib/cms/document";
import { seoChecklist } from "@/lib/cms/seo";
import { validateNewsMetadata } from "./validation";
export function validateNewsPublication(a: CmsArticle, media: CmsMedia | null) {
  validateNewsMetadata(a.news, true);
  const critical = seoChecklist(a).filter((c) => !c.ok);
  if (critical.length)
    throw new CmsValidationError(
      "کنترل کیفیت خبر: " + critical.map((c) => c.label).join("؛ "),
    );
  const text = documentText(a.document),
    words = text.split(/\s+/).filter(Boolean);
  if (/\b(?:lorem ipsum|placeholder|TODO)\b/i.test(text))
    throw new CmsValidationError("محتوای ناقص یا Placeholder نباید منتشر شود.");
  const paragraphs =
    a.document.content
      ?.filter((n) => n.type === "paragraph")
      .map((n) => documentText(n).trim())
      .filter((t) => t.length > 80) || [];
  if (new Set(paragraphs).size !== paragraphs.length)
    throw new CmsValidationError("پاراگراف تکراری را پیش از انتشار حذف کنید.");
  if (
    words.length < 75 ||
    !media ||
    media.width < 1200 ||
    media.height < 600 ||
    !media.alt.trim()
  )
    throw new CmsValidationError("متن خبر یا کیفیت تصویر شاخص کافی نیست.");
  const fa = (text.match(/[\u0600-\u06ff]/g) || []).length,
    en = (text.match(/[a-z]/gi) || []).length;
  if ((a.language === "fa" ? fa : en) < (a.language === "fa" ? en : fa))
    throw new CmsValidationError("زبان متن با زبان خبر هماهنگ نیست.");
  return {
    metadata: true,
    headings: true,
    images: true,
    language: true,
    seo: true,
  };
}
