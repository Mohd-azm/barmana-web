import { createHash } from "node:crypto";
import { services } from "@/content/site";
import { publishedArticles } from "@/server/cms/articles";
import { articlePath, normalizeSlug, validSlug } from "@/lib/cms/slug";
import { documentText, validateDocument } from "@/lib/cms/document";
import type { ContentNode, CmsArticle } from "@/lib/cms/types";
import type {
  ProductionArtifact,
  QualityCheck,
  QualityReport,
  TopicInput,
} from "@/lib/content-automation/types";
import { normalizeTopic } from "@/lib/content-automation/topics";
export function internalCatalog() {
  return [
    {
      path: "/services",
      title: "خدمات نرم‌افزاری و هوش مصنوعی / Software and AI services",
    },
    { path: "/about", title: "درباره بارمانا / About Barmana" },
    { path: "/pricing-calculator", title: "برآورد پروژه / Project estimation" },
    ...services.map((s) => ({
      path: `/services/${s.id}`,
      title: `${s.title}: ${s.description}`,
    })),
    ...publishedArticles()
      .slice(0, 60)
      .map((a) => ({ path: articlePath(a.slug), title: a.title })),
  ];
}
export function artifactFingerprint(artifact: ProductionArtifact) {
  const { quality: _, ...data } = artifact;
  void _;
  return createHash("sha256").update(JSON.stringify(data)).digest("hex");
}
const text = (value: string): ContentNode => ({ type: "text", text: value });
const paragraph = (value: string): ContentNode => ({
  type: "paragraph",
  content: [text(value)],
});
const heading = (value: string, level = 2): ContentNode => ({
  type: "heading",
  attrs: { level },
  content: [text(value)],
});
const link = (label: string, href: string): ContentNode => ({
  type: "paragraph",
  content: [
    { type: "text", text: label, marks: [{ type: "link", attrs: { href } }] },
  ],
});
export function assembleDocument(
  artifact: ProductionArtifact,
  language: "fa" | "en",
): ContentNode {
  const c = artifact.copy!,
    images = artifact.images || [],
    nodes: ContentNode[] = [];
  const image = (role: string) => {
    const i = images.find((i) => i.role === role);
    if (!i) return;
    const alt =
      role === "banner"
        ? c.bannerAlt
        : c.sections[Number(role.split(":")[1])]?.imageAlt || c.coverAlt;
    nodes.push({
      type: "image",
      attrs: {
        mediaId: i.mediaId,
        alt,
        caption:
          language === "fa"
            ? "تصویر مفهومی تولیدشده برای این مقاله؛ عکس مستند یک شرکت یا مشتری نیست."
            : "Generated editorial illustration; not a documentary photograph of a company or client.",
      },
    });
  };
  nodes.push(...c.introduction.map(paragraph));
  image("banner");
  c.sections.forEach((s, index) => {
    nodes.push(heading(s.heading));
    image(`section:${index}`);
    nodes.push(...s.paragraphs.map(paragraph));
    for (const sub of s.subheadings) {
      nodes.push(heading(sub.heading, 3), ...sub.paragraphs.map(paragraph));
    }
    if (s.bullets.length)
      nodes.push({
        type: "bulletList",
        content: s.bullets.map((b) => ({
          type: "listItem",
          content: [paragraph(b)],
        })),
      });
    if (s.table)
      nodes.push({
        type: "table",
        content: [
          {
            type: "tableRow",
            content: s.table.headers.map((h) => ({
              type: "tableHeader",
              content: [paragraph(h)],
            })),
          },
          ...s.table.rows.map((r) => ({
            type: "tableRow",
            content: r.map((v) => ({
              type: "tableCell",
              content: [paragraph(v)],
            })),
          })),
        ],
      });
    for (const url of s.sourceUrls) {
      const source = artifact.research?.sources.find((r) => r.url === url);
      if (source) nodes.push(link(source.title, url));
    }
  });
  nodes.push(
    heading(language === "fa" ? "جمع‌بندی" : "Conclusion", 3),
    ...c.conclusion.map(paragraph),
  );
  if (c.internalLinks.length) {
    nodes.push(
      heading(
        language === "fa"
          ? "مطالعه و راهکارهای مرتبط"
          : "Related reading and services",
        3,
      ),
    );
    nodes.push(...c.internalLinks.map((l) => link(l.anchor, l.path)));
  }
  nodes.push(
    heading(language === "fa" ? "منابع و مراجع" : "Sources and references", 3),
  );
  for (const source of artifact.research?.sources || [])
    if (c.references.includes(source.url))
      nodes.push(link(source.title, source.url));
  return validateDocument({ type: "doc", content: nodes });
}
export function qualityGate(
  topic: TopicInput,
  artifact: ProductionArtifact,
  article?: CmsArticle | null,
  now = Date.now(),
): QualityReport {
  const checks: QualityCheck[] = [],
    c = artifact.copy,
    images = artifact.images || [];
  const add = (
    id: string,
    label: string,
    passed: boolean,
    required = true,
    detail?: string,
  ) =>
    checks.push({ id, label, passed, required, ...(detail ? { detail } : {}) });
  add(
    "copy",
    "محتوا و عنوان مالک کامل است",
    Boolean(c && normalizeTopic(c.title) === normalizeTopic(topic.title)),
  );
  if (c) {
    const blocks = [
        ...c.introduction,
        ...c.sections.flatMap((s) => [
          ...s.paragraphs,
          ...s.subheadings.flatMap((h) => h.paragraphs),
        ]),
        ...c.conclusion,
      ],
      all = blocks.join(" "),
      words = all.split(/\s+/).length;
    add(
      "depth",
      "محتوا عمق کافی دارد",
      words >= 650,
      true,
      `${words} کلمه؛ طول متناسب با موضوع در بررسی محتوایی نیز ارزیابی می‌شود.`,
    );
    add(
      "length",
      "بازه پیشنهادی طول محتوا",
      words >= (topic.language === "fa" ? 1500 : 1300),
      false,
    );
    add(
      "placeholder",
      "متن جایگزین یا قالب خام باقی نمانده",
      !/lorem ipsum|placeholder|\bTODO\b|\[insert|<script|```|as an ai language model|به عنوان یک مدل زبانی/iu.test(
        all,
      ),
    );
    add(
      "duplicates",
      "پاراگراف‌های بلند تکراری نیستند",
      new Set(blocks.filter((b) => b.length > 80).map(normalizeTopic)).size ===
        blocks.filter((b) => b.length > 80).length,
    );
    const latin = (all.match(/[a-z]/gi) || []).length,
      fa = (all.match(/[\u0600-\u06ff]/g) || []).length;
    add(
      "language",
      "زبان مقاله مطابق موضوع است",
      topic.language === "fa" ? fa > latin : latin > fa * 4,
    );
    add(
      "headings",
      "بخش‌های اصلی و زیربخش‌ها منظم‌اند",
      c.sections.length >= 3 &&
        new Set(c.sections.map((s) => normalizeTopic(s.heading))).size ===
          c.sections.length,
    );
    add(
      "slug",
      "نامک متناسب با زبان است",
      normalizeSlug(c.slug) === c.slug && validSlug(c.slug, topic.language),
    );
    add(
      "metadata",
      "عنوان و توضیح سئو کامل‌اند",
      c.seoTitle.length >= 15 &&
        c.seoTitle.length <= 150 &&
        c.metaDescription.length >= 70 &&
        c.metaDescription.length <= 300 &&
        c.excerpt.length >= 40,
    );
    add(
      "taxonomy",
      "دسته و برچسب‌ها مرتبط و غیرتکراری‌اند",
      Boolean(c.category) &&
        c.tags.length >= 1 &&
        c.tags.length <= 8 &&
        new Set(c.tags.map(normalizeTopic)).size === c.tags.length,
    );
    const sourceUrls = new Set(artifact.research?.sources.map((s) => s.url));
    add(
      "references",
      "حداقل دو منبع واقعی بررسی شده‌اند",
      Boolean(
        artifact.research &&
        artifact.research.sources.length >= 2 &&
        artifact.research.sources.every(
          (s) =>
            s.excerpt.length >= 200 &&
            s.digest &&
            Date.parse(s.checkedAt) > now - 14 * 86400000,
        ) &&
        c.references.length >= 2 &&
        c.references.every((url) => sourceUrls.has(url)) &&
        c.sections.every((s) =>
          s.sourceUrls.every((url) => sourceUrls.has(url)),
        ),
      ),
    );
    const real = new Set(internalCatalog().map((l) => l.path));
    add(
      "internal",
      "پیوندهای داخلی واقعی و یکتا هستند",
      c.internalLinks.length >= Math.min(3, real.size) &&
        new Set(c.internalLinks.map((l) => l.path)).size ===
          c.internalLinks.length &&
        c.internalLinks.every((l) => real.has(l.path) && l.anchor.length >= 3),
    );
    const roles = [
      "cover",
      "banner",
      ...c.sections.map((_, i) => `section:${i}`),
    ];
    add(
      "images",
      "کاور، بنر و تصویر تمام H2ها کامل‌اند",
      images.length === roles.length &&
        roles.every((role) => images.some((i) => i.role === role)),
    );
    add(
      "image_quality",
      "تصاویر سالم، بازبینی‌شده و با اندازه مناسب‌اند",
      images.length > 0 &&
        images.every((i) => i.reviewed && i.width >= 960 && i.height >= 400),
    );
    add(
      "image_unique",
      "تصاویر تکراری نیستند",
      images.length > 0 &&
        new Set(images.map((i) => i.digest)).size === images.length,
    );
    add(
      "image_alt",
      "تمام تصاویر متن جایگزین دارند",
      c.coverAlt.length >= 8 &&
        c.bannerAlt.length >= 8 &&
        c.sections.every((s) => s.imageAlt.length >= 8),
    );
    if (artifact.document) {
      const current = documentText(artifact.document);
      add(
        "document",
        "سند CMS با محتوای تأییدشده مطابقت دارد",
        current.includes(c.introduction[0]) &&
          artifact.document.content?.filter(
            (n) => n.type === "heading" && n.attrs?.level === 2,
          ).length === c.sections.length,
      );
    } else add("document", "سند CMS آماده است", false);
  }
  add(
    "factcheck",
    "بررسی مستقل محتوایی و ادعاها موفق است",
    artifact.factcheck?.passed === true && !artifact.factcheck.issues.length,
  );
  if (article) {
    add(
      "cms",
      "نسخه فعلی CMS تغییر تأییدنشده ندارد",
      JSON.stringify(article.document) === JSON.stringify(artifact.document) &&
        article.title === c?.title &&
        article.slug === c?.slug &&
        !article.deletedAt &&
        article.featuredMediaId ===
          images.find((i) => i.role === "cover")?.mediaId &&
        !article.seo.noindex &&
        Boolean(article.categoryId),
    );
  }
  return {
    passed: checks.filter((c) => c.required).every((c) => c.passed),
    checkedAt: new Date(now).toISOString(),
    checks,
    fingerprint: artifactFingerprint(artifact),
  };
}
