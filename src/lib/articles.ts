import type { BlogPost } from "@/content/publications";
export function isArticlePublished(
  article: BlogPost,
  now = Date.now(),
): boolean {
  const published = Date.parse(article.publishedAt);
  return (
    article.publicationApproved &&
    article.publicationStatus !== "draft" &&
    Number.isFinite(published) &&
    published <= now
  );
}
export function verifiedUpdatedAt(
  article: BlogPost,
  now = Date.now(),
): string | undefined {
  const updated = Date.parse(article.updatedAt ?? "");
  return Number.isFinite(updated) &&
    updated >= Date.parse(article.publishedAt) &&
    updated <= now
    ? article.updatedAt
    : undefined;
}
export function articleReadingMinutes(article: BlogPost): number {
  const text = article.blocks
    .flatMap((block) =>
      "text" in block
        ? [block.text]
        : block.type === "list"
          ? [...block.items]
          : [],
    )
    .join(" ");
  return Math.max(
    1,
    Math.ceil(text.trim().split(/\s+/).filter(Boolean).length / 200),
  );
}
export function articleHeadings(article: BlogPost) {
  let hasSection = false;
  return article.blocks.flatMap((block, index) => {
    if (block.type !== "heading") return [];
    const level = block.level === 3 && hasSection ? 3 : 2;
    if (level === 2) hasSection = true;
    return [{ id: `article-section-${index + 1}`, title: block.text, level }];
  });
}
export const validViewCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
