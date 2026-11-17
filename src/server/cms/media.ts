import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile, readFile, unlink, statfs } from "node:fs/promises";
import { join } from "node:path";
import { database, cmsDataDirectory } from "./database";
import { getArticle, mediaRecord } from "./articles";
import { CmsValidationError, documentMediaIds } from "@/lib/cms/document";
import type { CmsArticle, CmsMedia } from "@/lib/cms/types";

export const mediaSizes = [480, 960, 1600] as const;
export const mediaUrl = (id: string, size = 960) => `/media/${id}/${size}`;
const imagePath = (id: string, size: number) =>
  join(cmsDataDirectory(), "media", `${id}-${size}.webp`);
async function requireMediaCapacity() {
  database();
  const maxMb = Number(process.env.CMS_MEDIA_MAX_STORAGE_MB || 0),
    reserveMb = Number(process.env.CMS_MEDIA_RESERVE_MB || 1024);
  if (
    !Number.isSafeInteger(maxMb) ||
    maxMb < 0 ||
    maxMb > 1048576 ||
    !Number.isSafeInteger(reserveMb) ||
    reserveMb < 256 ||
    reserveMb > 1048576
  )
    throw new CmsValidationError("تنظیمات ظرفیت رسانه معتبر نیست.", 503);
  const disk = await statfs(cmsDataDirectory()),
    freeBytes = Number(disk.bavail) * Number(disk.bsize);
  const usedBytes =
    maxMb > 0
      ? Number(
          database().prepare("SELECT SUM(bytes) AS bytes FROM media").get()!
            .bytes || 0,
        )
      : 0;
  if (
    freeBytes < (reserveMb + 64) * 1024 * 1024 ||
    (maxMb > 0 && usedBytes >= maxMb * 1024 * 1024)
  )
    throw new CmsValidationError(
      "فضای امن رسانه کافی نیست؛ ظرفیت ذخیره‌سازی باید بررسی شود. محتوای قبلی حذف نشده است.",
      507,
    );
}
let uploads = 0;
export async function uploadMedia(data: Buffer): Promise<CmsMedia> {
  if (data.length > 10 * 1024 * 1024 || data.length < 12)
    throw new CmsValidationError(
      "حجم تصویر باید کمتر از ۱۰ مگابایت باشد.",
      413,
    );
  if (uploads >= 2)
    throw new CmsValidationError(
      "بارگذاری دیگری در حال پردازش است؛ کمی بعد تلاش کنید.",
      429,
    );
  // Reserve concurrency before the first await; capacity checks must not race.
  uploads++;
  const id = randomUUID(),
    created: number[] = [];
  try {
    await requireMediaCapacity();
    const image = sharp(data, {
        limitInputPixels: 24000000,
        failOn: "warning",
      }),
      metadata = await image.metadata();
    if (
      !(
        ["jpeg", "png", "webp", "avif"].includes(metadata.format || "") ||
        (metadata.format === "heif" && metadata.compression === "av1")
      ) ||
      !metadata.width ||
      !metadata.height ||
      (metadata.pages || 1) > 1
    )
      throw new CmsValidationError(
        "فقط تصویر ثابت JPEG، PNG، WebP یا AVIF پذیرفته می‌شود.",
      );
    await mkdir(join(cmsDataDirectory(), "media"), {
      recursive: true,
      mode: 0o700,
    });
    let bytes = 0,
      width = 0,
      height = 0;
    for (const size of mediaSizes) {
      const result = await image
        .clone()
        .rotate()
        .resize({ width: size, withoutEnlargement: true })
        .webp({ quality: 84, effort: 4 })
        .toBuffer({ resolveWithObject: true });
      await writeFile(imagePath(id, size), result.data, {
        flag: "wx",
        mode: 0o600,
      });
      created.push(size);
      bytes += result.data.length;
      if (size === 1600) {
        width = result.info.width;
        height = result.info.height;
      }
    }
    const now = new Date().toISOString();
    database()
      .prepare("INSERT INTO media VALUES(?,?,?,?,?,?,?,?)")
      .run(id, "", "", "", width, height, bytes, now);
    return mediaRecord(id)!;
  } catch (error) {
    for (const size of created) await unlink(imagePath(id, size));
    if (error instanceof CmsValidationError) throw error;
    throw new CmsValidationError("فایل تصویر معتبر یا قابل پردازش نیست.");
  } finally {
    uploads--;
  }
}
export function mediaUsage(id: string): { id: string; title: string }[] {
  return database()
    .prepare(
      "SELECT a.id,a.title FROM article_media m JOIN articles a ON a.id=m.article_id WHERE m.media_id=? ORDER BY a.updated_at DESC",
    )
    .all(id) as unknown as { id: string; title: string }[];
}
export function listMedia(): CmsMedia[] {
  const rows = database()
    .prepare(
      "SELECT id,alt,title,caption,width,height,bytes,created_at AS createdAt FROM media ORDER BY created_at DESC LIMIT 500",
    )
    .all() as unknown as CmsMedia[];
  if (!rows.length) return [];
  const usages = database()
    .prepare(
      `SELECT m.media_id,a.id,a.title FROM article_media m JOIN articles a ON a.id=m.article_id WHERE m.media_id IN (${rows.map(() => "?").join(",")})`,
    )
    .all(...rows.map((r) => r.id));
  const grouped = new Map<string, { id: string; title: string }[]>();
  for (const usage of usages) {
    const key = String(usage.media_id),
      list = grouped.get(key) || [];
    list.push({ id: String(usage.id), title: String(usage.title) });
    grouped.set(key, list);
  }
  return rows.map((row) => ({ ...row, usedBy: grouped.get(row.id) || [] }));
}
export function updateMedia(id: string, input: Record<string, unknown>) {
  if (!mediaRecord(id)) throw new CmsValidationError("تصویر پیدا نشد.", 404);
  for (const key of ["alt", "title", "caption"])
    if (
      typeof input[key] !== "string" ||
      (input[key] as string).length > (key === "caption" ? 1000 : 500)
    )
      throw new CmsValidationError("توضیحات تصویر معتبر نیست.");
  database()
    .prepare("UPDATE media SET alt=?,title=?,caption=? WHERE id=?")
    .run(
      input.alt as string,
      input.title as string,
      input.caption as string,
      id,
    );
  return mediaRecord(id)!;
}
export function isMediaPublic(id: string): boolean {
  const articles = database()
    .prepare(
      "SELECT a.published_snapshot FROM article_media m JOIN articles a ON a.id=m.article_id WHERE m.media_id=? AND a.status='published' AND a.deleted_at IS NULL AND a.published_snapshot IS NOT NULL",
    )
    .all(id);
  return articles.some((row) => {
    const a = JSON.parse(String(row.published_snapshot)) as CmsArticle;
    return (
      a.featuredMediaId === id ||
      a.seo.ogImageId === id ||
      documentMediaIds(a.document).includes(id)
    );
  });
}
export async function deleteMedia(id: string) {
  if (
    database()
      .prepare("SELECT media_id FROM generated_images WHERE media_id=?")
      .get(id)
  )
    throw new CmsValidationError(
      "تصویر در چرخه تولید مقاله استفاده شده است و از کتابخانه قابل حذف نیست.",
      409,
    );
  if (!mediaRecord(id)) throw new CmsValidationError("تصویر پیدا نشد.", 404);
  if (mediaUsage(id).length)
    throw new CmsValidationError(
      "تصویر در مقاله استفاده شده و قابل حذف نیست.",
      409,
    );
  const revisions = database()
    .prepare("SELECT snapshot FROM article_revisions")
    .iterate();
  for (const row of revisions) {
    const a = JSON.parse(String(row.snapshot)) as CmsArticle;
    if (
      a.featuredMediaId === id ||
      a.seo.ogImageId === id ||
      documentMediaIds(a.document).includes(id)
    )
      throw new CmsValidationError(
        "تصویر در نسخه‌های قابل بازیابی استفاده شده است.",
        409,
      );
  }
  database().prepare("DELETE FROM media WHERE id=?").run(id);
  for (const size of mediaSizes) await unlink(imagePath(id, size));
}
export async function readMedia(id: string, size: number) {
  return readFile(imagePath(id, size));
}
export function editorArticle(id: string) {
  const article = getArticle(id);
  if (!article) return null;
  // The editor receives URLs derived from trusted media IDs; arbitrary image sources are never stored.
  return article;
}
