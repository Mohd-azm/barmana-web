import {
  readFile,
  writeFile,
  mkdir,
  rename,
  realpath,
  stat,
} from "node:fs/promises";
import { resolve, join, dirname, sep } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { EditorialCms } from "./lib/cms-api";
import { validateDocument } from "../src/lib/cms/document";
import { validSlug, articlePath } from "../src/lib/cms/slug";
import { validateNewsMetadata } from "../src/lib/news/validation";
import { newsTopicLabels } from "../src/lib/news/types";
import { newsGenerationWindow } from "../src/lib/news/time";
import type { NewsEvent, NewsMetadata } from "../src/lib/news/types";
import type {
  CmsArticle,
  CmsMedia,
  ContentNode,
  Taxonomy,
} from "../src/lib/cms/types";
const root = resolve(process.cwd(), ".local/news"),
  cms = new EditorialCms();
interface State {
  id: string;
  token: string;
  event: NewsEvent;
  media: Record<string, { id: string; hash: string }>;
  articles: Partial<Record<"fa" | "en", { id: string; version: number }>>;
  packagePath?: string;
  packageHash?: string;
  status: string;
  publishedAt?: string | null;
}
interface Story {
  title: string;
  slug: string;
  excerpt: string;
  document: ContentNode;
  tags: string[];
  seoTitle: string;
  metaDescription: string;
  news: NewsMetadata;
}
interface Package {
  eventId: string;
  fa: Story;
  en: Story;
  images: {
    role: string;
    file: string;
    alt: { fa: string; en: string };
    caption: { fa: string; en: string };
  }[];
  review: {
    textFactChecked: boolean;
    translationReviewed: boolean;
    imagesVisuallyReviewed: boolean;
    checkedAt: string;
  };
}
const digest = (b: string | Buffer) =>
  createHash("sha256").update(b).digest("hex");
function folder(id: string) {
  if (!/^[a-f0-9-]{36}$/.test(id)) throw Error("Invalid event identifier.");
  return join(root, id);
}
async function save(s: State) {
  const base = folder(s.id);
  await mkdir(base, { recursive: true, mode: 0o700 });
  const path = join(base, "state.json"),
    tmp = path + ".tmp";
  await writeFile(tmp, JSON.stringify(s, null, 2), { mode: 0o600 });
  await rename(tmp, path);
}
async function state(id: string): Promise<State> {
  const s = JSON.parse(
    await readFile(join(folder(id), "state.json"), "utf8"),
  ) as State;
  if (s.id !== id || typeof s.token !== "string")
    throw Error("Private news state is invalid.");
  return s;
}
async function claim(id: string) {
  const r = await cms.request<{ event: NewsEvent; token: string }>(
    "news",
    "POST",
    { action: "claim", id },
  );
  let previous: State | undefined;
  try {
    previous = await state(id);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
  }
  const s: State = {
    id,
    token: r.token,
    event: r.event,
    media: previous?.media || {},
    articles: previous?.articles || {},
    status: r.event.status,
    ...(previous?.packagePath
      ? { packagePath: previous.packagePath, packageHash: previous.packageHash }
      : {}),
  };
  await save(s);
  return { event: r.event, privateLeaseSaved: true };
}
async function readPackage(id: string, file: string) {
  const full = await realpath(resolve(file)),
    base = dirname(full);
  if (
    !full.startsWith(folder(id) + sep) ||
    !(await stat(full)).isFile() ||
    (await stat(full)).size > 1000000
  )
    throw Error(
      "The package must stay in this event's .local/news folder and be under 1 MB.",
    );
  const bytes = await readFile(full),
    p = JSON.parse(bytes.toString("utf8")) as Package;
  if (
    p.eventId !== id ||
    !p.review?.textFactChecked ||
    !p.review.translationReviewed ||
    !p.review.imagesVisuallyReviewed ||
    !Number.isFinite(Date.parse(p.review.checkedAt)) ||
    Date.parse(p.review.checkedAt) > Date.now() + 300000 ||
    Date.parse(p.review.checkedAt) < Date.now() - 86400000
  )
    throw Error("Current factual, translation and visual review is required.");
  if (
    !Array.isArray(p.images) ||
    !p.images.some((i) => i.role === "cover") ||
    new Set(p.images.map((i) => i.role)).size !== p.images.length ||
    p.images.length > 20
  )
    throw Error(
      "A distinct reviewed cover and valid image roles are required.",
    );
  for (const language of ["fa", "en"] as const) {
    const a = p[language];
    if (
      !a ||
      !validSlug(a.slug, language) ||
      !a.title?.trim() ||
      !a.excerpt?.trim()
    )
      throw Error(
        "Both language versions need a valid title, slug and excerpt.",
      );
    validateNewsMetadata(
      { ...a.news, eventId: id, verifiedAt: p.review.checkedAt },
      true,
    );
  }
  return { p, full, base, hash: digest(bytes) };
}
async function stage(id: string, file: string) {
  const s = await state(id),
    e = await cms.request<NewsEvent>("news?id=" + id),
    { p, full, base, hash } = await readPackage(id, file);
  if (e.status === "published") return { alreadyPublished: true, event: e };
  if (
    Date.parse(p.fa.news.sourcePublishedAt) !==
      Date.parse(e.sourcePublishedAt) ||
    Date.parse(p.en.news.sourcePublishedAt) !== Date.parse(e.sourcePublishedAt)
  )
    throw Error(
      "The original source timestamp must match the discovered event.",
    );
  s.packagePath = full;
  s.event = e;
  await save(s);
  await cms.request("news", "POST", { action: "renew", id, token: s.token });
  const seen = new Set<string>();
  for (const image of p.images) {
    if (!/^[a-z0-9-]{1,40}$/.test(image.role))
      throw Error("Invalid image role.");
    const path = await realpath(resolve(base, image.file));
    if (
      !path.startsWith(base + sep) ||
      (await stat(path)).size > 10 * 1024 * 1024 ||
      !image.alt?.fa?.trim() ||
      !image.alt.en?.trim()
    )
      throw Error("Image path, size or bilingual Alt is invalid.");
    const bytes = await readFile(path),
      hash = digest(bytes);
    if (seen.has(hash))
      throw Error("The same image is repeated within this story.");
    seen.add(hash);
    const meta = await sharp(bytes, { limitInputPixels: 24000000 }).metadata();
    if (!meta.width || !meta.height || meta.width < 1200 || meta.height < 600)
      throw Error("Image resolution is below the publication quality gate.");
    if (!s.media[image.role] || s.media[image.role].hash !== hash) {
      const bytes = await sharp(path, { limitInputPixels: 24000000 })
          .rotate()
          .resize({ width: 1600, withoutEnlargement: true })
          .webp({ quality: 88 })
          .toBuffer(),
        form = new FormData();
      form.set(
        "file",
        new File([new Uint8Array(bytes)], `news-${id}-${image.role}.webp`, {
          type: "image/webp",
        }),
      );
      const media = await cms.request<CmsMedia>("media", "POST", form);
      s.media[image.role] = { id: media.id, hash };
      await save(s);
    }
    await cms.request("media/" + s.media[image.role].id, "PUT", {
      alt: (image.alt.fa + " / " + image.alt.en).slice(0, 500),
      title: p.en.title.slice(0, 300),
      caption: (image.caption.fa + " / " + image.caption.en).slice(0, 1000),
    });
  }
  const tax = await cms.request<Taxonomy[]>("taxonomy"),
    existing = await cms.request<CmsArticle[]>("articles?kind=news");
  async function taxonomy(name: string, kind: "category" | "tag") {
    let t = tax.find((t) => t.kind === kind && t.name === name.trim());
    if (!t) {
      t = await cms.request<Taxonomy>("taxonomy", "POST", { name, kind });
      tax.push(t);
    }
    return t.id;
  }
  for (const language of ["fa", "en"] as const) {
    const a = p[language];
    function node(n: ContentNode): ContentNode {
      if (n.type === "image") {
        const role = String(n.attrs?.asset || ""),
          i = p.images.find((i) => i.role === role);
        if (!i || !s.media[role]) throw Error("An inline image is missing.");
        return {
          type: "image",
          attrs: {
            mediaId: s.media[role].id,
            alt: i.alt[language],
            caption: i.caption[language],
          },
        };
      }
      return { ...n, ...(n.content ? { content: n.content.map(node) } : {}) };
    }
    const document = validateDocument(node(a.document)),
      categoryId = await taxonomy(
        newsTopicLabels[a.news.topic][language],
        "category",
      ),
      tagIds: string[] = [];
    for (const tag of a.tags) tagIds.push(await taxonomy(tag, "tag"));
    const record = s.articles[language],
      orphan = existing.find(
        (v) => v.translationGroup === id && v.language === language,
      ),
      current = record
        ? await cms.request<CmsArticle>("articles/" + record.id)
        : orphan || null;
    if (
      current &&
      (current.deletedAt ||
        current.status !== "draft" ||
        current.kind !== "news" ||
        current.news?.eventId !== id)
    )
      throw Error(
        "The owner changed this draft's status; refusing to overwrite it.",
      );
    if (current && record && current.version !== record.version)
      throw Error("This draft changed after the last reviewed version.");
    if (
      current &&
      !record &&
      JSON.stringify(current.document) !== JSON.stringify(document)
    )
      throw Error(
        "A prior draft exists without local review state; owner review is required.",
      );
    const article = await cms.request<CmsArticle>(
      current ? "articles/" + current.id : "articles",
      current ? "PUT" : "POST",
      {
        kind: "news",
        news: { ...a.news, eventId: id, verifiedAt: p.review.checkedAt },
        title: a.title,
        slug: a.slug,
        language,
        excerpt: a.excerpt,
        document,
        authorId: cms.actor,
        categoryId,
        tagIds,
        featuredMediaId: s.media.cover.id,
        seo: {
          title: a.seoTitle,
          description: a.metaDescription,
          canonical: "",
          ogTitle: a.seoTitle,
          ogDescription: a.metaDescription,
          ogImageId: s.media.cover.id,
          noindex: false,
        },
        translationGroup: id,
        intent: "save",
        ...(current ? { version: current.version } : {}),
      },
    );
    s.articles[language] = { id: article.id, version: article.version };
    await save(s);
  }
  const ready = await cms.request<NewsEvent>("news", "POST", {
    action: "attach",
    id,
    token: s.token,
    fa: s.articles.fa!.id,
    en: s.articles.en!.id,
  });
  s.status = "ready";
  s.packageHash = hash;
  await save(s);
  return {
    event: ready,
    reviewedBilingualDrafts: true,
    images: p.images.length,
  };
}
async function publish(id: string) {
  const s = await state(id),
    e = await cms.request<NewsEvent>("news?id=" + id);
  if (e.status !== "published") {
    if (!s.packagePath || !s.packageHash)
      throw Error("A reviewed package is required before publication.");
    const checked = await readPackage(id, s.packagePath);
    if (checked.hash !== s.packageHash)
      throw Error("Package changed after review; stage and review it again.");
  }
  const r = await cms.request<{ event: NewsEvent; alreadyPublished: boolean }>(
    "news",
    "POST",
    { action: "publish", id, token: s.token },
  );
  s.status = "published";
  s.publishedAt = r.event.publishedAt;
  s.token = "";
  await save(s);
  const urls = [];
  for (const articleId of [r.event.articleFaId, r.event.articleEnId]) {
    const a = await cms.request<CmsArticle>("articles/" + articleId),
      url = cms.origin + articlePath(a.slug, "news"),
      response = await fetch(url, {
        signal: AbortSignal.timeout(20000),
        redirect: "error",
      });
    if (!response.ok)
      throw Error(
        "CMS publication succeeded but the public news route needs verification.",
      );
    urls.push({ language: a.language, url, publishedAt: a.publishedAt });
  }
  return { ...r, urls };
}
async function main() {
  const [command, arg, file, ...extra] = process.argv.slice(2);
  if (command === "window") {
    console.log(JSON.stringify(newsGenerationWindow()));
    return;
  }
  await mkdir(root, { recursive: true, mode: 0o700 });
  const lock = new DatabaseSync(join(root, "runner-lock.sqlite"));
  try {
    lock.exec("BEGIN EXCLUSIVE");
  } catch {
    lock.close();
    throw Error(
      "Another news helper command is active; duplicate local run skipped.",
    );
  }
  try {
    await cms.login();
    let result: unknown;
    switch (command) {
      case "scan":
        result = {
          poll: await cms.request("news", "POST", { action: "scan" }, 180000),
          next: await cms.request("news?next=true"),
        };
        break;
      case "next":
        result = await cms.request("news?next=true");
        break;
      case "queue":
        result = await cms.request(
          "news?" + new URLSearchParams({ page: arg || "1", q: file || "" }),
        );
        break;
      case "claim":
        result = await claim(arg);
        break;
      case "stage":
        result = await stage(arg, file);
        break;
      case "publish":
        result = await publish(arg);
        break;
      case "renew": {
        const s = await state(arg);
        result = await cms.request("news", "POST", {
          action: "renew",
          id: arg,
          token: s.token,
        });
        break;
      }
      case "fail":
      case "dismiss":
      case "duplicate": {
        const s = await state(arg);
        result = await cms.request("news", "POST", {
          action: "finish",
          id: arg,
          token: s.token,
          status:
            command === "fail"
              ? "error"
              : command === "dismiss"
                ? "dismissed"
                : "duplicate",
          reason: file,
          duplicateOf: extra[0],
        });
        s.token = "";
        s.status = command;
        await save(s);
        break;
      }
      default:
        throw Error(
          "Usage: scan | next | queue [page] [query] | claim id | stage id package.json | publish id | renew id | fail/dismiss/duplicate id reason [originalEventId]",
        );
    }
    console.log(JSON.stringify(result));
  } finally {
    await cms.close();
    if (lock.isTransaction) lock.exec("ROLLBACK");
    lock.close();
  }
}
main().catch((e) => {
  console.error(e instanceof Error ? e.message : "News operation failed.");
  process.exitCode = 1;
});
