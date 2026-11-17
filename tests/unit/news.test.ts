import { createNewsAcceptanceDrafts as drafts } from "../fixtures/news-acceptance";
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { resolve, sep } from "node:path";
import sharp from "sharp";
import { database, closeDatabase } from "../../src/server/cms/database";
import { createAdministrator } from "../../src/server/cms/credentials";
import {
  saveArticle,
  getArticle,
  listArticles,
  publishedArticles,
  publicResolution,
  publishedTranslations,
} from "../../src/server/cms/articles";
import { uploadMedia, isMediaPublic } from "../../src/server/cms/media";
import { parseNewsFeed } from "../../src/lib/news/feeds";
import {
  canonicalNewsSource,
  validateNewsMetadata,
} from "../../src/lib/news/validation";
import {
  newsTimeInput,
  newsInputTime,
  newsGenerationWindow,
} from "../../src/lib/news/time";
import { articleCanonical } from "../../src/lib/cms/seo";
import { articlePath } from "../../src/lib/cms/slug";
import { readPublicFeed } from "../../src/server/http/public-https";
import { runNewsPoll } from "../../src/server/news/ingestion";
import {
  newsSources,
  newsSettings,
  updateNewsSettings,
  saveNewsSource,
  nextNewsEvent,
  getNewsEvent,
  claimNewsEvent,
  renewNewsLease,
  attachNewsDrafts,
  publishNewsEvent,
  finishNewsEvent,
  retryNewsEvent,
  dismissNewsEvent,
  newsDashboard,
} from "../../src/server/news/store";
import {
  publishedNewsCatalog,
  newsSitemapCount,
  newsSitemapPage,
} from "../../src/server/news/public";
import { rollbackEmptyNews } from "../../src/server/news/migration";

const now = Date.now(),
  sourceAt = new Date(now - 60000).toISOString();
function rss(items: { url: string; title: string; date?: string }[]) {
  return `<?xml version="1.0"?><rss version="2.0"><channel><title>Isolated fixture publisher</title>${items.map((i) => `<item><title>${i.title}</title><link>${i.url.replace(/&/g, "&amp;")}</link>${i.date === undefined ? "" : `<pubDate>${i.date}</pubDate>`}<description>Source fixture summary; never imported into production.</description></item>`).join("")}</channel></rss>`;
}
async function fixture(t: TestContext, enabled = true) {
  closeDatabase();
  const base = resolve(".cache");
  mkdirSync(base, { recursive: true });
  const dir = mkdtempSync(resolve(base, "news-unit-"));
  process.env.CMS_DATA_DIR = dir;
  t.after(() => {
    closeDatabase();
    delete process.env.CMS_MEDIA_MAX_STORAGE_MB;
    delete process.env.CMS_MEDIA_RESERVE_MB;
    if (!resolve(dir).startsWith(base + sep + "news-unit-"))
      throw Error("Unsafe test cleanup");
    rmSync(dir, { recursive: true, force: true });
  });
  const db = database(),
    actor = await createAdministrator(
      "news-unit-admin",
      "مدیر آزمون خبر",
      randomBytes(28).toString("base64url"),
    );
  db.prepare("UPDATE users SET must_change_password=0 WHERE id=?").run(actor);
  newsSources();
  db.prepare("UPDATE news_sources SET enabled=0").run();
  saveNewsSource(
    {
      id: "fixture-source",
      name: "Fixture Publisher",
      url: "https://news-fixture.bog.co.ir/feed.xml",
      topic: "ai",
      enabled: true,
    },
    actor,
  );
  if (enabled)
    updateNewsSettings(
      { version: newsSettings().version, enabled: true },
      actor,
    );
  return { actor, dir };
}
async function ingest(count = 2, at = now) {
  return runNewsPoll({
    now: at,
    force: true,
    fetchFeed: async () => ({
      status: 200,
      url: "https://news-fixture.bog.co.ir/feed.xml",
      body: rss(
        Array.from({ length: count }, (_, i) => ({
          url: `https://news-fixture.bog.co.ir/story-${i}`,
          title: `Isolated fixture report ${i}`,
          date: sourceAt,
        })),
      ),
      etag: '"fixture"',
      modified: null,
    }),
  });
}
test("news: RSS and Atom preserve real dates, decode source links, normalize tracking, and reject unsafe XML", () => {
  const input = rss([
    {
      title: "A report",
      url: "https://news-fixture.bog.co.ir/one?utm_source=feed&item=42",
      date: sourceAt,
    },
    {
      title: "Duplicate",
      url: "https://news-fixture.bog.co.ir/one?item=42",
      date: sourceAt,
    },
    { title: "Missing date", url: "https://news-fixture.bog.co.ir/two" },
    {
      title: "Future",
      url: "https://news-fixture.bog.co.ir/three",
      date: new Date(now + 3600000).toISOString(),
    },
  ]);
  const r = parseNewsFeed(input, "https://news-fixture.bog.co.ir/feed", now);
  assert.equal(r.items.length, 1);
  assert.equal(r.invalid, 2);
  assert.equal(r.items[0].url, "https://news-fixture.bog.co.ir/one?item=42");
  assert.equal(r.items[0].publishedAt, sourceAt);
  const atom = `<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Atom report</title><link rel="alternate" href="https://news-fixture.bog.co.ir/atom?utm_source=feed&amp;id=2"/><published>${sourceAt}</published><summary>Context</summary></entry></feed>`;
  assert.equal(
    parseNewsFeed(atom, "https://news-fixture.bog.co.ir").items[0].url,
    "https://news-fixture.bog.co.ir/atom?id=2",
  );
  assert.throws(() =>
    parseNewsFeed(
      '<!DOCTYPE rss [<!ENTITY x SYSTEM "file:///etc/passwd">]><rss><channel>&x;</channel></rss>',
      "https://news-fixture.bog.co.ir",
    ),
  );
  assert.throws(() =>
    parseNewsFeed(
      "<rss><channel>" +
        "<a>".repeat(100) +
        "x" +
        "</a>".repeat(100) +
        "</channel></rss>",
      "https://news-fixture.bog.co.ir",
    ),
  );
  assert.throws(() =>
    parseNewsFeed("x".repeat(2000001), "https://news-fixture.bog.co.ir"),
  );
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
  assert.throws(() =>
    canonicalNewsSource("https://user:pass@example.com/feed"),
  );
  assert.throws(() => canonicalNewsSource("https://127.0.0.1/feed"));
  assert.equal(
    canonicalNewsSource(
      "https://news-fixture.bog.co.ir/a?ref=42&utm_source=x#top",
    ),
    "https://news-fixture.bog.co.ir/a?ref=42",
  );
});
test("news: source ingestion is persistent, conditional, ten-minute based and isolated from source failures", async (t) => {
  const { actor } = await fixture(t, false);
  let calls = 0;
  const fetchFeed: typeof readPublicFeed = async () => {
    calls++;
    return {
      status: 200,
      url: "https://news-fixture.bog.co.ir/feed.xml",
      body: rss([
        {
          url: "https://news-fixture.bog.co.ir/now",
          title: "New",
          date: sourceAt,
        },
        {
          url: "https://news-fixture.bog.co.ir/old",
          title: "Old",
          date: new Date(now - 5 * 86400000).toISOString(),
        },
      ]),
      etag: '"v1"',
      modified: null,
    };
  };
  assert.equal((await runNewsPoll({ now, fetchFeed })).handled, false);
  assert.equal(calls, 0);
  updateNewsSettings({ enabled: true, version: newsSettings().version }, actor);
  const first = await runNewsPoll({ now, fetchFeed });
  assert.equal(first.newCount, 1);
  assert.equal(calls, 1);
  closeDatabase();
  database();
  assert.equal(
    (await runNewsPoll({ now: now + 9 * 60000, fetchFeed })).handled,
    false,
  );
  assert.equal(calls, 1);
  const next = await runNewsPoll({
    now: now + 10 * 60000,
    fetchFeed: async (_u, c) => {
      assert.equal(c?.etag, '"v1"');
      return {
        status: 304,
        url: "https://news-fixture.bog.co.ir/feed.xml",
        body: "",
        etag: '"v1"',
        modified: null,
      };
    },
  });
  assert.equal(next.newCount, 0);
  assert.equal(newsDashboard().events.total, 1);
  saveNewsSource(
    {
      id: "broken",
      name: "Broken fixture",
      url: "https://broken-news-fixture.bog.co.ir/feed.xml",
      topic: "business",
      enabled: true,
    },
    actor,
  );
  const partial = await runNewsPoll({
    now: now + 20 * 60000,
    fetchFeed: async (u, c) => {
      if (u.includes("broken-news-fixture.bog.co.ir"))
        throw Error("Do not leak internal network details");
      return fetchFeed!(u, c);
    },
  });
  assert.equal(partial.errorCount, 1);
  assert.ok(newsSettings().lastSuccessAt);
  assert.ok(newsSources().find((s) => s.id === "broken")!.lastError);
  assert.ok(
    !newsSources()
      .find((s) => s.id === "broken")!
      .lastError!.includes("internal"),
  );
  updateNewsSettings(
    { enabled: false, version: newsSettings().version },
    actor,
  );
  assert.equal(nextNewsEvent(), null);
  assert.equal(
    (await runNewsPoll({ now: now + 30 * 60000, fetchFeed })).handled,
    false,
  );
});
test("news: exclusive claims fence expired owners and preserve other queued events", async (t) => {
  const { actor } = await fixture(t);
  await ingest();
  const first = nextNewsEvent()!;
  const claim = claimNewsEvent(first.id, actor);
  assert.throws(() => claimNewsEvent(first.id, actor));
  assert.notEqual(nextNewsEvent()!.id, first.id);
  database()
    .prepare("UPDATE news_events SET lease_until=? WHERE id=?")
    .run(Date.now() - 1, first.id);
  const renewed = claimNewsEvent(first.id, actor);
  assert.notEqual(renewed.token, claim.token);
  assert.throws(() => renewNewsLease(first.id, claim.token));
  renewNewsLease(first.id, renewed.token);
  finishNewsEvent(
    first.id,
    {
      token: renewed.token,
      action: "error",
      reason: "Temporary fixture outage",
    },
    actor,
  );
  assert.equal(getNewsEvent(first.id)!.status, "error");
  retryNewsEvent(first.id, actor);
  assert.equal(getNewsEvent(first.id)!.attempts, 0);
  dismissNewsEvent(first.id, actor);
  assert.equal(getNewsEvent(first.id)!.status, "dismissed");
});
test("news: two reviewed language versions publish atomically and idempotently without a daily count ceiling", async (t) => {
  const { actor } = await fixture(t);
  await ingest();
  for (let n = 0; n < 2; n++) {
    const e = nextNewsEvent()!,
      lease = claimNewsEvent(e.id, actor),
      pair = await drafts(actor, e.id);
    assert.equal(publicResolution(pair.fa.slug).article, null);
    assert.equal(isMediaPublic(pair.fa.featuredMediaId!), false);
    assert.throws(() =>
      saveArticle(
        { ...pair.fa, tagIds: [], intent: "publish", version: pair.fa.version },
        actor,
        pair.fa.id,
      ),
    );
    attachNewsDrafts(
      e.id,
      { token: lease.token, fa: pair.fa.id, en: pair.en.id },
      actor,
    );
    const result = publishNewsEvent(e.id, { token: lease.token }, actor);
    assert.equal(result.alreadyPublished, false);
    assert.equal(
      publishNewsEvent(e.id, { token: lease.token }, actor).alreadyPublished,
      true,
    );
    assert.equal(getArticle(pair.fa.id)!.status, "published");
    assert.equal(getArticle(pair.en.id)!.status, "published");
    assert.equal(publishedTranslations(e.id).length, 2);
    assert.equal(isMediaPublic(pair.fa.featuredMediaId!), true);
  }
  assert.equal(publishedArticles().length, 0);
  assert.equal(publishedArticles("news").length, 4);
  assert.equal(listArticles().length, 0);
  assert.equal(listArticles(false, "news").length, 4);
  assert.equal(
    publishedNewsCatalog(new URLSearchParams({ lang: "en" })).total,
    2,
  );
  assert.equal(
    publishedNewsCatalog(new URLSearchParams({ q: "كسب‌وكار ٥" })).total,
    2,
  );
  assert.equal(publishedNewsCatalog(new URLSearchParams({ q: "%" })).total, 0);
  assert.equal(newsSitemapCount(), 4);
  assert.equal(newsSitemapCount(true), 4);
  assert.equal(newsSitemapPage(0, true).length, 4);
  const a = publishedArticles("news")[0];
  assert.equal(
    articleCanonical(a, "https://bog.co.ir"),
    "https://bog.co.ir" + articlePath(a.slug, "news"),
  );
});
test("news: publication rolls back both languages on a second-record failure and blocks edits after review", async (t) => {
  const { actor } = await fixture(t);
  await ingest(1);
  const e = nextNewsEvent()!,
    lease = claimNewsEvent(e.id, actor),
    pair = await drafts(actor, e.id);
  attachNewsDrafts(
    e.id,
    { token: lease.token, fa: pair.fa.id, en: pair.en.id },
    actor,
  );
  const edited = saveArticle(
    {
      ...pair.en,
      tagIds: [],
      excerpt: pair.en.excerpt + " Updated fixture.",
      version: pair.en.version,
      intent: "save",
    },
    actor,
    pair.en.id,
  );
  assert.throws(() => publishNewsEvent(e.id, { token: lease.token }, actor));
  assert.equal(publishedArticles("news").length, 0);
  attachNewsDrafts(
    e.id,
    { token: lease.token, fa: pair.fa.id, en: edited.id },
    actor,
  );
  database().exec(
    `CREATE TRIGGER injected_publication_failure BEFORE UPDATE OF status ON articles WHEN NEW.id='${edited.id}' AND NEW.status='published' BEGIN SELECT RAISE(ABORT,'injected isolated failure'); END;`,
  );
  assert.throws(() => publishNewsEvent(e.id, { token: lease.token }, actor));
  assert.equal(getArticle(pair.fa.id)!.status, "draft");
  assert.equal(getArticle(edited.id)!.status, "draft");
  assert.equal(getNewsEvent(e.id)!.status, "ready");
  assert.equal(isMediaPublic(pair.fa.featuredMediaId!), false);
  database().exec("DROP TRIGGER injected_publication_failure");
  publishNewsEvent(e.id, { token: lease.token }, actor);
  assert.equal(publishedArticles("news").length, 2);
});
test("news: pausing a source or campaign prevents in-flight publication and rollback never deletes configured data", async (t) => {
  const { actor } = await fixture(t);
  await ingest(1);
  const e = nextNewsEvent()!,
    lease = claimNewsEvent(e.id, actor),
    pair = await drafts(actor, e.id);
  attachNewsDrafts(
    e.id,
    { token: lease.token, fa: pair.fa.id, en: pair.en.id },
    actor,
  );
  updateNewsSettings(
    { enabled: false, version: newsSettings().version },
    actor,
  );
  assert.throws(() => publishNewsEvent(e.id, { token: lease.token }, actor));
  assert.equal(publishedArticles("news").length, 0);
  updateNewsSettings({ enabled: true, version: newsSettings().version }, actor);
  saveNewsSource(
    {
      id: "fixture-source",
      name: "Fixture Publisher",
      url: "https://news-fixture.bog.co.ir/feed.xml",
      topic: "ai",
      enabled: false,
    },
    actor,
  );
  assert.throws(() => publishNewsEvent(e.id, { token: lease.token }, actor));
  assert.equal(publishedArticles("news").length, 0);
  assert.throws(() => rollbackEmptyNews(database()));
  assert.equal(
    database().prepare("PRAGMA integrity_check").get()!.integrity_check,
    "ok",
  );
  assert.deepEqual(database().prepare("PRAGMA foreign_key_check").all(), []);
  assert.throws(() =>
    saveArticle(
      {
        ...pair.fa,
        kind: "article",
        tagIds: [],
        intent: "save",
        version: pair.fa.version,
      },
      actor,
      pair.fa.id,
    ),
  );
});
test("news: dates are timezone-stable, metadata blocks missing sources and the feed fetcher rejects private destinations", async () => {
  assert.equal(newsTimeInput("2026-11-17T08:30:00.000Z"), "2026-11-17T12:00");
  assert.equal(newsInputTime("2026-11-17T12:00"), "2026-11-17T08:30:00.000Z");
  assert.equal(
    newsGenerationWindow(Date.parse("2026-11-17T08:15:00Z")).allowed,
    false,
  );
  assert.equal(
    newsGenerationWindow(Date.parse("2026-11-17T12:00:00Z")).allowed,
    false,
  );
  assert.equal(
    newsGenerationWindow(Date.parse("2026-07-17T11:00:00Z")).allowed,
    false,
  );
  assert.equal(
    newsGenerationWindow(Date.parse("2026-11-17T13:00:00Z")).allowed,
    true,
  );
  for (const invalid of ["2026-11-17T08:30", "2026-02-31T00:00:00Z"]) {
    assert.throws(() =>
      validateNewsMetadata({
        eventId: null,
        topic: "ai",
        sources: [],
        imageIsIllustration: true,
        featuredAlt: "A descriptive illustration",
        verifiedAt: "",
        sourcePublishedAt: invalid,
      }),
    );
  }
  assert.throws(() =>
    validateNewsMetadata(
      {
        topic: "ai",
        sources: [],
        sourcePublishedAt: sourceAt,
        verifiedAt: sourceAt,
        imageIsIllustration: true,
        featuredAlt: "A descriptive image",
      },
      true,
    ),
  );
  await assert.rejects(() => readPublicFeed("https://127.0.0.1/feed"));
  await assert.rejects(() => readPublicFeed("https://169.254.169.254/feed"));
});
test("news media: explicit storage quotas and invalid reserve settings fail safely without deleting existing assets", async (t) => {
  await fixture(t);
  const bytes = await sharp({
      create: { width: 1600, height: 900, channels: 3, background: "#083047" },
    })
      .png()
      .toBuffer(),
    m = await uploadMedia(bytes);
  const original = database()
    .prepare("SELECT bytes FROM media WHERE id=?")
    .get(m.id)!.bytes;
  process.env.CMS_MEDIA_MAX_STORAGE_MB = "1";
  database()
    .prepare("UPDATE media SET bytes=? WHERE id=?")
    .run(2 * 1024 * 1024, m.id);
  await assert.rejects(
    () => uploadMedia(bytes),
    (e) => (e as { status: number }).status === 507,
  );
  assert.ok(database().prepare("SELECT id FROM media WHERE id=?").get(m.id));
  database().prepare("UPDATE media SET bytes=? WHERE id=?").run(original, m.id);
  delete process.env.CMS_MEDIA_MAX_STORAGE_MB;
  process.env.CMS_MEDIA_RESERVE_MB = "0";
  await assert.rejects(
    () => uploadMedia(bytes),
    (e) => (e as { status: number }).status === 503,
  );
});
test("news media: asynchronous capacity checks do not bypass the existing two-upload concurrency limit", async (t) => {
  await fixture(t);
  const bytes = await sharp({
    create: { width: 1600, height: 900, channels: 3, background: "#083047" },
  })
    .png()
    .toBuffer();
  const result = await Promise.allSettled([
    uploadMedia(bytes),
    uploadMedia(bytes),
    uploadMedia(bytes),
  ]);
  assert.equal(result.filter((r) => r.status === "fulfilled").length, 2);
  const failed = result.find(
    (r) => r.status === "rejected",
  ) as PromiseRejectedResult;
  assert.equal(failed.reason.status, 429);
});
