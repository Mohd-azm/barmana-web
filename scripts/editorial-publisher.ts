import {
  readFile,
  writeFile,
  mkdir,
  rename,
  stat,
  realpath,
} from "node:fs/promises";
import { resolve, dirname, sep, join } from "node:path";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { DatabaseSync } from "node:sqlite";
import { normalizeTopic } from "../src/lib/content-automation/topics";
import { editorialTopics } from "./lib/editorial-topics";
import {
  editorialAt,
  publicationWindow,
  nextEditorialDay,
  mayPublishAt,
  reviewEditorialStructure,
  reviewEditorialSeo,
  planEditorialSlots,
  publicationSlot,
} from "../src/lib/content-automation/editorial";
import { localDate } from "../src/lib/content-automation/time";
import { zones } from "../src/lib/content-automation/types";
import { validateDocument } from "../src/lib/cms/document";
import { validSlug } from "../src/lib/cms/slug";
import type {
  ArticleLanguage,
  ContentNode,
  CmsArticle,
  CmsMedia,
  Taxonomy,
} from "../src/lib/cms/types";
const origin = "https://bog.co.ir",
  root = resolve(process.cwd()),
  privateRoot = resolve(root, ".local/editorial"),
  statePath = join(privateRoot, "queue.json");
const credentialPath =
  "C:/Users/Administrator/.codex/private/barmana-editorial/cms-credentials.json";
interface Entry {
  key: string;
  title: string;
  language: ArticleLanguage;
  order: number;
  day: string;
  clock: string;
  notBefore?: string;
  articleId?: string;
  version?: number;
  packagePath?: string;
  status: "pending" | "ready" | "published";
  actualPublishedAt?: string;
  publicationRequestedAt?: string;
  publicationDelayMs?: number;
  ownerTest?: boolean;
  media?: Record<string, string>;
  imageHashes?: Record<string, string>;
  packageHash?: string;
}
interface State {
  version: 2;
  origin: string;
  entries: Entry[];
}
interface Package {
  language: ArticleLanguage;
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  tags: string[];
  seoTitle: string;
  metaDescription: string;
  document: ContentNode;
  images: {
    role: string;
    file: string;
    alt: string;
    title: string;
    caption: string;
  }[];
  sources: { title: string; url: string; checkedAt: string }[];
  review: { textFactChecked: boolean; imagesVisuallyReviewed: boolean };
}
let cookie = "",
  csrf = "",
  actor = "";
const key = (language: string, title: string) =>
  createHash("sha256")
    .update(language + ":" + normalizeTopic(title))
    .digest("hex");
async function state(): Promise<State> {
  try {
    const s = JSON.parse(await readFile(statePath, "utf8"));
    if (
      ![1, 2].includes(s.version) ||
      s.origin !== origin ||
      !Array.isArray(s.entries)
    )
      throw Error("Ledger format is invalid.");
    if (s.version === 1) {
      // Legacy reviewed drafts keep their original noon appointment. The old
      // daily placeholders for unprepared topics are not deliberate deferrals.
      for (const entry of s.entries) {
        entry.clock = "12:00";
        if (entry.status === "ready")
          entry.notBefore = new Date(
            editorialAt(entry.language, entry.day, "12:00"),
          ).toISOString();
      }
      s.version = 2;
    }
    return s;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT")
      return { version: 2, origin, entries: [] };
    throw e;
  }
}
async function save(s: State) {
  await mkdir(privateRoot, { recursive: true });
  const temp = statePath + ".tmp";
  await writeFile(temp, JSON.stringify(s, null, 2), { mode: 0o600 });
  await rename(temp, statePath);
}
async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const multipart = body instanceof FormData;
  const r = await fetch(origin + "/api/admin/" + path, {
    method,
    headers: {
      Origin: origin,
      ...(cookie ? { Cookie: cookie } : {}),
      ...(csrf ? { "X-CSRF-Token": csrf } : {}),
      ...(!multipart && body !== undefined
        ? { "Content-Type": "application/json" }
        : {}),
    },
    body:
      body === undefined ? undefined : multipart ? body : JSON.stringify(body),
    redirect: "error",
    signal: AbortSignal.timeout(multipart ? 45000 : 25000),
  });
  if (path === "login" && r.ok)
    cookie = (r.headers.get("set-cookie") || "").split(";")[0];
  const data = await r.json();
  if (!r.ok)
    throw Error(`CMS request ${path.split("?")[0]} failed (${r.status}).`);
  return data;
}
async function login() {
  let c: { username: string; password: string };
  try {
    c = JSON.parse(await readFile(credentialPath, "utf8"));
  } catch {
    throw Error("Private CMS credentials could not be read.");
  }
  if (c.username !== "administrator" || typeof c.password !== "string")
    throw Error("Private CMS credentials are missing.");
  await api("login", "POST", c);
  c.password = "";
  const me = await api<{
    user: { id: string; mustChangePassword: boolean };
    csrfToken: string;
  }>("me");
  if (me.user.mustChangePassword)
    throw Error("Owner must finish the existing first-login password change.");
  actor = me.user.id;
  csrf = me.csrfToken;
}
async function reconcile(s: State) {
  const approved = await editorialTopics(root),
    articles = await api<CmsArticle[]>("articles");
  for (const language of ["fa", "en"] as const) {
    for (const t of approved.filter((t) => t.language === language)) {
      const k = key(language, t.title),
        published = articles.find(
          (a) =>
            a.language === language &&
            a.kind === "article" &&
            normalizeTopic(a.title) === normalizeTopic(t.title) &&
            a.status === "published" &&
            !a.deletedAt,
        );
      let e = s.entries.find((e) => e.key === k);
      if (published) {
        if (!e) {
          e = {
            key: k,
            title: t.title,
            language,
            order: t.order!,
            day: localDate(Date.parse(published.publishedAt!), zones[language]),
            clock: publicationSlot(language, Date.parse(published.publishedAt!))
              .clock,
            status: "published",
          };
          s.entries.push(e);
        }
        Object.assign(e, {
          status: "published",
          articleId: published.id,
          version: published.version,
          actualPublishedAt: published.publishedAt,
          day: localDate(Date.parse(published.publishedAt!), zones[language]),
          order: t.order!,
        });
        continue;
      }
      if (e) {
        if (e.status === "published")
          throw Error(
            "A previously published article is no longer public; owner review is required.",
          );
        e.order = t.order!;
        continue;
      }
      s.entries.push({
        key: k,
        title: t.title,
        language,
        order: t.order!,
        day: nextEditorialDay(language),
        clock: "08:00",
        status: "pending",
      });
    }
    const languageEntries = s.entries.filter((e) => e.language === language),
      occupied = articles
        .filter(
          (a) =>
            a.language === language &&
            a.kind === "article" &&
            a.status === "published" &&
            !a.deletedAt &&
            a.publishedAt,
        )
        .map((a) => {
          const entry = languageEntries.find((e) => e.articleId === a.id);
          return entry
            ? { day: entry.day, clock: entry.clock }
            : publicationSlot(language, Date.parse(a.publishedAt!));
        });
    for (const planned of planEditorialSlots(
      languageEntries,
      language,
      Date.now(),
      occupied,
    )) {
      Object.assign(
        languageEntries.find((e) => e.key === planned.key)!,
        {
          day: planned.day,
          clock: planned.clock,
        },
      );
    }
  }
  await save(s);
  return s;
}
async function readPackage(file: string) {
  const full = await realpath(resolve(file)),
    base = dirname(full);
  if (!full.startsWith(privateRoot + sep) || !(await stat(full)).isFile())
    throw Error("Article packages must stay in .local/editorial.");
  const p = JSON.parse(await readFile(full, "utf8")) as Package;
  if (
    !["fa", "en"].includes(p.language) ||
    !validSlug(p.slug, p.language) ||
    !p.review?.textFactChecked ||
    !p.review?.imagesVisuallyReviewed ||
    p.sources.length < 2
  )
    throw Error("The article package or editorial review is incomplete.");
  const approved = await editorialTopics(root);
  if (
    !approved.some(
      (t) =>
        t.language === p.language &&
        normalizeTopic(t.title) === normalizeTopic(p.title),
    )
  )
    throw Error("Title is not in the owner-approved topic list.");
  const { words } = reviewEditorialStructure(
    p.document,
    p.images.map((i) => i.role),
  );
  const seo = reviewEditorialSeo(p);
  for (const source of p.sources) {
    const u = new URL(source.url);
    if (
      u.protocol !== "https:" ||
      u.username ||
      u.password ||
      !source.title ||
      !Number.isFinite(Date.parse(source.checkedAt))
    )
      throw Error("A source reference is invalid.");
  }
  return { p, base, full, words, seo };
}
async function stage(file: string, ownerTest = false) {
  const { p, base, full, words, seo } = await readPackage(file),
    s = await reconcile(await state());
  for (const path of seo.internalLinks) {
    const response = await fetch(new URL(path, origin), {
      method: "HEAD",
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw Error("An internal article link is not available.");
  }
  const e = s.entries.find((e) => e.key === key(p.language, p.title))!;
  if (e.status === "published")
    return {
      alreadyPublished: true,
      url: origin + "/" + encodeURIComponent(p.slug),
    };
  if (ownerTest) {
    e.day = localDate(Date.now(), zones[p.language]);
    e.ownerTest = true;
  }
  e.packagePath = full;
  e.media ||= {};
  e.imageHashes ||= {};
  await save(s);
  const digests = new Set<string>();
  for (const image of p.images) {
    const imagePath = await realpath(resolve(base, image.file));
    if (
      !imagePath.startsWith(base + sep) ||
      !image.alt?.trim() ||
      image.alt.length > 500
    )
      throw Error("Unsafe image path or missing Alt.");
    const bytes = await readFile(imagePath);
    if (bytes.length > 10 * 1024 * 1024)
      throw Error("Image exceeds upload limit.");
    const digest = createHash("sha256").update(bytes).digest("hex");
    if (digests.has(digest)) throw Error("Duplicate editorial image.");
    digests.add(digest);
    const metadata = await sharp(bytes, {
      limitInputPixels: 24000000,
    }).metadata();
    if (
      !metadata.width ||
      metadata.width < 960 ||
      !metadata.height ||
      metadata.height < 400
    )
      throw Error("Image quality is below the minimum dimensions.");
    if (!e.media[image.role] || e.imageHashes[image.role] !== digest) {
      const optimized = await sharp(bytes)
        .rotate()
        .resize({ width: 1600, withoutEnlargement: true })
        .webp({ quality: 86 })
        .toBuffer();
      const form = new FormData();
      form.set(
        "file",
        new File([new Uint8Array(optimized)], `${p.slug}-${image.role}.webp`, {
          type: "image/webp",
        }),
      );
      const media = await api<CmsMedia>("media", "POST", form);
      e.media[image.role] = media.id;
      e.imageHashes[image.role] = digest;
      await save(s);
    }
    await api("media/" + e.media[image.role], "PUT", {
      alt: image.alt,
      title: image.title,
      caption: image.caption,
    });
  }
  function node(n: ContentNode): ContentNode {
    if (n.type === "image") {
      const role = String(n.attrs?.asset || ""),
        i = p.images.find((i) => i.role === role);
      if (!i || !e.media?.[role])
        throw Error("Document image asset is missing.");
      return {
        type: "image",
        attrs: { mediaId: e.media[role], alt: i.alt, caption: i.caption },
      };
    }
    return { ...n, ...(n.content ? { content: n.content.map(node) } : {}) };
  }
  const document = validateDocument(node(p.document));
  const tax = await api<Taxonomy[]>("taxonomy");
  async function taxonomy(name: string, kind: "category" | "tag") {
    let t = tax.find(
      (t) => t.kind === kind && normalizeTopic(t.name) === normalizeTopic(name),
    );
    if (!t) {
      t = await api<Taxonomy>("taxonomy", "POST", { name, kind });
      tax.push(t);
    }
    return t.id;
  }
  const categoryId = await taxonomy(p.category, "category"),
    tagIds = [];
  for (const name of p.tags) tagIds.push(await taxonomy(name, "tag"));
  const current = e.articleId
    ? await api<CmsArticle>("articles/" + e.articleId)
    : null;
  if (
    current &&
    (current.status === "disabled" ||
      current.status === "archived" ||
      current.deletedAt)
  )
    throw Error(
      "Owner has disabled or archived this article; refusing to overwrite it.",
    );
  if (current && e.version !== undefined && current.version !== e.version)
    throw Error(
      "Owner edited this draft; a fresh review is required before replacing it.",
    );
  const payload = {
    title: p.title,
    slug: p.slug,
    language: p.language,
    excerpt: p.excerpt,
    document,
    categoryId,
    tagIds,
    authorId: actor,
    featuredMediaId: e.media.cover,
    seo: {
      title: p.seoTitle,
      description: p.metaDescription,
      canonical: "",
      ogTitle: p.seoTitle,
      ogDescription: p.metaDescription,
      ogImageId: e.media.cover,
      noindex: false,
    },
    translationGroup: null,
    intent: "save",
    ...(current ? { version: current.version } : {}),
  };
  const article = await api<CmsArticle>(
    current ? "articles/" + current.id : "articles",
    current ? "PUT" : "POST",
    payload,
  );
  Object.assign(e, {
    articleId: article.id,
    version: article.version,
    status: "ready",
    packageHash: createHash("sha256")
      .update(await readFile(full))
      .digest("hex"),
  });
  await save(s);
  return {
    status: "ready",
    articleId: article.id,
    language: p.language,
    title: p.title,
    day: e.day,
    clock: e.clock,
    scheduledAt: new Date(
      editorialAt(e.language, e.day, e.clock),
    ).toISOString(),
    words,
    images: p.images.length,
    packagePath: full,
  };
}
async function publishEntry(s: State, e: Entry, ownerTest = false) {
  if (!e.articleId || e.status !== "ready" || !e.packagePath)
    throw Error("No reviewed draft is ready for this slot.");
  await readPackage(e.packagePath);
  if (
    createHash("sha256")
      .update(await readFile(e.packagePath))
      .digest("hex") !== e.packageHash
  )
    throw Error(
      "Article package changed since review; stage and review it again.",
    );
  const current = await api<CmsArticle>("articles/" + e.articleId);
  if (current.status === "published") {
    Object.assign(e, {
      status: "published",
      actualPublishedAt: current.publishedAt,
    });
    await save(s);
    return {
      alreadyPublished: true,
      url: origin + "/" + encodeURIComponent(current.slug),
    };
  }
  if (current.version !== e.version || current.status !== "draft")
    throw Error("Draft changed since review; refusing publication.");
  const articles = await api<CmsArticle[]>("articles");
  if (
    articles.some(
      (a) =>
        a.id !== e.articleId &&
        a.status === "published" &&
        !a.deletedAt &&
        a.language === e.language &&
        a.kind === "article" &&
        a.publishedAt &&
        publicationSlot(e.language, Date.parse(a.publishedAt)).day === e.day &&
        publicationSlot(e.language, Date.parse(a.publishedAt)).clock ===
          e.clock,
    )
  )
    throw Error(
      "This language already has an article in this publication slot.",
    );
  if (!ownerTest) {
    const target = editorialAt(e.language, e.day, e.clock);
    // Research, media, package and CMS checks happen before the slot. At the slot, only
    // the version-guarded publication request remains, without extra GETs.
    while (Date.now() < target)
      await new Promise((r) =>
        setTimeout(r, Math.min(60000, target - Date.now())),
      );
    if (!mayPublishAt(e.language, e.day, Date.now(), e.clock))
      throw Error("Publication deadline passed; slot skipped safely.");
  }
  const requestedAt = Date.now();
  const published = await api<CmsArticle>("articles/" + e.articleId, "PUT", {
    ...current,
    tagIds: current.tags.map((t) => t.id),
    intent: "publish",
    version: current.version,
  });
  Object.assign(e, {
    status: "published",
    version: published.version,
    actualPublishedAt: published.publishedAt,
    publicationRequestedAt: new Date(requestedAt).toISOString(),
    ...(!ownerTest && published.publishedAt
      ? {
          publicationDelayMs:
            Date.parse(published.publishedAt) -
            editorialAt(e.language, e.day, e.clock),
        }
      : {}),
  });
  await save(s);
  const url = origin + "/" + encodeURIComponent(published.slug),
    r = await fetch(url, { signal: AbortSignal.timeout(25000) });
  if (!r.ok)
    throw Error(
      "Publication saved, but public route verification failed; inspect the saved ledger.",
    );
  return {
    status: "published",
    url,
    title: published.title,
    language: e.language,
    scheduledAt: ownerTest
      ? null
      : new Date(editorialAt(e.language, e.day, e.clock)).toISOString(),
    actualPublishedAt: published.publishedAt,
    publicationRequestedAt: e.publicationRequestedAt,
    publicationDelayMs: ownerTest ? null : e.publicationDelayMs,
    ownerRequestedImmediateSample: ownerTest,
  };
}
async function main() {
  const [command, arg, ...options] = process.argv.slice(2);
  const noNetwork = command === "clock" || command === "validate";
  if (noNetwork) {
    if (command === "validate") {
      const { p, words, seo } = await readPackage(arg);
      console.log(
        JSON.stringify({
          valid: true,
          title: p.title,
          language: p.language,
          words,
          images: p.images.length,
          internalLinks: seo.internalLinks,
        }),
      );
      return;
    }
    if (arg !== "fa" && arg !== "en") throw Error("Choose fa or en.");
    console.log(JSON.stringify(publicationWindow(arg)));
    return;
  }
  if (command === "publish-at" && arg !== "fa" && arg !== "en")
    throw Error("Choose fa or en.");
  if (
    command === "publish-at" &&
    !publicationWindow(arg as ArticleLanguage).eligible
  ) {
    console.log(
      JSON.stringify({
        status: "skipped",
        reason: "Outside the IANA local preflight window.",
        language: arg,
      }),
    );
    return;
  }
  await mkdir(privateRoot, { recursive: true });
  const mutex = new DatabaseSync(join(privateRoot, "runner-lock.sqlite"));
  try {
    mutex.exec("BEGIN EXCLUSIVE");
  } catch {
    mutex.close();
    throw Error(
      "Another editorial run is active; duplicate run skipped safely.",
    );
  }
  try {
    await login();
    if (command === "stage") {
      console.log(
        JSON.stringify(await stage(arg, options.includes("--owner-test"))),
      );
    } else if (command === "publish-now") {
      if (!options.includes("--owner-test"))
        throw Error(
          "Immediate sample publication needs explicit owner-test authorization.",
        );
      const s = await state(),
        e = s.entries.find((e) => e.articleId === arg);
      if (!e || !e.ownerTest)
        throw Error("This draft is not approved as the owner sample.");
      console.log(JSON.stringify(await publishEntry(s, e, true)));
    } else if (command === "plan" || command === "next") {
      const s = await reconcile(await state());
      console.log(
        JSON.stringify(
          command === "plan"
            ? s.entries
            : ["fa", "en"]
                .flatMap((l) =>
                  s.entries
                    .filter((e) => e.language === l && e.status === "pending")
                    .sort((a, b) => a.order - b.order)
                    .slice(0, 4),
                )
                .filter(Boolean),
        ),
      );
    } else if (command === "publish-at") {
      const language = arg as ArticleLanguage,
        slot = publicationWindow(language),
        s = await reconcile(await state()),
        e = s.entries.find(
          (e) =>
            e.language === language &&
            e.day === slot.day &&
            e.clock === slot.clock,
        );
      if (!e || e.status === "published") {
        console.log(
          JSON.stringify({
            status: "skipped",
            reason: e ? "Already published" : "No scheduled slot",
            language,
          }),
        );
        return;
      }
      if (e.status !== "ready")
        throw Error(
          "Today's article is not ready; incomplete content will not be published.",
        );
      const server = await fetch(origin + "/robots.txt", {
          method: "HEAD",
          signal: AbortSignal.timeout(15000),
        }),
        serverAt = Date.parse(server.headers.get("date") || "");
      if (!Number.isFinite(serverAt) || Math.abs(serverAt - Date.now()) > 5000)
        throw Error("Local and server clocks differ; publication stopped.");
      console.log(JSON.stringify(await publishEntry(s, e)));
    } else
      throw Error(
        "Usage: plan | next | validate package.json | stage package.json [--owner-test] | publish-now id --owner-test | publish-at fa|en | clock fa|en",
      );
  } finally {
    if (cookie)
      await api("logout", "POST", {}).catch(() =>
        console.error(
          "CMS logout could not be verified; session expiry remains enforced.",
        ),
      );
    cookie = "";
    csrf = "";
    if (mutex.isTransaction) mutex.exec("ROLLBACK");
    mutex.close();
  }
}
main().catch((e) => {
  console.error(e instanceof Error ? e.message : "Editorial operation failed.");
  process.exitCode = 1;
});
