import { randomUUID, randomBytes } from "node:crypto";
import { database, transaction } from "@/server/cms/database";
import { newsSettings, newsSources } from "./store";
import { parseNewsFeed } from "@/lib/news/feeds";
import { readPublicFeed, PublicFetchError } from "@/server/http/public-https";

export async function runNewsPoll(
  options: {
    now?: number;
    force?: boolean;
    fetchFeed?: typeof readPublicFeed;
  } = {},
) {
  const now = options.now ?? Date.now(),
    token = randomBytes(24).toString("base64url"),
    fetchFeed = options.fetchFeed ?? readPublicFeed;
  const acquired = transaction(() => {
    const s = newsSettings();
    if (
      !s.enabled ||
      (s.leaseUntil && s.leaseUntil > now) ||
      (!options.force &&
        s.lastPollAt !== null &&
        now - s.lastPollAt < 10 * 60000)
    )
      return false;
    database()
      .prepare(
        "UPDATE news_settings SET last_poll_at=?,poll_lease_until=?,poll_token=? WHERE id=1",
      )
      .run(now, now + 5 * 60000, token);
    return true;
  });
  if (!acquired)
    return { handled: false, reason: "disabled-not-due-or-leased" };
  const runId = randomUUID();
  database()
    .prepare("INSERT INTO news_runs(id,kind,started_at) VALUES(?,'poll',?)")
    .run(runId, now);
  let newCount = 0,
    errorCount = 0,
    sourceCount = 0;
  const sources = newsSources().filter((s) => s.enabled);
  for (let i = 0; i < sources.length; i += 3)
    await Promise.all(
      sources.slice(i, i + 3).map(async (source) => {
        sourceCount++;
        try {
          const response = await fetchFeed(source.url, {
            etag: source.etag,
            modified: source.lastModified,
          });
          const parsed =
            response.status === 304
              ? { items: [], invalid: 0 }
              : parseNewsFeed(response.body, response.url, now);
          transaction(() => {
            // A stopped or expired poll may not write after a newer poll took ownership.
            const owner = database()
              .prepare(
                "SELECT poll_token,enabled FROM news_settings WHERE id=1",
              )
              .get()!;
            if (owner.poll_token !== token || owner.enabled !== 1) return;
            for (const item of parsed.items) {
              // Bootstrap covers genuinely recent news; source dates are never replaced with 'now'.
              if (Date.parse(item.publishedAt) < now - 72 * 3600000) continue;
              const inserted = database()
                .prepare(
                  "INSERT OR IGNORE INTO news_events(id,source_id,source_url,title,summary,topic,source_published_at,discovered_at) VALUES(?,?,?,?,?,?,?,?)",
                )
                .run(
                  randomUUID(),
                  source.id,
                  item.url,
                  item.title,
                  item.summary,
                  source.topic,
                  item.publishedAt,
                  now,
                );
              newCount += Number(inserted.changes);
            }
            database()
              .prepare(
                "UPDATE news_sources SET etag=?,last_modified=?,last_checked_at=?,last_success_at=?,last_error=? WHERE id=?",
              )
              .run(
                response.etag ?? source.etag,
                response.modified ?? source.lastModified,
                now,
                now,
                parsed.invalid
                  ? `${parsed.invalid} مورد بدون نشانی یا تاریخ معتبر کنار گذاشته شد.`
                  : null,
                source.id,
              );
          });
        } catch (error) {
          errorCount++;
          const message =
            error instanceof PublicFetchError
              ? error.message
              : "خوراک دریافت یا اعتبارسنجی نشد؛ قالب و دسترسی منبع را بررسی کنید.";
          database()
            .prepare(
              "UPDATE news_sources SET last_checked_at=?,last_error=? WHERE id=?",
            )
            .run(now, message, source.id);
        }
      }),
    );
  const message = errorCount
    ? `${errorCount} منبع خطا داشت؛ منابع دیگر مستقل پردازش شدند.`
    : null;
  transaction(() => {
    database()
      .prepare(
        "UPDATE news_settings SET poll_lease_until=NULL,poll_token=NULL,last_success_at=?,last_error=? WHERE id=1 AND poll_token=?",
      )
      .run(sourceCount > errorCount ? now : null, message, token);
    database()
      .prepare(
        "UPDATE news_runs SET finished_at=?,source_count=?,new_count=?,error_count=?,message=? WHERE id=?",
      )
      .run(
        options.now ?? Date.now(),
        sourceCount,
        newCount,
        errorCount,
        message,
        runId,
      );
    database().exec(
      "DELETE FROM news_runs WHERE id NOT IN (SELECT id FROM news_runs ORDER BY started_at DESC LIMIT 500)",
    );
  });
  return { handled: true, runId, sourceCount, newCount, errorCount };
}
