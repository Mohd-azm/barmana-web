import { checkOrigin } from "@/server/cms/auth";
import { cmsError, cmsJson, jsonBody } from "@/server/cms/http";
import { contactClientKey } from "@/server/contact/handler";
import {
  allowLeadAttempt,
  saveArticleLead,
} from "@/server/content-automation/leads";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    allowLeadAttempt(contactClientKey(request));
    const result = saveArticleLead(
      await jsonBody(request, 20000),
      contactClientKey(request),
    );
    return cmsJson(result, result.status);
  } catch (error) {
    return cmsError(error);
  }
}
