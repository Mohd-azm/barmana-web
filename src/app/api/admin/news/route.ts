import { requireSession } from "@/server/cms/auth";
import { cmsError, cmsJson, jsonBody } from "@/server/cms/http";
import { CmsValidationError } from "@/lib/cms/document";
import { validId } from "@/server/cms/articles";
import {
  newsDashboard,
  updateNewsSettings,
  saveNewsSource,
  getNewsEvent,
  claimNewsEvent,
  attachNewsDrafts,
  publishNewsEvent,
  finishNewsEvent,
  retryNewsEvent,
  nextNewsEvent,
  requestNewsPoll,
  dismissNewsEvent,
  renewNewsLease,
} from "@/server/news/store";
import { runNewsPoll } from "@/server/news/ingestion";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    await requireSession(request);
    const q = new URL(request.url).searchParams;
    if (q.get("next") === "true") return cmsJson({ event: nextNewsEvent() });
    if (q.has("id")) {
      if (!validId(q.get("id")!))
        throw new CmsValidationError("شناسه خبر معتبر نیست.");
      const event = getNewsEvent(q.get("id")!);
      if (!event) throw new CmsValidationError("خبر پیدا نشد.", 404);
      return cmsJson(event);
    }
    return cmsJson(newsDashboard(q));
  } catch (e) {
    return cmsError(e);
  }
}
export async function POST(request: Request) {
  try {
    const session = await requireSession(request),
      body = await jsonBody(request, 32768),
      actor = session.user.id;
    if (body.action === "settings")
      return cmsJson(updateNewsSettings(body, actor));
    if (body.action === "source") return cmsJson(saveNewsSource(body, actor));
    if (body.action === "poll")
      return cmsJson(requestNewsPoll(body.force === true));
    if (body.action === "scan") return cmsJson(await runNewsPoll());
    if (typeof body.id !== "string" || !/^[a-f0-9-]{36}$/.test(body.id))
      throw new CmsValidationError("شناسه خبر معتبر نیست.");
    switch (body.action) {
      case "claim":
        return cmsJson(claimNewsEvent(body.id, actor));
      case "renew":
        return cmsJson(renewNewsLease(body.id, body.token));
      case "attach":
        return cmsJson(attachNewsDrafts(body.id, body, actor));
      case "publish":
        return cmsJson(publishNewsEvent(body.id, body, actor));
      case "finish":
        return cmsJson(
          finishNewsEvent(body.id, { ...body, action: body.status }, actor),
        );
      case "retry":
        return cmsJson(retryNewsEvent(body.id, actor));
      case "dismiss":
        return cmsJson(dismissNewsEvent(body.id, actor));
      default:
        throw new CmsValidationError("عملیات پایش خبر پشتیبانی نمی‌شود.");
    }
  } catch (e) {
    return cmsError(e);
  }
}
