import { DatabaseSync } from "node:sqlite";
import { mkdirSync, chmodSync } from "node:fs";
import { resolve, join, sep } from "node:path";
import { automationSchema } from "../content-automation/migration";
import { newsSchema } from "../news/migration";

export const cmsDataDirectory = () => {
  const directory = resolve(
    /* turbopackIgnore: true */ process.env.CMS_DATA_DIR || ".local/cms",
  );
  for (const forbidden of [
    join(process.cwd(), "public"),
    join(process.cwd(), ".next", "static"),
  ]) {
    if (
      directory.toLowerCase() === forbidden.toLowerCase() ||
      directory.toLowerCase().startsWith(forbidden.toLowerCase() + sep)
    )
      throw new Error("CMS storage must be private and outside public assets.");
  }
  return directory;
};
let instance: DatabaseSync | undefined;
const schema = `
CREATE TABLE IF NOT EXISTS cms_migrations(version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);
CREATE TABLE users(id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, display_name TEXT NOT NULL, password_hash TEXT NOT NULL, must_change_password INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL);
CREATE TABLE sessions(token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, csrf_token TEXT NOT NULL, expires_at INTEGER NOT NULL);
CREATE INDEX sessions_expiry ON sessions(expires_at);
CREATE TABLE login_limits(key TEXT PRIMARY KEY, attempts INTEGER NOT NULL, expires_at INTEGER NOT NULL);
CREATE TABLE security_events(id INTEGER PRIMARY KEY, event TEXT NOT NULL, user_id TEXT, created_at TEXT NOT NULL);
CREATE TABLE taxonomy(id TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('category','tag')), UNIQUE(name,kind));
CREATE TABLE media(id TEXT PRIMARY KEY, alt TEXT NOT NULL, title TEXT NOT NULL, caption TEXT NOT NULL, width INTEGER NOT NULL, height INTEGER NOT NULL, bytes INTEGER NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE articles(id TEXT PRIMARY KEY, title TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, language TEXT NOT NULL CHECK(language IN ('fa','en')), excerpt TEXT NOT NULL, document TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('draft','published','disabled','archived')), author_id TEXT NOT NULL REFERENCES users(id), category_id TEXT REFERENCES taxonomy(id) ON DELETE SET NULL, featured_media_id TEXT REFERENCES media(id), seo TEXT NOT NULL, translation_group TEXT, published_at TEXT, updated_at TEXT NOT NULL, created_at TEXT NOT NULL, deleted_at TEXT, version INTEGER NOT NULL DEFAULT 1, public_slug TEXT UNIQUE, published_snapshot TEXT);
CREATE INDEX articles_public ON articles(status,deleted_at,published_at);
CREATE UNIQUE INDEX articles_translation ON articles(translation_group,language) WHERE translation_group IS NOT NULL AND deleted_at IS NULL;
CREATE TABLE article_tags(article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE, tag_id TEXT NOT NULL REFERENCES taxonomy(id), PRIMARY KEY(article_id,tag_id));
CREATE TABLE article_media(article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE, media_id TEXT NOT NULL REFERENCES media(id), PRIMARY KEY(article_id,media_id));
CREATE TABLE slug_claims(slug TEXT PRIMARY KEY, article_id TEXT NOT NULL REFERENCES articles(id), was_published INTEGER NOT NULL DEFAULT 0);
CREATE TABLE article_revisions(id TEXT PRIMARY KEY, article_id TEXT NOT NULL REFERENCES articles(id), snapshot TEXT NOT NULL, editor_id TEXT NOT NULL REFERENCES users(id), created_at TEXT NOT NULL);
CREATE INDEX revisions_article ON article_revisions(article_id,created_at);
`;
export function migrate(db: DatabaseSync) {
  db.exec(
    "CREATE TABLE IF NOT EXISTS cms_migrations(version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL)",
  );
  if (!db.prepare("SELECT version FROM cms_migrations WHERE version=1").get()) {
    db.exec("BEGIN IMMEDIATE");
    try {
      db.exec(schema);
      db.prepare("INSERT INTO cms_migrations VALUES(1,?)").run(
        new Date().toISOString(),
      );
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  if (!db.prepare("SELECT version FROM cms_migrations WHERE version=2").get()) {
    db.exec("BEGIN IMMEDIATE");
    try {
      db.exec(automationSchema);
      db.prepare("INSERT INTO cms_migrations VALUES(2,?)").run(
        new Date().toISOString(),
      );
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  if (!db.prepare("SELECT version FROM cms_migrations WHERE version=3").get()) {
    db.exec("BEGIN IMMEDIATE");
    try {
      db.exec(newsSchema);
      db.prepare("INSERT INTO cms_migrations VALUES(3,?)").run(
        new Date().toISOString(),
      );
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
}
export function database(): DatabaseSync {
  if (instance) return instance;
  const dir = cmsDataDirectory();
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(dir, "content.sqlite"));
  db.exec(
    "PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;",
  );
  migrate(db);
  if (process.platform !== "win32")
    chmodSync(join(dir, "content.sqlite"), 0o600);
  instance = db;
  return db;
}
let savepointSequence = 0;
export function transaction<T>(work: () => T): T {
  const db = database();
  if (db.isTransaction) {
    const point = `cms_nested_${++savepointSequence}`;
    db.exec(`SAVEPOINT ${point}`);
    try {
      const result = work();
      db.exec(`RELEASE ${point}`);
      return result;
    } catch (error) {
      db.exec(`ROLLBACK TO ${point}`);
      db.exec(`RELEASE ${point}`);
      throw error;
    }
  }
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
export function securityEvent(event: string, userId?: string) {
  const db = database();
  db.prepare(
    "INSERT INTO security_events(event,user_id,created_at) VALUES(?,?,?)",
  ).run(event, userId ?? null, new Date().toISOString());
  db.exec(
    "DELETE FROM security_events WHERE id NOT IN (SELECT id FROM security_events ORDER BY id DESC LIMIT 1000)",
  );
}
export function closeDatabase() {
  instance?.close();
  instance = undefined;
}
