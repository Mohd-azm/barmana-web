import { requireSession } from "@/server/cms/auth";
import { cmsError, cmsJson, jsonBody } from "@/server/cms/http";
import { CmsValidationError } from "@/lib/cms/document";
import { parseTopics } from "@/lib/content-automation/topics";
import { csvCell } from "@/lib/content-automation/leads";
import {
  changeTopic,
  importTopics,
  topics,
  updateCampaign,
} from "@/server/content-automation/store";
import {
  AutomationError,
  providerState,
} from "@/server/content-automation/provider";
import { automationDashboard } from "@/server/content-automation/dashboard";
import { publishTopic } from "@/server/content-automation/jobs";
import { verifyTopicFiles } from "@/server/content-automation/pipeline";
import { inspectArticle } from "@/server/content-automation/search-console";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    await requireSession(request);
    if (new URL(request.url).searchParams.get("format") === "csv") {
      const csv =
        "\uFEFF" +
        [
          [
            "عنوان",
            "زبان",
            "ترتیب",
            "وضعیت",
            "زمان برنامه",
            "زمان واقعی",
            "درخواست‌ها",
            "در Sitemap",
            "ایندکس تأییدشده",
          ],
          ...topics().map((t) => [
            t.title,
            t.language,
            t.order,
            t.status,
            t.scheduledAt ? new Date(t.scheduledAt).toISOString() : "",
            t.publishedAt ? new Date(t.publishedAt).toISOString() : "",
            t.leads,
            t.sitemapIncluded,
            t.indexed === null ? "نامشخص" : t.indexed,
          ]),
        ]
          .map((row) => row.map(csvCell).join(","))
          .join("\r\n");
      return new Response(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition":
            'attachment; filename="barmana-content-campaign.csv"',
          "Cache-Control": "private, no-store",
          "X-Robots-Tag": "noindex",
        },
      });
    }
    return cmsJson(automationDashboard());
  } catch (error) {
    return cmsError(error);
  }
}
export async function POST(request: Request) {
  try {
    const session = await requireSession(request),
      input = await jsonBody(request, 300000);
    if (input.action === "import") {
      if (
        typeof input.text !== "string" ||
        !["txt", "json", "csv"].includes(String(input.format))
      )
        throw new CmsValidationError("فایل موضوعات معتبر نیست.");
      return cmsJson(
        importTopics(
          parseTopics(input.text, input.format as "txt" | "csv" | "json"),
        ),
      );
    }
    if (input.action === "settings") {
      if (!["fa", "en"].includes(String(input.language)))
        throw new CmsValidationError("زبان معتبر نیست.");
      if (input.active === true && !providerState().ready)
        throw new CmsValidationError(
          providerState().reason || "سرویس تولید آماده نیست.",
          503,
        );
      return cmsJson(
        updateCampaign(input.language as "fa" | "en", input, session.user.id),
      );
    }
    if (
      input.action === "topic" &&
      typeof input.id === "string" &&
      typeof input.operation === "string"
    ) {
      changeTopic(input.id, input.operation);
      return cmsJson({ ok: true });
    }
    if (input.action === "publish" && typeof input.id === "string") {
      await verifyTopicFiles(input.id);
      return cmsJson(publishTopic(input.id, Date.now(), true));
    }
    if (input.action === "inspect" && typeof input.articleId === "string")
      return cmsJson(await inspectArticle(input.articleId));
    throw new CmsValidationError("عملیات پشتیبانی نمی‌شود.");
  } catch (error) {
    if (error instanceof AutomationError)
      return cmsJson({ error: error.message }, 422);
    return cmsError(error);
  }
}
