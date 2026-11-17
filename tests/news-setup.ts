import { randomBytes } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { database, closeDatabase } from "../src/server/cms/database";
import { createAdministrator } from "../src/server/cms/credentials";
import {
  newsSources,
  newsSettings,
  saveNewsSource,
  updateNewsSettings,
  nextNewsEvent,
  claimNewsEvent,
  attachNewsDrafts,
  publishNewsEvent,
} from "../src/server/news/store";
import { runNewsPoll } from "../src/server/news/ingestion";
import { createNewsAcceptanceDrafts } from "./fixtures/news-acceptance";
import { saveArticle, saveTaxonomy } from "../src/server/cms/articles";
import { emptySeo } from "../src/lib/cms/types";
export default async function setup() {
  const directory = process.env.NEWS_TEST_DATA_DIR!;
  if (!resolve(directory).startsWith(resolve(".cache") + sep + "news-e2e-"))
    throw Error("News acceptance must use an isolated cache database.");
  await mkdir(directory, { recursive: true });
  process.env.CMS_DATA_DIR = directory;
  const password = randomBytes(30).toString("base64url");
  process.env.NEWS_TEST_PASSWORD = password;
  const actor = await createAdministrator(
    "news-test-admin",
    "مدیر آزمون خبر",
    password,
  );
  database()
    .prepare("UPDATE users SET must_change_password=0 WHERE id=?")
    .run(actor);
  newsSources();
  database().prepare("UPDATE news_sources SET enabled=0").run();
  saveNewsSource(
    {
      id: "acceptance-source",
      name: "Isolated Acceptance Publisher",
      url: "https://news-fixture.bog.co.ir/feed.xml",
      topic: "ai",
      enabled: true,
    },
    actor,
  );
  updateNewsSettings({ enabled: true, version: newsSettings().version }, actor);
  const now = Date.now(),
    sourceAt = new Date(now - 3600000).toISOString();
  await runNewsPoll({
    now,
    force: true,
    fetchFeed: async () => ({
      status: 200,
      url: "https://news-fixture.bog.co.ir/feed.xml",
      body: `<rss version="2.0"><channel><title>Isolated acceptance feed</title>${Array.from({ length: 15 }, (_, i) => `<item><title>Acceptance report ${i}</title><link>https://news-fixture.bog.co.ir/reports/${i}</link><pubDate>${sourceAt}</pubDate><description>Isolated test data, never production.</description></item>`).join("")}</channel></rss>`,
      etag: null,
      modified: null,
    }),
  });
  for (let i = 0; i < 13; i++) {
    const e = nextNewsEvent()!,
      lease = claimNewsEvent(e.id, actor),
      pair = await createNewsAcceptanceDrafts(actor, e.id);
    attachNewsDrafts(
      e.id,
      { token: lease.token, fa: pair.fa.id, en: pair.en.id },
      actor,
    );
    publishNewsEvent(e.id, { token: lease.token }, actor);
  }
  const pending = nextNewsEvent()!,
    pendingLease = claimNewsEvent(pending.id, actor),
    pendingPair = await createNewsAcceptanceDrafts(actor, pending.id);
  attachNewsDrafts(
    pending.id,
    { token: pendingLease.token, fa: pendingPair.fa.id, en: pendingPair.en.id },
    actor,
  );
  // Isolated fake-clock recovery: the review remains ready after a worker lease expires.
  database()
    .prepare("UPDATE news_events SET lease_until=0,lease_token=NULL WHERE id=?")
    .run(pending.id);
  const category = saveTaxonomy({ kind: "category", name: "مقالات پذیرش" });
  saveArticle(
    {
      title: "مقاله آموزشی قدیمی پذیرش",
      slug: "مقاله-آموزشی-قدیمی-پذیرش",
      language: "fa",
      excerpt:
        "مقاله‌ای در محیط آزمون برای بررسی عدم ورود اخبار به فهرست مقالات آموزشی.",
      document: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              {
                type: "text",
                text: "این محتوا فقط در پایگاه داده ایزوله آزمون وجود دارد و برای بررسی سازگاری مسیرهای قدیمی و فهرست مقالات پس از افزودن اخبار ساخته شده است.",
              },
            ],
          },
        ],
      },
      categoryId: category.id,
      featuredMediaId: database().prepare("SELECT id FROM media LIMIT 1").get()!
        .id,
      seo: emptySeo,
      intent: "publish",
    },
    actor,
  );
  closeDatabase();
}
