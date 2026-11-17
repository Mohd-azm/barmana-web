import { readFile, lstat } from "node:fs/promises";
import { isAbsolute, resolve, sep } from "node:path";
import { createSign } from "node:crypto";
import { database } from "@/server/cms/database";
import type { CmsArticle } from "@/lib/cms/types";
import { configuredSiteUrl } from "@/lib/metadata";
import { articlePath } from "@/lib/cms/slug";
import { AutomationError } from "./provider";
let access: { token: string; expires: number } | null = null;
export function searchConsoleState() {
  return {
    configured: Boolean(
      process.env.SEARCH_CONSOLE_CREDENTIALS_FILE &&
      process.env.SEARCH_CONSOLE_PROPERTY,
    ),
    enabled: process.env.SEARCH_CONSOLE_ENABLED === "true",
    property: process.env.SEARCH_CONSOLE_PROPERTY || null,
    verifiedIndexData:
      database()
        .prepare("SELECT MAX(checked_at) AS n FROM content_indexing")
        .get()!.n || null,
  };
}
async function token() {
  if (access && access.expires > Date.now() + 60000) return access.token;
  const state = searchConsoleState(),
    file = process.env.SEARCH_CONSOLE_CREDENTIALS_FILE || "";
  if (
    !state.configured ||
    !state.enabled ||
    !isAbsolute(file) ||
    resolve(/* turbopackIgnore: true */ file).startsWith(process.cwd() + sep)
  )
    throw new AutomationError(
      "search_console_unavailable",
      "فایل خصوصی و دسترسی Search Console متصل نیست.",
    );
  // The service-account file is provisioned outside the release, never bundled.
  const info = await lstat(/* turbopackIgnore: true */ file);
  if (
    !info.isFile() ||
    info.isSymbolicLink() ||
    info.size > 30000 ||
    (process.platform !== "win32" && (info.mode & 0o007) !== 0)
  )
    throw new AutomationError(
      "search_console_credentials",
      "دسترسی فایل احراز هویت خصوصی معتبر نیست.",
    );
  const raw = await readFile(/* turbopackIgnore: true */ file, "utf8");
  if (raw.length > 30000)
    throw new AutomationError(
      "search_console_credentials",
      "فایل احراز هویت معتبر نیست.",
    );
  const credentials = JSON.parse(raw);
  if (
    credentials.type !== "service_account" ||
    typeof credentials.client_email !== "string" ||
    !credentials.client_email.endsWith(".iam.gserviceaccount.com") ||
    typeof credentials.private_key !== "string"
  )
    throw new AutomationError(
      "search_console_credentials",
      "حساب سرویس معتبر نیست.",
    );
  const now = Math.floor(Date.now() / 1000),
    encode = (v: unknown) =>
      Buffer.from(JSON.stringify(v)).toString("base64url");
  const unsigned =
    encode({ alg: "RS256", typ: "JWT" }) +
    "." +
    encode({
      iss: credentials.client_email,
      scope: "https://www.googleapis.com/auth/webmasters.readonly",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    });
  const jwt =
    unsigned +
    "." +
    createSign("RSA-SHA256")
      .update(unsigned)
      .sign(credentials.private_key)
      .toString("base64url");
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    redirect: "error",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok)
    throw new AutomationError(
      "search_console_auth",
      "احراز هویت Search Console موفق نبود.",
    );
  const data = await response.json();
  if (typeof data.access_token !== "string")
    throw new AutomationError("search_console_auth", "توکن معتبر دریافت نشد.");
  access = {
    token: data.access_token,
    expires:
      Date.now() + Math.min(Number(data.expires_in) || 3600, 3600) * 1000,
  };
  return access.token;
}
export async function inspectArticle(id: string) {
  const publicRow = database()
    .prepare(
      "SELECT published_snapshot FROM articles WHERE id=? AND status='published' AND deleted_at IS NULL",
    )
    .get(id);
  const article = publicRow?.published_snapshot
    ? (JSON.parse(String(publicRow.published_snapshot)) as CmsArticle)
    : null;
  if (!article)
    throw new AutomationError("article_not_public", "مقاله عمومی نیست.");
  const origin = configuredSiteUrl()!,
    url = new URL(articlePath(article.slug, article.kind), origin).href,
    property = process.env.SEARCH_CONSOLE_PROPERTY;
  if (![origin.href, `sc-domain:${origin.hostname}`].includes(property || ""))
    throw new AutomationError(
      "search_console_property",
      "Property باید متعلق به دامنه رسمی همین سایت باشد.",
    );
  const bearer = await token();
  const post = async (endpoint: string, body: unknown) => {
    const r = await fetch(endpoint, {
      method: "POST",
      redirect: "error",
      headers: {
        Authorization: `Bearer ${bearer}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    });
    if (!r.ok)
      throw new AutomationError(
        "search_console_response",
        `Search Console پاسخ موفق نداد (${r.status}).`,
        r.status === 429 || r.status >= 500,
      );
    return r.json();
  };
  const inspected = await post(
      "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",
      { inspectionUrl: url, siteUrl: property, languageCode: "en-US" },
    ),
    status = inspected.inspectionResult?.indexStatusResult;
  if (!status)
    throw new AutomationError(
      "search_console_empty",
      "وضعیت ایندکس در پاسخ موجود نیست.",
    );
  const indexed =
    status.verdict === "PASS" && status.googleCanonical === url
      ? 1
      : ["FAIL", "NEUTRAL"].includes(status.verdict)
        ? 0
        : null;
  const end = new Date(Date.now() - 3 * 86400000).toISOString().slice(0, 10),
    start = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  const analytics = await post(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(property!)}/searchAnalytics/query`,
    {
      startDate: start,
      endDate: end,
      dimensions: ["page"],
      dimensionFilterGroups: [
        {
          filters: [{ dimension: "page", operator: "equals", expression: url }],
        },
      ],
      rowLimit: 1,
    },
  );
  const data = analytics.rows?.[0],
    clicks = Number(data?.clicks || 0),
    impressions = Number(data?.impressions || 0);
  if (
    !Number.isFinite(clicks) ||
    !Number.isFinite(impressions) ||
    clicks < 0 ||
    impressions < 0
  )
    throw new AutomationError(
      "search_console_metrics",
      "پاسخ آماری معتبر نیست.",
    );
  database()
    .prepare(
      "INSERT INTO content_indexing(article_id,indexed,checked_at,coverage,clicks,impressions,analytics_at,error) VALUES(?,?,?,?,?,?,?,NULL) ON CONFLICT(article_id) DO UPDATE SET indexed=excluded.indexed,checked_at=excluded.checked_at,coverage=excluded.coverage,clicks=excluded.clicks,impressions=excluded.impressions,analytics_at=excluded.analytics_at,error=NULL",
    )
    .run(
      id,
      indexed,
      Date.now(),
      String(status.coverageState || "").slice(0, 500),
      clicks,
      impressions,
      Date.now(),
    );
  return {
    indexed: indexed === null ? null : Boolean(indexed),
    coverage: String(status.coverageState || ""),
    clicks,
    impressions,
    startDate: start,
    endDate: end,
    checkedAt: Date.now(),
  };
}
