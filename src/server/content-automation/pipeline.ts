import { createHash } from "node:crypto";
import sharp from "sharp";
import { database, transaction } from "@/server/cms/database";
import { getArticle, saveArticle, saveTaxonomy } from "@/server/cms/articles";
import {
  deleteMedia,
  readMedia,
  updateMedia,
  uploadMedia,
} from "@/server/cms/media";
import { emptySeo } from "@/lib/cms/types";
import { normalizeSlug, reservedSlugs, validSlug } from "@/lib/cms/slug";
import { normalizeTopic } from "@/lib/content-automation/topics";
import type { ContentProvider } from "./provider";
import { AutomationError } from "./provider";
import { artifactFor, campaign, event, topicRecord } from "./store";
import { assembleDocument, internalCatalog, qualityGate } from "./quality";
import { checkpoint, finishJob, guardJob, type ClaimedJob } from "./jobs";
import { fetchReference } from "./research";
import type {
  ImageEvidence,
  SourceEvidence,
  TopicInput,
} from "@/lib/content-automation/types";
export function hashDistance(a: string, b: string) {
  if (a.length !== b.length) return 64;
  let count = 0;
  for (let i = 0; i < a.length; i++) {
    let n = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (n) {
      count += n & 1;
      n >>= 1;
    }
  }
  return count;
}
async function imageHash(bytes: Buffer) {
  const pixels = await sharp(bytes)
    .resize(9, 8, { fit: "fill" })
    .removeAlpha()
    .grayscale()
    .raw()
    .toBuffer();
  let bits = "";
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++)
      bits += pixels[y * 9 + x] > pixels[y * 9 + x + 1] ? "1" : "0";
  return Array.from({ length: 16 }, (_, i) =>
    parseInt(bits.slice(i * 4, i * 4 + 4), 2).toString(16),
  ).join("");
}
function taxonomyFor(
  name: string,
  language: "fa" | "en",
  kind: "category" | "tag",
) {
  const normalized = normalizeTopic(name),
    rows = database()
      .prepare(
        "SELECT t.id,t.name,l.language FROM taxonomy t LEFT JOIN taxonomy_locales l ON l.taxonomy_id=t.id WHERE t.kind=?",
      )
      .all(kind);
  const existing = rows.find(
    (r) => normalizeTopic(String(r.name)) === normalized,
  );
  if (existing) {
    if (existing.language && existing.language !== language)
      database()
        .prepare(
          "UPDATE taxonomy_locales SET language='mul' WHERE taxonomy_id=?",
        )
        .run(String(existing.id));
    return String(existing.id);
  }
  const created = saveTaxonomy({ name, kind });
  database()
    .prepare("INSERT OR IGNORE INTO taxonomy_locales VALUES(?,?,?,?)")
    .run(
      created.id,
      language,
      name,
      language === "fa" ? `مقالات مرتبط با ${name}` : `Articles about ${name}`,
    );
  return created.id;
}
export async function produceTopic(
  job: ClaimedJob,
  provider: ContentProvider,
  verifySource: (url: string) => Promise<SourceEvidence> = fetchReference,
) {
  guardJob(job);
  const row = topicRecord(job.topicId!)!;
  const topic: TopicInput = {
    title: String(row.title),
    language: row.language as "fa" | "en",
    ...(row.category_hint ? { category: String(row.category_hint) } : {}),
  };
  const artifact = artifactFor(row);
  if (!artifact.research) {
    guardJob(job);
    const research = await provider.research(topic),
      sources: SourceEvidence[] = [];
    for (const url of [...new Set(research.urls)].slice(0, 8)) {
      guardJob(job);
      sources.push(await verifySource(url));
    }
    if (sources.length < 2)
      throw new AutomationError(
        "research_incomplete",
        "حداقل دو منبع معتبر لازم است.",
      );
    artifact.research = { notes: research.notes, sources };
    checkpoint(job, "outline", artifact);
  }
  if (!artifact.outline) {
    guardJob(job);
    artifact.outline = await provider.outline(topic, artifact.research.sources);
    checkpoint(job, "writing", artifact);
  }
  if (!artifact.copy) {
    guardJob(job);
    artifact.copy = await provider.write(
      topic,
      artifact.outline,
      artifact.research.sources,
      internalCatalog(),
    );
    checkpoint(job, "factcheck", artifact);
  }
  if (!artifact.factcheck?.passed) {
    guardJob(job);
    const checked = await provider.factcheck(
      topic,
      artifact.copy,
      artifact.research.sources,
    );
    artifact.factcheck = { ...checked, checkedAt: new Date().toISOString() };
    checkpoint(job, "seo", artifact);
    if (!checked.passed || checked.issues.length)
      throw new AutomationError(
        "factcheck_failed",
        "بررسی ادعاها یا کیفیت نگارش نیازمند رسیدگی است؛ انتشار متوقف شد.",
      );
  }
  const copy = artifact.copy;
  if (!row.article_id) {
    const base = normalizeSlug(copy.slug || topic.title);
    let candidate = base,
      suffix = 1;
    while (
      reservedSlugs.has(candidate) ||
      database()
        .prepare("SELECT article_id FROM slug_claims WHERE slug=?")
        .get(candidate)
    ) {
      if (++suffix > 1000)
        throw new AutomationError(
          "slug_conflict",
          "نامک یکتای معتبر تعیین نشد؛ بررسی مدیر لازم است.",
        );
      candidate = `${base.slice(0, 150).replace(/-$/, "")}-${suffix}`;
    }
    if (!validSlug(candidate, topic.language))
      throw new AutomationError(
        "slug_language",
        "نامک با زبان مقاله سازگار نیست.",
      );
    if (candidate !== copy.slug) {
      copy.slug = candidate;
      checkpoint(job, "seo", artifact);
    }
  }
  artifact.images ||= [];
  const plans = [
    { role: "cover", prompt: copy.coverPrompt, alt: copy.coverAlt },
    { role: "banner", prompt: copy.bannerPrompt, alt: copy.bannerAlt },
    ...copy.sections.map((s, i) => ({
      role: `section:${i}`,
      prompt: s.imagePrompt,
      alt: s.imageAlt,
    })),
  ];
  async function reviewStored(image: ImageEvidence, alt: string) {
    if (image.reviewed) return;
    guardJob(job);
    const passed = await provider.reviewImage(
      topic,
      image.prompt,
      await sharp(await readMedia(image.mediaId, 1600))
        .resize({ width: 960, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer(),
    );
    guardJob(job, false);
    if (!passed) {
      if (!topicRecord(String(row.id))?.article_id) {
        database()
          .prepare(
            "DELETE FROM generated_images WHERE media_id=? AND topic_id=?",
          )
          .run(image.mediaId, String(row.id));
        artifact.images = artifact.images!.filter(
          (i) => i.mediaId !== image.mediaId,
        );
        checkpoint(job, "images", artifact);
        await deleteMedia(image.mediaId);
      }
      throw new AutomationError(
        "image_review_failed",
        "کیفیت یا تناسب تصویر تأیید نشد؛ با تلاش مجدد، تصویر ناموفق دوباره تولید می‌شود.",
      );
    }
    image.reviewed = true;
    database()
      .prepare(
        "UPDATE generated_images SET reviewed=1 WHERE media_id=? AND topic_id=?",
      )
      .run(image.mediaId, String(row.id));
    updateMedia(image.mediaId, {
      alt,
      title: `${topic.title} — ${image.role}`,
      caption:
        topic.language === "fa"
          ? "تصویر مفهومی تولیدشده برای مقاله؛ عکس مستند نیست."
          : "Generated editorial illustration; not a documentary photograph.",
    });
    checkpoint(job, "images", artifact);
  }
  for (const plan of plans) {
    const stored = artifact.images.find((i) => i.role === plan.role);
    if (stored) {
      await reviewStored(stored, plan.alt);
      continue;
    }
    guardJob(job);
    const existing = database()
      .prepare(
        "SELECT g.*,m.width,m.height FROM generated_images g JOIN media m ON m.id=g.media_id WHERE topic_id=? AND role=?",
      )
      .get(String(row.id), plan.role);
    if (existing) {
      artifact.images.push({
        role: plan.role,
        mediaId: String(existing.media_id),
        digest: String(existing.digest),
        perceptualHash: String(existing.perceptual_hash),
        prompt: String(existing.prompt),
        reviewed: Boolean(existing.reviewed),
        width: Number(existing.width),
        height: Number(existing.height),
      });
      checkpoint(job, "images", artifact);
      await reviewStored(artifact.images[artifact.images.length - 1], plan.alt);
      continue;
    }
    const raw = await provider.image(topic, plan.prompt);
    guardJob(job, false);
    if (raw.length > 10000000)
      throw new AutomationError(
        "image_size",
        "حجم تصویر تولیدشده بیش از حد مجاز است.",
      );
    const source = sharp(raw, {
        limitInputPixels: 24000000,
        failOn: "warning",
      }),
      metadata = await source.metadata();
    if (
      !metadata.width ||
      !metadata.height ||
      metadata.width < 960 ||
      (metadata.pages || 1) > 1
    )
      throw new AutomationError(
        "image_quality",
        "وضوح یا ساختار تصویر تولیدشده مناسب نیست.",
      );
    const ratio = plan.role === "banner" ? 2.4 : 16 / 9,
      width = Math.min(1536, metadata.width),
      height = Math.floor(width / ratio);
    const crop = await source
      .resize({ width, height, fit: "cover", withoutEnlargement: true })
      .webp({ quality: 90 })
      .toBuffer();
    const digest = createHash("sha256").update(raw).digest("hex"),
      perceptualHash = await imageHash(crop);
    const previous = database()
      .prepare("SELECT digest,perceptual_hash FROM generated_images")
      .all();
    if (
      previous.some(
        (p) =>
          p.digest === digest ||
          hashDistance(String(p.perceptual_hash), perceptualHash) <= 2,
      )
    )
      throw new AutomationError(
        "duplicate_image",
        "تصویر با تصویر قبلی تکراری یا بسیار مشابه است؛ بازتولید لازم است.",
      );
    const media = await uploadMedia(crop);
    updateMedia(media.id, {
      alt: plan.alt,
      title: `${topic.title} — ${plan.role}`,
      caption:
        topic.language === "fa"
          ? "تصویر مفهومی تولیدشده برای مقاله؛ عکس واقعی مشتری یا پروژه نیست."
          : "Generated editorial illustration; not an actual client or project photograph.",
    });
    const image: ImageEvidence = {
      role: plan.role,
      mediaId: media.id,
      digest,
      perceptualHash,
      prompt: plan.prompt,
      reviewed: false,
      width: media.width,
      height: media.height,
    };
    transaction(() => {
      guardJob(job, false);
      database()
        .prepare("INSERT INTO generated_images VALUES(?,?,?,?,?,?,0)")
        .run(
          media.id,
          String(row.id),
          plan.role,
          digest,
          perceptualHash,
          plan.prompt,
        );
      artifact.images!.push(image);
      checkpoint(job, "images", artifact);
    });
    await reviewStored(image, plan.alt);
  }
  artifact.document = assembleDocument(artifact, topic.language);
  checkpoint(job, "qa", artifact);
  const gate = qualityGate(topic, artifact);
  artifact.quality = gate;
  checkpoint(job, "qa", artifact);
  if (!gate.passed)
    throw new AutomationError(
      "quality_failed",
      "کنترل‌های ضروری محتوا، تصویر یا سئو ناموفق‌اند؛ گزارش کیفیت را بررسی کنید.",
    );
  transaction(() => {
    guardJob(job);
    const latest = topicRecord(String(row.id))!,
      c = campaign(topic.language),
      editor = c.authorId;
    if (!editor)
      throw new AutomationError(
        "author_missing",
        "نویسنده کمپین تعیین نشده است.",
      );
    const categoryId = taxonomyFor(
        topic.category || copy.category,
        topic.language,
        "category",
      ),
      tagIds = copy.tags.map((t) => taxonomyFor(t, topic.language, "tag"));
    const current = latest.article_id
      ? getArticle(String(latest.article_id))
      : null;
    const article = saveArticle(
      {
        title: topic.title,
        slug: copy.slug,
        language: topic.language,
        excerpt: copy.excerpt,
        document: artifact.document,
        categoryId,
        tagIds,
        authorId: editor,
        featuredMediaId: artifact.images!.find((i) => i.role === "cover")!
          .mediaId,
        seo: {
          ...emptySeo,
          title: copy.seoTitle,
          description: copy.metaDescription,
          ogTitle: copy.seoTitle,
          ogDescription: copy.metaDescription,
        },
        translationGroup: null,
        intent: "save",
        ...(current ? { version: current.version } : {}),
      },
      editor,
      current?.id,
    );
    database()
      .prepare(
        "UPDATE content_topics SET article_id=?,article_version=?,artifact=?,quality_fingerprint=?,status='ready',stage='ready',error=NULL,updated_at=? WHERE id=?",
      )
      .run(
        article.id,
        article.version,
        JSON.stringify(artifact),
        gate.fingerprint,
        Date.now(),
        String(row.id),
      );
    database()
      .prepare(
        "UPDATE content_jobs SET state='queued',attempts=0,error=NULL,available_at=MAX((SELECT scheduled_at FROM content_topics WHERE id=?),?),updated_at=? WHERE topic_id=? AND kind='publish' AND state IN ('blocked','failed','retry')",
      )
      .run(String(row.id), Date.now(), Date.now(), String(row.id));
    finishJob(job);
    event(
      String(row.id),
      job.id,
      "ready",
      "مقاله در CMS به صورت پیش‌نویس آماده انتشار ذخیره شد.",
    );
  });
}
export async function verifyTopicFiles(id: string) {
  const row = topicRecord(id);
  if (!row) throw new AutomationError("topic_missing", "موضوع پیدا نشد.");
  const a = artifactFor(row);
  for (const image of a.images || []) {
    const meta = await sharp(await readMedia(image.mediaId, 1600)).metadata();
    if (meta.format !== "webp" || !meta.width || meta.width < 960)
      throw new AutomationError(
        "image_file_invalid",
        "فایل تصویر پیش از انتشار سالم نیست.",
      );
  }
}
