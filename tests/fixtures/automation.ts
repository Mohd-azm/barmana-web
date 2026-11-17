// Isolated acceptance data only. This provider is never imported by src/ or a
// production worker and does not claim to perform real research or image AI.
import { createHash, randomBytes } from "node:crypto";
import sharp from "sharp";
import { normalizeSlug } from "../../src/lib/cms/slug";
import {
  AutomationError,
  type ContentProvider,
} from "../../src/server/content-automation/provider";
import type {
  GeneratedCopy,
  SourceEvidence,
  TopicInput,
} from "../../src/lib/content-automation/types";
export function acceptanceCopy(topic: TopicInput): GeneratedCopy {
  const en = topic.language === "en";
  const paragraph = (section: number, index: number) =>
    en
      ? `Local acceptance evidence section ${section} paragraph ${index}. This isolated educational test describes how a team can record requirements, review responsibilities, compare implementation choices, document tradeoffs, protect customer information, examine failures, and validate the result before making a business decision. The examples in this paragraph are hypothetical test scenarios and do not describe an actual Barmana customer or a claimed commercial result. A small pilot can reveal incomplete inputs, unclear ownership, and integration constraints, while a documented review helps the team decide what to improve next. Each checkpoint retains the selected context so an interrupted operation can resume without quietly discarding earlier work. These sentences verify a structured reading experience in a private test database and are not production editorial content.`
      : `متن مستقل آزمون در بخش ${section} و بند ${index}. این محتوای آموزشی در پایگاه داده آزمایش بررسی می‌کند که یک تیم چگونه نیازهای واقعی را ثبت می‌کند، مسئولیت‌ها را مشخص می‌کند، گزینه‌های اجرایی را مقایسه می‌کند، محدودیت‌های راهکار را می‌نویسد و پیش از تصمیم تجاری نتیجه را آزمایش می‌کند. مثال‌های این متن فرضی و مخصوص آزمون هستند و به مشتری واقعی بارمانا یا نتیجه تجاری ادعاشده اشاره ندارند. اجرای آزمایشی کوچک می‌تواند اطلاعات ناقص، مسئولیت نامشخص و دشواری اتصال سامانه‌ها را روشن کند. ثبت مرحله‌های انجام‌شده کمک می‌کند پس از قطع ارتباط، بررسی از همان نقطه ادامه پیدا کند و نتیجه ناقص به عنوان خروجی نهایی منتشر نشود. این جمله‌ها فقط برای بررسی ساختار مقاله و رفتار پایدار برنامه در محیط خصوصی آزمون نوشته شده‌اند.`;
  const urls = [
    "https://nodejs.org/api/sqlite.html",
    "https://web.dev/articles/vitals",
  ];
  return {
    title: topic.title,
    slug: normalizeSlug(topic.title),
    excerpt: en
      ? "An isolated acceptance article used to validate content scheduling, secure lead capture and structured publication."
      : "مقاله‌ای در محیط خصوصی آزمون برای بررسی زمان‌بندی، ثبت امن درخواست مشتری و انتشار محتوای ساختاریافته.",
    introduction: [paragraph(0, 0)],
    sections: Array.from({ length: 5 }, (_, i) => ({
      heading: en
        ? `Practical test section ${i + 1}`
        : `بخش کاربردی آزمون ${i + 1}`,
      paragraphs: [paragraph(i + 1, 1), paragraph(i + 1, 2)],
      subheadings: [],
      imagePrompt: `Distinct real-world editorial scene ${i + 1}, professional workplace, natural daylight, realistic materials, no text or logos.`,
      imageAlt: en
        ? `Editorial test illustration for section ${i + 1}`
        : `تصویر مفهومی آزمایش برای بخش ${i + 1}`,
      bullets: [],
      sourceUrls: [urls[i % 2]],
      table:
        i === 1
          ? {
              headers: en ? ["Step", "Review"] : ["مرحله", "بررسی"],
              rows: en
                ? [["Pilot", "Record the result"]]
                : [["آزمایش", "ثبت نتیجه"]],
            }
          : null,
    })),
    conclusion: [paragraph(6, 1)],
    focusKeyword: en ? "business modernization" : "نوسازی کسب‌وکار",
    secondaryKeywords: en
      ? ["workflow", "software"]
      : ["گردش کار", "نرم‌افزار"],
    intent: en ? "Educational test only" : "آموزشی، فقط در آزمون",
    category: en ? "Acceptance engineering" : "مهندسی آزمون",
    tags: en
      ? ["Workflow testing", "Software validation"]
      : ["آزمون گردش کار", "اعتبارسنجی نرم‌افزار"],
    seoTitle: en
      ? "Acceptance testing of a business content workflow"
      : "بررسی آزمونی چرخه تولید و زمان‌بندی محتوای کسب‌وکار",
    metaDescription: en
      ? "A private acceptance article validating structured content, safe publication, source checks and customer request handling without publishing fabricated company content."
      : "مقاله خصوصی آزمون برای بررسی ساختار محتوای آموزشی، انتشار ایمن، کنترل منابع و ثبت درخواست مشتری؛ این محتوا در دامنه اصلی به‌عنوان مقاله واقعی منتشر نمی‌شود.",
    coverPrompt:
      "A distinctive realistic editorial cover showing a software team planning a business workflow in a naturally lit office, no text or logos.",
    coverAlt: en
      ? "Editorial cover for a local acceptance test"
      : "کاور مفهومی مخصوص آزمون محلی مقاله",
    bannerPrompt:
      "A wide realistic editorial scene of a business workshop reviewing a process board in natural lighting, a distinct composition with no visible text.",
    bannerAlt: en
      ? "Wide editorial banner for a local test"
      : "بنر عریض مفهومی مخصوص آزمون محلی",
    references: urls,
    internalLinks: [
      {
        path: "/services/website",
        anchor: en ? "Website development services" : "خدمات توسعه وب‌سایت",
      },
      {
        path: "/services/ai",
        anchor: en ? "Applied AI services" : "خدمات هوش مصنوعی",
      },
      {
        path: "/services/portal",
        anchor: en ? "Business portal services" : "خدمات پورتال سازمانی",
      },
    ],
  };
}
export async function acceptanceSource(url: string): Promise<SourceEvidence> {
  const excerpt =
    "Explicitly synthetic source evidence used only for offline acceptance testing of persistence and quality-gate structure. It is not fetched primary-source content and is not proof of real editorial research. ".repeat(
      4,
    );
  return {
    url,
    title: "Local test source evidence",
    excerpt,
    checkedAt: new Date().toISOString(),
    digest: createHash("sha256").update(excerpt).digest("hex"),
  };
}
export class AcceptanceProvider implements ContentProvider {
  calls = {
    research: 0,
    outline: 0,
    writing: 0,
    factcheck: 0,
    images: 0,
    review: 0,
  };
  failImageOnce = false;
  failReviewOnce = false;
  factcheckPass = true;
  async research() {
    this.calls.research++;
    return {
      notes: "Only offline test evidence, never production research.",
      urls: [
        "https://nodejs.org/api/sqlite.html",
        "https://web.dev/articles/vitals",
      ],
    };
  }
  async outline() {
    this.calls.outline++;
    return "Five acceptance sections with one image each.";
  }
  async write(topic: TopicInput) {
    this.calls.writing++;
    return acceptanceCopy(topic);
  }
  async factcheck() {
    this.calls.factcheck++;
    return {
      passed: this.factcheckPass,
      issues: this.factcheckPass
        ? []
        : ["Synthetic failure of the fact-check gate."],
    };
  }
  async image() {
    this.calls.images++;
    if (this.failImageOnce) {
      this.failImageOnce = false;
      throw new AutomationError(
        "image_temporary",
        "Temporary acceptance image outage",
        true,
      );
    }
    const seed = randomBytes(64);
    const width = 1200,
      height = 800,
      bytes = Buffer.alloc(width * height * 3);
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const block =
          Math.floor(x / (width / 9)) + Math.floor(y / (height / 8)) * 9;
        for (let c = 0; c < 3; c++)
          bytes[(y * width + x) * 3 + c] = (seed[block % 64] + c * 29) % 256;
      }
    return sharp(bytes, { raw: { width, height, channels: 3 } })
      .webp()
      .toBuffer();
  }
  async reviewImage() {
    this.calls.review++;
    if (this.failReviewOnce) {
      this.failReviewOnce = false;
      throw new AutomationError(
        "review_temporary",
        "Temporary acceptance visual review outage",
        true,
      );
    }
    return true;
  }
}
