import { requireSession } from "@/server/cms/auth";
import { cmsError, cmsJson, jsonBody } from "@/server/cms/http";
import { CmsValidationError } from "@/lib/cms/document";
import {
  getLead,
  leadHistory,
  leadsCsv,
  listLeads,
  updateLead,
  retryLeadEmail,
} from "@/server/content-automation/leads";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    await requireSession(request);
    const query = new URL(request.url).searchParams;
    if (query.get("format") === "csv")
      return new Response(leadsCsv(query), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition":
            'attachment; filename="barmana-article-leads.csv"',
          "Cache-Control": "private, no-store",
          "X-Robots-Tag": "noindex, nofollow",
          "X-Content-Type-Options": "nosniff",
        },
      });
    const id = query.get("id");
    if (id) {
      const lead = getLead(id);
      if (!lead) throw new CmsValidationError("درخواست پیدا نشد.", 404);
      return cmsJson({ lead, history: leadHistory(id) });
    }
    return cmsJson(listLeads(query));
  } catch (error) {
    return cmsError(error);
  }
}
export async function POST(request: Request) {
  try {
    const session = await requireSession(request),
      input = await jsonBody(request, 12000);
    if (typeof input.id !== "string")
      throw new CmsValidationError("شناسه درخواست معتبر نیست.");
    if (input.action === "retry_email")
      return cmsJson(
        retryLeadEmail(
          input.id,
          session.user.id,
          input.confirmedUncertain === true,
        ),
      );
    return cmsJson(updateLead(input.id, input, session.user.id));
  } catch (error) {
    return cmsError(error);
  }
}
