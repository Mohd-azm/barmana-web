import { articlePath } from "./slug";
import { documentText, walkDocument } from "./document";
import type { CmsArticle, ContentKind } from "./types";
export function seoDefaults(
  article: Pick<CmsArticle, "title" | "excerpt" | "document">,
) {
  return {
    title: article.title.slice(0, 70),
    description: (article.excerpt || documentText(article.document))
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 160),
  };
}
export function seoChecklist(
  article: Pick<
    CmsArticle,
    "title" | "excerpt" | "document" | "featuredMediaId" | "seo"
  >,
) {
  const fallback = seoDefaults(article),
    nodes = walkDocument(article.document),
    headings = nodes.filter((n) => n.type === "heading");
  return [
    {
      id: "title",
      ok:
        (article.seo.title || fallback.title).length >= 15 &&
        (article.seo.title || fallback.title).length <= 65,
      label: "عنوان سئو بین ۱۵ تا ۶۵ نویسه",
    },
    {
      id: "description",
      ok:
        (article.seo.description || fallback.description).length >= 70 &&
        (article.seo.description || fallback.description).length <= 170,
      label: "توضیحات متا بین ۷۰ تا ۱۷۰ نویسه",
    },
    {
      id: "h1",
      ok: !headings.some((n) => n.attrs?.level === 1),
      label: "عنوان اصلی صفحه تنها H1 باشد؛ تیترهای متن از H2 آغاز شوند",
    },
    {
      id: "hierarchy",
      ok: headings.every(
        (n, i) =>
          Number(n.attrs?.level) <=
          (i ? Number(headings[i - 1].attrs?.level) + 1 : 2),
      ),
      label: "سطوح تیتر بدون پرش باشند",
    },
    {
      id: "alt",
      ok: nodes
        .filter((n) => n.type === "image")
        .every((n) => String(n.attrs?.alt ?? "").trim()),
      label: "تمام تصاویر متن جایگزین داشته باشند",
    },
    {
      id: "featured",
      ok: Boolean(article.featuredMediaId),
      label: "تصویر شاخص انتخاب شده باشد",
    },
    {
      id: "internal",
      ok: nodes.some((n) =>
        n.marks?.some(
          (m) =>
            m.type === "link" &&
            m.attrs?.href.startsWith("/") &&
            !m.attrs.href.startsWith("//"),
        ),
      ),
      label: "حداقل یک پیوند داخلی مرتبط وجود داشته باشد",
    },
  ];
}
export function articleCanonical(
  article: Pick<CmsArticle, "slug" | "seo"> & { kind?: ContentKind },
  origin: string,
) {
  return (
    article.seo.canonical ||
    new URL(articlePath(article.slug, article.kind), origin).href
  );
}
