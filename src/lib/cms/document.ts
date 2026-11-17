import type { ContentNode } from "./types";
export class CmsValidationError extends Error {
  constructor(
    message: string,
    public status = 422,
  ) {
    super(message);
  }
}
export function safeLink(value: string): boolean {
  if (!value || /[\u0000-\u0020\u007f\\]/.test(value)) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  if (value.startsWith("#")) return /^#[\p{L}\p{N}_-]+$/u.test(value);
  try {
    const url = new URL(value);
    return (
      ["https:", "http:", "mailto:", "tel:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}
const blocks = new Set([
  "doc",
  "paragraph",
  "heading",
  "text",
  "bulletList",
  "orderedList",
  "listItem",
  "blockquote",
  "horizontalRule",
  "hardBreak",
  "image",
  "table",
  "tableRow",
  "tableCell",
  "tableHeader",
]);
const markTypes = new Set(["bold", "italic", "underline", "strike", "link"]);
export function validateDocument(input: unknown): ContentNode {
  let count = 0,
    textLength = 0;
  function parse(value: unknown, depth: number): ContentNode {
    if (
      !value ||
      typeof value !== "object" ||
      Array.isArray(value) ||
      depth > 16 ||
      ++count > 4000
    )
      throw new CmsValidationError("ساختار یا اندازه محتوای مقاله معتبر نیست.");
    const raw = value as Record<string, unknown>;
    if (typeof raw.type !== "string" || !blocks.has(raw.type))
      throw new CmsValidationError("بلوک محتوایی پشتیبانی نمی‌شود.");
    const node: ContentNode = { type: raw.type };
    if (raw.type === "text") {
      if (
        typeof raw.text !== "string" ||
        !raw.text ||
        (textLength += raw.text.length) > 160000
      )
        throw new CmsValidationError("متن مقاله بیش از حد مجاز است.");
      node.text = raw.text;
      if (raw.marks !== undefined) {
        if (!Array.isArray(raw.marks) || raw.marks.length > 6)
          throw new CmsValidationError("قالب‌بندی متن معتبر نیست.");
        node.marks = raw.marks.map((m: unknown) => {
          if (
            !m ||
            typeof m !== "object" ||
            !("type" in m) ||
            !markTypes.has(String(m.type))
          )
            throw new CmsValidationError("قالب‌بندی متن پشتیبانی نمی‌شود.");
          if (m.type !== "link") return { type: String(m.type) };
          const href = String(
            (m as { attrs?: { href?: unknown } }).attrs?.href ?? "",
          );
          if (!safeLink(href))
            throw new CmsValidationError("نشانی پیوند معتبر نیست.");
          return { type: "link", attrs: { href } };
        });
      }
    }
    const attrs = (
      raw.attrs && typeof raw.attrs === "object" ? raw.attrs : {}
    ) as Record<string, unknown>;
    if (["paragraph", "heading", "image"].includes(raw.type)) {
      node.attrs = {};
      if (
        ["left", "center", "right", "justify"].includes(String(attrs.textAlign))
      )
        node.attrs.textAlign = String(attrs.textAlign);
      if (["rtl", "ltr", "auto"].includes(String(attrs.dir)))
        node.attrs.dir = String(attrs.dir);
    }
    if (raw.type === "heading") {
      if (![1, 2, 3, 4].includes(Number(attrs.level)))
        throw new CmsValidationError("سطح تیتر معتبر نیست.");
      node.attrs!.level = Number(attrs.level);
    }
    if (raw.type === "image") {
      if (
        typeof attrs.mediaId !== "string" ||
        !/^[a-f0-9-]{36}$/.test(attrs.mediaId)
      )
        throw new CmsValidationError(
          "تصویر باید از کتابخانه رسانه انتخاب شود.",
        );
      node.attrs = {
        ...node.attrs,
        mediaId: attrs.mediaId,
        alt: String(attrs.alt ?? "").slice(0, 500),
        caption: String(attrs.caption ?? "").slice(0, 1000),
      };
    }
    if (raw.type === "orderedList")
      node.attrs = {
        start: Math.max(1, Math.min(10000, Number(attrs.start) || 1)),
      };
    if (["tableCell", "tableHeader"].includes(raw.type))
      node.attrs = {
        colspan: Math.max(1, Math.min(12, Number(attrs.colspan) || 1)),
        rowspan: Math.max(1, Math.min(50, Number(attrs.rowspan) || 1)),
      };
    if (raw.content !== undefined) {
      if (!Array.isArray(raw.content) || raw.content.length > 500)
        throw new CmsValidationError("تعداد بلوک‌ها بیش از حد مجاز است.");
      node.content = raw.content.map((child) => parse(child, depth + 1));
    }
    if (
      ["image", "text", "hardBreak", "horizontalRule"].includes(raw.type) &&
      node.content?.length
    )
      throw new CmsValidationError("ساختار بلوک معتبر نیست.");
    const inline = new Set(["text", "hardBreak"]);
    const block = new Set([
      "paragraph",
      "heading",
      "bulletList",
      "orderedList",
      "blockquote",
      "horizontalRule",
      "image",
      "table",
    ]);
    const allowed =
      raw.type === "doc" ||
      raw.type === "blockquote" ||
      raw.type === "listItem" ||
      raw.type === "tableCell" ||
      raw.type === "tableHeader"
        ? block
        : raw.type === "paragraph" || raw.type === "heading"
          ? inline
          : raw.type === "bulletList" || raw.type === "orderedList"
            ? new Set(["listItem"])
            : raw.type === "table"
              ? new Set(["tableRow"])
              : raw.type === "tableRow"
                ? new Set(["tableCell", "tableHeader"])
                : new Set<string>();
    if (node.content?.some((child) => !allowed.has(child.type)))
      throw new CmsValidationError("ترتیب داخلی بلوک‌های مقاله معتبر نیست.");
    if (
      [
        "table",
        "tableRow",
        "bulletList",
        "orderedList",
        "listItem",
        "tableCell",
        "tableHeader",
      ].includes(raw.type) &&
      !node.content?.length
    )
      throw new CmsValidationError("ساختار جدول یا فهرست ناقص است.");
    return node;
  }
  const doc = parse(input, 0);
  if (
    doc.type !== "doc" ||
    !doc.content ||
    doc.content.some((n) =>
      [
        "doc",
        "text",
        "tableCell",
        "tableRow",
        "tableHeader",
        "listItem",
        "hardBreak",
      ].includes(n.type),
    )
  )
    throw new CmsValidationError("ساختار اصلی مقاله معتبر نیست.");
  return doc;
}
export function walkDocument(doc: ContentNode): ContentNode[] {
  return [doc, ...(doc.content ?? []).flatMap(walkDocument)];
}
export function documentText(doc: ContentNode): string {
  return walkDocument(doc)
    .filter((n) => n.type === "text")
    .map((n) => n.text ?? "")
    .join(" ");
}
export function documentMediaIds(doc: ContentNode): string[] {
  return [
    ...new Set(
      walkDocument(doc)
        .filter((n) => n.type === "image")
        .map((n) => String(n.attrs?.mediaId)),
    ),
  ];
}
export function documentHeadings(doc: ContentNode) {
  return (doc.content ?? []).flatMap((n, i) =>
    n.type === "heading"
      ? [
          {
            id: `section-${i}`,
            title: documentText(n),
            level: Number(n.attrs?.level),
          },
        ]
      : [],
  );
}
