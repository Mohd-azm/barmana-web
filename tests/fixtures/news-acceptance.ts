import sharp from "sharp";
import { getNewsEvent } from "../../src/server/news/store";
import {
  saveArticle,
  saveTaxonomy,
  taxonomy,
} from "../../src/server/cms/articles";
import { uploadMedia, updateMedia } from "../../src/server/cms/media";
import {
  emptySeo,
  type CmsArticle,
  type ContentNode,
} from "../../src/lib/cms/types";
const faBody =
  "این گزارش تنها برای آزمون پذیرش در پایگاه داده ایزوله نوشته شده و هیچ ارتباطی با یک مشتری یا رویداد واقعی ندارد. هدف آن بررسی نگهداری نسخه فارسی و انگلیسی، منابع عمومی و ساختار انتشار است. در این سناریو، متن از مرحله پیش‌نویس به آماده انتشار می‌رود و بعد از بررسی کیفیت در همان محیط آزمایشی نمایش داده می‌شود. هیچ آمار تجاری، نتیجه سرمایه‌گذاری یا ادعای شرکت از این داده استخراج نمی‌شود. اجرای آزمون باید مسیرهای عمومی، پیوندهای داخلی، امنیت نشست و تصاویر را کنترل کند و داده موجود را حفظ کند. کاربران واقعی این محتوای آزمایشی را دریافت نمی‌کنند.";
const enBody =
  "This report exists only inside an isolated acceptance database. It is not a real client announcement or a claim about a current event. The fixture exercises editorial records, bilingual references, image handling and atomic publication. A draft must retain its private status until the publication checks succeed. Both language versions then become visible together in this test environment. The checks also cover safe links, consistent metadata, stored publication dates and review versions. No production user receives this content, and no email is sent. Existing company information must remain unchanged throughout the test. A later edit must not silently replace the reviewed public snapshot.";
export async function createNewsAcceptanceDrafts(actor: string, id: string) {
  const e = getNewsEvent(id)!;
  const image = await uploadMedia(
    await sharp({
      create: { width: 1600, height: 900, channels: 3, background: "#083047" },
    })
      .webp()
      .toBuffer(),
  );
  updateMedia(image.id, {
    alt: "تصویر پذیرش ایزوله / Isolated acceptance illustration",
    title: "Acceptance fixture",
    caption: "Only isolated tests",
  });
  const pair: Record<"fa" | "en", CmsArticle> = {} as never;
  for (const language of ["fa", "en"] as const) {
    const en = language === "en",
      category =
        taxonomy().find(
          (t) =>
            t.kind === "category" &&
            t.name === (en ? "AI acceptance" : "هوش مصنوعی پذیرش"),
        ) ||
        saveTaxonomy({
          name: en ? "AI acceptance" : "هوش مصنوعی پذیرش",
          kind: "category",
        });
    const document: ContentNode = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: en ? enBody : faBody }],
        },
        {
          type: "heading",
          attrs: { level: 2 },
          content: [
            {
              type: "text",
              text: en ? "What the checks cover" : "دامنه بررسی",
            },
          ],
        },
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: en ? "Related software services" : "خدمات مرتبط نرم‌افزاری",
              marks: [{ type: "link", attrs: { href: "/services/ai" } }],
            },
          ],
        },
      ],
    };
    pair[language] = saveArticle(
      {
        kind: "news",
        title: en
          ? "Isolated acceptance report on business technology"
          : "تحلیل کاربردی هوش مصنوعی برای کسب‌وکار ۵",
        slug: (en ? "isolated-acceptance-" : "گزارش-پذیرش-") + id,
        language,
        excerpt: en
          ? "An isolated acceptance report for validating bilingual publication and trustworthy metadata without publishing any synthetic production story."
          : "گزارشی در محیط آزمون ایزوله برای بررسی انتشار دو‌زبانه، نگهداری متادیتا و سلامت داده‌ها، بدون انتشار محتوای ساختگی در محیط واقعی.",
        document,
        authorId: actor,
        categoryId: category.id,
        tagIds: [],
        featuredMediaId: image.id,
        translationGroup: id,
        news: {
          eventId: id,
          topic: "ai",
          sourcePublishedAt: e.sourcePublishedAt,
          verifiedAt: new Date().toISOString(),
          sources: [
            {
              title: en ? "Fixture release" : "اطلاعیه پذیرش",
              publisher: "Fixture Publisher",
              url: e.sourceUrl,
              publishedAt: e.sourcePublishedAt,
            },
          ],
          imageIsIllustration: true,
          featuredAlt: en
            ? "Conceptual image used only in an isolated acceptance test"
            : "تصویر مفهومی در آزمون پذیرش ایزوله",
        },
        seo: {
          ...emptySeo,
          title: en
            ? "Isolated acceptance report on AI and business"
            : "گزارش خبری پذیرش با منبع روشن و محتوای بررسی‌شده",
          description: en
            ? "This isolated acceptance report checks bilingual news publication, source attribution, image quality and safe editorial version handling."
            : "این گزارش آزمون، انتشار دو‌زبانه خبر، منابع واقعی، کیفیت تصویر و نگهداری نسخه‌های بازبینی‌شده را در پایگاه داده ایزوله بررسی می‌کند.",
        },
        intent: "save",
      },
      actor,
    );
  }
  return pair;
}
