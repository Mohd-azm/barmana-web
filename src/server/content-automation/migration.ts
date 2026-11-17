import type { DatabaseSync } from "node:sqlite";
// Additive migration: existing CMS records and published snapshots remain intact.
export const automationSchema = `
CREATE TABLE content_campaigns(language TEXT PRIMARY KEY CHECK(language IN ('fa','en')), timezone TEXT NOT NULL, clock TEXT NOT NULL DEFAULT '12:00', active INTEGER NOT NULL DEFAULT 0, start_date TEXT, end_date TEXT, author_id TEXT REFERENCES users(id), daily_budget INTEGER NOT NULL DEFAULT 0, monthly_budget INTEGER NOT NULL DEFAULT 0, article_budget INTEGER NOT NULL DEFAULT 0, version INTEGER NOT NULL DEFAULT 1, updated_at INTEGER NOT NULL);
INSERT INTO content_campaigns(language,timezone,updated_at) VALUES('fa','Asia/Tehran',0),('en','Europe/London',0);
CREATE TABLE content_topics(id TEXT PRIMARY KEY,title TEXT NOT NULL,language TEXT NOT NULL REFERENCES content_campaigns(language),topic_key TEXT NOT NULL UNIQUE,category_hint TEXT NOT NULL DEFAULT '',position INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','producing','ready','blocked','failed','published','removed')),stage TEXT NOT NULL DEFAULT 'research',scheduled_at INTEGER,original_scheduled_at INTEGER,published_at INTEGER,article_id TEXT UNIQUE REFERENCES articles(id),article_version INTEGER,artifact TEXT NOT NULL DEFAULT '{}',quality_fingerprint TEXT,error TEXT,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,UNIQUE(language,position));
CREATE INDEX content_topics_schedule ON content_topics(language,status,scheduled_at,position);
CREATE TABLE content_jobs(id TEXT PRIMARY KEY,dedupe_key TEXT NOT NULL UNIQUE,kind TEXT NOT NULL CHECK(kind IN ('prepare','publish','lead_email','index')),topic_id TEXT REFERENCES content_topics(id),lead_id TEXT,state TEXT NOT NULL CHECK(state IN ('queued','running','retry','blocked','failed','completed','cancelled')),stage TEXT NOT NULL,available_at INTEGER NOT NULL,attempts INTEGER NOT NULL DEFAULT 0,lease_token TEXT,lease_until INTEGER,started_at INTEGER,finished_at INTEGER,error TEXT,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL);
CREATE INDEX content_jobs_due ON content_jobs(state,available_at,lease_until);
CREATE TABLE content_publications(topic_id TEXT PRIMARY KEY REFERENCES content_topics(id),article_id TEXT NOT NULL UNIQUE REFERENCES articles(id),language TEXT NOT NULL,local_day TEXT NOT NULL,scheduled_at INTEGER NOT NULL,published_at INTEGER NOT NULL,delay_ms INTEGER NOT NULL,mode TEXT NOT NULL,UNIQUE(language,local_day));
CREATE TABLE content_events(id INTEGER PRIMARY KEY,topic_id TEXT REFERENCES content_topics(id),job_id TEXT REFERENCES content_jobs(id),event TEXT NOT NULL,detail TEXT NOT NULL,created_at INTEGER NOT NULL);
CREATE INDEX content_events_topic ON content_events(topic_id,created_at);
CREATE TABLE content_heartbeat(id TEXT PRIMARY KEY,lease_token TEXT,last_tick INTEGER NOT NULL,last_success INTEGER,error TEXT);
CREATE TABLE content_spend(id TEXT PRIMARY KEY,topic_id TEXT REFERENCES content_topics(id),kind TEXT NOT NULL,amount_micros INTEGER NOT NULL,created_at INTEGER NOT NULL,state TEXT NOT NULL CHECK(state IN ('reserved','spent')),provider_request_id TEXT);
CREATE INDEX content_spend_period ON content_spend(created_at,topic_id);
CREATE TABLE generated_images(media_id TEXT PRIMARY KEY REFERENCES media(id),topic_id TEXT NOT NULL REFERENCES content_topics(id),role TEXT NOT NULL,digest TEXT NOT NULL UNIQUE,perceptual_hash TEXT NOT NULL,prompt TEXT NOT NULL,reviewed INTEGER NOT NULL DEFAULT 0,UNIQUE(topic_id,role));
CREATE TABLE content_indexing(article_id TEXT PRIMARY KEY REFERENCES articles(id),indexed INTEGER,checked_at INTEGER,coverage TEXT,clicks INTEGER,impressions INTEGER,analytics_at INTEGER,error TEXT);
CREATE TABLE taxonomy_locales(taxonomy_id TEXT PRIMARY KEY REFERENCES taxonomy(id),language TEXT NOT NULL,archive_title TEXT NOT NULL,description TEXT NOT NULL);
CREATE TABLE article_leads(id TEXT PRIMARY KEY,request_id TEXT NOT NULL UNIQUE,fingerprint TEXT NOT NULL,article_id TEXT NOT NULL REFERENCES articles(id),article_title TEXT NOT NULL,article_slug TEXT NOT NULL,language TEXT NOT NULL,name TEXT NOT NULL,phone TEXT NOT NULL,email TEXT NOT NULL,company TEXT NOT NULL,kind TEXT NOT NULL,message TEXT NOT NULL,preferred_contact TEXT NOT NULL,consent_at INTEGER NOT NULL,consent_version TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'new',assignee_id TEXT REFERENCES users(id),created_at INTEGER NOT NULL,version INTEGER NOT NULL DEFAULT 1,email_status TEXT NOT NULL DEFAULT 'pending');
CREATE INDEX article_leads_listing ON article_leads(status,kind,created_at);
CREATE INDEX article_leads_article ON article_leads(article_id,created_at);
CREATE TABLE article_lead_history(id TEXT PRIMARY KEY,lead_id TEXT NOT NULL REFERENCES article_leads(id),actor_id TEXT REFERENCES users(id),event TEXT NOT NULL,note TEXT NOT NULL,created_at INTEGER NOT NULL);
CREATE TABLE article_lead_limits(key TEXT PRIMARY KEY,attempts INTEGER NOT NULL,expires_at INTEGER NOT NULL);
`;
export const automationTables = [
  "content_events",
  "content_publications",
  "content_spend",
  "generated_images",
  "content_indexing",
  "taxonomy_locales",
  "article_lead_history",
  "content_jobs",
  "article_leads",
  "article_lead_limits",
  "content_topics",
  "content_campaigns",
  "content_heartbeat",
] as const;
export function rollbackEmptyAutomation(db: DatabaseSync) {
  if (
    db
      .prepare("SELECT version FROM cms_migrations WHERE version>2 LIMIT 1")
      .get()
  )
    throw new Error(
      "Rollback the newer empty migration first, or restore a verified backup.",
    );
  for (const table of automationTables.filter(
    (t) => t !== "content_campaigns" && t !== "content_heartbeat",
  ))
    if (Number(db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get()!.n))
      throw new Error(
        "Automation rollback refused: records exist. Restore a verified backup instead.",
      );
  if (
    db
      .prepare(
        "SELECT language FROM content_campaigns WHERE active!=0 OR start_date IS NOT NULL OR author_id IS NOT NULL OR daily_budget!=0 OR monthly_budget!=0 OR article_budget!=0 LIMIT 1",
      )
      .get()
  )
    throw new Error(
      "Automation rollback refused: campaign configuration exists.",
    );
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const table of automationTables) db.exec(`DROP TABLE ${table}`);
    db.exec("DELETE FROM cms_migrations WHERE version=2");
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
