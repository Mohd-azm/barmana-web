import { test, after } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import sharp from "sharp";
import {
  database,
  closeDatabase,
  migrate,
} from "../../src/server/cms/database";
import {
  createAdministrator,
  login,
  sessionForToken,
  changePassword,
  checkOrigin,
} from "../../src/server/cms/auth";
import {
  saveArticle,
  getArticle,
  publishedArticles,
  publicResolution,
  saveTaxonomy,
  softDeleteArticle,
  restoreDeletedArticle,
  revisions,
  restoreRevision,
  taxonomy,
  authors,
} from "../../src/server/cms/articles";
import {
  uploadMedia,
  deleteMedia,
  isMediaPublic,
  readMedia,
  updateMedia,
} from "../../src/server/cms/media";
import {
  validateDocument,
  safeLink,
  documentText,
} from "../../src/lib/cms/document";
import { normalizeSlug, validSlug } from "../../src/lib/cms/slug";
import { seoChecklist } from "../../src/lib/cms/seo";
import { cmsRedirectOrigin } from "../../src/server/cms/config";
import { emptySeo, type CmsArticle } from "../../src/lib/cms/types";
import { POST } from "../../src/app/api/admin/[...path]/route";
const testBase = resolve(".cache");
mkdirSync(testBase, { recursive: true });
const dir = mkdtempSync(join(testBase, "barmana-cms-"));
process.env.CMS_DATA_DIR = dir;
let userId: string,
  categoryId: string,
  mediaId: string,
  fa: CmsArticle,
  en: CmsArticle;
const originalPassword = randomBytes(28).toString("base64url");
after(() => {
  closeDatabase();
  if (!resolve(dir).startsWith(testBase + sep + "barmana-cms-"))
    throw new Error("Unsafe test cleanup");
  rmSync(dir, { recursive: true, force: true });
});
test("CMS: migrations are idempotent and foreign keys are enabled", () => {
  const db = database();
  migrate(db);
  assert.equal(
    db.prepare("SELECT COUNT(*) AS n FROM cms_migrations").get()!.n,
    3,
  );
  assert.equal(db.prepare("PRAGMA foreign_keys").get()!.foreign_keys, 1);
});
test("CMS: malformed nested document structures are rejected before rendering", () => {
  assert.throws(() =>
    validateDocument({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "heading", attrs: { level: 2 } }],
        },
      ],
    }),
  );
  assert.throws(() =>
    validateDocument({
      type: "doc",
      content: [{ type: "table", content: [{ type: "paragraph" }] }],
    }),
  );
});
test("CMS: Argon2id, opaque expiring sessions and mandatory password rotation", async () => {
  userId = await createAdministrator(
    "administrator",
    "مدیر آزمون",
    originalPassword,
  );
  const row = database().prepare("SELECT password_hash FROM users").get()!;
  assert.match(String(row.password_hash), /^\$argon2id\$/);
  assert.ok(!String(row.password_hash).includes(originalPassword));
  const session = await login("administrator", originalPassword);
  assert.equal(sessionForToken(session.token)!.user.mustChangePassword, true);
  assert.equal(sessionForToken("forged"), null);
  const rotated = await changePassword(
    userId,
    originalPassword,
    randomBytes(30).toString("base64url"),
  );
  assert.equal(sessionForToken(session.token), null);
  assert.equal(sessionForToken(rotated.token)!.user.mustChangePassword, false);
  database().prepare("UPDATE sessions SET expires_at=0").run();
  assert.equal(sessionForToken(rotated.token), null);
});
test("CMS: origin checks reject missing, foreign and cross-site origins", () => {
  process.env.CMS_ORIGIN = "https://bog.co.ir";
  assert.throws(() =>
    checkOrigin(new Request("https://bog.co.ir/api/admin/articles")),
  );
  assert.throws(() =>
    checkOrigin(
      new Request("https://bog.co.ir/api/admin/articles", {
        headers: { origin: "https://attacker.example" },
      }),
    ),
  );
  checkOrigin(
    new Request("https://bog.co.ir/api/admin/articles", {
      headers: { origin: "https://bog.co.ir" },
    }),
  );
});

test("CMS: login API rejects non-string credentials before hashing or sessions", async () => {
  for (const credentials of [
    { username: { toString: null }, password: "invalid" },
    { username: "administrator", password: ["invalid"] },
  ]) {
    const response = await POST(
      new Request("https://bog.co.ir/api/admin/login", {
        method: "POST",
        headers: {
          origin: "https://bog.co.ir",
          "content-type": "application/json",
        },
        body: JSON.stringify(credentials),
      }),
      { params: Promise.resolve({ path: ["login"] }) },
    );
    assert.equal(response.status, 422);
    assert.equal(response.headers.get("set-cookie"), null);
  }
});

test("CMS: login API enforces a small streaming payload limit", async () => {
  const response = await POST(
    new Request("https://bog.co.ir/api/admin/login", {
      method: "POST",
      headers: {
        origin: "https://bog.co.ir",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        username: "administrator",
        password: "x".repeat(4096),
      }),
    }),
    { params: Promise.resolve({ path: ["login"] }) },
  );
  assert.equal(response.status, 413);
  assert.equal(response.headers.get("set-cookie"), null);
});
test("CMS: redirects use the configured official origin and only explicit loopback development overrides", () => {
  const oldOrigin = process.env.CMS_ORIGIN,
    oldFlag = process.env.CMS_ALLOW_LOCAL_HTTP;
  try {
    process.env.CMS_ORIGIN = "https://attacker.example";
    process.env.CMS_ALLOW_LOCAL_HTTP = "false";
    assert.equal(cmsRedirectOrigin(), "https://bog.co.ir/");
    process.env.CMS_ORIGIN = "http://127.0.0.1:3316";
    process.env.CMS_ALLOW_LOCAL_HTTP = "true";
    assert.equal(cmsRedirectOrigin(), "http://127.0.0.1:3316");
    process.env.CMS_ORIGIN = "http://attacker.example:3316";
    assert.equal(cmsRedirectOrigin(), "https://bog.co.ir/");
  } finally {
    if (oldOrigin === undefined) delete process.env.CMS_ORIGIN;
    else process.env.CMS_ORIGIN = oldOrigin;
    if (oldFlag === undefined) delete process.env.CMS_ALLOW_LOCAL_HTTP;
    else process.env.CMS_ALLOW_LOCAL_HTTP = oldFlag;
  }
});
test("CMS: Persian and English slug normalization preserves their languages and reserved routes", () => {
  assert.equal(
    normalizeSlug(" درباره‌ي  فريمورك ریکت "),
    "درباره-ی-فریمورک-ریکت",
  );
  assert.equal(normalizeSlug("About React Framework"), "about-react-framework");
  assert.equal(validSlug("about-react", "en"), true);
  assert.equal(validSlug("نام-فارسی", "fa"), true);
  assert.equal(validSlug("services", "en"), false);
  assert.equal(validSlug("react", "fa"), false);
  assert.equal(validSlug("واژه", "en"), false);
});
test("CMS: structured content rejects executable nodes, arbitrary images, unsafe links and resource abuse", () => {
  for (const href of [
    "javascript:alert(1)",
    "data:text/html,x",
    "//evil.example",
    "https://user:pass@example.org",
    "\\evil",
  ])
    assert.equal(safeLink(href), false);
  for (const href of [
    "https://example.org",
    "/services",
    "#section-2",
    "mailto:info@bog.co.ir",
  ])
    assert.equal(safeLink(href), true);
  assert.throws(() =>
    validateDocument({
      type: "doc",
      content: [{ type: "script", text: "alert(1)" }],
    }),
  );
  assert.throws(() =>
    validateDocument({
      type: "doc",
      content: [{ type: "image", attrs: { src: "/etc/passwd" } }],
    }),
  );
  assert.throws(() =>
    validateDocument({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "x",
              marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }],
            },
          ],
        },
      ],
    }),
  );
  assert.throws(() =>
    validateDocument({
      type: "doc",
      content: Array.from({ length: 501 }, () => ({ type: "paragraph" })),
    }),
  );
  assert.equal(
    documentText(
      validateDocument({
        type: "doc",
        content: [
          {
            type: "paragraph",
            attrs: { onclick: "alert(1)" },
            content: [{ type: "text", text: "<img onerror=alert(1)>" }],
          },
        ],
      }),
    ),
    "<img onerror=alert(1)>",
  );
});
test("CMS: uploads decode real images and produce three WebP derivatives without accepting SVG or forged files", async () => {
  await assert.rejects(
    uploadMedia(
      Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
      ),
    ),
  );
  await assert.rejects(uploadMedia(Buffer.from("MZ executable-not-image")));
  const buffer = await sharp({
    create: { width: 1200, height: 800, channels: 3, background: "#052847" },
  })
    .png()
    .toBuffer();
  const media = await uploadMedia(buffer);
  mediaId = media.id;
  for (const size of [480, 960, 1600]) {
    const metadata = await sharp(await readMedia(mediaId, size)).metadata();
    assert.equal(metadata.format, "webp");
    assert.equal(metadata.width, Math.min(size, 1200));
  }
  updateMedia(mediaId, {
    alt: "تصویر آزمایشی در محیط آزمون",
    title: "آزمون رسانه",
    caption: "فقط آزمون",
  });
  assert.equal(isMediaPublic(mediaId), false);
  categoryId = saveTaxonomy({ name: "آزمون فنی", kind: "category" }).id;
  assert.equal(Object.getPrototypeOf(taxonomy()[0]), Object.prototype);
  assert.equal(Object.getPrototypeOf(authors()[0]), Object.prototype);
});
const input = (title: string, slug: string, language = "fa") => ({
  title,
  slug,
  language,
  excerpt:
    "خلاصه معتبر برای بررسی انتشار مقاله در محیط آزمون و نه در محیط تولید.",
  document: {
    type: "doc",
    content: [
      {
        type: "heading",
        attrs: { level: 2 },
        content: [{ type: "text", text: title }],
      },
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "محتوای آزمایشی برای بررسی عملیات واقعی ذخیره‌سازی، انتشار و مدیریت نسخه‌های مقاله در پایگاه داده خصوصی.",
          },
        ],
      },
    ],
  },
  authorId: userId,
  categoryId,
  tagIds: [],
  featuredMediaId: mediaId,
  seo: emptySeo,
  translationGroup: null,
  intent: "save",
});
test("CMS: JPEG, WebP and AVIF content is decoded regardless of filename or reported MIME", async () => {
  for (const format of ["jpeg", "webp", "avif"] as const) {
    const bytes = await sharp({
      create: { width: 64, height: 64, channels: 3, background: "#052847" },
    })
      .toFormat(format)
      .toBuffer();
    const image = await uploadMedia(bytes);
    assert.equal(image.width, 64);
    assert.equal(
      (await sharp(await readMedia(image.id, 480)).metadata()).format,
      "webp",
    );
  }
});
test("CMS: draft privacy, explicit publication, stable snapshots and optimistic concurrency", () => {
  fa = saveArticle(input("مقاله آزمایشی فارسی", "مقاله-آزمایشی-فارسی"), userId);
  assert.equal(publicResolution(fa.slug).article, null);
  assert.equal(publishedArticles().length, 0);
  assert.equal(isMediaPublic(mediaId), false);
  fa = saveArticle(
    { ...input(fa.title, fa.slug), version: fa.version, intent: "publish" },
    userId,
    fa.id,
  );
  assert.equal(publicResolution(fa.slug).article!.title, fa.title);
  assert.equal(isMediaPublic(mediaId), true);
  const version = fa.version;
  fa = saveArticle(
    { ...input("عنوان ناتمام منتشر نشود", fa.slug), version, intent: "save" },
    userId,
    fa.id,
  );
  assert.notEqual(publicResolution(fa.slug).article!.title, fa.title);
  assert.throws(
    () => saveArticle({ ...input(fa.title, fa.slug), version }, userId, fa.id),
    /پنجره دیگری/,
  );
});
test("CMS: unique URL claims, real bilingual records and publication-controlled redirects", () => {
  const old = fa.slug;
  fa = saveArticle(
    { ...input(fa.title, "نامک-جدید-فارسی"), version: fa.version },
    userId,
    fa.id,
  );
  assert.equal(publicResolution(old).redirect, undefined);
  assert.equal(publicResolution(fa.slug).article, null);
  fa = saveArticle(
    { ...input(fa.title, fa.slug), version: fa.version, intent: "publish" },
    userId,
    fa.id,
  );
  assert.equal(publicResolution(old).redirect, fa.slug);
  assert.throws(() => saveArticle(input("تکراری", old), userId), /قبلاً/);
  const group = randomUUID();
  fa = saveArticle(
    {
      ...input(fa.title, fa.slug),
      version: fa.version,
      intent: "publish",
      translationGroup: group,
    },
    userId,
    fa.id,
  );
  en = saveArticle(
    {
      ...input(
        "English acceptance article",
        "english-acceptance-article",
        "en",
      ),
      translationGroup: group,
      intent: "publish",
    },
    userId,
  );
  assert.equal(publicResolution(en.slug).article!.language, "en");
  assert.equal(publishedArticles().length, 2);
  assert.throws(
    () =>
      saveArticle(
        {
          ...input("Another English article", "another-english-article", "en"),
          translationGroup: group,
        },
        userId,
      ),
    /همین زبان/,
  );
});
test("CMS: used media is protected, revisions restore as drafts, disabled and deleted articles are private", async () => {
  await assert.rejects(deleteMedia(mediaId), /استفاده/);
  const history = revisions(fa.id);
  assert.ok(history.length > 0);
  fa = restoreRevision(fa.id, String(history[0].id), userId, fa.version);
  assert.equal(fa.status, "draft");
  assert.equal(publicResolution(fa.slug).article, null);
  en = saveArticle(
    {
      ...input(en.title, en.slug, "en"),
      version: en.version,
      intent: "status",
      status: "disabled",
    },
    userId,
    en.id,
  );
  assert.equal(publicResolution(en.slug).article, null);
  softDeleteArticle(en.id, userId, en.version);
  assert.equal(publicResolution(en.slug).gone, true);
  restoreDeletedArticle(en.id);
  assert.equal(getArticle(en.id)!.status, "draft");
});
test("CMS: canonical rejects foreign or nonexistent pages and follows the article's own slug", () => {
  const base = { ...input(fa.title, fa.slug), version: fa.version };
  assert.throws(
    () =>
      saveArticle(
        {
          ...base,
          seo: { ...emptySeo, canonical: "https://attacker.example/article" },
        },
        userId,
        fa.id,
      ),
    /دامنه رسمی/,
  );
  assert.throws(
    () =>
      saveArticle(
        {
          ...base,
          seo: { ...emptySeo, canonical: "https://bog.co.ir/services" },
        },
        userId,
        fa.id,
      ),
    /مقصد canonical/,
  );
  assert.throws(
    () =>
      saveArticle(
        {
          ...base,
          seo: { ...emptySeo, canonical: "https://bog.co.ir/%E0%A4%A" },
        },
        userId,
        fa.id,
      ),
    /canonical/,
  );
  fa = saveArticle(
    {
      ...base,
      seo: {
        ...emptySeo,
        canonical: `https://bog.co.ir/${encodeURIComponent(fa.slug)}`,
      },
    },
    userId,
    fa.id,
  );
  assert.equal(
    fa.seo.canonical,
    `https://bog.co.ir/${encodeURIComponent(fa.slug)}`,
  );
});
test("CMS: SEO checks inspect headings, alternative text, metadata length and internal links", () => {
  const checks = seoChecklist(fa);
  assert.ok(checks.some((c) => c.id === "internal" && !c.ok));
  assert.ok(checks.some((c) => c.id === "featured" && c.ok));
});
test("CMS: persisted login throttling prevents unlimited password attempts", async () => {
  for (let i = 0; i < 8; i++)
    await assert.rejects(
      login("unknown-user", randomBytes(20).toString("hex")),
    );
  await assert.rejects(login("unknown-user", "another-attempt"), /۱۵ دقیقه/);
});
