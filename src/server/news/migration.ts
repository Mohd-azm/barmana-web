import type { DatabaseSync } from "node:sqlite";
export const newsSchema = `
ALTER TABLE articles ADD COLUMN kind TEXT NOT NULL DEFAULT 'article' CHECK(kind IN ('article','news'));
ALTER TABLE articles ADD COLUMN news_metadata TEXT;
ALTER TABLE articles ADD COLUMN news_search TEXT NOT NULL DEFAULT '';
CREATE INDEX articles_kind_public ON articles(kind,status,deleted_at,published_at);
CREATE TABLE news_sources(id TEXT PRIMARY KEY,name TEXT NOT NULL,url TEXT NOT NULL UNIQUE,topic TEXT NOT NULL CHECK(topic IN ('ai','business','fintech','technology')),enabled INTEGER NOT NULL DEFAULT 1,etag TEXT,last_modified TEXT,last_checked_at INTEGER,last_success_at INTEGER,last_error TEXT);
CREATE TABLE news_settings(id INTEGER PRIMARY KEY CHECK(id=1),enabled INTEGER NOT NULL DEFAULT 0,interval_minutes INTEGER NOT NULL DEFAULT 10 CHECK(interval_minutes=10),last_poll_at INTEGER,last_success_at INTEGER,poll_lease_until INTEGER,poll_token TEXT,last_error TEXT,version INTEGER NOT NULL DEFAULT 1);
INSERT INTO news_settings(id) VALUES(1);
CREATE TABLE news_events(id TEXT PRIMARY KEY,source_id TEXT NOT NULL REFERENCES news_sources(id),source_url TEXT NOT NULL UNIQUE,title TEXT NOT NULL,summary TEXT NOT NULL,topic TEXT NOT NULL CHECK(topic IN ('ai','business','fintech','technology')),source_published_at TEXT NOT NULL,discovered_at INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','working','ready','published','error','dismissed','duplicate')),lease_until INTEGER,lease_token TEXT,attempts INTEGER NOT NULL DEFAULT 0,error TEXT,article_fa_id TEXT REFERENCES articles(id),article_en_id TEXT REFERENCES articles(id),article_fa_version INTEGER,article_en_version INTEGER,duplicate_of TEXT REFERENCES news_events(id),published_at TEXT,next_attempt_at INTEGER NOT NULL DEFAULT 0,quality_report TEXT NOT NULL DEFAULT '[]');
CREATE INDEX news_events_queue ON news_events(status,next_attempt_at,discovered_at);
CREATE INDEX news_events_published ON news_events(published_at);
CREATE TABLE news_runs(id TEXT PRIMARY KEY,kind TEXT NOT NULL,started_at INTEGER NOT NULL,finished_at INTEGER,source_count INTEGER NOT NULL DEFAULT 0,new_count INTEGER NOT NULL DEFAULT 0,error_count INTEGER NOT NULL DEFAULT 0,message TEXT);
`;
export function rollbackEmptyNews(db: DatabaseSync) {
  if (!db.prepare("SELECT version FROM cms_migrations WHERE version=3").get())
    return;
  if (
    Number(
      db.prepare("SELECT COUNT(*) AS n FROM articles WHERE kind='news'").get()!
        .n,
    ) ||
    ["news_events", "news_sources", "news_runs"].some((t) =>
      Number(db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get()!.n),
    )
  )
    throw Error(
      "News rollback refused: records or source configuration exist. Restore a verified backup instead.",
    );
  const settings = db.prepare("SELECT * FROM news_settings WHERE id=1").get()!;
  if (
    settings.enabled !== 0 ||
    settings.version !== 1 ||
    settings.last_poll_at !== null
  )
    throw Error("News rollback refused: monitoring has been configured.");
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const table of [
      "news_events",
      "news_sources",
      "news_runs",
      "news_settings",
    ])
      db.exec(`DROP TABLE ${table}`);
    db.exec(
      "DROP INDEX articles_kind_public; ALTER TABLE articles DROP COLUMN news_search; ALTER TABLE articles DROP COLUMN news_metadata; ALTER TABLE articles DROP COLUMN kind; DELETE FROM cms_migrations WHERE version=3; COMMIT;",
    );
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
